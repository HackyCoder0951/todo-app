import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prismaMigrationsDirectory = path.join(
  repositoryRoot,
  'apps/api/prisma/migrations',
);
const supabaseMigrationsDirectory = path.join(repositoryRoot, 'supabase/migrations');

const migrationDirectories = (await readdir(prismaMigrationsDirectory, {
  withFileTypes: true,
}))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

if (migrationDirectories.length === 0) {
  throw new Error(`No Prisma migrations found in ${prismaMigrationsDirectory}`);
}

await mkdir(supabaseMigrationsDirectory, { recursive: true });

const expectedFiles = new Set(migrationDirectories.map((name) => `${name}.sql`));
const existingFiles = await readdir(supabaseMigrationsDirectory);
const unmanagedFiles = existingFiles.filter(
  (name) => name.endsWith('.sql') && !expectedFiles.has(name),
);

if (unmanagedFiles.length > 0) {
  throw new Error(
    `Found Supabase migrations without a Prisma source: ${unmanagedFiles.join(', ')}. ` +
      'Keep Prisma as the source of truth and remove or reconcile these files manually.',
  );
}

for (const migrationDirectory of migrationDirectories) {
  const source = path.join(
    prismaMigrationsDirectory,
    migrationDirectory,
    'migration.sql',
  );
  const target = path.join(supabaseMigrationsDirectory, `${migrationDirectory}.sql`);
  const sql = await readFile(source, 'utf8');

  await writeFile(target, sql);
  process.stdout.write(`Synced ${path.relative(repositoryRoot, target)}\n`);
}
