# Karma Inventory

Flask runs the website and API, Fastify pushes live notifications, PostgreSQL holds the data.

## Run it
1. Install Docker Desktop.
2. Create a file named `.env` in this folder with one line: `SECRET=` followed by 32+ random characters.
3. Run `docker compose up`.
4. Find `FIRST HR LOGIN` in the `web` output (shown once). Open http://localhost:3000
5. Sign in as `HR001`, set a new password, then hire a worker and an admin. Each gets an employee ID and a temporary password, shown once.

## Roles
- **Worker**: records arrivals (product, quantity, supplier) and departures (quantity, reason: sale, damage or return).
- **Admin**: live stock, low-stock alerts, movement history, CSV export, Reorder Planner, live notifications.
- **HR**: hires, promotes and deactivates workers and admins, and issues credentials. Further HR accounts are added at setup only.

## Notifications (admin only, inside the website)
Low or out of stock, reorder date reached, and every stock arrival or departure.
Flask saves the notification and signals Fastify through PostgreSQL `LISTEN/NOTIFY`; Fastify streams it to open admin pages (server-sent events). Fastify only accepts a short-lived token signed by Flask.

## Forecast
Ridge regression on trend, weekday and yearly season. Only departures with reason `sale` count as demand. Sales history is generated sample data until real sales build up.

`docker compose down -v` resets everything.
Local demo only: add HTTPS, a real database password and a production server (e.g. gunicorn) before deploying. Fastify runs on port 4000 and the browser connects to it directly.

## Ask Karma (optional)
Run `serve.py` in Google Colab (T4), copy the two printed lines into `.env`, then run `docker compose up` again. The reply is advisory; the forecast is the source of truth.
