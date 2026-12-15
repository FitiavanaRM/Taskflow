import Project from '../models/Project.js';
import { deleteProjectCascade } from '../services/cascade.service.js';
import AppError from '../utils/AppError.js';

function isProjectOwner(project, userId) {
  return project.owner.equals(userId);
}

function isProjectMember(project, userId) {
  return project.members.some((member) => member.user.equals(userId));
}

async function findProject(projectId) {
  const project = await Project.findById(projectId).populate('owner', 'firstName lastName email')
    .populate('members.user', 'firstName lastName email');
  if (!project) throw new AppError('Projet introuvable', 404);
  return project;
}

function requireMembership(project, userId) {
  if (!isProjectOwner(project, userId) && !isProjectMember(project, userId)) {
    throw new AppError('Accès interdit à ce projet', 403);
  }
}

function requireOwner(project, userId) {
  if (!isProjectOwner(project, userId)) {
    throw new AppError('Seul le propriétaire peut modifier ce projet', 403);
  }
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
  requireMembership(project, req.user.id);
  res.json({ success: true, project });
}

export async function updateProject(req, res) {
  const project = await findProject(req.params.projectId);
  requireOwner(project, req.user.id);

  Object.assign(project, req.body);
  await project.save();
  res.json({ success: true, project });
}

export async function deleteProject(req, res) {
  const project = await findProject(req.params.projectId);
  requireOwner(project, req.user.id);

  await deleteProjectCascade(project);
  res.json({ success: true, message: 'Projet supprimé' });
}
