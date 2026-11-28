# Architecture

## Phases

1. Audit: done. There was no previous code to reuse.
2. Architecture and design: done (this document).
3. Public site: done. 92 pages, both languages.
4. Backend (Supabase): next. Needs access to the AIM Construct project.
5. Admin panel (`/admin`, deployed as a second Cloudflare Pages project on `admin.<domain>`).
6. Testing and security review.
7. Deployment.

## Data model (Phase 4)

| Table | Purpose |
|---|---|
| `admins` | `user_id` of each administrator. Checked by `is_admin()` in every policy. |
| `site_settings` | Contact links, design tokens (validated colours, font pair from a fixed list), home section order. |
| `content_blocks` | Keyed bilingual texts with a `needs_review` flag. |
| `service_categories`, `services`, `service_content` | Catalogue. `is_active` hides a service without deleting it. |
| `gallery_projects`, `gallery_images` | Gallery. Files in a Storage bucket: public read, admin write, type and size limited. |
| `reviews` | `pending` / `approved` / `rejected`. Public can read `approved` only. |
| `contact_requests` | `new` / `in_progress` / `done`. Admin only. |
| `publish_versions` | Full content snapshot per publication, for rollback. |
| `activity_log`, `rate_limits` | Recent admin activity; hashed-IP counters for the public forms. |

Visitors never write to a table directly. `submit-contact` and `submit-review`
validate input, verify Turnstile, check the honeypot and the rate limit, then insert
with the service role. The service-role key exists only as an Edge Function secret.

## Publishing

`build/source.mjs` is the single place that decides where content comes from. Today
it reads `content/`. In Phase 4 it will read the latest row of `publish_versions`
when `SUPABASE_URL` is set, falling back to `content/`. "Publish" in the admin
panel writes a snapshot and calls the Cloudflare Pages deploy hook from an Edge
Function. Preview renders the same templates in the admin's browser from draft data.

## Open items for the owner

- Legal name, IDNO, address and email (legal pages show visible placeholders until set).
- "Glaf": the installation page treats it as the exterior sill and drip edge
  (RU "отлив"), the finishing page as the reveal around the opening (RU "откосы").
  Confirm which meaning is intended for "Montare glafuri".
- No photos yet for the seven woodwork services; a neutral panel is shown.
- Service texts and Russian trade terms are initial drafts written without
  invented specifications; they should be read by the owner and a native Russian speaker.
- The logo was redrawn as vector lines from the supplied image and recoloured to
  Silver Metallic. Supply the original vector file if one exists.
