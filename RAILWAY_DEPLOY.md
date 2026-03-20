# Railway Deployment

This repo can be deployed to Railway with 3 services in one project:

1. `postgres`
2. `backend`
3. `frontend`

## Postgres
Add a Railway PostgreSQL service.

## Backend Service
Set:
- Root directory: `apps/server`
- Dockerfile path: `Dockerfile`

Required variables:
- `PORT=4000`
- `JWT_SECRET=replace-with-a-long-random-secret`
- `DATABASE_URL=${{Postgres.DATABASE_URL}}`
- `CORS_ORIGIN=https://${{frontend.RAILWAY_PUBLIC_DOMAIN}}`

Optional admin seeding variables:
- `SEED_ADMIN_ON_DEPLOY=true`
- `SEED_ADMIN_PHONE=0799393729`
- `SEED_ADMIN_PASSWORD=1234567890`
- `SEED_ADMIN_FULL_NAME=System Admin`
- `SEED_ADMIN_EMAIL=admin@translink.rw`

Notes:
- Container start runs `prisma migrate deploy` before starting the API.
- If `SEED_ADMIN_ON_DEPLOY=true`, the backend ensures a system agency exists and then creates or updates the admin user safely.
- API serves routes under `/api`.

## Frontend Service
Set:
- Root directory: repository root
- Dockerfile path: `apps/web/Dockerfile`

Variables:
- `VITE_API_URL=https://${{backend.RAILWAY_PUBLIC_DOMAIN}}/api`

Notes:
- The frontend is built with Vite and served by Nginx on port `8080`.
- `VITE_API_URL` is injected at build time through Docker `ARG`.
- The frontend Dockerfile expects monorepo root context, so do not set frontend root directory to `apps/web`.

## Deploy Order
1. Create the Railway project.
2. Add PostgreSQL.
3. Deploy backend and set its variables.
4. Deploy frontend and set `VITE_API_URL`.
5. Redeploy frontend after the backend public domain is available.
