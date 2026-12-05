// Sign-up checks for api/register.js: a real church, a real person and a way to
// reach them. HarvestFlow is for churches putting it to real use, so placeholder
// names ("Unnamed", "test", "Not appointed"), throwaway email addresses and
// made-up phone numbers are turned away with a reason, and anyone just looking
// is pointed to a guided tour instead of an account.

/** The registrant's browser time zone ("Africa/Nairobi"), if it's a real one; else null */
export function cleanTimeZone(v) {
  if (typeof v !== "string" || v.length > 64 || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(v)) return null;
  try { new Intl.DateTimeFormat("en-GB", { timeZone: v }); return v; } catch { return null; }
}

export const TOUR = "If you'd like to look around first, WhatsApp Adeniyi on +44 7823 782762 for a guided tour.";

const PLACEHOLDERS = new Set([
  "unnamed", "no name", "noname", "nameless", "none", "nil", "null", "n a", "na", "nan", "tbd", "tba", "unknown", "nothing",
  "test", "testing", "tester", "demo", "sample", "example", "trial", "temp", "fake", "dummy", "placeholder",
  "church", "my church", "our church", "the church", "church name", "abc", "abcd", "asdf", "qwerty", "xxx", "xyz",
  "anonymous", "anon", "admin", "administrator", "pastor", "user", "me", "myself", "yes", "no", "hello", "hi", "foo", "bar",
  "not appointed", "not yet appointed", "no pastor", "no admin", "nobody", "someone",
]);

// Throwaway inboxes people use to try things without being reachable
const DISPOSABLE = new Set([
  "mailinator.com", "yopmail.com", "guerrillamail.com", "sharklasers.com", "10minutemail.com", "tempmail.com", "temp-mail.org",
  "trashmail.com", "getnada.com", "dispostable.com", "maildrop.cc", "throwawaymail.com", "fakeinbox.com", "mintemail.com",
  "mohmal.com", "emailondeck.com", "tempmailo.com", "burnermail.io", "spamgourmet.com", "moakt.com", "mailnesia.com",
  "tempr.email", "discard.email", "mail.tm", "emailfake.com", "inboxkitten.com",
]);

const words = v => String(v || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const letters = v => String(v || "").replace(/[^\p{L}]/gu, "");

/** Is this a stand-in rather than a real name? */
export function isPlaceholder(value) {
  const w = words(value);
  if (!w || PLACEHOLDERS.has(w)) return true;
  if (/^(test|testing|demo|sample|fake|dummy|trial)( |$)/.test(w)) return true;     // "test church", "demo 2"
  const l = letters(value);
  if (l.length < 2) return true;                                                     // digits, or one letter
  if (/^(.)\1+$/iu.test(l)) return true;                                             // "aaaa"
  return false;
}

function realPhone(value) {
  const d = String(value || "").replace(/\D/g, "");
  if (d.length < 7 || d.length > 15) return false;
  if (/^(\d)\1+$/.test(d)) return false;                                             // 0000000
  if ("01234567890123456789".includes(d) || "98765432109876543210".includes(d)) return false;
  return true;
}

/**
 * Checks a registration. Returns { error } with a reason the person can act on,
 * or { ok: true, data } with the fields trimmed.
 */
export function checkSignup(body) {
  const b = body || {};
  const t = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
  const data = {
    church_name: t(b.church_name, 120), admin_name: t(b.admin_name, 120), phone: t(b.phone, 40),
    email: t(b.email, 254).toLowerCase(), location: t(b.location, 120), country: t(b.country, 60),
    size: t(b.size, 40), outreaches: t(b.outreaches, 40), notes: t(b.notes, 1000),
  };
  if (!data.church_name || !data.admin_name || !data.email || !data.location || !data.phone || !data.country) {
    return { error: "Please fill in all required fields." };
  }
  if (b.confirm_real !== true) {
    return { error: `Please tick the box to confirm you're setting HarvestFlow up for your church's real use. ${TOUR}` };
  }
  if (isPlaceholder(data.church_name) || letters(data.church_name).length < 3) {
    return { error: `Please enter your church's real name. HarvestFlow is set up for churches putting it to use, not for testing. ${TOUR}` };
  }
  const nameWords = words(data.admin_name).split(" ").filter(x => letters(x).length >= 2);
  if (isPlaceholder(data.admin_name) || nameWords.length < 2) {
    return { error: "Please enter the pastor's or admin's full name (first and last name)." };
  }
  if (isPlaceholder(data.location)) {
    return { error: "Please enter the town or city where your church meets." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    return { error: "Please enter a valid email address." };
  }
  if (DISPOSABLE.has(data.email.split("@")[1])) {
    return { error: "Please use an email address you'll keep using (not a temporary inbox): your login link and reminders go there." };
  }
  if (!realPhone(data.phone)) {
    return { error: "Please enter a phone number we can reach you on, with the country code if you're outside Nigeria or the UK." };
  }
  return { ok: true, data };
}
