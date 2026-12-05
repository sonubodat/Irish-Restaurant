# Deployment

Not set up yet. Nothing has been deployed.

1. Client-owned or agency-managed Cloudflare account (agree which).
2. `wrangler.jsonc`: Worker entry `worker/ssr.ts`, assets directory `dist/client`.
3. Set secrets with `wrangler secret put`.
4. Verify the sending domain in Resend (SPF, DKIM, DMARC).
5. `pnpm run build` then `wrangler deploy` to a preview, marked noindex.
6. Client review and checklist.
7. Connect the domain, set `site`, remove noindex, submit the sitemap.

Rollback: `wrangler rollback`.
Handover: quotation term 8 passes ownership on final payment. Domain registration name is still to be agreed (OWNER_TODO).
