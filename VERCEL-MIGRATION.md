# JT GROUP — Vercel production cutover runbook

Cutover executed 30 December 2026. The public site https://jtgroupbenin.com is now served by Vercel over HTTPS. The repository is JtGroupBenin/jtgroupbenin. Vercel project: JETOUR Benin → jtgroupbenin. Keep the existing Squarespace registrar and DNS, and retain the Netlify project and OAuth credentials until the new hosting and rollback have been validated. Do not switch nameservers.

## Verification completed on the protected migration branch

- 12 public pages rendered on Vercel. Layout tests at 320, 390, 768, 1024 and 1366 CSS pixels: 60/60 passed; 825 rendered image elements checked. Mobile browser viewport simulation, not physical hardware.
- Actual browser interactions: mobile menu, Escape, six-model accordion, model page navigation, six gallery enlargements and close buttons, six FAQ controls.
- Six brochure URLs return PDF responses; contact/WhatsApp links verified without sending messages or placing calls.
- Preview-only QA tool: /qa-responsive.html. Preview is no-indexed, robots.txt disallows crawlers, analytics disabled. Production excludes the QA tool.
- Seven local OAuth unit/security tests passed; real preview OAuth launch reaches GitHub and invalid requests fail safely. Authenticated administrator successfully saved a harmless settings change via Decap (commit 6f94bdf3874ef516727cfa6354dc38ee050ae419); Vercel deployment dpl_7rC9qs47Tnc7zooPmuAuivB3gkp5 reached READY and the preview legal-page draft marker was verified. The original byte-identical settings file is restored by the next migration commit. No commercial content was changed.
- Netlify CMS still targets main and uses its original OAuth provider; the Vercel preview targets migration/vercel only.
- Vercel legal page uses platform-specific host contact information; the Netlify build retains its original host text. Source for Vercel postal contact: https://vercel.com/legal/privacy-notice (effective 1 June 2026).

## Production preparation (completed)

1. Create separate GitHub OAuth application for production: homepage https://jtgroupbenin.com and exact callback https://jtgroupbenin.com/api/callback. Store the generated ID and secret **only** in Vercel Production environment variables; no secret in Git or chat. See CMS-VERCEL.md.
2. Verify these five production variables: INCLUDE_ADMIN=1, CMS_ORIGIN=https://jtgroupbenin.com, CMS_GIT_BRANCH=main, CMS_GITHUB_CLIENT_ID and CMS_GITHUB_CLIENT_SECRET (sensitive). Preview credentials are separate.
3. Verify current main SHA, reconcile any catalog updates made since the staging branch was created, and remove any test content changes. Review diff and secure explicit cutover approval. Merge migration/vercel into main; Netlify may also rebuild, but its generated CMS and legal host remain compatible.
4. Confirm main Vercel production deployment READY with expected commit. Check all public pages, redirect/rewrite configuration, assets, six brochures, /admin/config.yml (main branch, apex origin), sitemap and robots. Verify no QA page or preview test branding in production. Confirm production Google Analytics and verification meta tags are retained, but don't trigger real contact messages. Login via the production apex cannot be tested until the public domain points to Vercel.
5. Vercel project domain associations: jtgroupbenin.com as primary and www.jtgroupbenin.com as 308 redirect to apex. Before editing DNS, re-read dashboard recommendations and export/screenshot the existing Squarespace DNS zone, including TTLs.

## DNS switch (completed after approval)

Authoritative nameservers checked: nsd1–nsd4.squarespacedns.com. The Vercel domain config reported the current and recommended records below on 30 December 2026. Reconfirm exact rank-1 values immediately before editing in Squarespace.

| Record | Previous Netlify (rollback only) | Active Vercel |
| --- | --- | --- |
| @ A | 75.2.60.5 | 216.150.1.1 and 216.150.16.1 (rank-1 values from this project) |
| www CNAME | jtgroupbenin.netlify.app | c1f7dab2efccf916.vercel-dns-016.com |

Only replace the website A/CNAME records. Do not leave Netlify and Vercel A records active simultaneously. Preserve all email MX, SPF, DKIM, DMARC, verification TXT (Search Console, Apple, other services), unrelated subdomains and nameservers. Inspect existing AAAA/CAA records for web hostname conflicts and only adjust if necessary, with approval. Don't transfer registration.
Official documentation: https://vercel.com/docs/domains/set-up-custom-domain and https://vercel.com/docs/domains/working-with-domains/add-a-domain.

## Post-cutover outcome (30 December 2026)

- Approved migration branch merged via PR #1; merged SHA `2d9b8154c3b235f4137e40cc3b8a11e280cdb52d` deployed as `dpl_5CEMdikHpMU5ypwe8rLTdCQyVzbN` (READY).
- Vercel confirmed both domains verified and correctly configured after JT GROUP changed the three web DNS records at Squarespace. Authoritative nameservers were not transferred. TLS certificate for apex and www issued, auto-renewal enabled; browser HTTPS and www → apex redirect verified.
- All 12 live public pages returned HTTP 200 from Vercel; six brochures returned PDF responses. Sitemap includes 12 pages, robots allows indexing, canonical and Google Analytics/verification meta tags retained. Representative legacy image and extensionless model routes returned 200; preview-only QA route returned 404. All legacy routes were configured, but not every route was individually live-tested.
- Live admin and config returned 200; admin is no-indexed and uses `main` with apex origin. Production OAuth launch reached the correct distinct GitHub app; the JT GROUP administrator confirmed successful dashboard login.
- Production Decap publish confirmed: GitHub main commit `c0daf85a431f46fb95bf6150a41c3b3be49396a9` changed only `legal.hebergeur` semantically (temporary hosting text; meta-verification key ordering also changed). Vercel automatically built deployment `dpl_6C9eppyGsLEJQqnVytQ1gefqzBFR` to READY; live legal page returned 200 and the Vercel host text. The original settings blob `b4d23e9b976b8967a1bfd9faf459a4b63dd9d4ac` is restored in this documentation commit so Netlify rollback retains its own host information. Vercel renders its host text automatically. No commercial content changed.
- Email and verification DNS were not changed as part of the three web-record updates; email records/delivery were not independently tested. Keep Netlify deployment and credentials for rollback during acceptance.

## Post-cutover checklist

- Verify both domains and certificate; test apex HTTPS, www → apex redirect, old URLs, all key pages, images, brochure downloads, sitemap, robots, canonical and analytics.
- Perform production CMS login and a reversible approved save. Confirm GitHub main commit, automatic Vercel deploy, and restored value. Keep GitHub OAuth secret server-side; do not publish any test business changes.
- Verify contact email still works without changing email DNS. Review Search Console, Google Analytics and business verification records. Retain Netlify original deployment/credentials during a monitored transition; disable Netlify auto-deploy only after migration acceptance.

## Rollback

If any critical issue occurs, leave Vercel production in place for debugging and restore the original Squarespace website records: @ A 75.2.60.5, www CNAME jtgroupbenin.netlify.app (and original TTL), leaving all unrelated records alone. Confirm Netlify site's HTTPS, public and CMS pages, domain resolution and email. DNS caches may delay rollback. Original Netlify deployment ID before cutover: 6b358fa4f233475ebd3b7b8c. Original main SHA at handover: 771cba6b5f024f01c9ff5b9eb9909fcfc39d1d0b. Use versioned Git changes, not destructive resets. Do not delete the old hosting project until explicitly approved.
