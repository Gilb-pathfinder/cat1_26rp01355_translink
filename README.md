# TransLink Rwanda

Full-stack starter for the Smart Online Bus Ticketing System.

## Apps
- `apps/web`: React + TypeScript + Vite + Tailwind + role-based dashboards
- `apps/server`: Express + Prisma + PostgreSQL (`translink_rwanda`)

## Quick Start
1. Create databases and update `.env` values.
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run prisma:generate -w @translink/server`
4. Run migrations: `npm run prisma:migrate -w @translink/server`
5. Start both apps: `npm run dev`

## Default Ports
- Web: `5173`
- Server: `4000`
