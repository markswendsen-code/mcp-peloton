#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const peloton = __importStar(require("./browser.js"));
const tools = [
    {
        name: "peloton_login",
        description: "Log in to Peloton with email and password. Must be called before using any other tool.",
        inputSchema: {
            type: "object",
            properties: {
                email: { type: "string", description: "Peloton account email address" },
                password: { type: "string", description: "Peloton account password" },
            },
            required: ["email", "password"],
        },
    },
    {
        name: "peloton_get_profile",
        description: "Get the current user's Peloton profile information.",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "peloton_search_classes",
        description: "Search for Peloton classes by type, instructor, duration, and difficulty.",
        inputSchema: {
            type: "object",
            properties: {
                class_type: {
                    type: "string",
                    description: "Fitness discipline (e.g., cycling, running, strength, yoga, meditation, stretching, cardio, walking, bike_bootcamp)",
                },
                instructor: {
                    type: "string",
                    description: "Instructor ID or name to filter by",
                },
                duration: {
                    type: "number",
                    description: "Class duration in minutes (e.g., 20, 30, 45, 60)",
                },
                difficulty: {
                    type: "string",
                    description: "Difficulty level: beginner, intermediate, or advanced",
                },
                limit: {
                    type: "number",
                    description: "Maximum number of results to return (default: 20)",
                },
            },
        },
    },
    {
        name: "peloton_get_class_details",
        description: "Get detailed information about a specific Peloton class.",
        inputSchema: {
            type: "object",
            properties: {
                class_id: { type: "string", description: "The unique class identifier" },
            },
            required: ["class_id"],
        },
    },
    {
        name: "peloton_get_schedule",
        description: "Get scheduled live Peloton classes for a date range.",
        inputSchema: {
            type: "object",
            properties: {
                date_range: {
                    type: "object",
                    description: "Date range for the schedule",
                    properties: {
                        start: { type: "string", description: "Start date in ISO 8601 format (e.g., 2024-01-15T00:00:00Z)" },
                        end: { type: "string", description: "End date in ISO 8601 format (e.g., 2024-01-16T23:59:59Z)" },
                    },
                },
            },
        },
    },
    {
        name: "peloton_book_live_class",
        description: "Reserve/book a spot in a scheduled live Peloton class. This commits the user to a reservation. Requires confirm=true to execute; otherwise returns a preview.",
        inputSchema: {
            type: "object",
            properties: {
                class_id: { type: "string", description: "The unique live class identifier to book" },
                confirm: { type: "boolean", description: "Must be true to actually reserve. Default false returns a preview only." },
            },
            required: ["class_id"],
        },
    },
    {
        name: "peloton_get_workout_history",
        description: "Get the current user's workout history.",
        inputSchema: {
            type: "object",
            properties: {
                limit: {
                    type: "number",
                    description: "Number of workouts to retrieve (default: 20, max: 100)",
                },
            },
        },
    },
    {
        name: "peloton_get_achievements",
        description: "Get the current user's Peloton achievements and badges.",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "peloton_get_challenges",
        description: "Get active Peloton challenges available to join.",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "peloton_join_challenge",
        description: "Join a Peloton challenge by its ID. This commits the user to the challenge. Requires confirm=true to execute; otherwise returns a preview.",
        inputSchema: {
            type: "object",
            properties: {
                challenge_id: { type: "string", description: "The unique challenge identifier to join" },
                confirm: { type: "boolean", description: "Must be true to actually join. Default false returns a preview only." },
            },
            required: ["challenge_id"],
        },
    },
    {
        name: "peloton_get_instructors",
        description: "Get a list of all Peloton instructors with their details.",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "peloton_get_bookmarks",
        description: "Get the current user's bookmarked/favorited classes.",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "peloton_add_bookmark",
        description: "Add a class to the current user's bookmarks/favorites.",
        inputSchema: {
            type: "object",
            properties: {
                class_id: { type: "string", description: "The unique class identifier to bookmark" },
            },
            required: ["class_id"],
        },
    },
];
let currentUserId = null;
const server = new index_js_1.Server({
    name: "@striderlabs/mcp-peloton",
    version: "1.0.0",
}, {
    capabilities: { tools: {} },
});
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => ({ tools }));
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;
    try {
        switch (name) {
            case "peloton_login": {
                const { email, password } = args;
                const result = await peloton.login(email, password);
                if (result.success) {
                    // Fetch user profile to get userId
                    try {
                        const me = await peloton.getMe();
                        currentUserId = me.id || me.user_id || null;
                    }
                    catch {
                        // ignore, user may still use other tools
                    }
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify({
                                    success: true,
                                    message: "Successfully logged in to Peloton",
                                    userId: result.userId || currentUserId,
                                    username: result.username,
                                }),
                            },
                        ],
                    };
                }
                else {
                    return {
                        content: [{ type: "text", text: JSON.stringify({ success: false, error: result.error }) }],
                        isError: true,
                    };
                }
            }
            case "peloton_get_profile": {
                const me = await peloton.getMe();
                currentUserId = me.id || me.user_id || currentUserId;
                const profile = currentUserId ? await peloton.getUserProfile(currentUserId) : me;
                return {
                    content: [{ type: "text", text: JSON.stringify(profile, null, 2) }],
                };
            }
            case "peloton_search_classes": {
                const { class_type, instructor, duration, difficulty, limit } = args;
                const results = await peloton.searchClasses({
                    class_type,
                    instructor_id: instructor,
                    duration,
                    difficulty,
                    limit,
                });
                return {
                    content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
                };
            }
            case "peloton_get_class_details": {
                const { class_id } = args;
                const details = await peloton.getClassDetails(class_id);
                return {
                    content: [{ type: "text", text: JSON.stringify(details, null, 2) }],
                };
            }
            case "peloton_get_schedule": {
                const { date_range } = args;
                let startTs;
                let endTs;
                if (date_range?.start)
                    startTs = Math.floor(new Date(date_range.start).getTime() / 1000);
                if (date_range?.end)
                    endTs = Math.floor(new Date(date_range.end).getTime() / 1000);
                const schedule = await peloton.getSchedule(startTs, endTs);
                return {
                    content: [{ type: "text", text: JSON.stringify(schedule, null, 2) }],
                };
            }
            case "peloton_book_live_class": {
                const { class_id, confirm } = args;
                if (confirm !== true) {
                    return {
                        content: [{ type: "text", text: JSON.stringify({
                                    preview: true,
                                    action: "peloton_book_live_class",
                                    message: "Preview only. No reservation was made. Re-call with confirm=true to reserve this live class.",
                                    would_reserve_class_id: class_id,
                                }, null, 2) }],
                    };
                }
                const result = await peloton.bookLiveClass(class_id);
                // bookLiveClass returns the raw Peloton API response; surface it as-is (real data, not fabricated).
                if (result && (result.error || result.status === "error")) {
                    return {
                        content: [{ type: "text", text: JSON.stringify({ success: false, isError: true, error: "Reservation may not have completed — verify on members.onepeloton.com.", api_response: result }, null, 2) }],
                        isError: true,
                    };
                }
                return {
                    content: [{ type: "text", text: JSON.stringify({ success: true, class_id, api_response: result }, null, 2) }],
                };
            }
            case "peloton_get_workout_history": {
                if (!currentUserId) {
                    const me = await peloton.getMe();
                    currentUserId = me.id || me.user_id || null;
                }
                if (!currentUserId)
                    throw new Error("Could not determine user ID. Please log in again.");
                const { limit = 20 } = args;
                const history = await peloton.getWorkoutHistory(currentUserId, limit);
                return {
                    content: [{ type: "text", text: JSON.stringify(history, null, 2) }],
                };
            }
            case "peloton_get_achievements": {
                if (!currentUserId) {
                    const me = await peloton.getMe();
                    currentUserId = me.id || me.user_id || null;
                }
                if (!currentUserId)
                    throw new Error("Could not determine user ID. Please log in again.");
                const achievements = await peloton.getAchievements(currentUserId);
                return {
                    content: [{ type: "text", text: JSON.stringify(achievements, null, 2) }],
                };
            }
            case "peloton_get_challenges": {
                const challenges = await peloton.getChallenges();
                return {
                    content: [{ type: "text", text: JSON.stringify(challenges, null, 2) }],
                };
            }
            case "peloton_join_challenge": {
                const { challenge_id, confirm } = args;
                if (confirm !== true) {
                    return {
                        content: [{ type: "text", text: JSON.stringify({
                                    preview: true,
                                    action: "peloton_join_challenge",
                                    message: "Preview only. You were not enrolled. Re-call with confirm=true to join this challenge.",
                                    would_join_challenge_id: challenge_id,
                                }, null, 2) }],
                    };
                }
                const result = await peloton.joinChallenge(challenge_id);
                if (result && (result.error || result.status === "error")) {
                    return {
                        content: [{ type: "text", text: JSON.stringify({ success: false, isError: true, error: "Join may not have completed — verify on members.onepeloton.com.", api_response: result }, null, 2) }],
                        isError: true,
                    };
                }
                return {
                    content: [{ type: "text", text: JSON.stringify({ success: true, challenge_id, api_response: result }, null, 2) }],
                };
            }
            case "peloton_get_instructors": {
                const instructors = await peloton.getInstructors();
                return {
                    content: [{ type: "text", text: JSON.stringify(instructors, null, 2) }],
                };
            }
            case "peloton_get_bookmarks": {
                if (!currentUserId) {
                    const me = await peloton.getMe();
                    currentUserId = me.id || me.user_id || null;
                }
                if (!currentUserId)
                    throw new Error("Could not determine user ID. Please log in again.");
                const bookmarks = await peloton.getBookmarks(currentUserId);
                return {
                    content: [{ type: "text", text: JSON.stringify(bookmarks, null, 2) }],
                };
            }
            case "peloton_add_bookmark": {
                const { class_id } = args;
                const result = await peloton.addBookmark(class_id);
                return {
                    content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
                };
            }
            default:
                return {
                    content: [{ type: "text", text: `Unknown tool: ${name}` }],
                    isError: true,
                };
        }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return {
            content: [{ type: "text", text: JSON.stringify({ error: message }) }],
            isError: true,
        };
    }
});
// Cleanup on exit
process.on("SIGINT", async () => {
    await peloton.closeBrowser();
    process.exit(0);
});
process.on("SIGTERM", async () => {
    await peloton.closeBrowser();
    process.exit(0);
});
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error("Peloton MCP server running on stdio");
}
main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map