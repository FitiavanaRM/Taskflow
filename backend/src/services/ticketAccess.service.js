import Project from '../models/Project.js';
import Ticket from '../models/Ticket.js';
import AppError from '../utils/AppError.js';

export async function findProjectForTicket(projectId) {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Projet introuvable', 404);
  return project;
}

export async function findTicketForProject(ticketId, projectId) {
  const ticket = await Ticket.findOne({ _id: ticketId, project: projectId });
  if (!ticket) throw new AppError('Ticket introuvable dans ce projet', 404);
  return ticket;
}

export function ensureAssigneesBelongToProject(project, assigneeIds) {
  const projectUserIds = new Set([
    String(project.owner),
    ...project.members.map((member) => String(member.user)),
  ]);

  const hasNonMember = assigneeIds.some((userId) => !projectUserIds.has(String(userId)));
  if (hasNonMember) {
    throw new AppError('Tous les utilisateurs affectés doivent être membres du projet', 400);
  }
}
