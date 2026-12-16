// On Vercel the API is on the same address as the site, under /api.
// VITE_API_URL is only needed when the API is hosted somewhere else.
const BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:7777" : "/api")
).replace(/\/+$/, "");

export default BASE_URL;

// Tells the notification bell to refresh after an admin reviews a submission.
export const SUBMISSION_REVIEWED_EVENT = "submission-reviewed";
