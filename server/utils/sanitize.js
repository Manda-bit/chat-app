// server/utils/sanitize.js
//
// Minimal, dependency-free HTML stripper. Removes tags entirely rather than
// escaping them, so a message like "<b>hi</b>" becomes "hi" — good enough
// for a plain-text chat where we never render messages as HTML.

export function sanitize(input) {
  if (typeof input !== "string") return "";
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "") // strip control characters
    .trim();
}
