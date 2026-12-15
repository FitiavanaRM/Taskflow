import mongoose from 'mongoose';
import { TICKET_STATUSES } from '../constants/ticketStatus.js';

const ticketSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: '', maxlength: 5000 },
    status: { type: String, enum: TICKET_STATUSES, default: 'todo' },
    estimatedDate: { type: Date },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
);

ticketSchema.index({ project: 1, status: 1, createdAt: -1 });

export default mongoose.model('Ticket', ticketSchema);
