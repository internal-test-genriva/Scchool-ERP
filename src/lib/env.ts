import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 chars"),
  AUTH_URL: z.string().url().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  UPLOAD_DIR: z.string().default("./public/uploads"),
});

let parsed: z.infer<typeof envSchema> | null = null;

export function env() {
  if (parsed) return parsed;
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const flat = result.error.flatten();
    const issues = JSON.stringify(flat.fieldErrors, null, 2);
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  parsed = result.data;
  return parsed;
}
