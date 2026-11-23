# STOXA

STOXA has a React web client, a React Native mobile client, and a Node.js REST API backed by PostgreSQL.

## Local development

Use Node.js 24.3 or later in the Node 24 release line and npm. Open three terminals at the project root.

### API

```powershell
cd backend
npm install
npm run db:start
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run db:setup
npm run dev
```

The example environment file uses the local PostgreSQL instance. For an existing database, see [the backend setup](backend/README.md).
The API runs at `http://127.0.0.1:4000`. Visit `/api/health` to check its database connection.

### Web

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The starter page checks the API through the Vite proxy.

### Mobile

```powershell
cd mobile
npm install
npm start
```

Use Expo to launch React Native on a compatible device or emulator.

### Windows certificate store

If npm reports `UNABLE_TO_VERIFY_LEAF_SIGNATURE` and your network CA is already trusted by Windows, run this in the current PowerShell terminal and retry.

```powershell
$env:NODE_OPTIONS = ($env:NODE_OPTIONS + ' --use-system-ca').Trim()
```
