import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(ApiError.notFound('Route ' + req.method + ' ' + req.path + ' not found'));
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const body = { error: err.message || 'Internal error' };
  if (err.details) body.details = err.details;
  if (process.env.NODE_ENV === 'development') body.stack = err.stack;
  res.status(status).json(body);
}
