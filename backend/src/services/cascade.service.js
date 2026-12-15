import Comment from '../models/Comment.js';
import Ticket from '../models/Ticket.js';

// MongoDB ne supprime pas automatiquement les documents référencés.
// On supprime d'abord les commentaires, puis les tickets et enfin le projet.
export async function deleteProjectCascade(project) {
  const tickets = await Ticket.find({ project: project._id }).select('_id');
  const ticketIds = tickets.map((ticket) => ticket._id);

  if (ticketIds.length > 0) {
    await Comment.deleteMany({ ticket: { $in: ticketIds } });
    await Ticket.deleteMany({ _id: { $in: ticketIds } });
  }

  await project.deleteOne();
}

export async function deleteTicketCascade(ticket) {
  await Comment.deleteMany({ ticket: ticket._id });
  await ticket.deleteOne();
}
