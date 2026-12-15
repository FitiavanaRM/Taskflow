import AppError from '../utils/AppError.js';

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map(({ path, message }) => ({
        field: path.join('.'),
        message,
      }));
      return next(Object.assign(new AppError('Données invalides', 400), { details }));
    }
    req.body = result.data;
    next();
  };
}
