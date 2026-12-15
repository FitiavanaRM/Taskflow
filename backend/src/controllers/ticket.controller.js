import Ticket from '../models/Ticket.js';
import { isProjectAdmin, requireProjectMember } from '../services/projectAccess.service.js';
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
  if (!isCreator && !isProjectAdmin(project, req.user.id)) {
    throw new AppError('Seul le créateur ou un administrateur peut supprimer ce ticket', 403);
  }

  await deleteTicketCascade(ticket);
  res.json({ success: true, message: 'Ticket supprimé' });
}
