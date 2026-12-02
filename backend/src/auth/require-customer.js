import { HttpError } from '../errors.js';

export function requireCustomer(request, _response, next) {
  if (!request.user) throw new HttpError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
  if (request.user.role !== 'customer') throw new HttpError(403, 'FORBIDDEN', 'A customer account is required.');
  next();
}
