import Comment from '../models/Comment.js';
import { requireProjectMember } from '../services/projectAccess.service.js';
import {
  findProjectForTicket,
  findTicketForProject,
} from '../services/ticketAccess.service.js';
import AppError from '../utils/AppError.js';

async function findAuthorizedTicket(req) {
  const project = await findProjectForTicket(req.params.projectId);
  requireProjectMember(project, req.user.id);
  return findTicketForProject(req.params.ticketId, project.id);
}

async function findComment(commentId, ticketId) {
  const comment = await Comment.findOne({ _id: commentId, ticket: ticketId });
  if (!comment) throw new AppError('Commentaire introuvable pour ce ticket', 404);
  return comment;
}

function requireAuthor(comment, userId) {
  if (String(comment.author) !== String(userId)) {
    throw new AppError('Seul l’auteur peut modifier ou supprimer ce commentaire', 403);
  }
}

export async function listTicketComments(req, res) {
  const ticket = await findAuthorizedTicket(req);
  const comments = await Comment.find({ ticket: ticket.id })
    .sort({ createdAt: 1 })
    .populate('author', 'firstName lastName email');

  res.json({ success: true, comments });
}

export async function createComment(req, res) {
  const ticket = await findAuthorizedTicket(req);
  const comment = await Comment.create({
    ticket: ticket.id,
    author: req.user.id,
    content: req.body.content,
  });
  await comment.populate('author', 'firstName lastName email');

  res.status(201).json({ success: true, comment });
}

export async function updateComment(req, res) {
  const ticket = await findAuthorizedTicket(req);
  const comment = await findComment(req.params.commentId, ticket.id);
  requireAuthor(comment, req.user.id);

  comment.content = req.body.content;
  await comment.save();
  await comment.populate('author', 'firstName lastName email');
  res.json({ success: true, comment });
}

export async function deleteComment(req, res) {
  const ticket = await findAuthorizedTicket(req);
  const comment = await findComment(req.params.commentId, ticket.id);
  requireAuthor(comment, req.user.id);

  await comment.deleteOne();
  res.json({ success: true, message: 'Commentaire supprimé' });
}
