const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

export function isUuid(value) {
  return typeof value === 'string' && value.length === 36 && uuidPattern.test(value);
}
