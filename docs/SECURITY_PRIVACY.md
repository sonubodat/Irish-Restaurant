# Security and privacy

## Form and API
- Validate on the server; limit body size.
- Honeypot, Turnstile, rate limit.
- Escape user text in emails; never put it in email headers unchecked.
- Do not log guest personal data in production.
- Secrets only in Worker secrets.

## Site
HTTPS, security headers (CSP, nosniff, referrer policy), dependency check before release.

## Guest data
Phase 1 stores nothing on a server; requests live in the restaurant's mailbox and Resend logs. The privacy page says what is collected, why, who processes it and how to ask for deletion. Analytics needs consent. Jobs applications go by email; collect no sensitive details.

## Alcohol
Footer notice: alcohol is served to guests 21 and over.

## Payments (Phase 2)
Use Stripe Checkout so card data never touches this site.

## Consent and logs
Analytics off until consent; withdrawable from the footer. State data retention in the privacy policy; restaurant approves it. Logs hold request ID, step and status only.
