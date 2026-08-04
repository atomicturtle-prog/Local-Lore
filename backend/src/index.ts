import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { auth } from "./auth";
import searchRoutes from "./routes/search";
import storiesRoutes from "./routes/stories";
import savedRoutes from "./routes/saved";
import trailsRoutes from "./routes/trails";
import searchesRoutes from "./routes/searches";
import { fictionalRouter } from "./routes/fictional";
import loreRouter from "./routes/lore";
import "@vibecodeapp/proxy";

const allowedOriginPatterns = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/[a-z0-9-]+\.dev\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecodeapp\.com$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.dev$/,
  /^https:\/\/vibecode\.dev$/,
];

const app = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return origin;
      return allowedOriginPatterns.some((p) => p.test(origin)) ? origin : "";
    },
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Cookie"],
    exposeHeaders: ["Set-Cookie"],
  })
);

// Auth middleware
app.use("*", async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    c.set("user", null);
    c.set("session", null);
    await next();
    return;
  }
  c.set("user", session.user);
  c.set("session", session.session);
  await next();
});

// Auth handler
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

// Health check
app.get("/health", (c) => c.json({ status: "ok" }));

// App routes
app.route("/api/search", searchRoutes);
app.route("/api/stories", storiesRoutes);
app.route("/api/saved", savedRoutes);
app.route("/api/trails", trailsRoutes);
app.route("/api/searches", searchesRoutes);
app.route("/api/fictional", fictionalRouter);
app.route("/api/lore", loreRouter);

import { env } from "./env";
export default {
  port: parseInt(env.PORT),
  fetch: app.fetch,
};
