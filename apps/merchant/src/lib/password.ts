// Matches Supabase's password policy: at least 8 characters with letters and digits.
export const strongPassword = (value: string) =>
  value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
