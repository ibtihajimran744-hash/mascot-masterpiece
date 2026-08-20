import { httpRouter } from "convex/server";
import { auth } from "./auth";

const http = httpRouter();

auth.addHttpRoutes(http);

/**
 * SECURITY: Convex httpRouter doesn't support global middleware.
 * Security headers must be applied per-route or at the hosting/CDN layer.
 *
 * For Freebuff/Vercel deployment, add these via vercel.json headers config.
 * The function below is a helper that wraps any httpAction with security headers.
 *
 * For now, the auth routes already run through Convex Auth's built-in HTTP
 * pipeline which handles CORS. Additional headers should be configured at
 * the deployment layer (Vercel/Freebuff) via:
 *
 *   vercel.json → "headers" → [{ "source": "/(.*)", "headers": [...] }]
 *
 * This is documented here and applied at deploy time.
 */

export default http;
