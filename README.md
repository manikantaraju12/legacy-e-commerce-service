# Legacy E-Commerce Service

This repository contains a refactored e-commerce service that demonstrates how to stabilize a legacy application through transaction-safe inventory updates, efficient order retrieval, and isolated business logic.

## Run locally

1. Install dependencies with `npm install`.
2. Start PostgreSQL (for example with Docker) and export `DATABASE_URL`.
3. Run `npm test` to execute the unit and integration tests.
4. Start the API with `npm start`.

## Docker

Use `docker compose up --build -d` to start the application together with PostgreSQL.

## What changed

- Added transaction-safe inventory decrements using row-level locking.
- Added a batched orders query that avoids the N+1 pattern.
- Extracted discount behavior into a pure helper with clear edge-case handling.
- Added integration tests for concurrent checkout and discount logic.
