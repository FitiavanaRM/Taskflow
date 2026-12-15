import AppError from '../utils/AppError.js';

function getId(value) {
  return String(value?._id ?? value);
}

export function isProjectOwner(project, userId) {
  return getId(project.owner) === getId(userId);
}

export function findProjectMember(project, userId) {
  return project.members.find((member) => getId(member.user) === getId(userId));
}

export function isProjectAdmin(project, userId) {
  return isProjectOwner(project, userId) || findProjectMember(project, userId)?.role === 'admin';
}

export function requireProjectMember(project, userId) {
  if (!isProjectOwner(project, userId) && !findProjectMember(project, userId)) {
    throw new AppError('Accès interdit à ce projet', 403);
  }
}

export function requireProjectAdmin(project, userId) {
  if (!isProjectAdmin(project, userId)) {
    throw new AppError('Seuls le propriétaire et les administrateurs peuvent effectuer cette action', 403);
  }
}

export function requireProjectOwner(project, userId) {
  if (!isProjectOwner(project, userId)) {
    throw new AppError('Seul le propriétaire peut effectuer cette action', 403);
  }
}
