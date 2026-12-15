import AppError from '../utils/AppError.js';

// 404 : aucune route ne correspond
export function notFound(req, res, next) {
  next(new AppError(`Route introuvable : ${req.method} ${req.originalUrl}`, 404));
}

// Gestionnaire d'erreurs centralisé
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Erreur interne du serveur';
  let details;

  // Erreur de validation Mongoose
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Données invalides';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Doublon sur un index unique
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0];
    message = `Cette valeur existe déjà pour le champ : ${field}`;
  }

  // ObjectId invalide dans l'URL
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Identifiant invalide : ${err.value}`;
  }

  if (statusCode === 500) console.error(err);
  const publicMessage = statusCode === 500 && !err.isOperational
    ? 'Erreur interne du serveur'
    : message;

  res.status(statusCode).json({
    success: false,
    message: publicMessage,
    ...(details && { details }),
    ...(err.details && { details: err.details }),
  });
}
