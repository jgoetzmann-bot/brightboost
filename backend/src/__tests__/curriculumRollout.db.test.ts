import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  STEM_SET_1_IDS,
  STEM_SET_2_IDS,
  STEM_SET_3_IDS,
} from "@brightboost/greatwork-engine/dist/progression/stemSetIds";
import { ADVANCED_ACTIVITIES } from "@brightboost/greatwork-engine/dist/progression/advanced";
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

describe.skipIf(!target)("classroom curriculum rollouts on PostgreSQL", () => {
  // Run the actual demo seed in a private schema, never in a shared test classroom.
  const schema = "curriculum_" + runTag();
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

  it("rejects an incomplete release without publishing the missing module", async () => {
    const verify = () => node("backend/scripts/verify-classroom.cjs");
    const where = { slug: "k2-stem-biome-buddy" };
    await verify();
    await db.module.update({ where, data: { published: false } });
    try {
      await expect(verify()).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining("biome-buddy"),
      });
      expect((await db.module.findUniqueOrThrow({ where })).published).toBe(
        false,
      );
    } finally {
      await db.module.update({ where, data: { published: true } });
    }
    await verify();
  }, 15000);

  it("upgrades the original gear seed twice but leaves authored activities and progress intact", async () => {
    const file = resolve(
      root,
      "prisma/migrations/20261213210000_machine_workshop/migration.sql",
    );
    const apply = () =>
      node(cli, "db", "execute", "--schema", model, "--file", file);
    const where = { id: "gotcha-gears" };
    const load = () => db.activity.findUniqueOrThrow({ where });
    const fresh = await load();
    const student = await db.user.create({
      data: { name: "Machine tester", role: "student" },
    });
    const earned = await db.progress.create({
      data: {
        studentId: student.id,
        moduleSlug: "k2-stem-gotcha-gears",
        activityId: where.id,
        status: "COMPLETED",
        gameSpecific: { score: 40 },
      },
    });
    const old = {
      gameKey: "gotcha_gears_unity",
      roundsGradeBand: "k2",
      rounds: Array.from({ length: 7 }, (_, i) => {
        const field = (part: string) => ({
          i18nKey: "content.gotchaGame.r" + (i + 1) + "." + part,
        });
        return {
          clueText: field("clue"),
          correctLabel: field("correct"),
          distractors: [field("d1"), field("d2")],
          hint: field("hint"),
        };
      }),
    };
    for (const content of [
      "custom HTML",
      JSON.stringify({ ...old, roundsByBand: { k2: [] } }),
      JSON.stringify(old).replace("r4.hint", "custom"),
    ]) {
      await db.activity.update({ where, data: { content } });
      await apply();
      expect((await load()).content).toEqual(content);
    }
    await db.activity.update({ where, data: { content: JSON.stringify(old) } });
    await apply();
    await apply();
    expect(await load()).toEqual(fresh);
    expect(await db.progress.findUnique({ where: { id: earned.id } })).toEqual(
      earned,
    );
  }, 60000);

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
    const retiredSlug = "g35-data-dash-sort-discover";
    expect(
      await db.module.findUnique({ where: { slug: retiredSlug } }),
    ).toBeNull();
    expect(
      await db.moduleVariant.count({ where: { moduleSlug: retiredSlug } }),
    ).toBe(0);
    // Recreate the historical optional module so both old and new rollouts are exercised.
    const family = await db.moduleFamily.findUniqueOrThrow({
      where: { key: "sorting" },
    });
    await db.module.create({
      data: {
        slug: retiredSlug,
        title: "Data Dash",
        description: "Legacy",
        level: "G3-5",
        published: true,
      },
    });
    const dataDash = await db.moduleVariant.create({
      data: {
        familyId: family.id,
        band: "g3_5",
        version: "1.0",
        moduleSlug: retiredSlug,
        title: "Data Dash",
        status: "active",
      },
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

    // Reproduce historical opt-ins before retiring all versions of the game.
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
    const retirement = resolve(
      root,
      "prisma/migrations/20261213190000_retire_data_dash/migration.sql",
    );
    for (let i = 0; i < 2; i++)
      await node(cli, "db", "execute", "--schema", model, "--file", retirement);
    expect(
      await db.moduleVariant.count({
        where: { moduleSlug: retiredSlug, status: "archived" },
      }),
    ).toBe(2);
    expect(
      await db.module.findUnique({ where: { slug: retiredSlug } }),
    ).toMatchObject({ published: false });
    await node("prisma/seed.cjs");
    expect(
      (await assignments())
        .filter((a) => a.moduleVariant.status === "active")
        .map((a) => a.moduleVariant.moduleSlug)
        .sort(),
    ).toEqual(core);
    expect(
      await db.moduleVariant.count({
        where: { moduleSlug: retiredSlug, status: "archived" },
      }),
    ).toBe(2);
    expect(
      await db.classModuleAssignment.count({
        where: { id: { in: [chosen.id, manual.id] } },
      }),
    ).toBe(2);
    expect(
      await db.module.findUnique({ where: { slug: dataDash.moduleSlug! } }),
    ).toMatchObject({ published: false });
    expect(
      await db.progress.findUnique({ where: { id: result.id } }),
    ).toMatchObject({ status: "COMPLETED", gameSpecific: { score: 7 } });
  }, 60000);
  it("offers every core game to older classes without adding assignments, specialties or draft labs", async () => {
    const ids = [...STEM_SET_2_IDS, ...STEM_SET_3_IDS]
      .map((id) => "k2-stem-" + id)
      .sort();
    const variants = () =>
      db.moduleVariant.findMany({
        where: { band: "g3_5", version: "playable-1", status: "active" },
        select: { id: true, moduleSlug: true },
        orderBy: { moduleSlug: "asc" },
      });
    const all = [...STEM_SET_1_IDS.map((id) => "k2-stem-" + id), ...ids].sort();
    const before = await variants();
    expect(before.map((v) => v.moduleSlug)).toEqual(all);
    const count = await db.classModuleAssignment.count();
    const migration = resolve(
      root,
      "prisma/migrations/20261208190000_grade35_core_game_catalog/migration.sql",
    );
    await db.moduleVariant.deleteMany({
      where: { moduleSlug: { in: ids }, band: "g3_5" },
    });
    await node(cli, "db", "execute", "--schema", model, "--file", migration);
    await node(cli, "db", "execute", "--schema", model, "--file", migration);
    expect(await variants()).toEqual(before);
    expect(await db.classModuleAssignment.count()).toBe(count);
  });
  it("seeds the specialty lessons with a real teacher and restores missing rows on existing classrooms", async () => {
    const canonical = ADVANCED_ACTIVITIES.map((a) => ({
      slug: a.slug,
      lesson: a.lessonId,
      activity: a.activityId,
    })).sort((a, b) => a.slug.localeCompare(b.slug));
    const read = async () =>
      (
        await db.activity.findMany({
          where: { id: { in: canonical.map((a) => a.activity) } },
          include: {
            Lesson: { include: { Unit: { include: { Module: true } } } },
          },
        })
      )
        .map((a) => ({
          slug: a.Lesson.Unit.Module.slug,
          lesson: a.lessonId,
          activity: a.id,
        }))
        .sort((a, b) => a.slug.localeCompare(b.slug));
    expect(await read()).toEqual(canonical);
    const owner = await db.unit.findUniqueOrThrow({
      where: { id: "qubit-cove-islands" },
    });
    const kept = await db.module.findUniqueOrThrow({
      where: { slug: "advanced-ai-sparbots" },
    });
    await db.activity.delete({ where: { id: "qubit_cove" } });
    await db.lesson.delete({ where: { id: "qubit-cove-expedition" } });
    await db.unit.delete({ where: { id: "qubit-cove-islands" } });
    await db.module.delete({ where: { slug: "advanced-quantum-qubit-cove" } });
    const migration = resolve(
      root,
      "prisma/migrations/20261208190100_restore_specialty_lessons/migration.sql",
    );
    await node(cli, "db", "execute", "--schema", model, "--file", migration);
    await node(cli, "db", "execute", "--schema", model, "--file", migration);
    expect(await read()).toEqual(canonical);
    expect(await db.unit.findUnique({ where: { id: owner.id } })).toMatchObject(
      { teacherId: owner.teacherId },
    );
    expect(await db.module.findUnique({ where: { slug: kept.slug } })).toEqual(
      kept,
    );
  });
  it("adds the grove twice to an existing SparBots classroom without changing its first mission", async () => {
    const spar = await db.unit.findUniqueOrThrow({
      where: { id: "sparbots-coaching" },
    });
    const read = () =>
      db.activity.findUniqueOrThrow({
        where: { id: "lantern-grove" },
        include: {
          Lesson: { include: { Unit: { include: { Module: true } } } },
        },
      });
    const fresh = await read();
    await db.activity.delete({ where: { id: "lantern-grove" } });
    await db.lesson.delete({ where: { id: "lantern-grove-trail" } });
    await db.unit.delete({ where: { id: "lantern-trail" } });
    await db.module.delete({ where: { slug: "advanced-ai-lantern-grove" } });
    const upgrade = resolve(
      root,
      "prisma/migrations/20261212180000_add_lantern_grove/migration.sql",
    );
    for (let i = 0; i < 2; i++)
      await node(cli, "db", "execute", "--schema", model, "--file", upgrade);
    const upgraded = await read();
    expect(upgraded.Lesson.Unit.teacherId).toEqual(spar.teacherId);
    expect(upgraded.Lesson.Unit.Module.slug).toEqual(
      fresh.Lesson.Unit.Module.slug,
    );
    expect(upgraded.content).toEqual(fresh.content);
    expect(upgraded.lessonId).toEqual(fresh.lessonId);
    expect(await db.unit.findUnique({ where: { id: spar.id } })).toEqual(spar);
  });
  it("adds the lagoon twice to an existing Qubit Cove classroom without changing its first mission", async () => {
    const cove = await db.unit.findUniqueOrThrow({
      where: { id: "qubit-cove-islands" },
    });
    const first = await db.activity.findUniqueOrThrow({
      where: { id: "qubit_cove" },
    });
    const read = () =>
      db.activity.findUniqueOrThrow({
        where: { id: "lupas-lagoon" },
        include: {
          Lesson: { include: { Unit: { include: { Module: true } } } },
        },
      });
    const fresh = await read();
    const activities = await db.activity.count();
    await db.activity.delete({ where: { id: "lupas-lagoon" } });
    await db.lesson.delete({ where: { id: "lupas-lagoon-stone-path" } });
    await db.unit.delete({ where: { id: "lupas-lagoon-trail" } });
    await db.module.delete({
      where: { slug: "advanced-quantum-lupas-lagoon" },
    });
    expect(await db.activity.count()).toBe(activities - 1);
    const upgrade = resolve(
      root,
      "prisma/migrations/20261213200000_add_lupas_lagoon/migration.sql",
    );
    for (let i = 0; i < 2; i++)
      await node(cli, "db", "execute", "--schema", model, "--file", upgrade);
    // A repeat upgrade yields the one new activity, and only that.
    expect(await db.activity.count()).toBe(activities);
    const upgraded = await read();
    expect(upgraded.Lesson.Unit.teacherId).toEqual(cove.teacherId);
    expect(upgraded.Lesson.Unit.Module.slug).toEqual(
      fresh.Lesson.Unit.Module.slug,
    );
    expect(upgraded.Lesson.Unit.Module.published).toBe(true);
    expect(upgraded.content).toEqual(fresh.content);
    expect(upgraded.lessonId).toEqual(fresh.lessonId);
    expect(await db.unit.findUnique({ where: { id: cove.id } })).toEqual(cove);
    expect(
      await db.activity.findUnique({ where: { id: "qubit_cove" } }),
    ).toEqual(first);
  });
  it("publishes the same two Mastery activities on upgrades as on fresh seeds without replacing prior work", async () => {
    const ids = ["waterworks", "biome-buddy"];
    const read = async () =>
      (
        await db.activity.findMany({
          where: { id: { in: ids } },
          orderBy: { id: "asc" },
          include: {
            Lesson: { include: { Unit: { include: { Module: true } } } },
          },
        })
      ).map((a) => ({
        activity: a.id,
        lesson: a.lessonId,
        kind: a.kind,
        game: JSON.parse(a.content!).gameKey,
        slug: a.Lesson.Unit.Module.slug,
        published: a.Lesson.Unit.Module.published,
      }));
    const fresh = await read();
    expect(fresh).toEqual([
      {
        activity: "biome-buddy",
        lesson: "biome-buddy-lab",
        kind: "INTERACT",
        game: "biome_buddy",
        slug: "k2-stem-biome-buddy",
        published: true,
      },
      {
        activity: "waterworks",
        lesson: "waterworks-lab",
        kind: "INTERACT",
        game: "waterworks",
        slug: "k2-stem-waterworks",
        published: true,
      },
    ]);
    // Only in this test's private schema: start with the old installed catalog.
    await db.activity.deleteMany({ where: { id: { in: ids } } });
    await db.lesson.deleteMany({
      where: { id: { in: ids.map((id) => id + "-lab") } },
    });
    await db.unit.deleteMany({
      where: { id: { in: ids.map((id) => id + "-workshop") } },
    });
    await db.module.deleteMany({
      where: { slug: { in: ids.map((id) => "k2-stem-" + id) } },
    });
    const learner = await db.user.create({
      data: { name: "Returning learner", role: "student" },
    });
    const previous = await db.progress.create({
      data: {
        studentId: learner.id,
        activityId: "echo-avenue",
        moduleSlug: "k2-stem-echo-avenue",
        status: "COMPLETED",
      },
    });
    const upgrade = () =>
      node(
        cli,
        "db",
        "execute",
        "--schema",
        model,
        "--file",
        resolve(
          root,
          "prisma/migrations/20261208010000_publish_mastery_labs/migration.sql",
        ),
      );
    await upgrade();
    expect(await read()).toEqual(fresh);
    await upgrade();
    expect(await read()).toEqual(fresh);
    expect(
      await db.progress.findUnique({ where: { id: previous.id } }),
    ).toMatchObject({ status: "COMPLETED", activityId: "echo-avenue" });
  }, 60000);
});
