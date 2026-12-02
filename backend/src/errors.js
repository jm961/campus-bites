export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validate(schema, value) {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const details = result.error.issues.map(({ path, message }) => ({
    path: path.map(String).join('.'),
    message,
  }));
  throw new HttpError(400, 'VALIDATION_ERROR', 'Check the request fields and try again.', details);
}

const bodyErrors = {
  'entity.parse.failed': new HttpError(400, 'INVALID_JSON', 'The request body must contain valid JSON.'),
  'entity.too.large': new HttpError(413, 'BODY_TOO_LARGE', 'The request body is too large.'),
  'charset.unsupported': new HttpError(415, 'UNSUPPORTED_BODY', 'Use UTF-8 JSON for the request body.'),
  'encoding.unsupported': new HttpError(415, 'UNSUPPORTED_BODY', 'The request body encoding is not supported.'),
};

export function handleError(error, _request, response, next) {
  if (response.headersSent) return next(error);

  let failure = error instanceof HttpError ? error : bodyErrors[error?.type];
  if (!failure) {
    console.error('Unhandled API error', { name: error?.name, code: error?.cause?.code ?? error?.code });
    failure = new HttpError(500, 'INTERNAL_ERROR', 'Something went wrong. Try again.');
  }

  const { status, code, message, details } = failure;
  const payload = { code, message };
  if (details !== undefined) payload.details = details;
  return response.set('Cache-Control', 'no-store').status(status).json({ error: payload });
}
