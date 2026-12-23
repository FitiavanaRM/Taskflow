import Ticket from '../models/Ticket.js';
import Project from '../models/Project.js';
import { requireProjectMember } from '../services/projectAccess.service.js';
import { deleteTicketCascade } from '../services/cascade.service.js';
import {
  ensureAssigneesBelongToProject,
  findProjectForTicket,
  findTicketForProject,
} from '../services/ticketAccess.service.js';
import AppError from '../utils/AppError.js';

export async function createTicket(req, res) {
  const project = await findProjectForTicket(req.params.projectId);
  requireProjectMember(project, req.user.id);
  if (project.status === 'archived') {
    throw new AppError('Impossible de créer un ticket dans un projet archivé', 409);
  }

  if (req.body.estimatedDate) {
    const estimatedDate = new Date(req.body.estimatedDate);
    if (estimatedDate < new Date()) {
      throw new AppError('La date d’estimation ne peut pas être antérieure à la date de création', 400);
    }
  }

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

export async function updateTicket(req, res) {
  const project = await findProjectForTicket(req.params.projectId);
  requireProjectMember(project, req.user.id);

  const ticket = await findTicketForProject(req.params.ticketId, project.id);

  if (req.body.estimatedDate) {
    const estimatedDate = new Date(req.body.estimatedDate);
    if (estimatedDate < ticket.createdAt) {
      throw new AppError('La date d’estimation ne peut pas être antérieure à la date de création', 400);
    }
  }

  if (req.body.assignees) {
    ensureAssigneesBelongToProject(project, req.body.assignees);
  }

  Object.assign(ticket, req.body);
  await ticket.save();
  await ticket.populate('creator', 'firstName lastName email');
  await ticket.populate('assignees', 'firstName lastName email');
  res.json({ success: true, ticket });
}

export async function deleteTicket(req, res) {
  const project = await findProjectForTicket(req.params.projectId);
  requireProjectMember(project, req.user.id);

  const ticket = await findTicketForProject(req.params.ticketId, project.id);
  const isCreator = String(ticket.creator) === String(req.user.id);
  if (!isCreator) {
    throw new AppError('Seul le créateur du ticket peut le supprimer', 403);
  }

  await deleteTicketCascade(ticket);
  res.json({ success: true, message: 'Ticket supprimé' });
}

export async function searchTickets(req, res) {
  const term = String(req.query.q || '').trim();
  if (!term) {
    return res.json({ success: true, tickets: [] });
  }

  const accessibleProjects = await Project.find({
    $or: [{ owner: req.user.id }, { 'members.user': req.user.id }],
  }).select('_id');
  const projectIds = accessibleProjects.map((project) => project._id);

  const tickets = await Ticket.find({
    project: { $in: projectIds },
    $text: { $search: term },
  })
    .sort({ score: { $meta: 'textScore' }, updatedAt: -1 })
    .populate('project', 'name')
    .populate('creator', 'firstName lastName email')
    .populate('assignees', 'firstName lastName email');

  res.json({ success: true, tickets });
}

export async function listMyTickets(req, res) {
  const accessibleProjects = await Project.find({
    $or: [{ owner: req.user.id }, { 'members.user': req.user.id }],
  }).select('_id');
  const projectIds = accessibleProjects.map((project) => project._id);

  const tickets = await Ticket.find({
    project: { $in: projectIds },
    assignees: req.user.id,
    status: { $nin: ['done', 'Terminé'] },
  })
    .sort({ estimatedDate: 1, createdAt: -1 })
    .populate('project', 'name')
    .populate('creator', 'firstName lastName email')
    .populate('assignees', 'firstName lastName email');

  res.json({ success: true, tickets });
}
