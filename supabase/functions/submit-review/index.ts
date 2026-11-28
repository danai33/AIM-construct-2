// POST /functions/v1/submit-review
// Saves a review as "pending". It becomes public only after an admin approves it.
import { clean, guard, json } from "../_shared/guard.ts";

Deno.serve(async (req) => {
  // At most 3 reviews per day from one address.
  const g = await guard(req, "review", 3, 86400);
  if (!g.ok) return g.response;
  const { body, db } = g;

  const fields: Record<string, string> = {};
  const name = clean(body.name);
  const text = clean(body.text, { multiline: true });
  const rating = body.rating;
  const lang = body.lang === "ru" ? "ru" : "ro";

  if (name.length < 2 || name.length > 60) fields.name = "err_name";
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) fields.rating = "err_rating";
  if (text.length < 10) fields.text = "err_review_short";
  else if (text.length > 1000) fields.text = "err_message_long";
  if (body.consent !== true) fields.consent = "err_consent";
  if (Object.keys(fields).length > 0) return json(req, 422, { fields });

  if (g.bot) return json(req, 200, { saved: true });

  const { error } = await db.from("reviews").insert({
    name, rating, body: text, lang, status: "pending", consent_at: new Date().toISOString(),
  });
  if (error) {
    console.error("review insert failed", error.message);
    return json(req, 500, { error: "server" });
  }
  return json(req, 200, { saved: true });
});
