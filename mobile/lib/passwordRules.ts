/** Rules for a new password, kept apart from the sheet so they can be tested. */

/** Shortest password the account accepts (Supabase's default). */
export const MIN_PASSWORD_LENGTH = 6;

/** The problem with a new password and its confirmation, or null when it can be saved. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirm) return 'The two passwords don’t match.';
  return null;
}
