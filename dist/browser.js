"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSession = getSession;
exports.initBrowser = initBrowser;
exports.closeBrowser = closeBrowser;
exports.login = login;
exports.apiGet = apiGet;
exports.apiPost = apiPost;
exports.getMe = getMe;
exports.getUserProfile = getUserProfile;
exports.searchClasses = searchClasses;
exports.getClassDetails = getClassDetails;
exports.getSchedule = getSchedule;
exports.bookLiveClass = bookLiveClass;
exports.getWorkoutHistory = getWorkoutHistory;
exports.getAchievements = getAchievements;
exports.getChallenges = getChallenges;
exports.joinChallenge = joinChallenge;
exports.getInstructors = getInstructors;
exports.getBookmarks = getBookmarks;
exports.addBookmark = addBookmark;
const playwright_1 = require("playwright");
const PELOTON_BASE_URL = "https://members.onepeloton.com";
const PELOTON_API_BASE = "https://api.onepeloton.com";
let session = null;
async function getSession() {
    if (session && session.isLoggedIn) {
        return session;
    }
    throw new Error("Not logged in. Call peloton_login first.");
}
async function initBrowser() {
    const browser = await playwright_1.chromium.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const context = await browser.newContext({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    session = { browser, context, page, isLoggedIn: false };
    return session;
}
async function closeBrowser() {
    if (session) {
        await session.browser.close();
        session = null;
    }
}
async function login(email, password) {
    if (!session) {
        await initBrowser();
    }
    const s = session;
    try {
        // Use API login approach via fetch through the browser context
        const response = await s.page.evaluate(async ({ email, password, apiBase }) => {
            const res = await fetch(`${apiBase}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Peloton-Platform": "web",
                },
                body: JSON.stringify({ username_or_email: email, password }),
                credentials: "include",
            });
            const data = await res.json();
            return { status: res.status, data };
        }, { email, password, apiBase: PELOTON_API_BASE });
        const data = response.data;
        if (response.status === 200 && data.user_id) {
            s.isLoggedIn = true;
            return {
                success: true,
                userId: data.user_id,
                username: data.session_id ? email : undefined,
            };
        }
        else {
            return { success: false, error: data.message || "Login failed" };
        }
    }
    catch (err) {
        // Fallback: navigate to login page and use form
        try {
            await s.page.goto(`${PELOTON_BASE_URL}/login`, { waitUntil: "networkidle" });
            await s.page.fill('input[name="usernameOrEmail"]', email);
            await s.page.fill('input[name="password"]', password);
            await s.page.click('button[type="submit"]');
            await s.page.waitForURL(/\/home|\/dashboard/, { timeout: 15000 });
            s.isLoggedIn = true;
            return { success: true };
        }
        catch (navErr) {
            const message = navErr instanceof Error ? navErr.message : String(navErr);
            return { success: false, error: `Login failed: ${message}` };
        }
    }
}
async function apiGet(path) {
    const s = await getSession();
    const result = await s.page.evaluate(async ({ url }) => {
        const res = await fetch(url, {
            credentials: "include",
            headers: { "Peloton-Platform": "web" },
        });
        if (!res.ok)
            throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        return res.json();
    }, { url: `${PELOTON_API_BASE}${path}` });
    return result;
}
async function apiPost(path, body) {
    const s = await getSession();
    const result = await s.page.evaluate(async ({ url, body }) => {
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
    }, { url: `${PELOTON_API_BASE}${path}`, body });
    return result;
}
async function getMe() {
    return apiGet("/api/me");
}
async function getUserProfile(userId) {
    return apiGet(`/api/user/${userId}`);
}
async function searchClasses(params) {
    const qs = new URLSearchParams();
    if (params.class_type)
        qs.set("fitness_discipline", params.class_type);
    if (params.instructor_id)
        qs.set("instructor_id", params.instructor_id);
    if (params.duration)
        qs.set("duration", String(params.duration * 60)); // convert minutes to seconds
    if (params.difficulty)
        qs.set("difficulty", params.difficulty);
    qs.set("limit", String(params.limit ?? 20));
    qs.set("page", String(params.page ?? 0));
    return apiGet(`/api/v2/ride/archived?${qs.toString()}`);
}
async function getClassDetails(classId) {
    return apiGet(`/api/ride/${classId}/details`);
}
async function getSchedule(startTime, endTime) {
    const qs = new URLSearchParams();
    if (startTime)
        qs.set("start_time", String(startTime));
    if (endTime)
        qs.set("end_time", String(endTime));
    return apiGet(`/api/v3/ride/live?${qs.toString()}`);
}
async function bookLiveClass(classId) {
    return apiPost(`/api/ride/${classId}/reserve`, {});
}
async function getWorkoutHistory(userId, limit = 20) {
    return apiGet(`/api/user/${userId}/workouts?limit=${limit}&page=0&joins=ride`);
}
async function getAchievements(userId) {
    return apiGet(`/api/user/${userId}/achievements`);
}
async function getChallenges() {
    return apiGet("/api/v3/user/challenge?status=active");
}
async function joinChallenge(challengeId) {
    return apiPost(`/api/user/challenge/${challengeId}/join`, {});
}
async function getInstructors() {
    return apiGet("/api/instructor?limit=100&page=0");
}
async function getBookmarks(userId) {
    return apiGet(`/api/user/${userId}/workout_history_v2?limit=100&browse_category=favorites`);
}
async function addBookmark(classId) {
    return apiPost(`/api/ride/${classId}/favorite`, {});
}
//# sourceMappingURL=browser.js.map