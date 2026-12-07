import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bindTestDatabase, runTag } from "../../__tests__/helpers/testDb";

const url = bindTestDatabase();
describe.skipIf(!url)("rolling restart with a pending PostgreSQL save", () => {
  const tag = runTag();
  let db: typeof import("../../utils/prisma").default;
  beforeAll(async () => {
    db = (await import("../../utils/prisma")).default;
    const fixtureTeacher = await db.user.create({
      data: { id: tag + "teacher", name: "Teacher", role: "teacher" },
    });
    const module = await db.module.create({
      data: {
        slug: tag,
        title: "Test module",
        description: "Fixture",
        level: "K-2",
      },
    });
    const unit = await db.unit.create({
      data: {
        moduleId: module.id,
        teacherId: fixtureTeacher.id,
        title: "Unit",
        order: 0,
      },
    });
    const lesson = await db.lesson.create({
      data: { unitId: unit.id, title: "Lesson", order: 0 },
    });
    await db.activity.create({
      data: {
        id: tag + "-activity",
        lessonId: lesson.id,
        title: "Game",
        kind: "INTERACT",
        content: JSON.stringify({ gameKey: "tank_trek" }),
        order: 0,
      },
    });
  });
  afterAll(async () => {
    await db.progress.deleteMany({ where: { moduleSlug: tag } });
    await db.activity.deleteMany({ where: { id: tag + "-activity" } });
    await db.lesson.deleteMany({ where: { Unit: { Module: { slug: tag } } } });
    await db.unit.deleteMany({ where: { Module: { slug: tag } } });
    await db.module.deleteMany({ where: { slug: tag } });
    await db.user.deleteMany({
      where: { id: { in: [tag + "ok", tag + "stuck", tag + "teacher"] } },
    });
    await db.$disconnect();
  });
  it.each([false, true])(
    "drains a save, or rolls back at the deadline (stalled=%s)",
    async (stalled) => {
      const student = tag + (stalled ? "stuck" : "ok");
      await db.user.create({
        data: { id: student, name: "Test", role: "student" },
      });
      const progress = await db.progress.create({
        data: {
          studentId: student,
          moduleSlug: tag,
          activityId: tag + "-activity",
          status: "IN_PROGRESS",
        },
      });
      const saved = () =>
        db.progress.findUniqueOrThrow({
          where: { id: progress.id },
          select: {
            status: true,
            timeSpentS: true,
            _count: { select: { finishReceipts: true } },
          },
        });
      const before = {
        status: "IN_PROGRESS",
        timeSpentS: 0,
        _count: { finishReceipts: 0 },
      };
      const dir = mkdtempSync(join(tmpdir(), "bb-stop-"));
      let child: ChildProcess | undefined;
      const log = join(dir, "cleanup");
      try {
        child = fork(
          join(__dirname, "../../__tests__/fixtures/httpLifecycle.cjs"),
          [progress.id, log, stalled ? "400" : "5000"],
          {
            cwd: join(__dirname, "../../.."),
            execArgv: [
              "-r",
              require.resolve("ts-node/register/transpile-only"),
            ],
            silent: true,
          },
        );
        const exit = once(child, "exit");
        const [port] = await once(child, "message");
        const endpoint = "http://127.0.0.1:" + port;
        const saving = once(child, "message");
        const pending = fetch(endpoint + "/save", { method: "POST" }).then(
          (r) => r.text(),
          () => "disconnected",
        );
        expect((await saving)[0]).toBe("saving");
        const draining = once(child, "message");
        child.kill("SIGTERM");
        expect((await draining)[0]).toBe("draining");
        await expect(fetch(endpoint + "/new")).rejects.toThrow();
        expect(await saved()).toEqual(before);
        if (!stalled) {
          child.kill("SIGINT");
          child.send("release");
        }
        expect(await pending).toBe(stalled ? "disconnected" : "saved");
        expect((await exit)[0]).toBe(stalled ? 1 : 0);
        expect(await saved()).toEqual(
          stalled
            ? before
            : {
                status: "COMPLETED",
                timeSpentS: 42,
                _count: { finishReceipts: 1 },
              },
        );
        if (!stalled)
          expect(readFileSync(log, "utf8").trim().split("\n").sort()).toEqual([
            "disconnect",
            "flush",
          ]);
      } finally {
        if (child && child.exitCode === null && child.signalCode === null)
          child.kill("SIGKILL");
        rmSync(dir, { recursive: true, force: true });
      }
    },
    25000,
  );
});
