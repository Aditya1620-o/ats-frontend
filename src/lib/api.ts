export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

const ACCESS_TOKEN_KEY = "ats_access_token";
const REFRESH_TOKEN_KEY = "ats_refresh_token";
const USER_EMAIL_KEY = "ats_user_email";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
}

export interface GuestSessionResponse {
  guest_session_id: string;
  expires_at: string;
}

export interface ClaimGuestSessionResponse {
  guest_session_id: string;
  claimed: boolean;
}

export interface ConsentResponse {
  consented: boolean;
  notice_version: string;
}

export interface WithdrawalResponse {
  deleted: boolean;
}

export interface ResumeUploadResponse {
  resume_id: string;
  version_id: string;
  version_no: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface ResumeVersionSummary {
  version_id: string;
  version_no: number;
  mime_type: string;
  size_bytes: number;
  extracted_text: string | null;
  sections: string | null;
  parse_warnings: string | null;
  created_at: string;
}

export interface ResumeSummary {
  id: string;
  title: string;
  created_at: string;
  versions: ResumeVersionSummary[];
}

export interface JobDescriptionResponse {
  job_description_id: string;
  title: string;
  raw_text: string;
  created_at: string;
  required_skill_ids: number[];
  preferred_skill_ids: number[];
}

export interface AnalysisItem {
  skill_id: number;
  skill_name: string;
  weight: number;
  status: "used" | "claimed" | "missing";
  found_in: string | null;
  points: number;
}

export interface AnalysisResponse {
  id: string;
  status: "queued" | "processing" | "done" | "failed";
  engine_version: string;
  score: number | null;
  error_code: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  items: AnalysisItem[];
}

export interface AnalysisSummary {
  id: string;
  status: AnalysisResponse["status"];
  score: number | null;
  error_code: string | null;
  engine_version: string;
  resume_id: string;
  resume_version_id: string;
  version_no: number;
  job_description_id: string;
  job_description_title: string;
  created_at: string;
  finished_at: string | null;
}

export interface ParsedVersionResponse {
  resume_id: string;
  version_id: string;
  version_no: number;
  text: string;
  sections: Record<string, string>;
  warnings: string[];
}

export interface ShareResponse {
  token: string;
  expires_at: string;
}

export interface PublicReport {
  token: string;
  expires_at: string;
  analysis: AnalysisResponse;
}

export function getStoredSession(): {
  accessToken: string | null;
  refreshToken: string | null;
  email: string | null;
} {
  if (typeof window === "undefined") {
    return { accessToken: null, refreshToken: null, email: null };
  }
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
    email: localStorage.getItem(USER_EMAIL_KEY),
  };
}

export function saveTokens(tokens: TokenResponse, email?: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  if (email) {
    localStorage.setItem(USER_EMAIL_KEY, email);
  }
  window.dispatchEvent(new Event("ats-auth-changed"));
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_EMAIL_KEY);
  window.dispatchEvent(new Event("ats-auth-changed"));
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json();
    if (body?.error?.code && body?.error?.message) {
      return new ApiError(res.status, body.error.code, body.error.message);
    }
  } catch {
    // ignore JSON parse failures
  }
  return new ApiError(res.status, "HTTP_" + res.status, res.statusText || "Request failed.");
}

async function tryRefresh(): Promise<boolean> {
  const { refreshToken } = getStoredSession();
  if (!refreshToken) return false;
  const res = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) {
    clearTokens();
    return false;
  }
  const data = (await res.json()) as TokenResponse;
  saveTokens(data);
  return true;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const { accessToken } = getStoredSession();
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (!(init.body instanceof FormData) && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && retryOn401 && accessToken && (await tryRefresh())) {
    return request<T>(path, init, false);
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const api = {
  async signup(email: string, password: string): Promise<TokenResponse> {
    const tokens = await request<TokenResponse>(
      "/v1/auth/signup",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false
    );
    saveTokens(tokens, email);
    return tokens;
  },

  async login(email: string, password: string): Promise<TokenResponse> {
    const tokens = await request<TokenResponse>(
      "/v1/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false
    );
    saveTokens(tokens, email);
    return tokens;
  },

  async loginWithGoogle(idToken: string): Promise<TokenResponse> {
    const tokens = await request<TokenResponse>(
      "/v1/auth/google",
      {
        method: "POST",
        body: JSON.stringify({ id_token: idToken }),
      },
      false
    );
    saveTokens(tokens, "Google account");
    return tokens;
  },

  async logout(): Promise<void> {
    const { refreshToken } = getStoredSession();
    try {
      if (refreshToken) {
        await request<void>(
          "/v1/auth/logout",
          {
            method: "POST",
            body: JSON.stringify({ refresh_token: refreshToken }),
          },
          false
        );
      }
    } finally {
      clearTokens();
    }
  },

  createGuestSession(captchaToken: string, ageConfirmed18: boolean): Promise<GuestSessionResponse> {
    return request<GuestSessionResponse>(
      "/v1/guest-sessions",
      {
        method: "POST",
        body: JSON.stringify({
          captcha_token: captchaToken,
          age_confirmed_18: ageConfirmed18,
        }),
      },
      false
    );
  },

  claimGuestSession(): Promise<ClaimGuestSessionResponse> {
    return request<ClaimGuestSessionResponse>("/v1/guest-sessions/claim", {
      method: "POST",
    });
  },

  getConsent(): Promise<ConsentResponse> {
    return request<ConsentResponse>("/v1/consent");
  },

  giveConsent(): Promise<ConsentResponse> {
    return request<ConsentResponse>("/v1/consent", {
      method: "POST",
      body: JSON.stringify({ age_confirmed_18: true }),
    });
  },

  withdrawConsent(): Promise<WithdrawalResponse> {
    return request<WithdrawalResponse>("/v1/consent", {
      method: "DELETE",
    });
  },

  listResumes(): Promise<ResumeSummary[]> {
    return request<ResumeSummary[]>("/v1/resumes");
  },

  uploadResume(file: File, resumeId?: string): Promise<ResumeUploadResponse> {
    const form = new FormData();
    form.append("file", file);
    const path = resumeId ? `/v1/resumes/${resumeId}/versions` : "/v1/resumes";
    return request<ResumeUploadResponse>(path, {
      method: "POST",
      body: form,
    });
  },

  deleteResume(resumeId: string): Promise<void> {
    return request<void>(`/v1/resumes/${resumeId}`, { method: "DELETE" });
  },

  listJobDescriptions(): Promise<JobDescriptionResponse[]> {
    return request<JobDescriptionResponse[]>("/v1/job-descriptions");
  },

  createJobDescription(title: string, rawText: string): Promise<JobDescriptionResponse> {
    return request<JobDescriptionResponse>("/v1/job-descriptions", {
      method: "POST",
      body: JSON.stringify({ title, raw_text: rawText }),
    });
  },

  deleteJobDescription(id: string): Promise<void> {
    return request<void>(`/v1/job-descriptions/${id}`, { method: "DELETE" });
  },

  createAnalysis(resumeVersionId: string, jobDescriptionId: string): Promise<AnalysisResponse> {
    return request<AnalysisResponse>("/v1/analyses", {
      method: "POST",
      body: JSON.stringify({
        resume_version_id: resumeVersionId,
        job_description_id: jobDescriptionId,
      }),
    });
  },

  getAnalysis(id: string): Promise<AnalysisResponse> {
    return request<AnalysisResponse>(`/v1/analyses/${id}`);
  },

  listAnalyses(resumeId?: string): Promise<AnalysisSummary[]> {
    const query = resumeId ? `?resume_id=${encodeURIComponent(resumeId)}` : "";
    return request<AnalysisSummary[]>(`/v1/analyses${query}`);
  },

  getParsedVersion(resumeId: string, versionId: string): Promise<ParsedVersionResponse> {
    return request<ParsedVersionResponse>(`/v1/resumes/${resumeId}/versions/${versionId}/parsed`);
  },

  shareAnalysis(id: string): Promise<ShareResponse> {
    return request<ShareResponse>(`/v1/analyses/${id}/share`, { method: "POST" });
  },

  revokeSharedReport(token: string): Promise<void> {
    return request<void>(`/v1/shared-reports/${encodeURIComponent(token)}`, { method: "DELETE" });
  },

  async getSharedReport(token: string): Promise<PublicReport> {
    // Public endpoint: sent without credentials so a stale sign-in can never block the report.
    const res = await fetch(`${API_BASE_URL}/v1/shared-reports/${encodeURIComponent(token)}`);
    if (!res.ok) {
      throw await parseError(res);
    }
    return (await res.json()) as PublicReport;
  },

  async deleteAccount(): Promise<void> {
    await request<void>("/v1/me", { method: "DELETE" });
    clearTokens();
  },
};
