import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization');
  const [scheme, token] = authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentification requise', 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) return next(new Error('JWT_SECRET est manquant dans le fichier .env'));

  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    return next(new AppError('Jeton invalide ou expiré', 401));
  }

  const user = await User.findById(payload.sub);
  if (!user) return next(new AppError('Compte introuvable', 401));

  req.user = user;
  next();
}
