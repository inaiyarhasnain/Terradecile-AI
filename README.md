# TerraDecile

Pharma field operations workspace by [Naiyar Hasnain](https://inaiyarhasnain.me).

## Run the microservices edition

Start Docker Desktop and run **Start-Microservices.cmd** from the extracted package. Open http://localhost:8080. The eight services share sessions through Redis and deliver workspace notifications through Kafka. See [the service guide](MICROSERVICES.md) for Docker Compose, Helm, CI/CD, API documentation and monitoring. The source checkout requires the build steps below first.

## Run the standalone app on Windows

1. Unzip the archive into E:\ to create E:\TerraDecile. Any writable folder works.
2. Install a Java 21 runtime if needed. Verify with `java -version`.
3. Double-click **Start-TerraDecile.cmd**. Keep the window open and visit http://localhost:3000 after startup. Stop with Ctrl+C.

On macOS or Linux, run `java -jar TerraDecile.jar` in this directory. To use a different port, set the PORT environment variable before launch. The local profile listens on loopback and stores demo accounts and synthetic workspace changes in ./data/terra-v2.mv.db. The original version's data file is left untouched. There is no shared default login. Do not expose this profile to a network. To start fresh, stop the app, back up the data folder and rename it before restarting.

## Access and onboarding

Use **Start free trial** to create an administrator account with an unused email and a password of at least 12 characters (maximum 72 UTF-8 bytes). Each trial creates a separate workspace with synthetic data for 14 days. Local mode does not send email, so use a test address and a unique test password. Light, dark and system themes are saved per browser.

Use **Account → Team access** to invite a teammate. Select a role and, for reps or doctors, the matching territory or HCP account. Give the recipient the single-use code through a private channel. They open **Join a team** in a separate browser profile using the same installation and the exact invited email. Codes expire in 48 hours. Each email is unique across installations of the same database and belongs to one workspace. A disabled email remains reserved.

| Role | Access |
| --- | --- |
| Administrator | Full commercial workspace, invitations, disable access, Stripe billing |
| Manager | Commercial reporting, assignments, activity, call planning and assistant |
| Field rep | Only assigned territory accounts, open and close visit requests |
| Doctor | Only linked HCP account, view and respond to a visit request |

For a connected example, invite a rep to Alabama and a doctor to account 2. The rep requests a visit and the doctor accepts. Refresh the manager's call plan to see the response. Visits are requests without calendar scheduling.

## Explore the territory network

Open /#territories for the public rotation. The demo uses 2026 synthetic aggregates exported from V4__fixtures.sql. Run `python web/territories/sample.py` after changing those fixtures. No tenant data is sent to the landing page.

In an administrator or manager workspace, open Territories → Network. The active region and reporting period control the displayed roster, HCP counts and prescription totals. Drag to rotate, select a state marker or use the dropdown and arrows. Manual selection pauses the tour. Use the target button to center the selected state and Play to resume. The animation pauses offscreen and starts paused if the operating system requests reduced motion. Choose State map for the original flat map.

Markers show approximate state centers. Lines link the selected territory to up to seven other visible sales leaders for comparison. They do not represent individual prescription movement, referrals, physical routes or exact ZIP boundaries. HCP counts use direct assignments first, then ZIP mappings. Sales and prescription figures aggregate at the territory level. Geographic outlines use us-atlas and world-atlas.

## Try a field operations workflow

- Select West, change the period, and click California on the map. Change the representative and save. Check Activity log for the before and after values.
- In HCPs & HCOs, open an account and select a direct territory override. Choosing Follow ZIP code restores geographic routing. Unmapped accounts appear in the national directory.
- Open Ask Terra AI and enter “Find coverage gaps”, “Show top territories”, “Summarize Texas sales”, “Edit California”, or “Plan priority calls”. Review and confirm the call list. Check Call planning and export the CSV.
- Compare new Rx, refills and channel sales in Sales analytics. Change the target bonus in Incentives to simulate performance pay. Estimates are for planning only.

### Data and assumptions

The two Pharma training decks on Territory and Alignment and Commercial Ecosystem informed the workflows. All commercial records are fictional. The sample covers Jan 2025 through Dec 2026. Last periods end at the latest data month and compare against the immediately preceding equal period. Values are in USD.

The demo models one territory per US state, with one example five-digit ZIP, one primary rep and one brand per territory. State shading shows sales, Rx or attainment relative to the highest visible state. It does not imply full ZIP coverage. Territory IDs encode nation, region, division and territory. Changes take effect immediately. Historical sales remain on the original territory and reports use the current roster. This is not a historical payroll ledger.

TRx = NRx + refills. Sales = retail + non-retail. Decile 10 represents the highest potential tenth of accounts across the nation, with ID breaking ties. Automated planning offers the first ten unplanned decile 9–10 HCPs with staffed territories in the selected region. Calls are queue items, without calendar integration. Payout = monthly target bonus × months × min(1.5, sales / period goal), or zero for an unassigned rep. Default bonus is $500. Plan terms are illustrative. MBO, annual bonus administration, sign-off and payroll are outside the calculator.

## Assistant configuration

The local command recognizer works offline. Set TERRA_AI_KEY in the server environment and restart to enable language classification with OpenAI. TERRA_MODEL defaults to gpt-4o-mini. LangChain4j renders the classification prompt and Spring AI calls the model. Only the request text and fixed classification instructions go to the provider. Never type sensitive information. Local commands remain available on provider failure. Allowed intents are restricted in Java. The model cannot execute SQL or write data. The UI computes summaries from the active report and requests explicit confirmation for call batches. Each question is classified separately.

## Build and test

Use JDK 21, Maven 3.9 and Node 24. From the repository root run these commands in order. Vite writes the built app into target/classes/static, so clean before the frontend build.

~~~sh
mvn clean
cd web
npm ci
npm test
npm run build
cd ..
mvn package
java -jar target/terradecile-1.0.0.jar
~~~

For live UI development run npm run dev from web with the backend on port 3000. After rebuilding, replace TerraDecile.jar with the new target JAR if using the Windows launcher.

## Deployment and billing

Read DEPLOYMENT.md before hosting. The prod profile uses PostgreSQL, secure cookies and SMTP verification. Use Stripe test credentials first. Subscription verification and email delivery require configured services. Never put server keys into React, the ZIP, source control or chat.

Map boundaries use us-atlas derived from US Census cartography. See THIRD-PARTY.txt and package manifests for dependencies. Hero photograph generated for TerraDecile. The tour uses screenshots of the synthetic dashboard.

## Sign-in and help

Open /#trial to register with your name, organization, job title, email and password. Gmail addresses work in the Email tab. On the Phone tab also enter a number in international format such as +12025550123. Without an SMS service the local demo accepts unverified test numbers. Use synthetic details only. Open /#signin to return. See DEPLOYMENT.md to enable Google, GitHub and Twilio.

The floating Terra AI button opens a local guide on the public and account access pages. The greeting appears once per browser session on the landing page. In a signed-in workspace the assistant uses your role's permissions. Feedback is stored in the application database.

## Landing page and performance

The animated sample follows a Dallas ZIP code, Texas account and prescription totals, and a field visit request. The connections are illustrative. Use the three controls to step through the example or pause it. Reduced motion starts the journey paused. The light and dark palettes follow your system until you choose an override. Inter is served locally.

Public content renders while the session request runs. Trial and invitation registration use POST /api/register?start=true to establish a new session after commit. The browser obtains a fresh CSRF token from /api/session after registration. Existing integrations can still use POST /api/register without automatic sign-in. Admin assignment selectors use GET /api/team/assignments?role=REP or DOCTOR on demand. Workspace responses omit internal organization identifiers. The four suggested assistant prompts use data already loaded for the active workspace. Free-form questions still go to the assistant endpoint.

## Designation-specific access

Choose a designation in Sign in or Sign up. The role selector describes the permissions before you submit. For email or phone sign-in, **Detect automatically** uses your existing membership. Google and GitHub sign-in use the linked membership when configured.

| Designation | Sign up | Sign in |
| --- | --- | --- |
| Administrator | /#trial?role=ADMIN | /#signin?role=ADMIN |
| Manager | /#trial?role=MANAGER | /#signin?role=MANAGER |
| Field rep | /#trial?role=REP | /#signin?role=REP |
| Doctor | /#trial?role=DOCTOR | /#signin?role=DOCTOR |

An administrator creates a separate workspace. A manager, field rep or doctor needs an invitation for their exact email and role. Only a workspace administrator can issue the invitation and select the assigned territory or doctor account. The job title is descriptive and never grants privileges. Selecting another designation cannot change an existing account.

For a source checkout, build the frontend and backend first using **Build and test**. The downloadable Windows package includes the executable JAR. Git excludes generated JARs, dependency folders, credentials and local databases.
