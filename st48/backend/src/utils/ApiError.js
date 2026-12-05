export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
  static badRequest(m, d)   { return new ApiError(400, m, d); }
  static unauthorized(m)    { return new ApiError(401, m || 'Unauthorized'); }
  static forbidden(m)       { return new ApiError(403, m || 'Forbidden'); }
  static notFound(m)        { return new ApiError(404, m || 'Not found'); }
  static server(m)          { return new ApiError(500, m || 'Internal error'); }
}
