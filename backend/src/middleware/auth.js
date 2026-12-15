import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return next(new AppError('Authentification requise', 401));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) return next(new Error('JWT_SECRET est manquant dans le fichier .env'));

  let payload;
  try {
    payload = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
  } catch {
    return next(new AppError('Jeton invalide ou expiré', 401));
  }

  if (payload === null || typeof payload !== 'object' || !mongoose.isValidObjectId(payload.sub)) {
    return next(new AppError('Jeton invalide ou expiré', 401));
  }

  const user = await User.findById(payload.sub);
  if (!user) return next(new AppError('Compte introuvable', 401));

  req.user = user;
  next();
}
