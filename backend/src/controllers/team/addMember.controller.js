import User from '../../models/User.js';
import { findProjectMember, isProjectOwner, requireProjectAdmin } from '../../services/projectAccess.service.js';
import { findTeamProject } from '../../services/teamProject.service.js';
import AppError from '../../utils/AppError.js';

export async function addProjectMember(req, res) {
  const project = await findTeamProject(req.params.projectId);
  requireProjectAdmin(project, req.user.id);

  const { email, role } = req.body;
  if (role === 'admin' && !isProjectOwner(project, req.user.id)) {
    throw new AppError('Seul le propriétaire peut nommer un administrateur', 403);
  }

  const user = await User.findOne({ email });
  if (!user) throw new AppError('Aucun compte ne correspond à cette adresse e-mail', 404);
  if (isProjectOwner(project, user.id)) {
    throw new AppError('Le propriétaire dispose déjà de tous les accès', 409);
  }
  if (findProjectMember(project, user.id)) {
    throw new AppError('Cet utilisateur est déjà membre du projet', 409);
  }

  project.members.push({ user: user.id, role });
  await project.save();
  await project.populate('members.user', 'firstName lastName email');
  res.status(201).json({ success: true, project });
}
