import { findProjectMember, requireProjectOwner } from '../../services/projectAccess.service.js';
import { findTeamProject, validateMemberId } from '../../services/teamProject.service.js';
import AppError from '../../utils/AppError.js';

export async function updateProjectMemberRole(req, res) {
  const project = await findTeamProject(req.params.projectId);
  requireProjectOwner(project, req.user.id);
  validateMemberId(req.params.userId);

  const member = findProjectMember(project, req.params.userId);
  if (!member) throw new AppError('Membre introuvable dans ce projet', 404);

  member.role = req.body.role;
  await project.save();
  await project.populate('members.user', 'firstName lastName email');
  res.json({ success: true, project });
}
