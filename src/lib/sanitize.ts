/** Limits for user-written text. Journal text is stored and shown as plain text only. */
export const MAX_JOURNAL = 20000;
export const MAX_NOTE = 2000;
export const MAX_NAME = 60;

// C0/C1 control characters except tab and newline, plus bidi overrides that can disguise text
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;

/** Plain text, no control characters, capped length. */
export function cleanText(s: string, max: number): string {
  return s.replace(CONTROL, '').slice(0, max);
}

/** Escape LIKE wildcards so a search for "50%" matches literally (used with ESCAPE '\'). */
export function likeEscape(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}
