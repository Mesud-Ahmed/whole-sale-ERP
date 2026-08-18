# Wholesale MVP

Minimal Next.js + TypeScript + Tailwind + Prisma scaffold for a 3-day validation MVP targeting wholesale merchants.

Core modules:

- auth
- dashboard
- products
- customers
- sales
- payments

See the `prisma/schema.prisma` for the initial data model.

## Vercel + Supabase deploy notes

- Set `DATABASE_URL` in Vercel Project Settings > Environment Variables. The local `.env` file is gitignored and is not deployed.
- For Supabase on Vercel, use the Supavisor pooler connection string from Supabase Dashboard > Connect instead of the direct `db.<project-ref>.supabase.co:5432` URL. The direct URL resolves to IPv6 on many Supabase projects and may not be reachable from local IPv4-only networks or serverless runtimes.
- For serverless runtime traffic, use the transaction pooler on port `6543` with Prisma-compatible query params such as `?pgbouncer=true&connection_limit=1&sslmode=require`.
