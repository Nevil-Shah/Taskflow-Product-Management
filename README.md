# Karma Inventory

A web app for managing a store's stock. It tracks products, records arrivals and sales, warns about low stock and suggests when to reorder.

## Two versions

| | Netlify demo | Full application |
|---|---|---|
| Runs on | Any static host | Docker (Flask, Node, PostgreSQL) |
| Data | Saved in each visitor's browser | Shared database |
| Sign-in | Front screen only, any ID and password work | Real accounts and roles |
| Reorder planner | Simple calculation with made-up sales rates | Ridge regression forecast |
| AI assistant | Not included | Optional, Qwen model with a LoRA adapter |

## Features
- **Dashboard:** search, filter and sort products, add products, export CSV.
- **Stock:** record arrivals and departures.
- **Warehouse:** shelf usage, low-stock count and recent activity.
- **Reorder planner:** order suggestions based on stock and delivery days.
- **HR:** add, promote and deactivate staff, reset passwords.

## Security (full application only)
- Password rules with a common-password list
- Two-step sign-in (MFA)
- Separate worker, admin and HR roles
- Limited database accounts and audit logs
- Checks on AI replies before they are shown

## Run the full application
1. Install Docker Desktop and unzip `Karma_Inventory.zip`.
2. Copy `.env.example` to `.env` and fill in `SECRET`, `POSTGRES_PASSWORD`, `APP_DB_PASSWORD` and `NOTIFY_DB_PASSWORD`, each with a different value. Never share `.env`.
3. Run `docker compose up`.
4. Get the first HR login with `docker compose exec web cat /run/karma/first_hr_login`.
5. Open http://localhost:3000, sign in as `HR001` and set a new password.

The forecast uses generated sample sales until real sales build up.

## Testing
- Full application: 132/132 security checks passed on PostgreSQL 16, before the later dashboard filter and sort fix. The Docker setup and AI model were not tested.
- Netlify demo: main buttons and pages passed a local browser test. Phone layout was not tested.

## Credits
The common-password list is the UK NCSC 100k list, taken from the SecLists project (MIT License).
