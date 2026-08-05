import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import searchRoutes from "./routes/search";
import storiesRoutes from "./routes/stories";
import trailsRoutes from "./routes/trails";
import { fictionalRouter } from "./routes/fictional";
import loreRouter from "./routes/lore";
import { env } from "./env";

// Local Lore is account-free and database-free: this server is stateless apart
// from in-memory caches, so it can run on any free host.

// Browser origins allowed to call this API. The shipping app is a native build,
// which sends no Origin header at all — these entries exist only so the Expo web
// dev server can talk to a backend running on the same machine.
const allowedOriginPatterns = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];

const app = new Hono();

app.use("*", logger());
app.use(
  "*",
  cors({
    // Native iPhone requests carry no Origin header — those are always allowed.
    // Browser origins (local dev tooling) are matched against the list above.
    origin: (origin) => {
      if (!origin) return origin;
      return allowedOriginPatterns.some((p) => p.test(origin)) ? origin : "";
    },
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

// Health check
app.get("/health", (c) => c.json({ status: "ok" }));

// App routes
app.route("/api/search", searchRoutes);
app.route("/api/stories", storiesRoutes);
app.route("/api/trails", trailsRoutes);
app.route("/api/fictional", fictionalRouter);
app.route("/api/lore", loreRouter);

export default {
  port: parseInt(env.PORT),
  fetch: app.fetch,
};
