const localApi = 'http://localhost:3001';
const configuredApi = import.meta.env.MODE === 'test' ? localApi : import.meta.env.VITE_API_URL;
const apiBase = (configuredApi || localApi).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      method,
      credentials: 'include',
      signal,
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'Campus Bites could not reach the server. Please try again.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(response.status, data?.error?.code ?? 'REQUEST_FAILED',
      data?.error?.message ?? 'The server could not complete this request. Please try again.', data?.error?.details);
  }
  return data;
}
