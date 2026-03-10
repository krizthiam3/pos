# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Point-of-Sale (POS) system with a 3-tier architecture: Angular 17 frontend, Node.js/Express REST API backend, and MySQL database.

## Development Commands

### Backend (from `backend/`)
```bash
npm run dev        # Start with nodemon (hot reload)
npm start          # Start without hot reload
```
Backend runs on port 3000 (configurable via `backend/.env`).

### Frontend (from `frontend/`)
```bash
ng serve           # Dev server (http://localhost:4200)
ng build           # Production build
```

### Database
Initialize by running `database/schema.sql` against MySQL. Migration scripts (e.g., `database/add_cash_received_field.sql`) should be applied manually.

## Architecture

### Backend (`backend/`)
- **Entry point**: `server.js` loads env vars, `app.js` configures Express + all routes
- **Pattern**: Routes → Controllers → Models (direct SQL via mysql2/promise pool)
- **No service layer**: Controllers contain business logic and call models directly
- **Database**: Connection pool in `config/database.js` using `mysql2/promise`
- **Auth**: JWT Bearer tokens. `middlewares/auth.middleware.js` verifies tokens and sets `req.user`. `middlewares/role.middleware.js` provides `checkRole(...roleIds)` for authorization
- **Roles**: 1=administrador, 2=cajero, 3=vendedor (seeded in schema.sql)
- **File uploads**: Multer configured in `utils/multer.config.js`, stored in `uploads/`
- **API base paths**: All under `/api/` — auth, products, categories, customers, suppliers, purchases, sales, inventory, cash-register, reports, product-images

### Frontend (`frontend/`)
- **Angular 17 standalone components** (no NgModules) — bootstrapped in `main.ts` with `bootstrapApplication`
- **Routing**: Lazy-loaded via `loadComponent` in `app.routes.ts`, all protected by `authGuard` except `/login`
- **HTTP**: Functional interceptor (`authInterceptor`) auto-attaches Bearer token and redirects to login on 401
- **UI**: Bootstrap 5 + Bootstrap Icons + ng-bootstrap
- **Layout**: `AppComponent` conditionally renders sidebar+navbar (authenticated) or just router-outlet (login)
- **Structure**: `pages/` for route components, `services/` for HTTP calls, `models/` for TypeScript interfaces, `components/` for shared UI (navbar, sidebar)

### API Response Format
All backend responses follow: `{ success: boolean, data?: any, message?: string }`

## Key Conventions
- Backend uses CommonJS (`require`/`module.exports`)
- Frontend uses ES modules with TypeScript
- Database columns use `snake_case`; JS/TS code uses `camelCase`
- Backend config via environment variables in `backend/.env` (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET, PORT)
