import { Browser, BrowserContext, Page } from "playwright";
export interface PelotonSession {
    browser: Browser;
    context: BrowserContext;
    page: Page;
    isLoggedIn: boolean;
}
export declare function getSession(): Promise<PelotonSession>;
export declare function initBrowser(): Promise<PelotonSession>;
export declare function closeBrowser(): Promise<void>;
export declare function login(email: string, password: string): Promise<{
    success: boolean;
    userId?: string;
    username?: string;
    error?: string;
}>;
export declare function apiGet<T>(path: string): Promise<T>;
export declare function apiPost<T>(path: string, body: Record<string, unknown>): Promise<T>;
export declare function getMe(): Promise<Record<string, unknown>>;
export declare function getUserProfile(userId: string): Promise<Record<string, unknown>>;
export declare function searchClasses(params: {
    class_type?: string;
    instructor_id?: string;
    duration?: number;
    difficulty?: string;
    limit?: number;
    page?: number;
}): Promise<Record<string, unknown>>;
export declare function getClassDetails(classId: string): Promise<Record<string, unknown>>;
export declare function getSchedule(startTime?: number, endTime?: number): Promise<Record<string, unknown>>;
export declare function bookLiveClass(classId: string): Promise<Record<string, unknown>>;
export declare function getWorkoutHistory(userId: string, limit?: number): Promise<Record<string, unknown>>;
export declare function getAchievements(userId: string): Promise<Record<string, unknown>>;
export declare function getChallenges(): Promise<Record<string, unknown>>;
export declare function joinChallenge(challengeId: string): Promise<Record<string, unknown>>;
export declare function getInstructors(): Promise<Record<string, unknown>>;
export declare function getBookmarks(userId: string): Promise<Record<string, unknown>>;
export declare function addBookmark(classId: string): Promise<Record<string, unknown>>;
//# sourceMappingURL=browser.d.ts.map