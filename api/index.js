import { app } from '../backend/src/app.js'

/**
 * Serverless entry point for Vercel.
 *
 * Vercel invokes this once per request rather than running the long-lived
 * server in backend/src/server.js. Exporting the Express app is enough:
 * Vercel's Node runtime detects the `handle` method a `http.createServer`
 * listener would need, and calls it with (req, res).
 *
 * The app is built at module scope, so the Prisma client and its connection
 * pool are created once per warm instance and reused across requests instead
 * of being rebuilt on every invocation.
 *
 * This file knows nothing about the request path. The rewrite in the root
 * vercel.json sends /api/:path* here and Vercel preserves the original URL,
 * so Express routes on the real path exactly as it does locally.
 */
export default app
