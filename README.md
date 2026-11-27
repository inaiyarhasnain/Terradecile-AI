# TerraDecile AI v2 - Minor Project (Spring Boot 3.4 + Angular 22)

This repository is currently scoped to the stable, laptop-friendly minor project. It focuses on a demonstrable workflow: sign in, view territory and field-force data, manage the current roster alignment, import validated sales CSV data, and review the dashboard. AI/RAG, Kafka, incentive calculations, audit history, effective-date alignment history, and advanced workload research remain major-stage work.

Uses the MySQL schema `terradecile_db`.

## Backend (port 8085)
    cd terradecile-backend-v2
    mvn spring-boot:run
MySQL 8 on localhost:3306, user `root`. Password defaults to the value in `application.yml`; override with `DB_PASSWORD`.
The schema is created and demo data seeded on first start.

## Frontend (port 3000)
    cd terradecile-frontend-v2
    npm install
    npm run dev

The Angular application uses the latest stable Angular 22 release. To use a non-default
backend URL, update `src/environments/environment.ts` before building.

## Sales CSV import (minor-stage workflow)

Admin and Manager users can open **Sales Imports** after signing in and upload a CSV file. The browser provides a downloadable example at `public/sample-sales-import.csv`.

The required headers are:

```text
transaction_id,sales_date,zip_code,product_name,employee_code,new_rx,continue_rx
```

- Dates use `YYYY-MM-DD`; new and continuing prescriptions must be whole numbers of zero or more.
- ZIP codes, employees, and product names must exist in the seeded demo data.
- The system accepts valid rows, records rejected rows with a row number and clear reason, and blocks a transaction ID that was already imported.
- Only `.csv` files up to 5 MB are accepted. A user with the Rep role can review import history but cannot upload a file.

## Demo accounts (password: password123)
- admin@terradecile.ai (Admin), manager@terradecile.ai (Manager), rahul.sharma@pharma.com (Rep)
- Admin and Manager can run Auto-Balance and Restore original. Reps are read-only.
- Public sign-up creates Rep accounts only; elevated demo roles are seeded and cannot be self-assigned.
- Admins and Managers can update the current representative-to-territory roster assignment from the Field Force page. Territory-changing actions ask for confirmation; past assignment history is not tracked in this minor version.
- The authenticated `GET /api/users/me` endpoint returns the signed-in user's email, name and role.
