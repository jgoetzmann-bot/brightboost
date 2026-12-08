import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STEM_SET_1_IDS } from "@brightboost/greatwork-engine/dist/progression/stemSetIds";
import { bindTestDatabase, runTag } from "./helpers/testDb";

const target = bindTestDatabase();
const run = promisify(execFile);
const root = resolve(__dirname, "../../..");
const cli = resolve(root, "backend/node_modules/prisma/build/index.js");
const model = resolve(root, "prisma/schema.prisma");
const migration = resolve(
  root,
  "prisma/migrations/20261207010000_grade35_lab_rollout/migration.sql",
);

describe.skipIf(!target)("grade 3–5 classroom rollout on PostgreSQL", () => {
  // Run the actual demo seed in a private schema, never in a shared test classroom.
  const schema = "g35_" + runTag();
  let db: PrismaClient, admin: PrismaClient;
  let env: NodeJS.ProcessEnv;
  const node = (...args: string[]) =>
    run(process.execPath, args, { cwd: root, env });
  beforeAll(async () => {
    const url = new URL(target!);
    url.searchParams.set("schema", schema);
    env = {
      ...process.env,
      DATABASE_URL: url.href,
      DIRECT_URL: url.href,
      SEED_RESET: "false",
    };
    db = new PrismaClient({ datasourceUrl: url.href });
    admin = new PrismaClient({ datasourceUrl: target! });
    await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    await node(cli, "db", "push", "--skip-generate", "--schema", model);
    await node("prisma/seed.cjs");
  }, 60000);
  afterAll(async () => {
    await db.$disconnect();
    await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await admin.$disconnect();
  });

  it("defaults to the core five, upgrades the old demo, and keeps teacher choices and student work on reseed", async () => {
    const demo = await db.course.findUniqueOrThrow({
      where: { joinCode: "UPPER35" },
    });
    const assignments = () =>
      db.classModuleAssignment.findMany({
        where: { courseId: demo.id },
        include: { moduleVariant: true },
      });
    const core = STEM_SET_1_IDS.map((id) => "k2-stem-" + id).sort();
    expect(
      (await assignments()).map((a) => a.moduleVariant.moduleSlug).sort(),
    ).toEqual(core);
    const dataDash = await db.moduleVariant.findFirstOrThrow({
      where: { moduleSlug: "g35-data-dash-sort-discover", status: "active" },
    });
    const labSpecs = { band: "g3_5", version: "1.0", moduleSlug: null };
    expect(
      await db.moduleVariant.count({ where: { ...labSpecs, status: "draft" } }),
    ).toBe(4);

    // Recreate the pre-rollout state, plus an explicit assignment and a completed activity.
    await db.moduleVariant.updateMany({
      where: labSpecs,
      data: { status: "active" },
    });
    const other = await db.course.create({
      data: {
        name: "Opt-in class",
        teacherId: demo.teacherId,
        gradeBand: "g3_5",
      },
    });
    const optIn = (courseId: string) =>
      db.classModuleAssignment.create({
        data: { courseId, moduleVariantId: dataDash.id },
      });
    await optIn(demo.id);
    const chosen = await optIn(other.id);
    const student = await db.user.create({
      data: { name: "Learner", role: "student" },
    });
    const result = await db.progress.create({
      data: {
        studentId: student.id,
        moduleSlug: dataDash.moduleSlug!,
        activityId: "data-dash-sort-discover",
        status: "COMPLETED",
        gameSpecific: { score: 7 },
      },
    });
    await node(cli, "db", "execute", "--schema", model, "--file", migration);
    expect(
      (await assignments()).map((a) => a.moduleVariant.moduleSlug).sort(),
    ).toEqual(core);
    expect(
      await db.moduleVariant.count({ where: { ...labSpecs, status: "draft" } }),
    ).toBe(4);

    // Even the demo teacher may opt in after migration. A later seed must
    // neither undo that choice nor assign unrelated active catalog variants.
    const manual = await optIn(demo.id);
    await db.moduleVariant.create({
      data: {
        familyId: dataDash.familyId,
        band: "g3_5",
        version: "optional",
        title: "Optional enrichment",
        moduleSlug: dataDash.moduleSlug,
      },
    });
    await node("prisma/seed.cjs");
    expect(
      (await assignments()).map((a) => a.moduleVariant.moduleSlug).sort(),
    ).toEqual([...core, dataDash.moduleSlug].sort());
    expect(
      await db.classModuleAssignment.count({
        where: { id: { in: [chosen.id, manual.id] } },
      }),
    ).toBe(2);
    expect(
      await db.module.findUnique({ where: { slug: dataDash.moduleSlug! } }),
    ).toMatchObject({ published: true });
    expect(
      await db.progress.findUnique({ where: { id: result.id } }),
    ).toMatchObject({ status: "COMPLETED", gameSpecific: { score: 7 } });
  }, 60000);
});
