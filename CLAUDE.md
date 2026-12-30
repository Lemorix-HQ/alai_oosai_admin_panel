@AGENTS.md

---

## Git workflow

Branch from an up-to-date `feature/dev` (`<type>/<short-name>`), push every commit to the branch's own origin, and when the work is done and tested merge it into `feature/dev`. Never merge into `dev` or `main` and never open a PR against them: those merges build images and belong to the repo owner. Full rules: the root `CLAUDE.md` of the hub, "Git workflow".

---

# Alai Oosai Admin Panel — Developer Reference

## Stack
- **Next.js 16.2.2** (Turbopack), React 19, Tailwind CSS 4
- **TanStack Query v5** — server actions are used as `queryFn` / `mutationFn` (no axios/fetch in client components)
- **Formik** — `useFormik`, mostly with an inline `validate` function. Yup schemas in
  `src/validations/` back the login, forgot-password and set-password forms
  (`validationSchema`); don't add Yup elsewhere without reason.
- **JWT** stored in an httpOnly cookie named by `AUTH_COOKIE` (`src/session/cookie.ts`); decoded with `jwt-decode`

---

## CRITICAL: Next.js 16 Breaking Changes

### `'use server'` files must use named `async function` exports
Arrow-function exports in `'use server'` files are **NOT allowed** in Next.js 16. Always use:
```ts
// CORRECT
export async function myAction() { ... }

// WRONG — will fail
export const myAction = async () => { ... }
```

### `cookies()` is async
```ts
const cookieStore = await cookies(); // NOT cookies()
```

### No `revalidateTag` in action files
Next.js 16 changed the `revalidateTag` signature. Do NOT use it. Client-side cache invalidation is handled by TanStack Query's `queryClient.invalidateQueries()` in mutation `onSuccess` callbacks.

---

## Backend response shape

The backend's `ResponseTransformInterceptor` is **disabled** (commented out in
`alai_oosai_backend/src/main.ts`). Successful and service-level-failure responses arrive as
the service returned them:
```json
{ "success": true, "message": "...", "data": ... }
```
Errors thrown by guards, validation or `NotFound…` come from the exception filter:
```json
{ "statusCode": 400, "message": "...", "error": "Bad Request", "path": "...", "timestamp": "..." }
```

`src/services/api.ts` handles every shape:
- If `'response' in raw` → return `raw.response` (kept in case the wrapper is re-enabled)
- If `'statusCode' in raw` → map to `{ success: false, message }`
- Otherwise → return the body as is

**Never** return raw `res.json()` from an action — always go through `api.ts`.

---

## Architecture Rules

### Server actions are the only way to call the backend
All API calls go through `src/services/api.ts` (`getRequest`, `postRequest`, `patchRequest`, `deleteRequest`). This file has `'use server'` at the top. **Never import `patchRequest` / `getRequest` / etc. in a client component** — it will break the server action boundary.

Client components must call server actions from `src/actions/*.actions.ts`.

### Authentication
- Cookie name: `AUTH_COOKIE` from `src/session/cookie.ts` — `admin_token` by default,
  or whatever `AUTH_COOKIE_NAME` is set to. Never hardcode it. Browsers match cookies
  by host and ignore the port, so the test panel on localhost:3401 would otherwise
  share a session with the dev panel on localhost:3001 while their APIs sign tokens
  with different secrets.
- `GET /logout` clears the cookie. The dashboard layout redirects there, not to
  `/login`, when `/auth/me` rejects the token — a Server Component cannot delete a
  cookie, and `/login` with a cookie still set bounces back to `/` and loops.
- JWT payload shape: `{ sub, phone, account_type, name, parish_id?, iat, exp }` (`parish_id` absent for `super_admin`). Permissions, scope, member and family come from `GET /auth/me`, never from the token.
- Edge auth lives in **`proxy.ts` at the repo root** — Next 16's rename of
  `middleware`. There is no `src/middleware.ts`. It answers only "is there a cookie":
  it does not decode the JWT, because the cookie carries a token rather than a
  permission set and re-deriving one at the edge would put a second, drifting copy of
  the rules in front of the real one.
- **A new public page needs two entries, not one.** `PUBLIC_PATHS` in `proxy.ts` is
  matched by **prefix**, so `/foo` also makes `/foo/anything` public — keep a public
  flow on one route segment with its steps in client state. And `/api/transliterate`
  is inside the proxy matcher and is *not* public, so Tamil typing on an
  unauthenticated page redirects to `/login`. It has never bitten because the four
  existing public pages (`/login`, `/forgot-password`, `/accept-invite`,
  `/reset-password`) all use plain `<input>`. `/family-update` is the first page that
  needed it, and both entries are now in the list.
- **A public page that is also usable while signed in needs a THIRD entry.** `TOKEN_PATHS`
  in `proxy.ts` exempts a path from the "signed in? go to the dashboard" redirect.
  `/accept-invite` and `/reset-password` are there because a link token addresses an
  account rather than whoever is signed in; `/family-update` is there because the
  household's form belongs to whoever is sitting at the machine — typically an Anbiyam
  head's own laptop, signed in as himself, handed to a family. Miss this and the page
  serves 200 to curl and redirects to the dashboard in a real browser.
- `src/services/api.ts` takes an `AuthMode` — `'session'` (default), `'sitting'` or
  `'none'`. The sitting token is the public form's, kept in `SITTING_COOKIE` and scoped to
  `/family-update`. Callers never pass a raw token: cookie handling stays in that one
  file.
- **A component that both staff and the public form use takes an `audience`, not a token.**
  `LookupCombobox` is the one case: `audience="household"` sends it to
  `/self-service/lookups/:kind` with the sitting token instead of `/schools` and friends,
  which need `member.read`. The audience is part of the TanStack Query key — the two routes
  answer with different page sizes and the public one is active-only, so one cache entry
  must not serve both.

---

## Backend API Constraints (verified against NestJS source)

### Events (`/events`)
| Route | Method | Body | Notes |
|-------|--------|------|-------|
| `/events/admin` | GET | query params: `page`, `limit`, `type`, `search` | Requires JWT |
| `/events/:id` | GET | — | Requires JWT |
| `/events` | POST | `multipart/form-data` | Fields: `title`, `description`, `place`, `time`, `conductorName`, `type`, `tags` (repeated key, NOT `tags[]`), `ctaText?`, `image?` (file, max 5MB) |
| `/events/:id` | PATCH | **JSON only** | No `FileInterceptor` — image cannot be updated. Fields: `title?`, `description?`, `place?`, `time?`, `conductorName?`, `type?`, `tags?` (array), `ctaText?` |
| `/events/:id` | DELETE | — | Requires JWT |

**Tags FormData key**: Use repeated `tags` key, NOT `tags[]`:
```ts
tagArr.forEach((tag) => formData.append("tags", tag)); // CORRECT
tagArr.forEach((tag) => formData.append("tags[]", tag)); // WRONG
```

### Announcements (`/announcements`)
| Route | Method | Notes |
|-------|--------|-------|
| `/announcements` | POST | `multipart/form-data`. Fields: `title`, `description`, `time`, `image?`, `video?`, `voiceNote?` |
| `/announcements/admin` | GET | Admin list |

**Missing routes (do not implement):** `GET /:id`, `PATCH /:id`, `DELETE /:id` — these do not exist in the backend. The edit page at `/announcements/[id]/edit` redirects back to `/announcements`.

### Reports (`/reports`)
| Route | Method | Notes |
|-------|--------|-------|
| `/reports` | POST | `multipart/form-data`. Fields: `title`, `description`, `pdf` (file, required, max 20MB) |
| `/reports/admin` | GET | Admin list |
| `/reports/:id` | PATCH | **JSON only**: `{ title?, description? }`. PDF cannot be re-uploaded on edit. |
| `/reports/:id` | DELETE | — |

**Missing route:** `GET /reports/:id` does not exist. The edit page loads from the full admin list and filters by ID client-side.

### Upload (`/upload`)
| Route | Method | Permission | Notes |
|-------|--------|------------|-------|
| `/upload/parish/logo` | POST | `parish.update` | `multipart/form-data`, field `file`, image only, max 5MB. Returns `{ url }` — attach it yourself with `PATCH /parishes/:id { logo: url }`. |
| `/upload/member/photo` | POST | `member.update` | Same shape. Returns `{ url }` — attach with `PATCH /members/:id { photo: url }`. |
| `/upload/staff/photo` | POST | — (self-scoped by account type) | **Takes no id.** Resolves the caller from the JWT and writes `BaseUser.photo` itself, in the same request — there is no follow-up PATCH, and nothing is returned to attach. |

Two traps worth knowing before you build against these:
- `PATCH /parishes/:id` — the one you attach a logo URL with — calls `assertSuperAdmin`
  regardless of `parish.update`. A priest who can successfully upload the logo is still
  refused at the attach step; surface that refusal, don't treat the upload as the save.
- `/upload/staff/photo` has no `@RequirePermissions` — it is restricted to
  `parish_staff`/`super_admin` by account type in the handler, not by the permissions
  table, and it saves on upload rather than waiting for a PATCH.

### Auth (`/auth`)
- `POST /auth/send-otp` — body: `{ phone_number: string }` (**underscore**, not `phone`)
- `POST /auth/verify-otp` — body: `{ phone_number: string, otp: number }` (**`otp` must be a number**, not string — backend uses `@IsNumber()`)

### Users (`/users`)
- `PATCH /users/:id` — JSON body: `{ name: string }`. Uses JWT middleware (not Passport guard).

### Parishes (`/parishes`)
- `GET /parishes/:id` — needs a session with `parish.read`, and answers in the standard `{ success, data }` shape. `getParishNameAction` in `src/actions/parishes.actions.ts` reads `data.name` and still falls back to the old bare `{ _id, name }` shape.

### Sodalities (`/sodalities`)
- Parish-wide, not Anbiyam-scoped — a sodality is a parish association (Legion of Mary,
  Sacred Heart Sodality), not a place. `sodality.manage` / `sodality.read` / `sodality.member.manage`.
- `GET /sodalities` — paginated, `with_counts=true` adds `member_count` per row.
- `GET /sodalities/:id/candidates?q=` — the member picker for enrolment. Guarded by
  `sodality.member.manage`, **not** `member.read` — it returns only `{ _id, name, name_ta, family_code }`,
  never a phone or date of birth, so an animator role never needs the open census.
- `POST /sodalities/:id/members` enrols; `POST /sodalities/:id/members/:membershipId/leave` ends a
  membership (sets `left_on`, never deletes). `GET /sodalities/:id/members?include_past=true` shows
  former members too.
- `DELETE /sodalities/:id` is refused while an active member remains.
- `GET /me/sodalities` — a parishioner's own memberships, `sodality.read.own`.

---

## File Structure Reference

```
proxy.ts                     # edge auth: PUBLIC_PATHS, TOKEN_PATHS (Next 16 "middleware")
app/
├── (auth)/                  # login, forgot-password, accept-invite, reset-password, family-update (public)
├── (dashboard)/             # every staff page; layout.tsx loads the session (getSession → /auth/me)
├── verify/[code]/           # public certificate check
├── logout/route.ts          # clears the session cookie
└── api/                     # office file-download proxy, Tamil transliterate
src/
├── services/api.ts          # 'use server' — all fetch logic, AuthMode (session | sitting | none), response unwrapping
├── actions/                 # one file per backend area: access, announcements, auth, calendar, events,
│                            # families, gatherings, liturgy, lookups, office, parishes, pastoral, reports,
│                            # self-service, sheets, sodalities, structure, upload, users (.actions.ts)
├── hooks/                   # TanStack Query wrappers: useAccess, useAnnouncements, useEvents, useFamilies,
│                            # useGatherings, useLiturgy, useLookups, useMasterData, useOffice, useParishCalendar,
│                            # useParishes, usePastoral, useReports, useSelfService, useSodalities, useStructure
├── session/                 # cookie.ts, session.ts, SessionProvider, permissions.ts (P), PermissionGate
├── config/navigation.ts     # sidebar, filtered by permissions
├── lib/                     # domain-labels (Tamil kinship), labels, permission-help
├── types/                   # index, domain, office, liturgy, calendar
└── validations/             # Yup schemas for the auth forms and older content forms
components/                  # ui/ (shared), layout/, and one folder per feature
lib/utils.ts                 # formatDate and friends — the only date formatter
```

Notes kept from before: `UpdateEventPayload` / `UpdateReportPayload` are exported from
their action files; `useAnnouncements` has no update/delete hooks; `useReports` has no
`useReport(id)`. Page-by-page detail is in the hub's `wiki/admin/`.

---

## Theme (colours, dark mode, elevation)

Lourdes blue (from the app icon), light and dark. **Every colour and shadow is a token
in `app/globals.css`** — `:root` is light, `.dark` is dark. A hex or `rgb()` anywhere else
fails `npm run lint:colors` (run it before committing).

- Tailwind: `bg-primary`, `text-on-surface`, `text-on-surface-variant`, `border-outline-variant`,
  `bg-surface-container-lowest` (cards), `bg-error-container`, `shadow-md` … Inline styles:
  `style={{ color: "var(--primary)" }}`; with alpha: `color-mix(in srgb, var(--error) 30%, transparent)`.
- Solid fills use `--primary` + `--on-primary` (never the icon's pale blue under white text).
  Status is green/yellow/red (`--success`, `--warning`, `--error` and their `-container` /
  `on-…-container` pairs), never blue. Categorical badges: `--purple|pink|orange|cyan-container`.
- Dark mode: `ThemeProvider` (`src/theme/`) toggles `.dark` on `<html>`; an inline script in
  `app/layout.tsx` sets it before paint; choice in `localStorage.theme`, default = OS. Do not write
  `dark:` variants — tokens flip by themselves.
- Elevation: `shadow-sm|md|lg|xl` are remapped to `--elev-1…4` (blue-tinted, layered). Hover lift:
  `.lift` (cards) and `.lift-sm` (buttons) — off under reduced motion.
- Printed sheets carry `.force-light`; the provider also drops `.dark` during `beforeprint`.
- Canvas/`<meta>`/standalone HTML cannot read CSS variables — use a literal only there, with a
  comment and an allow-list entry in `scripts/check-color-literals.mjs`.
- To add a colour: add the variable to `:root` **and** `.dark`, then a `--color-…` line in `@theme inline`.

## Environment variables

All are read **on the server, at runtime**, in the file that uses them. None is `NEXT_PUBLIC_`:
that prefix inlines the value at build time, and one image runs as dev, test and prod. Set them
in the compose file's `environment:` block (prod: `alai-oosai-deploy/docker-compose.prod.yml`), or
in `.env` (git-ignored) for `npm run dev`. A value the browser needs is added to a server action's
answer — `PANEL_URL` becomes `verify_url` in the print actions in `src/actions/office.actions.ts`.

| Variable | Purpose |
|---|---|
| `API_URL` | Read in `src/services/api.ts` and the file-download route. The API as seen from the panel's own server process — `http://api:3000` inside Docker, `http://localhost:3000` for `npm run dev`. Default `http://localhost:3000`. |
| `PANEL_URL` | Read in `src/actions/office.actions.ts`. Public address printed on certificates and letters, and encoded in their QR, e.g. `https://admin.alaiosai.in`. Unset: the address the printing browser is on — wrong when printing from localhost or an internal host. |
| `CLIENT_IP_HEADER` | Read in `src/services/api.ts`. Name of the header the panel's own reverse proxy **sets** to the visitor's IP (`x-real-ip` with Caddy `header_up X-Real-IP {remote_host}` or nginx `proxy_set_header X-Real-IP $remote_addr;`, or `cf-connecting-ip` behind Cloudflare). Its value, if a valid IP, is forwarded as `x-forwarded-for` on the public verify call so the API throttles per visitor. Never name `x-forwarded-for` here: the visitor controls its leftmost entry. Unset: nothing is forwarded and every visitor shares the panel's limit. |
| `AUTH_COOKIE_NAME` | Read in `src/session/cookie.ts`. Session cookie name, default `admin_token`. Set differently per stack sharing a host. |

## Common Pitfalls

1. **Edit event sends FormData** — `PATCH /events/:id` is JSON-only. Use `UpdateEventPayload` object.
2. **Edit report sends FormData** — `PATCH /reports/:id` is JSON-only. Use `UpdateReportPayload` object.
3. **Announcement delete/edit** — backend has no these routes. Do not add them.
4. **`useReport(id)` hook** — does not exist (no `GET /reports/:id`). Filter from `useAdminReports()` list.
5. **`useAnnouncement`, `useUpdateAnnouncement`, `useDeleteAnnouncement`** — do not exist. Do not recreate.
6. **ProfileForm** — must use `updateUserNameAction` from `src/actions/users.actions.ts`, NOT import `patchRequest` directly.
7. **`requests/new` builds a payload `apply()` cannot read.** `app/(dashboard)/requests/new/page.tsx`
   collapses every change-request type except `add_member` into `payload = { details: "..." }`,
   but the backend's `apply()` reads `family`, `member_id` and `to_anbiyam_id`. An
   `update_details`, `transfer_family` or `mark_deceased` raised from the panel can be
   verified and approved and then fails at the last step. Known issue #7 in
   `docs/planning/PROJECT_TRACKER.md`.

---

## The public family-update form

Moved out of the root `CLAUDE.md` on 6 October 2026 — panel-only, so it belongs
here. The feature as a whole is `docs/architecture/SELF_SERVICE.md`; what each
person sees is `docs/domain/self_service_flow.md`.

**It is a phone page.** Almost every parishioner reaching it is on one, so the
form carries a `.touch-form` scope (`app/globals.css`): **16px inputs**, because
below that iOS Safari zooms the whole page the moment a field is focused and the
reader has to pan back to find the label; 48px field heights and 44px buttons for
thumbs; and labels in sentence case at 13px, because the shared 12px uppercase
`tracking-wider` label pulls Tamil glyphs apart at the joins that carry their
meaning. Verified with nothing overflowing at 360px **or 320px**.

**Do not reuse `components/families/MemberFields.tsx`.** It renders the schooling,
college and work blocks in both of its modes by design, and each is a
`LookupCombobox` hitting a route that needs `member.read` — three 403s on a public
page. `components/self-service/HouseholdMemberFields.tsx` is the narrower set a
household can answer about itself.

**Its Tamil has not been read by a Tamil speaker.** The kinship terms come from
`domain-labels.ts`; the rest — including the fourteen industry names in
`INDUSTRY_TA` — should be checked before this is put in front of a parish.

**A block switched off must send an explicit `null`.** That is the removal, and
`JSON.stringify` drops `undefined`. "Switched on with nothing picked" would
otherwise send the same thing and erase what is on the record, so
`draftActivityError` refuses that submit.
