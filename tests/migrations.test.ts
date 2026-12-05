import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS = path.resolve(import.meta.dirname, "../drizzle");

/** A copy of the migrations folder that stops before `tag`. */
function migrationsBefore(tag: string) {
  const dir = mkdtempSync(path.join(tmpdir(), "kindling-migrations-"));
  cpSync(MIGRATIONS, dir, { recursive: true });
  const journalPath = path.join(dir, "meta/_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as { entries: { idx: number; tag: string }[] };
  const stop = journal.entries.findIndex((e) => e.tag === tag);
  if (stop < 0) throw new Error(`No migration ${tag}`);
  journal.entries = journal.entries.slice(0, stop);
  writeFileSync(journalPath, JSON.stringify(journal));
  return dir;
}

describe("0003_practice_votes", () => {
  it("marks every vote cast before it as practice, and new votes default to not practice", async () => {
    const client = new PGlite();
    const db = drizzle(client);
    const before = migrationsBefore("0003_practice_votes");
    try {
      await migrate(db, { migrationsFolder: before });
    } finally {
      rmSync(before, { recursive: true, force: true });
    }
    await client.exec(`
      insert into users (id, github_id, login, github_created_at) values (1, '1', 'a', now()), (2, '2', 'b', now());
      insert into projects (id, github_repo_id, owner, name, status) values (1, '10', 'octo', 'p', 'approved');
      insert into votes (user_id, project_id, month) values (1, 1, '2026-11'), (1, 1, '2026-12');
    `);

    await migrate(db, { migrationsFolder: MIGRATIONS });
    const old = await client.query<{ practice: boolean }>("select practice from votes order by id");
    expect(old.rows).toEqual([{ practice: true }, { practice: true }]);

    await client.exec(`insert into votes (user_id, project_id, month) values (2, 1, '2026-12')`);
    const fresh = await client.query<{ practice: boolean }>("select practice from votes where user_id = 2");
    expect(fresh.rows).toEqual([{ practice: false }]);
  });
});
