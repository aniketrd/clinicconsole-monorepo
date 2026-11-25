// Clinic Console support, shown on Contact us (02f, plan 32).
// PLACEHOLDERS: replace with the real support email and numbers before launch (TODO.md).
export const SUPPORT = {
  email: "support@clinicconsole.in",
  // E.164 without spaces; shown grouped as +91 98765 43210.
  phone: "+919876543210",
  whatsapp: "+919876543210",
} as const;

// "+919876543210" → "+91 98765 43210" (Indian numbers); other numbers as given.
export const formatSupportPhone = (value: string) =>
  /^\+91\d{10}$/.test(value) ? `+91 ${value.slice(3, 8)} ${value.slice(8)}` : value;

export const supportLinks = () => ({
  email: `mailto:${SUPPORT.email}`,
  phone: `tel:${SUPPORT.phone}`,
  whatsapp: `https://wa.me/${SUPPORT.whatsapp.replace(/\D/g, "")}`,
});
