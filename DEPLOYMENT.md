# TerraDecile deployment guide

For the distributed service deployment, see [MICROSERVICES.md](MICROSERVICES.md). The Compose instructions below apply to the standalone image.

## Staging

1. Use a private staging host with a valid TLS certificate. Put a reverse proxy in front of 127.0.0.1:3000. Redirect HTTP to HTTPS, limit request body size, apply distributed IP and identity rate limits, and sanitize forwarded headers at the trusted proxy. Use a single app instance until shared sessions are configured.
2. Supply DB_PASSWORD, SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD and SMTP_FROM through a secrets manager or private environment. SMTP_PORT defaults to 587 with authenticated STARTTLS and server identity verification. Configure sender authorization and test delivery. PUBLIC_URL must be the HTTPS origin without a trailing slash. Do not include a path.
3. Run docker compose config -q and docker compose up --build -d. The container uses SPRING_PROFILES_ACTIVE=prod. Compose creates a private PostgreSQL 16 service and persistent volume. For managed PostgreSQL, use the application image with DB_URL, DB_USER and DB_PASSWORD and require database TLS. Use a least-privilege runtime role with a separately controlled migration account for public hosting.
4. Verify GET /actuator/health. Register a trial over HTTPS. Email verification codes expire in 15 minutes. Test reset from Sign in, one-time invite consumption, scope restrictions, access revocation and trial expiration. Password resets invalidate earlier sessions at the next identity check. Sessions expire after 30 minutes of inactivity.
5. Validate continuity with a backup and restore exercise before importing commercial records. The local profile is for private evaluation only. Never expose its open registration without email verification.

## Stripe subscriptions

Starter is proposed at 49 USD/month for 5 enabled members. Pro is 149 USD/month for 25. Both have the same tools. Trials have 25 seats. The app trial does not collect card data and does not automatically convert. Checking out during a trial starts a paid subscription immediately.

- Create two standard recurring monthly USD prices for 4900 and 14900 cents in Stripe test mode. Set STRIPE_STARTER_PRICE and STRIPE_PRO_PRICE to their price IDs. Pricing changes require updating Landing.jsx and the price safeguards in Billing.java.
- Set STRIPE_SECRET_KEY to the server key. Set STRIPE_WEBHOOK_SECRET to the signing secret of an endpoint at PUBLIC_URL/api/stripe/webhook. Subscribe to customer.subscription.created, customer.subscription.updated and customer.subscription.deleted. Configure the hosted billing portal for payment method updates, invoices and cancellation. Keep portal plan switching disabled until downgrade seat enforcement is configured.
- Use Account to enter Stripe Checkout. The server validates the price and creates a Stripe customer. Only a signed, fresh webhook followed by a Stripe subscription lookup grants paid access. The return page alone never grants access. The application pins the Stripe API to 2024-06-20. Test a successful payment, a failed payment, webhook redelivery, renewals, cancellation, portal access and trial expiry. Verify that delayed events cannot grant access to a different workspace. Reconcile Stripe records and local subscriptions regularly and alert on failed webhooks. Avoid concurrent checkouts for a workspace.
- Before switching to live keys, approve the plans, refund policy, terms, privacy notice, tax treatment and support process. Verify real merchant onboarding, staging delivery and callbacks. No live Stripe account is bundled.

## Commercial data

Every new organization receives its own copy of immutable sample fixtures. The first release's single-workspace tables are separate. Do not place confidential records in sample tables. For a real onboarding, identify the organization by its verified admin, disable writes for that workspace, take a backup and replace its fixtures in one transaction before inviting staff. Delete revenue, accounts and areas for that org in that order, then import areas, accounts and revenue. Keep every query scoped by org. Verify a unique state and ZIP for each area, correct HCP overrides, monthly goals, and 24 consecutive months of complete USD sales and prescription counts for every territory. Set orgs.sample to false after reconciliation. No production data feed or automated migration of an older customer database is included.

## Release gates

Use only synthetic commercial data until privacy, legal and security review. No patient records or clinical decision support. Review data residency, retention, deletion, vendor agreements and AI processing. Implement the controls required for your customers, including MFA or SSO, recovery of disabled accounts, audit retention, backups, monitoring, incident response and least-privilege operations. Test load, dependency vulnerabilities, tenant isolation and billing concurrency with your deployment. The workspace currently loads the entire reporting set and targets small teams. No regulatory certification is claimed.

Run npm test in web and mvn test at the project root. The tests use disposable data and simulated external services. API clients obtain a CSRF token from GET /api/session and pass X-CSRF-TOKEN with the session cookie for writes. Refresh it after POST /api/login. Sign out with POST /api/logout. The webhook is the only CSRF exemption and requires Stripe signatures.

## Google, GitHub and phone access

Set PUBLIC_URL to the browser-facing origin. For private development use http://localhost:3000. Restart the app after changing environment variables. Store credentials on the server only.

- Create a Google OAuth web client with the authorized redirect URI `PUBLIC_URL/login/oauth2/code/google`. Replace PUBLIC_URL with the actual origin. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
- Register a GitHub OAuth app with the callback `PUBLIC_URL/login/oauth2/code/github`. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET. The account must have a verified primary email.
- Test new registrations, password confirmation when linking existing accounts, cancelled consent, and returning users for both providers. Provider buttons show Off until configured.
- Create a Twilio Verify service and supply TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SID. Enable fraud protection, destination restrictions, rate limits and billing alerts before sending codes. Test invalid, expired and valid codes. Production phone registration requires SMS verification. Sign in with the number and password after registration.
- Review submissions in the feedback table with a restricted operator account. Feedback is site-wide and may include a reply address. Establish retention, access and deletion procedures. Keep patient information and credentials out of feedback and chat.
