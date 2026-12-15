import mongoose from 'mongoose';
import Project from '../models/Project.js';
import AppError from '../utils/AppError.js';

export async function findTeamProject(projectId) {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError('Projet introuvable', 404);
  return project;
}

export function validateMemberId(memberId) {
  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError('Identifiant de membre invalide', 400);
  }
}
