import { Browser, BrowserContext, Page, chromium } from "playwright";

export interface PelotonSession {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  isLoggedIn: boolean;
}

const PELOTON_BASE_URL = "https://members.onepeloton.com";
const PELOTON_API_BASE = "https://api.onepeloton.com";

let session: PelotonSession | null = null;

export async function getSession(): Promise<PelotonSession> {
  if (session && session.isLoggedIn) {
    return session;
  }
  throw new Error("Not logged in. Call peloton_login first.");
}

export async function initBrowser(): Promise<PelotonSession> {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  session = { browser, context, page, isLoggedIn: false };
  return session;
}

export async function closeBrowser(): Promise<void> {
  if (session) {
    await session.browser.close();
    session = null;
  }
}

export async function login(email: string, password: string): Promise<{ success: boolean; userId?: string; username?: string; error?: string }> {
  if (!session) {
    await initBrowser();
  }
  const s = session!;

  try {
    // Use API login approach via fetch through the browser context
    const response = await s.page.evaluate(
      async ({ email, password, apiBase }: { email: string; password: string; apiBase: string }) => {
        const res = await fetch(`${apiBase}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Peloton-Platform": "web",
          },
          body: JSON.stringify({ username_or_email: email, password }),
          credentials: "include",
        });
        const data = await res.json() as Record<string, unknown>;
        return { status: res.status, data };
      },
      { email, password, apiBase: PELOTON_API_BASE }
    );

    const data = response.data as Record<string, unknown>;
    if (response.status === 200 && data.user_id) {
      s.isLoggedIn = true;
      return {
        success: true,
        userId: data.user_id as string,
        username: data.session_id ? email : undefined,
      };
    } else {
      return { success: false, error: (data.message as string) || "Login failed" };
    }
  } catch (err: unknown) {
    // Fallback: navigate to login page and use form
    try {
      await s.page.goto(`${PELOTON_BASE_URL}/login`, { waitUntil: "networkidle" });
      await s.page.fill('input[name="usernameOrEmail"]', email);
      await s.page.fill('input[name="password"]', password);
      await s.page.click('button[type="submit"]');
      await s.page.waitForURL(/\/home|\/dashboard/, { timeout: 15000 });
      s.isLoggedIn = true;
      return { success: true };
    } catch (navErr: unknown) {
      const message = navErr instanceof Error ? navErr.message : String(navErr);
      return { success: false, error: `Login failed: ${message}` };
    }
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const s = await getSession();
  const result = await s.page.evaluate(
    async ({ url }: { url: string }) => {
      const res = await fetch(url, {
        credentials: "include",
        headers: { "Peloton-Platform": "web" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      return res.json();
    },
    { url: `${PELOTON_API_BASE}${path}` }
  );
  return result as T;
}

export async function apiPost<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const s = await getSession();
  const result = await s.page.evaluate(
    async ({ url, body }: { url: string; body: Record<string, unknown> }) => {
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Peloton-Platform": "web",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      return res.json();
    },
    { url: `${PELOTON_API_BASE}${path}`, body }
  );
  return result as T;
}

export async function getMe(): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>("/api/me");
}

export async function getUserProfile(userId: string): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>(`/api/user/${userId}`);
}

export async function searchClasses(params: {
  class_type?: string;
  instructor_id?: string;
  duration?: number;
  difficulty?: string;
  limit?: number;
  page?: number;
}): Promise<Record<string, unknown>> {
  const qs = new URLSearchParams();
  if (params.class_type) qs.set("fitness_discipline", params.class_type);
  if (params.instructor_id) qs.set("instructor_id", params.instructor_id);
  if (params.duration) qs.set("duration", String(params.duration * 60)); // convert minutes to seconds
  if (params.difficulty) qs.set("difficulty", params.difficulty);
  qs.set("limit", String(params.limit ?? 20));
  qs.set("page", String(params.page ?? 0));
  return apiGet<Record<string, unknown>>(`/api/v2/ride/archived?${qs.toString()}`);
}

export async function getClassDetails(classId: string): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>(`/api/ride/${classId}/details`);
}

export async function getSchedule(startTime?: number, endTime?: number): Promise<Record<string, unknown>> {
  const qs = new URLSearchParams();
  if (startTime) qs.set("start_time", String(startTime));
  if (endTime) qs.set("end_time", String(endTime));
  return apiGet<Record<string, unknown>>(`/api/v3/ride/live?${qs.toString()}`);
}

export async function bookLiveClass(classId: string): Promise<Record<string, unknown>> {
  return apiPost<Record<string, unknown>>(`/api/ride/${classId}/reserve`, {});
}

export async function getWorkoutHistory(userId: string, limit: number = 20): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>(`/api/user/${userId}/workouts?limit=${limit}&page=0&joins=ride`);
}

export async function getAchievements(userId: string): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>(`/api/user/${userId}/achievements`);
}

export async function getChallenges(): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>("/api/v3/user/challenge?status=active");
}

export async function joinChallenge(challengeId: string): Promise<Record<string, unknown>> {
  return apiPost<Record<string, unknown>>(`/api/user/challenge/${challengeId}/join`, {});
}

export async function getInstructors(): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>("/api/instructor?limit=100&page=0");
}

export async function getBookmarks(userId: string): Promise<Record<string, unknown>> {
  return apiGet<Record<string, unknown>>(`/api/user/${userId}/workout_history_v2?limit=100&browse_category=favorites`);
}

export async function addBookmark(classId: string): Promise<Record<string, unknown>> {
  return apiPost<Record<string, unknown>>(`/api/ride/${classId}/favorite`, {});
}
