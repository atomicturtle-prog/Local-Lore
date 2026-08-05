import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("3000"),
  NODE_ENV: z.string().optional(),
  BACKEND_URL: z.string().default("http://localhost:3000"),
  // Optional. Only the AI-written "Local Lore" feed (/api/lore) uses it;
  // every other feature runs from live public sources and bundled content.
  OPENAI_API_KEY: z.string().optional(),
});

export const env = envSchema.parse(process.env);
