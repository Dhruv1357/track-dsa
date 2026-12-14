import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Add DATABASE_URL from Neon to .env.");
  client ??= neon<false, false>(connectionString);
  return client;
}
