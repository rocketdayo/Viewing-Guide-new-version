export interface StudentConfig {
  enabled: boolean;
  clientId: string | null;
  domains: string[];
}

export interface StudentSession {
  authenticated: boolean;
  email?: string;
  sheetUrl?: string;
}

export interface StudentLoginResult {
  success: boolean;
  email?: string;
  sheetUrl?: string;
  error?: string;
}

const DISABLED_CONFIG: StudentConfig = {
  enabled: false,
  clientId: null,
  domains: ['stu.seikyo.ed.jp'],
};

export async function fetchStudentConfig(): Promise<StudentConfig> {
  try {
    const response = await fetch('/api/student/config', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) return DISABLED_CONFIG;
    const data = (await response.json()) as Partial<StudentConfig>;
    return {
      enabled: Boolean(data.enabled && data.clientId),
      clientId: typeof data.clientId === 'string' ? data.clientId : null,
      domains: Array.isArray(data.domains) && data.domains.length > 0 ? data.domains : DISABLED_CONFIG.domains,
    };
  } catch {
    return DISABLED_CONFIG;
  }
}

export async function fetchStudentSession(): Promise<StudentSession> {
  try {
    const response = await fetch('/api/student/session', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) return { authenticated: false };
    const data = (await response.json()) as StudentSession;
    return {
      authenticated: Boolean(data.authenticated),
      email: data.email,
      sheetUrl: data.sheetUrl,
    };
  } catch {
    return { authenticated: false };
  }
}

export async function loginStudent(credential: string): Promise<StudentLoginResult> {
  try {
    const response = await fetch('/api/student/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    const data = (await response.json().catch(() => ({}))) as StudentLoginResult;
    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'Login failed' };
    }
    return data;
  } catch {
    return { success: false, error: 'Network error' };
  }
}

export async function logoutStudent(): Promise<void> {
  try {
    await fetch('/api/student/logout', {
      method: 'POST',
      credentials: 'same-origin',
    });
  } catch {
    return;
  }
}
