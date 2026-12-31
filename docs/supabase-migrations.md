# Supabase database migrations

TaskFlow keeps Prisma migrations as the source of truth. The repository script
copies each `apps/api/prisma/migrations/<timestamp>_<name>/migration.sql` file
to the Supabase CLI format at `supabase/migrations/<timestamp>_<name>.sql`.
The SQL and timestamp are kept unchanged so both tools use the same migration
order.

## Prerequisites

- Install the Supabase CLI using the [official installation instructions](https://supabase.com/docs/guides/cli).
- Authenticate with `npx supabase login`.
- Link this repository to the intended Supabase project with
  `npx supabase link --project-ref <project-ref>`.
- Configure `DATABASE_URL` in `apps/api/.env` to use that database for Prisma.

The repository does not contain project credentials. Keep the Supabase project
reference and database password out of committed files.

## Sync and inspect migrations

```sh
npm run supabase:migrations:sync
npm run supabase:migrations:list
```

`supabase:migrations:list` syncs first, then compares local migration files with
the linked project's migration history.

## Apply migrations

```sh
npm run supabase:db:push
```

Review the CLI's proposed migrations before confirming. The command syncs the
Prisma SQL files and calls `supabase db push --linked`; it changes the linked database.
It does not run automatically as part of a build or deployment.

For an empty Supabase database, the CLI applies all four current migrations in
order. If the database already has TaskFlow's schema from Prisma, first inspect
the remote state and migration history. Supabase's migration history is
independent of Prisma's `_prisma_migrations` table. Only after verifying that
the schema changes represented by the initial migrations are already present,
mark those timestamps as applied with
`supabase migration repair <timestamp> --status applied --remote`; then sync
and push the remaining migrations.
Do not mark a migration applied merely to bypass a SQL error. Repair changes
Supabase's migration history and does not execute the migration SQL.

## Add a migration

Create and review the SQL migration through the existing Prisma workflow under
`apps/api/prisma/migrations`. Do not create an independent Supabase migration
for the same schema change. Then run:

```sh
npm run supabase:migrations:sync
```

Commit both the Prisma migration and its generated Supabase mirror. Run
`npm run supabase:migrations:list` before applying it to confirm the versions
are aligned.

Supabase CLI local-stack workflows can use `npx supabase start`,
`npx supabase db reset`, and `npx supabase stop`. Be aware that a local reset
recreates the local database and reapplies all synced migrations.
