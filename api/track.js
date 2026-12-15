// api/track.js — what real visitors do on the site (assets/engage.js sends it)
// Vercel counts a visit with one page view as a bounce, even when the visitor read
// the whole post or went on to register at app.harvestflows.com. This records those
// actions in site_events instead. Nothing identifies the visitor: each page load
// gets a random id that is never stored on the device.

const SUPABASE_URL = process.env.SUPABASE_URL || "https://nrmzymcechakavgyplvg.supabase.co";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

// New sb_secret_ keys are rejected in the Authorization header
const serviceHeaders = () => SUPABASE_SERVICE_KEY?.startsWith("eyJ")
  ? { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }
  : { apikey: SUPABASE_SERVICE_KEY };

//   engaged — first scroll, tap or key press (crawlers never send one)
//   read    — 30 seconds on the page with it in view, after engaging
//   scroll  — reached three-quarters of the way down
//   click   — target says where: register, app, whatsapp, email, video
export const EVENTS = ["engaged", "read", "scroll", "click"];
export const TARGETS = ["register", "app", "whatsapp", "email", "video"];

const plain = (v, max) => String(v ?? "").replace(/[^\w .:\/#?=&%-]/g, "").slice(0, max) || null;

/** The row to store, or null when the event isn't one we record. */
export function eventRow(body) {
  let b = body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { return null; } }
  if (!b || !EVENTS.includes(b.e)) return null;
  const target = b.e === "click" ? (TARGETS.includes(b.t) ? b.t : null) : null;
  if (b.e === "click" && !target) return null;
  return {
    event: b.e,
    target,
    path: plain(b.p, 200),
    source: plain(b.s, 100),
    device: b.d === "mobile" ? "mobile" : "desktop",
    page_id: plain(b.i, 20),
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const row = eventRow(req.body);
  if (!row) return res.status(204).end();
  if (!SUPABASE_SERVICE_KEY) return res.status(204).end();
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/site_events`, {
      method: "POST",
      headers: { ...serviceHeaders(), "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    console.error("site_events insert failed:", e.message);
  }
  // The browser doesn't wait for or read the answer
  return res.status(204).end();
}
