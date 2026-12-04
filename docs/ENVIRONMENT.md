# Environment

Local needs Node and pnpm (Node 26 and pnpm 12 on this machine).

| Variable | Where | Secret |
|---|---|---|
| RESEND_API_KEY | Worker | yes |
| TURNSTILE_SECRET_KEY | Worker | yes |
| RESERVATION_TO | Worker | no |
| RESERVATION_FROM | Worker | no |
| PUBLIC_TURNSTILE_SITE_KEY | site build | no |
| PUBLIC_GA4_ID | site build | no |
| PUBLIC_CLARITY_ID | site build | no |

Phase 2 adds SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (secret), STRIPE_SECRET_KEY (secret), STRIPE_WEBHOOK_SECRET (secret).

Local secrets go in `.dev.vars`, which must be in `.gitignore`. Never commit keys.
