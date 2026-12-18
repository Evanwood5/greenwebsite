# Security

How Greenify protects data: which API routes exist, what the app calls straight from the browser, and what the Supabase database rules are meant to stop. Last reviewed 2026-12-16.

Status key: **Live** means deployed and tested. **Planned** means drafted or agreed, not applied yet.

## How the pieces fit

- The browser talks to Supabase **directly** for most data (saved jobs, preferences, profile, job postings). Supabase database rules decide what each request may do.
- A small set of Next.js API routes (`app/api`) handle things that need a server: resume processing, org sync, confirmation emails, and a few shared lists.
- Cloudflare Access currently gates the whole site (whitelist page). It does not cover the `*.vercel.app` addresses.
- The Supabase **anon key** is public by design. It ships in the browser and anyone can copy it. Protection comes from the database rules, never from hiding the key.
- The **service-role key** bypasses every database rule. It lives only in server code and `.env` (`lib/db/supabase-admin.ts`) and must never reach the browser or a `NEXT_PUBLIC_` variable.

## API routes (`app/api`)

| Route | Method | Purpose | Who may call it | Status |
| --- | --- | --- | --- | --- |
| `analytics/business`, `engineering`, `health`, `science`, `tech`, `subcategory-trends` | GET | Job counts per field | Signed-in users | Live. The app itself reads this data directly (see below), so these routes look unused and could be deleted. |
| `cities` | GET | City lists for dropdowns | Signed-in users | Live. Reads with the service role. |
| `companies/locations` | GET | Cities for one company | Signed-in users | Live. Reads with the service role. |
| `companies/tracked` | GET | Names of watched companies | Signed-in users | Live. Reads with the service role. |
| `saved-jobs/[id]` | PATCH, DELETE | Edit or remove a saved job | Signed-in user, own rows only | Live. Filters by user ID, and database rules apply as a second layer. |
| `profile/sync-org` | POST | Set the profile's `org_id` | Signed-in user, own profile only | Live. Checks the token matches the user ID and that the org exists. |
| `resume/upload` | POST | Strip personal info and save resume text | Signed-in user | Live. Checks token, PDF type, 2 MB limit and PDF header bytes. User ID comes from the token, not the request. |
| `auth/send-confirmation` | POST | Resend the signup code | Anyone (must stay public) | Live, but needs a rate limit and Turnstile. |

Rules for every route:
- Call `requireUser(request)` from `lib/auth/require-user.ts` first. No valid token returns 401.
- Take the user ID from the verified token, never from the request body.
- Return generic error messages. Log details on the server only.
- Never mark an authenticated response `public` in `Cache-Control`. A shared cache would serve it to signed-out visitors. Use `private`.
- Browser code calls these routes with `authFetch` from `lib/utils/authFetch.ts`, which adds the Bearer token.

## Direct database calls from the browser

These skip the API routes. Their only protection is the database rules.

| Table | Used for | Access the app needs |
| --- | --- | --- |
| `saved_jobs` | Saved jobs list | Read and write own rows |
| `profiles` | Resume status, org, terms acceptance | Read own row. Write `org_id`, `resume`, `terms_accepted_at` |
| `user_job_preferences` | Job preferences | Read and write own rows |
| `user_company_preferences` | Tracked company preferences | Read and write own rows |
| `job_postings_ingest` | Jobs and analytics pages | Read only |
| `job_field_counts` | Field and subcategory lookup | Read only |
| `user_job_matches`, `user_company_matches` | Match results | Read own rows only |
| `orgs` | Organization dropdown at signup | Read only, needed before login |

Supabase Auth calls (sign up, sign in, verify code, session, sign out) also go straight from the browser to Supabase.

## Database rules (Supabase)

Row-level security (RLS) is **enabled on all 14 public tables**. A policy decides which rows a request may touch. RLS works on rows only, so it cannot limit which columns a user edits.

| Group | Tables | Rule in place |
| --- | --- | --- |
| Own rows | `profiles`, `saved_jobs`, `user_job_preferences`, `user_company_preferences` | `auth.uid() = user_id` |
| Own rows, read only | `user_job_matches`, `user_company_matches` | Select where `auth.uid() = user_id` |
| Public read | `job_postings_ingest`, `job_field_counts`, `michigan_cities`, `orgs` | Select allowed for everyone, signed in or not |
| Backend only | `companies`, `job_rejections`, `run_logs`, `scraper_logs` | Service role only |

Storage: the `resumes` bucket is private, limited to 2 MB and PDF, with per-user folder policies.

### Known gaps (as of 2026-12-16)

1. **Signed-out users can read job data.** `job_postings_ingest`, `job_field_counts` and `michigan_cities` allow reads without login. Anyone with the public anon key can download them.
2. **The anon role holds write privileges** on every table. RLS blocks them today, but removing them adds a second lock.
3. **Users can edit any column of their own profile**, including `premium`, `email` and `terms_accepted_at`, because RLS cannot limit columns.
4. **`handle_new_verified_user()` can be called through the API** by anyone. It should only run as a trigger.
5. **Signed-in users can still read the whole job table** and could page through it with a script. An API layer with row caps and rate limits would fix this if it becomes a problem.

### Planned lockdown (drafted, not applied)

- Revoke all `anon` table privileges, keeping read access on `orgs` for signup.
- Revoke all `authenticated` access to the backend-only tables.
- Make job data and match tables read-only for signed-in users.
- On `profiles`, grant insert on `user_id, org_id` and update on only the columns users should edit.
- Move the `terms_accepted_at` write to a server route, then remove that column from the grant.
- Revoke execute on `handle_new_verified_user()` from `PUBLIC`, `anon` and `authenticated`.
- Test on the Dev project first, then Prod.

## Testing

- Signed out: every API route returns 401, except `send-confirmation`.
- Signed out: a request to the Supabase REST API with only the anon key must not return `job_postings_ingest` rows after the lockdown.
- Account A must not read or change account B's profile, saved jobs, preferences, matches or resume folder.
- Account A must not change its own `premium`, `email` or `user_id`.
- A POST on read-only routes must return 405.
- Use Dev test accounts only. Never paste tokens or the Cloudflare cookie into the repo.

## Related

- Full pre-launch security and legal checklist is kept in the project docs.
- Never commit `.env`, Postman environment files, tokens or cookies.
