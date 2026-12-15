import AppError from '../utils/AppError.js';

// 404 : aucune route ne correspond
export function notFound(req, res, next) {
  next(new AppError(`Route introuvable : ${req.method} ${req.path}`, 404));
}

// Gestionnaire d'erreurs centralisé
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let statusCode = err.isOperational ? err.statusCode : 500;
  let message = err.isOperational ? err.message : 'Erreur interne du serveur';
  let details;

  // Les erreurs du parseur JSON ne sont pas des erreurs internes.
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Le corps de la requête contient un JSON invalide';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Le corps de la requête est trop volumineux';
  }

  // Erreur de validation Mongoose
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Données invalides';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Doublon sur un index unique
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'unique';
    message = `Cette valeur existe déjà pour le champ : ${field}`;
  }

  // ObjectId invalide dans l'URL
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Identifiant invalide';
  }

  if (statusCode >= 500) console.error(err);
  const safeDetails = details || (err.isOperational ? err.details : undefined);

  res.status(statusCode || 500).json({
    success: false,
    message,
    ...(safeDetails && { details: safeDetails }),
  });
}
