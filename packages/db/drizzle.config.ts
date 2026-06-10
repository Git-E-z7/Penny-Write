import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./src/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
    ssl: "require",
  },
  // Supabase 内部スキーマ（realtime等）の CHECK 制約が drizzle-kit のバグを
  // 踏むため、public スキーマのみを対象にする
  schemaFilter: ["public"],
})
