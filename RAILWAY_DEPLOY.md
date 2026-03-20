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
- Dockerfile path: `apps/server/Dockerfile` or set the service root to `apps/server`

Variables:
- `PORT=4000`
- `JWT_SECRET=replace-with-a-long-random-secret`
- `DATABASE_URL=${{Postgres.DATABASE_URL}}`
- `CORS_ORIGIN=https://${{frontend.RAILWAY_PUBLIC_DOMAIN}}`

Notes:
- Container start runs `prisma migrate deploy` before starting the API.
- API serves routes under `/api`.

## Frontend Service
Set:
- Root directory: `apps/web`
- Dockerfile path: `apps/web/Dockerfile` or set the service root to `apps/web`

Variables:
- `VITE_API_URL=https://${{backend.RAILWAY_PUBLIC_DOMAIN}}/api`

Notes:
- The frontend is built with Vite and served by Nginx on port `8080`.
- `VITE_API_URL` is injected at build time through Docker `ARG`.

## Deploy Order
1. Create the Railway project.
2. Add PostgreSQL.
3. Deploy backend and set its variables.
4. Deploy frontend and set `VITE_API_URL`.
5. Redeploy frontend after the backend public domain is available.
