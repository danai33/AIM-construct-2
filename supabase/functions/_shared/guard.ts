// Shared protection for the public form endpoints.
// Order of checks: method and origin, body size, honeypot and timing, CAPTCHA,
// rate limit, then field validation in the calling function.
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";

const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
  .split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  // With ALLOWED_ORIGINS set, only those sites may call the endpoint from a browser.
  const allow = allowedOrigins.length === 0 ? "*" : allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export function admin(): SupabaseClient {
  // The service-role key exists only here, as a platform-provided function secret.
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Remove control characters and collapse runs of spaces. Line breaks survive only when asked. */
export function clean(value: unknown, { multiline = false } = {}): string {
  if (typeof value !== "string") return "";
  const noCtl = value.normalize("NFC").replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, " ");
  return (multiline ? noCtl.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") : noCtl.replace(/\s+/g, " ")).trim();
}

/** Normalise a phone number to +digits / digits, or return null when it is not plausible. */
export function normalisePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const s = value.replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(s)) return null;
  const digits = s.replace(/^\+/, "");
  if (digits.startsWith("373")) return digits.length === 11 ? "+" + digits : null;
  if (s.startsWith("+")) return digits.length >= 8 && digits.length <= 15 ? "+" + digits : null;
  if (digits.startsWith("0")) return digits.length === 9 ? "+373" + digits.slice(1) : null;
  return digits.length === 8 ? "+373" + digits : null;
}

async function ipHash(req: Request): Promise<string> {
  const ip = req.headers.get("cf-connecting-ip") ?? (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ?? "";
  const salt = Deno.env.get("IP_HASH_SALT") ?? "";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip || "unknown"}`));
  return Array.from(new Uint8Array(bytes)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function captchaOk(token: unknown, req: Request): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  // Without a secret the CAPTCHA step is skipped; honeypot, timing and rate limit still apply.
  if (!secret) return true;
  if (typeof token !== "string" || token.length === 0 || token.length > 4096) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  const ip = req.headers.get("cf-connecting-ip");
  if (ip) form.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const out = await r.json();
    return out.success === true;
  } catch {
    return false;
  }
}

export type Guarded =
  | { ok: false; response: Response }
  | { ok: true; body: Record<string, unknown>; db: SupabaseClient; bot: boolean };

/**
 * Runs every check that does not depend on the form's own fields.
 * `bot: true` means the honeypot or timing check tripped: the caller answers as if
 * the row was saved, but saves nothing, so automated senders learn nothing.
 */
export async function guard(req: Request, bucket: string, max: number, windowSeconds: number): Promise<Guarded> {
  if (req.method === "OPTIONS") return { ok: false, response: new Response(null, { status: 204, headers: corsHeaders(req) }) };
  if (req.method !== "POST") return { ok: false, response: json(req, 405, { error: "method" }) };
  const origin = (req.headers.get("origin") ?? "").replace(/\/$/, "");
  if (allowedOrigins.length > 0 && !allowedOrigins.includes(origin)) return { ok: false, response: json(req, 403, { error: "origin" }) };
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return { ok: false, response: json(req, 415, { error: "content-type" }) };

  const raw = await req.text();
  if (raw.length > 8000) return { ok: false, response: json(req, 413, { error: "too-large" }) };
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("shape");
    body = parsed;
  } catch {
    return { ok: false, response: json(req, 400, { error: "json" }) };
  }

  const db = admin();
  const { data: allowed, error } = await db.rpc("check_rate_limit", {
    p_bucket: bucket, p_ip_hash: await ipHash(req), p_max: max, p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limit failed", error.message);
    return { ok: false, response: json(req, 500, { error: "server" }) };
  }
  if (allowed !== true) return { ok: false, response: json(req, 429, { error: "rate" }) };

  // Honeypot filled in, or the form was submitted faster than a person can type.
  const elapsed = typeof body.elapsed === "number" ? body.elapsed : 0;
  const bot = (typeof body.website === "string" && body.website.length > 0) || elapsed < 1500;

  if (!bot && !(await captchaOk(body.token, req))) {
    return { ok: false, response: json(req, 422, { fields: { captcha: "err_captcha" } }) };
  }
  return { ok: true, body, db, bot };
}
