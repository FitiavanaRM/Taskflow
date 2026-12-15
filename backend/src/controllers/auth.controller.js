import bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

const PASSWORD_COST = 12;
const RESET_TOKEN_LIFETIME_MS = 60 * 60 * 1000;

function createAccessToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET est manquant dans le fichier .env');
  return jwt.sign({ sub: user.id }, secret, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
}

function userProfile(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    email: user.email,
  };
}

export async function register(req, res) {
  const { firstName, lastName, phone, email, password } = req.body;
  const existingUser = await User.exists({ email });
  if (existingUser) throw new AppError('Un compte utilise déjà cette adresse e-mail', 409);

  const hashedPassword = await bcrypt.hash(password, PASSWORD_COST);
  const user = await User.create({ firstName, lastName, phone, email, password: hashedPassword });
  res.status(201).json({ success: true, user: userProfile(user), token: createAccessToken(user) });
}

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  const passwordMatches = user && await bcrypt.compare(req.body.password, user.password);
  if (!passwordMatches) throw new AppError('Adresse e-mail ou mot de passe incorrect', 401);

  res.json({ success: true, user: userProfile(user), token: createAccessToken(user) });
}

export async function logout(req, res) {
  res.status(200).json({ success: true, message: 'Déconnexion effectuée. Supprimez le jeton côté client.' });
}

export async function getProfile(req, res) {
  res.json({ success: true, user: userProfile(req.user) });
}

export async function requestPasswordReset(req, res) {
  const genericResponse = {
    success: true,
    message: 'Si cette adresse correspond à un compte, des instructions seront envoyées.',
  };
  const user = await User.findOne({ email: req.body.email }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) return res.json(genericResponse);

  const token = randomBytes(32).toString('hex');
  user.resetPasswordToken = createHash('sha256').update(token).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_LIFETIME_MS);
  await user.save();

  // En développement, le lien est affiché pour permettre les essais sans service d'e-mail.
  if (process.env.NODE_ENV !== 'production') {
    console.info(`Lien de réinitialisation (valable 1 heure) : ${process.env.CLIENT_URL}/reset-password?token=${token}`);
  }
  res.json(genericResponse);
}

export async function resetPassword(req, res) {
  const hashedToken = createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +password');

  if (!user) throw new AppError('Lien de réinitialisation invalide ou expiré', 400);

  user.password = await bcrypt.hash(req.body.password, PASSWORD_COST);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Mot de passe modifié. Vous pouvez vous connecter.' });
}
