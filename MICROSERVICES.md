# TerraDecile service deployment

## Run on Windows

1. Extract the entire download. Open TerraDecile and start Docker Desktop in Linux container mode. Allow around 8 GB of memory and 8 GB of free disk space with the normal overlay storage driver.
2. Double-click **Start-Microservices.cmd**. It creates a private .env.services file with random passwords on the first run, builds the Java 21 runtime image and starts the services. Keep this file alongside the PostgreSQL and Redis volumes. The first run needs internet access to pull the images.
3. Open http://localhost:8080 and start a new trial. This local stack uses separate PostgreSQL storage. It does not import accounts from the standalone H2 database. Use synthetic data and test credentials only.
4. Open **Account → Team access** to invite others. The notification bell in the administrator or manager workspace now shows recent changes delivered through Kafka. Open the panel again or wait up to 15 seconds for it to refresh.
5. Use **Stop-Microservices.cmd** to stop the stack and retain data. Do not delete .env.services when reusing the volumes.

On Linux or macOS, run `bash scripts/start-services.sh`. From a source checkout, first build the UI and JAR as described in README.md. Launchers prefer a bundled TerraDecile.jar over a source build. Keep the project path writable. The original Start-TerraDecile.cmd still runs the compact offline version on port 3000.

## Architecture

NGINX is the only public entry point. It serves React through the auth service, routes API requests, limits authentication traffic and blocks access to internal metrics. PostgreSQL remains shared. The same Java image runs in separate processes, with the cluster profile and one service profile controlling the active controllers. Services can be restarted and scaled separately. Keep session class versions compatible across releases.

| Profile | Responsibility | Routes |
| --- | --- | --- |
| auth | Static UI, Spring Security, signup and verification, OAuth linking, feedback | /api/session, /api/register, /api/login, /api/logout, /api/reset, /api/connect, /api/code, /api/sms, /api/feedback, /oauth2 and /login |
| users | Team administration, assignment choices and invitations | /api/team/* |
| territory | Alignment, account lists, overrides, audit and call plans | /api/workspace, /api/territories/*, /api/customers/*, /api/calls |
| doctor | Scoped field rep and doctor workflows | /api/field/visits, /api/doctor/visits |
| sales | Monthly sales, channel totals and prescription inputs | /api/sales |
| ai | Spring AI and LangChain4j classification, local fallback | /api/assistant |
| payment | Stripe checkout, portal and signed subscription webhooks | /api/billing/checkout, /api/stripe/webhook |
| notifications | Transactional outbox publisher, Kafka consumer and tenant feed | /api/notifications |

The dashboard reads workspace and sales in parallel. Independent HTTP requests can observe different database snapshots. Redis stores the session and CSRF state for 30 minutes of inactivity. Authorization still checks membership, revocation and trial or subscription state in PostgreSQL. Redis is a trusted session store. Restrict its network access and require authenticated, encrypted connections before hosting.

### Event delivery

PostgreSQL records the business update and outbox row in the same transaction. The notification workers lock pending rows with SKIP LOCKED. The relay removes a row only after the broker acknowledges delivery. An interrupted batch may be replayed. The consumer inserts into the feed with the event UUID as a unique key, so replay has no additional effect. Multiple workers can change delivery order. The feed is informational and is not an ordered audit ledger.

The topic is terradecile.operations.v1 and the consumer group is terradecile.notifications.v1. The partition key is an organization UUID. Values are UTF-8 strings with three pipe-separated fields, event UUID, organization UUID and kind. Events include user.registered, territory.assigned, account.aligned, calls.updated, doctor.visit.requested, doctor.visit.closed, doctor.visit.responded and subscription.updated. No names, patient records, email addresses or chat text are included. Doctors and reps cannot read the team feed. Configure retention and monitor pending outbox age, Kafka consumer lag and retries. Invalid events can stall a partition until operators resolve them. The offline version writes the feed directly.

## Operations and checks

Run the following from the project directory after the service launcher completes.

~~~sh
docker compose --env-file .env.services -f compose.services.yaml ps
docker compose --env-file .env.services -f compose.services.yaml -f compose.observe.yaml up -d
~~~

- Swagger UI at http://localhost:8180 shows the gateway API reference in read-only mode.
- Prometheus at http://localhost:9090 scrapes the eight services every 15 seconds. Grafana at http://localhost:3100 includes a dashboard for service health, traffic, errors and heap. Log in as admin using GRAFANA_PASSWORD from .env.services.
- To stop without deleting volumes, run `docker compose --env-file .env.services -f compose.services.yaml -f compose.observe.yaml down`.
- Run `python scripts/smoke.py` only against a disposable local stack. It creates test users. The CI recovery test deliberately stops and restarts Kafka, then replays a notification. Never run the recovery test on a shared deployment.
- The supplied Compose service topology is local only. It has a single Kafka broker with plaintext internal traffic and unverified trial registration. Optional provider settings are described in DEPLOYMENT.md. Set AI_ENABLED alongside TERRA_AI_KEY, and BILLING_ENABLED alongside a complete Stripe configuration. Use staging for external provider checks.

## Kubernetes staging

Use a dedicated namespace named terradecile-staging, a network policy enforcing CNI, TLS ingress, a private registry pull credential if needed and managed PostgreSQL, Redis and Kafka. The chart installs the application tier. It deliberately leaves persistent infrastructure and secrets under operator control. Provision the Kafka topic before deployment with appropriate replication and minimum in-sync replicas. Use a restricted workload database account, compatible migrations and tested backups. Flyway runs at startup.

Create these Kubernetes Secrets in the namespace through your secret manager. Only supply keys appropriate to each workload.

| Secret | Keys |
| --- | --- |
| td-infrastructure | DB_URL, DB_USER, DB_PASSWORD, REDIS_HOST, REDIS_PASSWORD. Use PostgreSQL TLS and SPRING_DATA_REDIS_SSL_ENABLED=true with trusted certificates. |
| td-auth | PUBLIC_URL, SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM and optional provider credentials in DEPLOYMENT.md |
| td-ai | TERRA_AI_KEY, TERRA_MODEL. Use an empty key for local classification. |
| td-payment | PUBLIC_URL and Stripe configuration. Use a blank STRIPE_SECRET_KEY to disable. |
| td-events | KAFKA_BOOTSTRAP_SERVERS and Spring Kafka SASL/TLS configuration for the managed broker. Grant publish, consume and consumer group rights only to the notifications service. |

Example private Helm values for a configured environment follow.

~~~yaml
imagePullSecrets:
  - name: registry-pull
ingress:
  enabled: true
  className: nginx
  host: terra.example.org
  tlsSecret: terra-tls
replicas: 2
aiEnabled: false
billingEnabled: false
~~~

Set PUBLIC_URL to the same HTTPS origin as the ingress. Customize the ingress class and enforce HTTPS at the ingress. The internal NetworkPolicy accepts calls from the gateway and same-namespace monitoring pods labeled app=td-prometheus. Apply additional egress controls, secret rotation, database grants, backup and restore tests and privacy review before accepting customer data. The shared database and trusted Redis session store remain shared failure and access boundaries.

## GitHub Actions

The platform workflow runs frontend tests, Maven verification, Helm lint and rendering, builds the runtime image and tests Compose, including broker recovery, for pull requests and pushes to main. The release job runs only on a manual main-branch dispatch with deploy selected. Configure an environment called staging with reviewers, STAGING_KUBECONFIG_BASE64 for namespace-scoped cluster access and STAGING_VALUES_YAML for the private Helm values. Enable GitHub Packages writes for the workflow and registry reads from the cluster. Release publishes a commit-tagged GHCR image from the tested JAR and uses Helm atomic upgrade with readiness checks. Helm rollback does not undo database migrations. Keep migrations backward compatible.
