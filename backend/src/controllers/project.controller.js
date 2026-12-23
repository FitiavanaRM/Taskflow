import Project from '../models/Project.js';
import Ticket from '../models/Ticket.js';
import Comment from '../models/Comment.js';
import { deleteProjectCascade } from '../services/cascade.service.js';
import {
  requireProjectAdmin,
  requireProjectMember,
  requireProjectOwner,
} from '../services/projectAccess.service.js';
import AppError from '../utils/AppError.js';

async function findProject(projectId) {
  const project = await Project.findById(projectId).populate('owner', 'firstName lastName email')
    .populate('members.user', 'firstName lastName email');
  if (!project) throw new AppError('Projet introuvable', 404);
  return project;
}

export async function createProject(req, res) {
  const project = await Project.create({ ...req.body, owner: req.user.id });
  await project.populate('owner', 'firstName lastName email');
  res.status(201).json({ success: true, project });
}

export async function listProjects(req, res) {
  const projects = await Project.find({
    $or: [{ owner: req.user.id }, { 'members.user': req.user.id }],
  })
    .sort({ updatedAt: -1 })
    .populate('owner', 'firstName lastName email')
    .populate('members.user', 'firstName lastName email');

  res.json({ success: true, projects });
}

export async function getProject(req, res) {
  const project = await findProject(req.params.projectId);
  requireProjectMember(project, req.user.id);
  res.json({ success: true, project });
}

export async function updateProject(req, res) {
  const project = await findProject(req.params.projectId);
  requireProjectAdmin(project, req.user.id);

  Object.assign(project, req.body);
  await project.save();
  res.json({ success: true, project });
}

export async function deleteProject(req, res) {
  const project = await findProject(req.params.projectId);
  requireProjectOwner(project, req.user.id);

  await deleteProjectCascade(project);
  res.json({ success: true, message: 'Projet supprimé' });
}

export async function getDashboard(req, res) {
  const projects = await Project.find({
    $or: [{ owner: req.user.id }, { 'members.user': req.user.id }],
  }).select('_id name');
  const projectIds = projects.map((project) => project._id);

  const [statusPerProject, overdue, workload, mostCommented, progress, projectFacet] = await Promise.all([
    Ticket.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: { project: '$project', status: '$status' }, count: { $sum: 1 } } },
      { $lookup: { from: 'projects', localField: '_id.project', foreignField: '_id', as: 'project' } },
      { $unwind: '$project' },
      { $project: { _id: 0, projectId: '$_id.project', projectName: '$project.name', status: '$_id.status', count: 1 } },
      { $sort: { projectName: 1, status: 1 } },
    ]),
    Ticket.aggregate([
      { $match: { status: { $nin: ['done', 'Terminé'] }, estimatedDate: { $lt: new Date() } } },
      { $match: { project: { $in: projectIds } } },
      { $lookup: { from: 'projects', localField: 'project', foreignField: '_id', as: 'projectData' } },
      { $unwind: '$projectData' },
      { $project: {
        _id: 0, ticketId: '$_id', title: 1, project: '$projectData.name',
        daysLate: { $ceil: { $divide: [{ $subtract: [new Date(), '$estimatedDate'] }, 86400000] } },
      } },
      { $sort: { daysLate: -1 } },
    ]),
    Ticket.aggregate([
      { $match: { status: { $nin: ['done', 'Terminé'] }, assignees: { $exists: true, $ne: [] }, project: { $in: projectIds } } },
      { $unwind: '$assignees' },
      { $group: { _id: '$assignees', count: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { _id: 0, userId: '$_id', firstName: '$user.firstName', lastName: '$user.lastName', count: 1 } },
      { $sort: { count: -1, lastName: 1 } },
    ]),
    Comment.aggregate([
      { $group: { _id: '$ticket', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 3 },
      { $lookup: { from: 'tickets', localField: '_id', foreignField: '_id', as: 'ticket' } },
      { $unwind: '$ticket' },
      { $match: { 'ticket.project': { $in: projectIds } } },
      { $lookup: { from: 'projects', localField: 'ticket.project', foreignField: '_id', as: 'project' } },
      { $unwind: '$project' },
      { $project: { _id: 0, ticketId: '$_id', title: '$ticket.title', project: '$project.name', count: 1 } },
    ]),
    Ticket.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: {
        _id: '$project',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $in: ['$status', ['done', 'Terminé']] }, 1, 0] } },
      } },
      { $lookup: { from: 'projects', localField: '_id', foreignField: '_id', as: 'project' } },
      { $unwind: '$project' },
      { $project: {
        _id: 0, projectId: '$_id', projectName: '$project.name',
        percentage: { $round: [{ $cond: [{ $eq: ['$total', 0] }, 0, { $multiply: [{ $divide: ['$done', '$total'] }, 100] }] }, 1] },
      } },
    ]),
    projectIds.length === 0
      ? [{ statuses: [], overdue: [], unassigned: 0 }]
      : Ticket.aggregate([
        { $match: { project: projectIds[0] } },
        { $facet: {
          statuses: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ],
          overdue: [
            { $match: { status: { $nin: ['done', 'Terminé'] }, estimatedDate: { $lt: new Date() } } },
            { $count: 'count' },
          ],
          unassigned: [
            { $match: { $or: [{ assignees: { $exists: false } }, { assignees: { $size: 0 } }] } },
            { $count: 'count' },
          ],
        } },
      ]),
  ]);

  res.json({
    success: true,
    dashboard: {
      statusPerProject,
      overdue,
      workload,
      mostCommented,
      progress,
      projectFacet,
    },
  });
}
