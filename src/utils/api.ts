let memoryToken: string | null = null;
let onUnauthorizedCallback: ((message: string) => void) | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function registerUnauthorizedHandler(cb: (message: string) => void): void {
  onUnauthorizedCallback = cb;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorMsg =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Request failed (${response.status})`;

    if ((response.status === 401 || response.status === 403) && memoryToken && onUnauthorizedCallback) {
      if (path !== '/api/auth/login' && path !== '/api/auth/change-password') {
        onUnauthorizedCallback(errorMsg);
      }
    }
    throw new ApiError(errorMsg, response.status);
  }

  return payload as T;
}
