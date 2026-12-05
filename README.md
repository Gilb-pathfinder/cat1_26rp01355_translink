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
1. Create databases and update `.env` values.
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run prisma:generate -w @translink/server`
4. Run migrations: `npm run prisma:migrate -w @translink/server`
5. Start both apps: `npm run dev`

## Default Ports
- Web: `5173`
- Server: `4000`
