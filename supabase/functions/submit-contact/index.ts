// POST /functions/v1/submit-contact
// Saves a contact request. Answers { saved: true } only after the row is stored.
import { clean, guard, json, normalisePhone } from "../_shared/guard.ts";

Deno.serve(async (req) => {
  // At most 5 requests per hour from one address.
  const g = await guard(req, "contact", 5, 3600);
  if (!g.ok) return g.response;
  const { body, db } = g;

  const fields: Record<string, string> = {};
  const name = clean(body.name);
  const phone = normalisePhone(body.phone);
  const message = clean(body.message, { multiline: true });
  const lang = body.lang === "ru" ? "ru" : "ro";
  const page = clean(body.page).slice(0, 200);

  if (name.length < 2 || name.length > 80) fields.name = "err_name";
  if (!phone) fields.phone = "err_phone";
  if (message.length > 1500) fields.message = "err_message_long";
  if (body.consent !== true) fields.consent = "err_consent";
  if (Object.keys(fields).length > 0) return json(req, 422, { fields });

  if (g.bot) return json(req, 200, { saved: true });

  const { error } = await db.from("contact_requests").insert({
    name, phone, message, lang, page, consent_at: new Date().toISOString(),
  });
  if (error) {
    console.error("contact insert failed", error.message);
    return json(req, 500, { error: "server" });
  }
  return json(req, 200, { saved: true });
});
