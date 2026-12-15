import Project from '../models/Project.js';
import Ticket from '../models/Ticket.js';
import { requireProjectMember } from '../services/projectAccess.service.js';
import AppError from '../utils/AppError.js';

async function findProjectForTicket(projectId) {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Projet introuvable', 404);
  return project;
}

export async function createTicket(req, res) {
  const project = await findProjectForTicket(req.params.projectId);
  requireProjectMember(project, req.user.id);

  const ticket = await Ticket.create({
    ...req.body,
    project: project.id,
    creator: req.user.id,
  });
  await ticket.populate('creator', 'firstName lastName email');

  res.status(201).json({ success: true, ticket });
}

export async function listProjectTickets(req, res) {
  const project = await findProjectForTicket(req.params.projectId);
  requireProjectMember(project, req.user.id);

  const tickets = await Ticket.find({ project: project.id })
    .sort({ createdAt: -1 })
    .populate('creator', 'firstName lastName email')
    .populate('assignees', 'firstName lastName email');

  res.json({ success: true, tickets });
}
