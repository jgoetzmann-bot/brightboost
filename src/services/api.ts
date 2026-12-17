import { parseSpecialtyStatus, SPECIALTY_UPDATED } from "@/lib/specialty";
import {
  BIOTRAIL_ACTIVITY_ID,
  QUBIT_COVE_ACTIVITY_ID,
  SPARBOTS_ACTIVITY_ID,
} from "@shared/progression/advanced";
import type {
  FieldReport,
  Condition,
  Band,
} from "@shared/progression/reedlight";
import { STEM_SET_3_IDS } from "@shared/progression/stemSetIds";
// src/services/api.ts
import { useCallback, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "@/components/ui/use-toast.ts";
import { t } from "i18next";

export const join = (base: string, path: string): string =>
  `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

/** Error subclass that carries the HTTP status code so callers can check it. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Extract a readable string from backend error payloads.
 *  Handles Zod's `{ error: [{ message: "..." }, ...] }` and plain `{ error: "string" }`. */
const extractErrorMessage = (data: any): string => {
  const err = data?.error;
  if (typeof err === "string") return err;
  if (Array.isArray(err)) {
    return err.map((e: any) => e.message || String(e)).join(". ");
  }
  if (typeof data?.message === "string") return data.message;
  return "";
};

/** Shared status handling for authenticated hooks and direct course requests. */
const readApiJson = async (response: Response) => {
  if (!response.ok) {
    if (response.status === 401)
      throw new ApiError(t("api.sessionExpired"), 401);
    if (response.status === 403)
      throw new ApiError(t("api.dashboardUnavailable"), 403);
    // Parse error body safely — backend may return HTML for unknown routes
    const text = await response.text();
    let errorMsg = t("api.apiRequestFailed");
    try {
      const errorData = JSON.parse(text);
      errorMsg = extractErrorMessage(errorData) || errorMsg;
    } catch {
      // non-JSON response (e.g. HTML 404) — use status text
      errorMsg = `${t("api.apiRequestFailed")}: ${response.status} ${response.statusText}`;
    }
    throw new ApiError(errorMsg, response.status);
  }

  return await response.json();
};

export type CourseBandResult = { id: string; gradeBand: "k2" | "g3_5" };

const resolveApiBase = (): string => {
  const { VITE_API_BASE, VITE_AWS_API_URL, VITE_API_URL } = import.meta.env;

  if (VITE_API_BASE) {
    let base = VITE_API_BASE.trim();
    if (base.endsWith("/")) base = base.slice(0, -1);
    if (!base.startsWith("http") && !base.startsWith("/")) base = `/${base}`;
    return base;
  }

  if (VITE_AWS_API_URL) {
    let base = VITE_AWS_API_URL.trim();
    if (base.endsWith("/")) base = base.slice(0, -1);
    return `${base}/api`;
  }

  if (VITE_API_URL) {
    let base = VITE_API_URL.trim();
    if (base.endsWith("/")) base = base.slice(0, -1);
    if (!base.startsWith("http") && !base.startsWith("/")) base = `/${base}`;
    return base;
  }

  // Production fallback: env vars may not be baked in during Docker build on Railway
  if (
    typeof window !== "undefined" &&
    window.location.hostname.includes("fe-production")
  ) {
    return "https://brightboost-production.up.railway.app/api";
  }

  return "/api";
};

export const API_BASE = resolveApiBase();

const API_CALL_DELAY = 334;
let lastApiCall = 0;

const rateLimitedFetch = async (url: string, options: RequestInit) => {
  const now = Date.now();
  const timeSinceLastCall = now - lastApiCall;
  if (timeSinceLastCall < API_CALL_DELAY) {
    await new Promise((resolve) =>
      setTimeout(resolve, API_CALL_DELAY - timeSinceLastCall),
    );
  }
  lastApiCall = Date.now();
  return fetch(url, options);
};

// Non-authenticated API calls
export const loginUser = async (
  email: string,
  password: string,
  retries = 2,
): Promise<any> => {
  try {
    const response = await fetch(join(API_BASE, "/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = t("api.loginFailed");
      if (response.status === 401)
        errorMessage = t("api.invalidEmailOrPassword");
      else if (response.status === 409)
        errorMessage = t("api.emailAlreadyInUse");
      else if (response.status >= 500)
        errorMessage = t("api.serviceUnavailable");
      else {
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = extractErrorMessage(errorData) || errorMessage;
        } catch {
          errorMessage = `${t("api.loginFailed")}: ${response.status} ${response.statusText}`;
        }
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    if (
      retries > 0 &&
      error instanceof TypeError &&
      error.message === "Failed to fetch"
    ) {
      toast({
        title: t("api.retrying"),
        description: `${t("api.retryingLoginRequest")} (${retries} ${t("api.retriesLeft")})`,
        variant: "default",
      });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return loginUser(email, password, retries - 1);
    }
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      toast({
        title: t("api.loginFailed"),
        description: t("api.checkInternetConnection"),
        variant: "destructive",
      });
    }
    throw error;
  }
};

export const signupUser = async (
  name: string,
  email: string,
  password: string,
  role: string,
  retries = 2,
): Promise<any> => {
  try {
    const response = await fetch(join(API_BASE, "/signup"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = t("api.signupFailed");
      if (response.status === 401)
        errorMessage = t("api.invalidEmailOrPassword");
      else if (response.status === 409)
        errorMessage = t("api.emailAlreadyInUse");
      else if (response.status >= 500)
        errorMessage = t("api.serviceUnavailable");
      else {
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = extractErrorMessage(errorData) || errorMessage;
        } catch {
          errorMessage = `${t("api.signupFailed")}: ${response.status} ${response.statusText}`;
        }
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    if (
      retries > 0 &&
      error instanceof TypeError &&
      error.message === "Failed to fetch"
    ) {
      toast({
        title: t("api.retrying"),
        description: `${t("api.retryingLoginRequest")} (${retries} ${t("api.retriesLeft")})`,
        variant: "default",
      });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return signupUser(name, email, password, role, retries - 1);
    }
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      toast({
        title: t("api.signupFailed"),
        description: t("api.checkInternetConnection"),
        variant: "destructive",
      });
    }
    throw error;
  }
};

export const signupTeacher = async (
  name: string,
  email: string,
  password: string,
  school?: string,
  subject?: string,
  retries = 2,
): Promise<any> => {
  try {
    const response = await fetch(join(API_BASE, "/signup/teacher"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, school, subject }),
    });

    if (!response.ok) {
      let errorMessage = t("api.teacherSignupFailed");
      if (response.status === 401)
        errorMessage = t("api.invalidEmailOrPassword");
      else if (response.status === 409)
        errorMessage = t("api.emailAlreadyInUse");
      else if (response.status >= 500)
        errorMessage = t("api.serviceUnavailable");
      else if (response.status === 429)
        errorMessage = t("teacherSignup.errors.tooMany");
      else if (response.status === 400) {
        const detail = await response.json().catch(() => null);
        const field = Array.isArray(detail?.error)
          ? detail.error[0]?.path?.[0]
          : undefined;
        if (field === "password")
          errorMessage = t("teacherSignup.errors.passwordPolicy");
        if (field === "email")
          errorMessage = t("teacherSignup.errors.emailInvalid");
        if (field === "name")
          errorMessage = t("teacherSignup.errors.nameInvalid");
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    if (
      retries > 0 &&
      error instanceof TypeError &&
      error.message === "Failed to fetch"
    ) {
      toast({
        title: t("api.retrying"),
        description: `${t("api.retryingLoginRequest")} (${retries} ${t("api.retriesLeft")})`,
        variant: "default",
      });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return signupTeacher(name, email, password, school, subject, retries - 1);
    }
    if (error instanceof TypeError && error.message === "Failed to fetch") {
      toast({
        title: t("api.signupFailed"),
        description: t("api.checkInternetConnection"),
        variant: "destructive",
      });
      throw new Error(t("api.checkInternetConnection"));
    }
    throw error;
  }
};

// Hook for authenticated API calls
export const useApi = () => {
  const { token } = useAuth();

  const authFetch = useCallback(
    async (endpoint: string, options: RequestInit = {}, retries = 2) => {
      // Use logic similar to getHeaders() for MVP dev shim
      const headers: any = {
        "Content-Type": "application/json",
        ...options.headers,
      };

      if (token === "mock-token-for-mvp") {
        headers["Authorization"] = `Bearer ${token}`;
      } else if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      try {
        const response = await rateLimitedFetch(join(API_BASE, endpoint), {
          ...options,
          headers,
        });

        return await readApiJson(response);
      } catch (error) {
        // Only retry on network errors or 5xx — never retry 4xx client errors
        const isClientError =
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500;
        const isAuthError =
          error instanceof Error && error.message.includes("Authentication");
        const isSessionExpired =
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403);

        if (
          retries > 0 &&
          error instanceof Error &&
          !isClientError &&
          !isAuthError &&
          !isSessionExpired
        ) {
          toast({
            title: t("api.networkIssue"),
            description: `${t("api.retryingLoginRequest")} (${retries} ${t("api.retriesLeft")})`,
          });
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return authFetch(endpoint, options, retries - 1);
        }

        // Don't show network toast for client errors (they have their own handling)
        if (!isClientError && !isAuthError && !isSessionExpired) {
          toast({
            title: t("api.networkIssue"),
            description: t("api.networkFailed"),
            variant: "destructive",
          });
        }

        throw error;
      }
    },
    [token],
  );

  const apiMethods = useMemo(
    () => ({
      get: (endpoint: string) => authFetch(endpoint, {}, 2),
      post: (endpoint: string, data: Record<string, unknown>) =>
        authFetch(
          endpoint,
          {
            method: "POST",
            body: JSON.stringify(data),
          },
          2,
        ),
      put: (endpoint: string, data: Record<string, unknown>) =>
        authFetch(
          endpoint,
          {
            method: "PUT",
            body: JSON.stringify(data),
          },
          2,
        ),
      patch: (endpoint: string, data: Record<string, unknown>) =>
        authFetch(
          endpoint,
          {
            method: "PATCH",
            body: JSON.stringify(data),
          },
          2,
        ),
      delete: (endpoint: string) =>
        authFetch(
          endpoint,
          {
            method: "DELETE",
          },
          2,
        ),
    }),
    [authFetch],
  );

  return apiMethods;
};

// --- MVP API SHIM ---
// This standalone object handles direct API calls outside of hooks (if needed).
// Ideally, refactor Avatar.tsx to use useApi() hook instead of direct `api.getAvatar`.
const getHeaders = () => {
  const token = localStorage.getItem("bb_access_token");
  const headers: any = { "Content-Type": "application/json" };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

// --- Simple in-memory cache for module detail ---
// Prevents request storms when multiple components request the same module.
const MODULE_TTL_MS = 30_000;
const moduleCache = new Map<string, { ts: number; data: any }>();
const moduleInFlight = new Map<string, Promise<any>>();

async function safeJson(res: Response) {
  // If backend sends plain text (e.g. rate limit), this won't crash
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export interface WeeklyEvidenceSummary {
  windowStart: string;
  windowEnd: string;
  rosterSize: number;
  activeStudents: number;
  gameCompletions: number;
  studentsWithGameFinish: number;
}

export const api = {
  getSpecialtyStatus: async () => {
    const res = await fetch(join(API_BASE, "/avatar/specialty-status"), {
      headers: getHeaders(),
    });
    if (!res.ok) throw new ApiError("Could not load specialty", res.status);
    return parseSpecialtyStatus(await res.json());
  },
  getModules: async (params?: { level?: string; signal?: AbortSignal }) => {
    const url = new URL(join(API_BASE, "/modules"), window.location.origin);
    if (params?.level) {
      url.searchParams.append("level", params.level);
    }
    const res = await fetch(url.toString(), {
      headers: getHeaders(),
      signal: params?.signal,
    });
    if (!res.ok) throw new ApiError("Could not load modules", res.status);
    return res.json();
  },

  getProgress: async (options?: {
    excludeUser?: boolean;
    signal?: AbortSignal;
  }) => {
    const url = new URL(
      join(API_BASE, "/get-progress"),
      window.location.origin,
    );
    if (options?.excludeUser) {
      url.searchParams.append("excludeUser", "true");
    }

    const res = await fetch(url.toString(), {
      headers: getHeaders(),
      signal: options?.signal,
    });
    if (!res.ok) throw new ApiError("Could not load progress", res.status);
    return res.json();
  },

  getModule: async (
    slug: string,
    options?: { structureOnly?: boolean; signal?: AbortSignal },
  ) => {
    const cacheKey = options?.structureOnly ? `${slug}:structure` : slug;

    // cache hit
    const cached = moduleCache.get(cacheKey);
    if (!options?.signal && cached && Date.now() - cached.ts < MODULE_TTL_MS)
      return cached.data;

    // in-flight dedupe
    const existing = moduleInFlight.get(cacheKey);
    if (!options?.signal && existing) return existing;

    const p = (async () => {
      const endpoint = options?.structureOnly
        ? `/module/${slug}?structure=true`
        : `/module/${slug}`;

      const res = await fetch(join(API_BASE, endpoint), {
        headers: getHeaders(),
        signal: options?.signal,
      });

      if (!res.ok) {
        const errBody = await safeJson(res);
        const msg =
          res.status === 429
            ? "Too many requests (rate limited). Please refresh after restarting backend or switching networks."
            : errBody?.error ||
              errBody?.message ||
              `Request failed: ${res.status}`;
        // Typed so callers can tell "this module does not exist" (404) from
        // "we could not reach the server" — #856 needs that distinction to
        // avoid reporting an outage as an access decision.
        throw new ApiError(msg, res.status);
      }

      const data = await res.json();
      if (!options?.signal) moduleCache.set(cacheKey, { ts: Date.now(), data });
      return data;
    })();

    // A caller-owned request must not cancel or populate another session's cache.
    if (options?.signal) return p;
    moduleInFlight.set(cacheKey, p);
    try {
      return await p;
    } finally {
      moduleInFlight.delete(cacheKey);
    }
  },

  getReedlightJournal: async (
    signal: AbortSignal,
  ): Promise<{ gradeBand: Band; completedConditions: Condition[] }> =>
    readApiJson(
      await fetch(join(API_BASE, "/progress/reedlight/journal"), {
        headers: getHeaders(),
        signal,
      }),
    ),
  completeActivity: async (data: {
    attemptId?: string;
    gradeBand?: "k2" | "g3_5";
    moduleSlug: string;
    lessonId: string;
    activityId: string;
    timeSpentS: number;
    result?: {
      gameKey?: string;
      score?: number;
      total?: number;
      streakMax?: number;
      roundsCompleted?: number;
      gameSpecific?: unknown;
      reedlightReport?: FieldReport;
      greatWorkSave?: { id: string; revision: number };
      accuracy?: number;
    };
  }) => {
    const res = await fetch(join(API_BASE, "/progress/complete-activity"), {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        extractErrorMessage(body) || `Request failed: ${res.status}`,
      );
    }
    if (
      data.activityId === SPARBOTS_ACTIVITY_ID ||
      data.activityId === BIOTRAIL_ACTIVITY_ID ||
      data.activityId === QUBIT_COVE_ACTIVITY_ID ||
      (STEM_SET_3_IDS as readonly string[]).includes(data.activityId)
    )
      window.dispatchEvent(new Event(SPECIALTY_UPDATED));
    return body;
  },

  getAvatar: async (options?: { signal?: AbortSignal }) => {
    const res = await fetch(join(API_BASE, "/avatar/me"), {
      headers: getHeaders(),
      signal: options?.signal,
    });
    if (!res.ok) throw new ApiError("Could not load avatar", res.status);
    const data = await res.json();
    // Backend returns { avatar }, but many frontend callers expect the avatar object directly.
    return data?.avatar ?? null;
  },

  getGamePersonalBests: async (): Promise<any[]> => {
    const res = await fetch(join(API_BASE, "/game/personal-bests"), {
      headers: getHeaders(),
    });
    const data = await res.json().catch(() => ({ bests: [] }));
    return data?.bests ?? [];
  },

  // ── Module Catalog & Assignments ──────────────────────────────────────

  getModuleFamilies: async () => {
    const res = await fetch(join(API_BASE, "/module-catalog/families"), {
      headers: getHeaders(),
    });
    return res.json();
  },

  getModuleVariants: async (
    band?: string,
    signal?: AbortSignal,
    playableOnly = false,
  ) => {
    const url = new URL(
      join(API_BASE, "/module-catalog/variants"),
      window.location.origin,
    );
    if (band) url.searchParams.append("band", band);
    if (playableOnly) url.searchParams.set("playable", "true");
    const res = await fetch(url.toString(), { headers: getHeaders(), signal });
    return readApiJson(res);
  },

  updateCourseBand: async (
    courseId: string,
    gradeBand: string,
  ): Promise<CourseBandResult> => {
    const res = await fetch(
      join(API_BASE, `/teacher/courses/${courseId}/band`),
      {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({ gradeBand }),
      },
    );
    const data = await readApiJson(res);
    if (
      data?.id !== courseId ||
      (data.gradeBand !== "k2" && data.gradeBand !== "g3_5")
    ) {
      throw new Error(t("api.apiRequestFailed"));
    }
    return { id: data.id, gradeBand: data.gradeBand };
  },

  getWeeklyEvidence: async (
    courseId: string,
    signal?: AbortSignal,
  ): Promise<WeeklyEvidenceSummary> => {
    const res = await fetch(
      join(
        API_BASE,
        `/teacher/courses/${encodeURIComponent(courseId)}/weekly-evidence`,
      ),
      { headers: getHeaders(), signal },
    );
    const data = await readApiJson(res);
    if (
      !data ||
      ![
        data.rosterSize,
        data.activeStudents,
        data.gameCompletions,
        data.studentsWithGameFinish,
      ].every((n) => Number.isSafeInteger(n) && n >= 0) ||
      data.activeStudents > data.rosterSize ||
      data.studentsWithGameFinish > data.activeStudents ||
      data.studentsWithGameFinish > data.gameCompletions
    )
      throw new Error("Invalid weekly evidence");
    return data;
  },

  getCourseAssignments: async (courseId: string, signal?: AbortSignal) => {
    const res = await fetch(
      join(API_BASE, `/teacher/courses/${courseId}/module-assignments`),
      { headers: getHeaders(), signal },
    );
    return readApiJson(res);
  },

  assignModuleToClass: async (
    courseId: string,
    moduleVariantId: string,
    opts?: { orderIndex?: number; isLocked?: boolean },
  ) => {
    const res = await fetch(
      join(API_BASE, `/teacher/courses/${courseId}/module-assignments`),
      {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ moduleVariantId, ...opts }),
      },
    );
    return readApiJson(res);
  },

  moveModuleAssignment: async (
    courseId: string,
    assignmentId: string,
    direction: "up" | "down",
  ) =>
    readApiJson(
      await fetch(
        join(
          API_BASE,
          `/teacher/courses/${encodeURIComponent(courseId)}/module-assignments/${encodeURIComponent(assignmentId)}/move`,
        ),
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({ direction }),
        },
      ),
    ),

  removeModuleAssignment: async (courseId: string, assignmentId: string) => {
    const res = await fetch(
      join(
        API_BASE,
        `/teacher/courses/${courseId}/module-assignments/${assignmentId}`,
      ),
      {
        method: "DELETE",
        headers: getHeaders(),
      },
    );
    return readApiJson(res);
  },

  getStudentCourses: async (options?: { signal?: AbortSignal }) => {
    const res = await fetch(join(API_BASE, "/student/courses"), {
      headers: getHeaders(),
      signal: options?.signal,
    });
    if (!res.ok) throw new ApiError("Could not load courses", res.status);
    return res.json();
  },

  /**
   * Open teacher-session assignments for the signed-in student. The access
   * policy (#856) reads this so an assignment can lift a set lock for the
   * module it targets.
   */
  getStudentAssignments: async (options?: { signal?: AbortSignal }) => {
    const res = await fetch(join(API_BASE, "/student/assignments"), {
      headers: getHeaders(),
      signal: options?.signal,
    });
    if (!res.ok) throw new ApiError("Could not load assignments", res.status);
    return res.json();
  },

  getStudentBenchmarks: async (
    courseId: string,
    options?: { signal?: AbortSignal },
  ) => {
    const res = await fetch(
      join(
        API_BASE,
        `/student/courses/${encodeURIComponent(courseId)}/benchmarks`,
      ),
      {
        headers: getHeaders(),
        signal: options?.signal,
      },
    );
    if (!res.ok) throw new ApiError("Could not load benchmarks", res.status);
    return res.json();
  },

  getStudentAssignedModules: async (signal?: AbortSignal) => {
    const res = await fetch(join(API_BASE, "/student/assigned-modules"), {
      headers: getHeaders(),
      signal,
    });
    return readApiJson(res);
  },

  selectArchetype: async (archetype: string) => {
    const res = await fetch(join(API_BASE, "/avatar/select-archetype"), {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ archetype }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(err.error || "Failed to select archetype");
    }
    return res.json();
  },
};
