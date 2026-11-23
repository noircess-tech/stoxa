# STOXA API

Node.js, Express, and Prisma with PostgreSQL.

## Local PostgreSQL

```powershell
npm install
npm run db:start
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

`db:start` starts a named local Prisma PostgreSQL instance on port `51214` with a shadow database on `51215`.
The example environment file contains the local direct PostgreSQL connection strings.

```powershell
npm run db:setup
npm run dev
```

The API listens at `http://127.0.0.1:4000`. Check `GET /api/health` to verify the database connection. Run `npm run db:stop` to stop the local PostgreSQL instance.

## Existing PostgreSQL server

Set `DATABASE_URL` in `.env` to your PostgreSQL connection string, then run `npm run db:setup` and `npm run dev`.
Set `SHADOW_DATABASE_URL` to your own shadow database or remove it to let Prisma manage its shadow database.

After changing `prisma/schema.prisma`, run `npm run db:migrate -- --name <migration-name>` and `npm run db:setup`.
The API contract is in [docs/openapi.yaml](docs/openapi.yaml).
