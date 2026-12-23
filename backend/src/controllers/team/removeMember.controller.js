import { isProjectOwner, requireProjectAdmin } from '../../services/projectAccess.service.js';
import Ticket from '../../models/Ticket.js';
import { findTeamProject, validateMemberId } from '../../services/teamProject.service.js';
import AppError from '../../utils/AppError.js';

export async function removeProjectMember(req, res) {
  const project = await findTeamProject(req.params.projectId);
  requireProjectAdmin(project, req.user.id);
  validateMemberId(req.params.userId);

  const memberIndex = project.members.findIndex(
    (member) => String(member.user) === req.params.userId,
  );
  if (memberIndex === -1) throw new AppError('Membre introuvable dans ce projet', 404);

  const member = project.members[memberIndex];
  if (member.role === 'admin' && !isProjectOwner(project, req.user.id)) {
    throw new AppError('Un administrateur ne peut pas retirer un autre administrateur', 403);
  }

  project.members.splice(memberIndex, 1);
  await project.save();
  await Ticket.updateMany(
    { project: project._id },
    { $pull: { assignees: req.params.userId } },
  );
  res.json({ success: true, message: 'Membre retiré du projet' });
}
