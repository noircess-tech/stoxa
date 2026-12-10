import cors from 'cors'
import { env } from './env.js'

const allowed = new Set([env.frontendOrigin, ...(process.env.MOBILE_ALLOWED_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean)])

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Same-origin and server-to-server calls send no Origin header.
    if (!origin) return callback(null, true)
    if (allowed.has(origin)) return callback(null, true)
    // Reject by not granting the header, rather than throwing: the browser then
    // blocks the response, which is the correct outcome and keeps logs clean.
    return callback(null, false)
  },
  // Required for the HttpOnly session cookie. The web client sends
  // credentials: 'include' on every authenticated call.
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Request-Id', 'Authorization'],
  exposedHeaders: ['Retry-After', 'X-Request-Id', 'Date'],
  maxAge: 600,
})
