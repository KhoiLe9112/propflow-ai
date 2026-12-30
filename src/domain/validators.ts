export interface LeadFormValues {
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  preferredDate: string;
  message?: string;
}

export type LeadFormErrors = Partial<Record<keyof LeadFormValues, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d()\-\s.]{7,25}$/;

export function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getFutureDateISO(daysFromNow: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysFromNow);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function validateLeadForm(values: LeadFormValues): LeadFormErrors {
  const errors: LeadFormErrors = {};
  const name = values.buyerName.trim();
  const email = values.buyerEmail.trim();
  const phone = (values.buyerPhone ?? "").trim();
  const preferredDate = values.preferredDate.trim();
  const message = (values.message ?? "").trim();

  if (name.length < 2) {
    errors.buyerName = "Please enter your full name (at least 2 characters).";
  } else if (name.length > 100) {
    errors.buyerName = "Name must be 100 characters or fewer.";
  }

  if (!email) {
    errors.buyerEmail = "Please enter your email address.";
  } else if (!EMAIL_RE.test(email) || email.length > 160) {
    errors.buyerEmail = "Please enter a valid email address.";
  }

  if (phone && !PHONE_RE.test(phone)) {
    errors.buyerPhone = "Please enter a valid phone number.";
  }

  if (!preferredDate || !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
    errors.preferredDate = "Please choose a preferred tour date.";
  } else if (preferredDate < getLocalTodayISO()) {
    errors.preferredDate = "Tour date must be today or a future date.";
  }

  if (message.length > 1000) {
    errors.message = "Message must be 1,000 characters or fewer.";
  }

  return errors;
}

export const AI_QUERY_MAX_LENGTH = 300;
