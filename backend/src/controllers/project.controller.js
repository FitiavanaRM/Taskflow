import Project from '../models/Project.js';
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
