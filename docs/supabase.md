# Supabase setup

Project: `sfvgacxzxetpxkkkqwzg`. Everything in `supabase/` is applied by the
Supabase GitHub integration when `main` changes.

## What is in the repository

| Path | Purpose |
|---|---|
| `supabase/migrations/20261128170000_schema.sql` | Tables, row-level security, functions, the `gallery` storage bucket |
| `supabase/migrations/20261128170100_seed.sql` | Initial content, generated from `content/` by `node build/seed.mjs` |
| `supabase/functions/submit-contact` | Saves a contact request |
| `supabase/functions/submit-review` | Saves a review as `pending` |
| `supabase/functions/_shared/guard.ts` | Origin check, honeypot, Turnstile, rate limit, input cleaning |

## One-time steps in the Supabase dashboard

1. **Check the integration.** Project Settings > Integrations > GitHub: the
   repository is `danai33/aim-construct-2`, the Supabase directory is `supabase`,
   and deploying to production on push to `main` is on. Then open Database >
   Migrations and confirm both migrations are listed.
2. **Check the functions.** Edge Functions should list `submit-contact` and
   `submit-review`. If it does not, deploy them from a computer with the CLI:

   ```bash
   supabase functions deploy submit-contact submit-review --project-ref sfvgacxzxetpxkkkqwzg
   ```

3. **Set the function secrets** (Edge Functions > Secrets). These never go in the repository.

   | Name | Value |
   |---|---|
   | `IP_HASH_SALT` | Any long random string. Used to hash visitor IPs for rate limiting. |
   | `ALLOWED_ORIGINS` | The site addresses allowed to call the forms, comma separated, e.g. `https://example.md,https://www.example.md` |
   | `TURNSTILE_SECRET_KEY` | The secret half of the Cloudflare Turnstile key. Until it is set the CAPTCHA step is skipped; the honeypot, timing check and rate limit still apply. |

4. **Turn off public sign-ups.** Authentication > Sign In / Providers > disable
   "Allow new users to sign up". The site has no visitor accounts.
5. **Create the administrator.** Authentication > Users > Add user, with the
   owner's email and a strong password. Then in the SQL editor:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'OWNER_EMAIL_HERE';
   ```

   Being signed in is not enough to administer the site: every policy checks
   `public.is_admin()`, which reads this table. The table cannot be changed from
   the browser, not even by an administrator.

## Connecting the public site

Set these in Cloudflare Pages and rebuild (all three are public values):

| Variable | Where to find it |
|---|---|
| `SUPABASE_URL` | `https://sfvgacxzxetpxkkkqwzg.supabase.co` |
| `SUPABASE_ANON_KEY` | Project Settings > API keys > publishable (anon) key |
| `TURNSTILE_SITE_KEY` | Cloudflare > Turnstile > the site key |

With them set, the build reads the published snapshot and the approved reviews from
the database, and the forms post to the Edge Functions.

## How access is enforced

| Who | Can do |
|---|---|
| Visitor (anon key) | Read the published snapshot and approved reviews. Nothing else: no table inserts, no drafts, no contact requests. |
| Signed-in user who is not in `admins` | The same as a visitor. |
| Administrator | Edit content, moderate reviews, handle contact requests, manage gallery files, publish, restore a version. |
| Edge Functions (service role) | Insert contact requests and pending reviews, count rate-limit hits. |

These rules were exercised on a local PostgreSQL 16 with stand-ins for the Supabase
roles before the first push. The Edge Functions were not run locally; test them
against the real project after the first deploy (see `README.md`).

## Data retention

`rate_limits` rows are deleted automatically after a day. Contact requests are
deleted by the administrator; the privacy policy states 12 months.
