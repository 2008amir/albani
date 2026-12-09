<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Exam RLS uses a caller-scoped definer helper to break result-policy cycles; Updated Students validates forms and never exposes passwords, because hashes are irreversible.
- tsconfig relaxes noImplicitReturns, exactOptionalPropertyTypes, noUncheckedIndexedAccess and noPropertyAccessFromIndexSignature: the imported eco-registration editor and the large admin UI are written against standard strict mode.
- All authorization lives in the database (`public.can(uid, module, action)`, RLS, SECURITY DEFINER RPCs) or in `src/routes/api/public/portal-actions.ts`, which verifies the bearer token and calls `can`/`has_role` before privileged work; UI permission checks are cosmetic only.
- Headmaster assignments live in `headmaster_departments`; restrictive RLS, guarded RPCs and portal-action resource checks enforce department boundaries, while shared website/configuration writes remain admin-only because those records have no department owner.
- Payment accounts are selected and saved by department, never by the legacy singleton ID, so student payment destinations cannot drift between departments.
- Accounts that need auth-admin APIs (teacher/student/headmaster creation, suspension via ban, password resets) call the Lovable-hosted `/api/public/portal-actions` endpoint through browser-safe wrappers in `src/lib/admin.functions.ts`; Vercel needs no service-role key, and everything else uses the browser client under RLS.
- New auth users get role from `raw_app_meta_data.initial_role`, defaulting to `student`.
- Students sign in with reg number mapped to a synthetic email (`studentEmail()` in `src/lib/school.ts`).
- Website media lives in the private `media` bucket and is served through `/api/public/media/*` (workspace blocks public buckets); payment proofs live in private `payment-proofs` and are read via signed URLs.
- The rich-text editor is the eco-registration `RichEditor` (Tiptap) copied into `src/components/editor/`; render saved HTML only via `RichContent` (sanitized with DOMPurify).
- Academic years are classes; exam class_year_ids defines department-wide scope. TeacherExamSheet saves via guarded sheet RPCs, so drafts persist and incomplete sheets cannot submit.
- Teacher dashboard classes are derived from assignments, not student rows, so empty assigned classes remain visible.
- Teacher class rosters use a narrow authenticated RPC that checks active teacher assignments and returns only names, registration numbers and statuses, preserving ordinary student RLS.
- Mark input updates merge against the latest edit state, preventing one field from overwriting the other during rapid entry.
- Portal presentation uses the shared FilterToolbar and school-portal-scoped styles; this keeps filters compact without changing public pages, editor controls or authorization.
- Uploaded homepage photography and branding use CDN asset pointers, with the long-form school story in a separate public component; this keeps media out of source history and the homepage maintainable.
- Resolve Lovable CDN image paths through `assetUrl` at display time, including rich content, so external hosts use the publicly reachable asset origin without changing private media/proof URLs.
- Gallery captions store the English title on the first line and Arabic subtitle on following lines; public and admin views split the same field to preserve compatibility with existing photos.
- Student profile forms live in `student_forms` (one row per student, validated by `studentFormSchema` in `src/lib/student-form.ts`); a missing row drives the portal "update your profile" popup.
- School rules text is the `site_pages` row with slug `school-rules`, editable by anyone with students:edit.
- There is one fee type, the recurring school fee, managed on `/app/fees` (`/app/registration-fees` redirects there); the first fee period starts one billing cycle after `enrolled_at`, so new students owe nothing and are hidden from the admin ledger until then.
- Only `can(uid,'results','add')` (admin/permitted headmaster) may create exams; teachers only pick an open ("Recording started") exam and enter marks.
- Student PDFs (ID card at ID-1 85.6×53.98mm, multi-page A4 form) are captured from on-page previews via `src/lib/pdf-export.ts`, which lazy-loads jspdf/html2canvas-pro so SSR never imports them.
- QR student pages use an exact-registration read-only RPC rather than anonymous table access, keeping unrelated profile fields and writes private; card QR links use the current website origin.
- Student passport photos are stored in the `media` bucket under `student-photos/<student_id>/` (set via `set_my_photo` RPC, `students.photo_path`) and served via `/api/public/media/*`, because the QR page is public by the user's choice.
- Undertaking bodies are `site_pages` rows `parent-undertaking` / `student-undertaking`; the "I, …," opening is fixed in code (`undertakingHtml`) so names are always filled in.
- Live updates: one app-wide realtime listener (`src/hooks/use-live-updates.ts`) invalidates all queries and the router on changes to published tables; add new user-visible tables to both the publication and its TABLES list.
- Push: notifications rows are the single source; DB triggers create them and an AFTER INSERT statement trigger rings `/api/public/push-dispatch` (URL in `app_config.push_dispatch_url`), which claims `push_status='pending'` rows and sends Web Push with VAPID secrets; `public/push-sw.js` is the messaging worker, not an app-shell cache.
- Public SEO origin (canonical, og:url, sitemap, robots) is https://www.albanikatsina.uk; the portal API URL stays on the Lovable host.
- Sitemap is router-derived (`src/lib/sitemap.ts` + `src/routes/sitemap[.]xml.ts`): every route sets `staticData.sitemap`; `_authenticated` is "exclude-subtree"; published news/programmes are queried with the public key so Google sees only public pages.

- Deleting a student goes through portal-actions `deleteStudent` → `delete_student_record` RPC; freed reg numbers go to `reg_no_pool` and `next_reg_no` reuses the smallest first, so numbers stay gap-free as the school asked.
- The ID card design lives only in `src/components/app/StudentIdCard.tsx`; student and staff pages both export it through `exportIdCardA4` (front and back on one A4 row at ID-1 size), so every download prints identically.
- Undertaking openings (`parentPrefix`/`studentPrefix`) are in Hausa to match the Hausa bodies the school saved in `site_pages`.
