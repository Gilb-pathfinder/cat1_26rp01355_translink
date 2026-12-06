# TransLink Rwanda

Full-stack starter for the Smart Online Bus Ticketing System.

## Scenario Analysis and Planning

### Business or Organizational Background
TransLink Rwanda is designed as a digital mobility platform for intercity bus transport in Rwanda. The platform serves passengers, transport agencies, station staff, and system administrators. Its purpose is to centralize the journey from route discovery to ticket purchase and boarding validation in a single system.

### Problem Statement
Traditional bus ticketing and boarding processes are often manual and fragmented, resulting in operational inefficiencies and poor customer experience. Key issues include:
- Limited visibility of available routes, schedules, and seats
- Manual booking and payment flows that increase delays and errors
- Weak boarding validation that can allow fraud or duplicate ticket use
- Low coordination between agencies, stations, and platform supervisors
- Limited reporting and performance insights for planning and control

### Project Objectives
The Smart Online Bus Ticketing System aims to:
- Enable passengers to search routes, select seats, pay, and receive digital tickets
- Provide agencies with tools to manage routes, fleets, drivers, stations, staff, schedules, and pricing
- Support station staff with ticket scanning and boarding verification workflows
- Give administrators centralized control over users, agencies, trips, payments, and system settings
- Improve transparency, service reliability, and decision-making through structured data

### Proposed Solution
The proposed solution is a full-stack, role-based web platform with separate frontend, backend, and database layers.

Core solution capabilities:
- Public booking flow for searching trips, selecting seats, entering passenger details, making payment, and confirming tickets
- Role-specific dashboards for PASSENGER, AGENCY, STAFF, and ADMIN users
- Secure API routes with authentication and role-based authorization
- Booking lifecycle management with seat locking, payment posting, status transitions, and ticket validation
- QR-based scanning and boarding checks to reduce misuse and improve station operations
- Administrative features for agency approval, platform settings, commissions/service charges, and reporting

### Infrastructure Requirements
To run reliably in development and production, the solution requires:
- A PostgreSQL database service for transactional and relational data
- A backend API service (Node.js + Express)
- A frontend web service built with Vite and served through Nginx
- Containerized deployment using Docker
- Environment variables for `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, and frontend API URL mapping
- Migration execution at startup to keep the schema synchronized
- Optional admin seeding for first-time system setup
- Operational safeguards: HTTPS, secret management, backups, and monitoring

### Technology Selection and Justification
The selected stack fits the system's functional and operational needs:

- React + TypeScript + Vite + Tailwind CSS (Frontend)
	- Fast UI development for complex multi-role interfaces
	- Strong type safety and maintainability
	- Optimized build and performance characteristics

- Express + TypeScript (Backend)
	- Lightweight and modular API layer for role-based services
	- Easy middleware integration for security and observability
	- Good scalability for phased feature growth

- Prisma ORM + PostgreSQL (Data Layer)
	- Strong support for relational, transactional ticketing data
	- Type-safe query experience and migration workflow
	- Reliable foundation for analytics and auditing

- JWT + bcrypt + Zod + Helmet (Security and Validation)
	- Secure authentication and credential handling
	- Input validation for robust request processing
	- Baseline HTTP hardening and safer API exposure

- Docker + Railway-style multi-service deployment
	- Reproducible builds across environments
	- Clear separation of concerns across frontend, backend, and database
	- Faster deployment and easier operations management

### Conclusion
TransLink Rwanda provides a practical and scalable response to bus transport digitization needs. The architecture, infrastructure model, and technology choices support secure operations, efficient workflow management, and long-term platform growth.

## Apps
- `apps/web`: React + TypeScript + Vite + Tailwind + role-based dashboards
- `apps/server`: Express + Prisma + PostgreSQL (`translink_rwanda`)

## Quick Start
### Run the containerized stack
1. Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` and `JWT_SECRET` to private values.
2. Build and start the frontend, API, and PostgreSQL database: `docker compose up --build -d`.
3. Open the frontend at `http://localhost:8080`. The API is also available at `http://localhost:4000`; check `http://localhost:4000/api/public/health` for its health endpoint.
4. Check service state and startup logs with `docker compose ps` and `docker compose logs -f server`.
5. Stop the services with `docker compose down`. Persistent database data remains in the `postgres_data` volume; `docker compose down -v` removes it.

The API container applies Prisma migrations before starting. PostgreSQL is private to the Compose network and the web container proxies `/api` requests to the API service. To create the initial admin, set `SEED_ADMIN_ON_DEPLOY=true`, `SEED_ADMIN_PHONE`, and `SEED_ADMIN_PASSWORD` in `.env` before starting the stack.

### Run on Kubernetes
The manifests in `k8s/` deploy PostgreSQL with persistent storage, the API, and the web frontend. The web Service is exposed on NodePort `30080` for local clusters.

1. Build the images from the repository root:

   ```sh
   docker build -t translink-server:latest ./apps/server
   docker build -t translink-web:latest -f apps/web/Dockerfile .
   ```

2. Make the images available to your cluster. For Minikube, run `minikube image load translink-server:latest` and `minikube image load translink-web:latest`. For kind, use `kind load docker-image translink-server:latest translink-web:latest`. For a remote cluster, push both tags to a registry and update the `image` fields in `k8s/server.yaml` and `k8s/web.yaml`.

3. Create the namespace, then create the required secret. Replace the example values with private credentials; use a long, randomly generated JWT secret.

   ```sh
   kubectl apply -f k8s/namespace.yaml
   kubectl create secret generic translink-secrets -n translink --from-literal=POSTGRES_PASSWORD='replace-with-a-random-hex-password' --from-literal=JWT_SECRET='replace-with-a-long-random-secret'
   ```

   Use a URL-safe hexadecimal PostgreSQL password because it is included in `DATABASE_URL`.

   Optional first-admin credentials can be added with `--from-literal=SEED_ADMIN_PHONE=...`, `--from-literal=SEED_ADMIN_PASSWORD=...`, and `--from-literal=SEED_ADMIN_EMAIL=...`. Enable seeding by changing `SEED_ADMIN_ON_DEPLOY` to `"true"` in `k8s/configmap.yaml` before applying the manifests.

4. Deploy and check status:

   ```sh
   kubectl apply -k k8s/
   kubectl -n translink get pods,services,pvc
   ```

   Open `http://<node-address>:30080` (or use `minikube service web -n translink`). The API is available inside the cluster through `server:4000`; the web container proxies `/api` requests to it.

The API starts with one replica because its startup script applies database migrations. The PostgreSQL claim requests 5 GiB and uses the cluster's default StorageClass. Deleting the namespace does not necessarily delete its persistent volume; handle database backups and volume cleanup according to your cluster's storage policy.

### Run without containers
1. Create databases and update the app `.env` values.
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run prisma:generate -w @translink/server`
4. Run migrations: `npm run prisma:migrate -w @translink/server`
5. Start both apps: `npm run dev`

## Default Ports
- Web: `5173`
- Server: `4000`
