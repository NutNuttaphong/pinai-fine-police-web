const TOKEN_KEY = 'pinai_fine_access_token';
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

let inFlightRefresh: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function notifyUnauthorizedIfSessionEndpoint(path: string): void {
  if (
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/logout') &&
    !path.startsWith('/citizen/')
  ) {
    unauthorizedHandler?.();
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }
  inFlightRefresh = (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        setStoredToken(null);
        return null;
      }
      const data = (await response.json()) as { accessToken?: string };
      if (data.accessToken) {
        setStoredToken(data.accessToken);
        return data.accessToken;
      }
      setStoredToken(null);
      return null;
    } catch {
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();
  return inFlightRefresh;
}

function shouldAttemptRefresh(path: string): boolean {
  return (
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/refresh') &&
    !path.startsWith('/auth/logout')
  );
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  isRetry = false,
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!headers.has('Content-Type') && options.body && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (response.status === 401 && !isRetry && shouldAttemptRefresh(path)) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiFetch<T>(path, options, true);
    }
  }

  if (!response.ok) {
    let message = 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบ';
    try {
      const errData = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(errData.message)) {
        message = errData.message.join(', ');
      } else if (errData.message) {
        message = errData.message;
      }
    } catch {
      // ignore non-json error body
    }

    if (response.status === 401) {
      setStoredToken(null);
      notifyUnauthorizedIfSessionEndpoint(path);
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export async function apiFetchBlob(
  path: string,
  isRetry = false,
): Promise<Blob> {
  const token = getStoredToken();
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers,
  });
  if (response.status === 401 && !isRetry && shouldAttemptRefresh(path)) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiFetchBlob(path, true);
    }
  }
  if (!response.ok) {
    if (response.status === 401) {
      setStoredToken(null);
      notifyUnauthorizedIfSessionEndpoint(path);
    }
    throw new ApiError(response.status, 'ไม่สามารถโหลดไฟล์รูปภาพได้');
  }
  return response.blob();
}

export async function downloadAuthenticatedFile(
  path: string,
  filename: string,
): Promise<void> {
  const blob = await apiFetchBlob(path);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
