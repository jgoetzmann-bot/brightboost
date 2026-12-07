import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { bindTestDatabase, runTag } from "../../__tests__/helpers/testDb";
import { generateToken } from "../../utils/token";

const dbUrl = bindTestDatabase();
describe.skipIf(!dbUrl)("teacher weekly evidence on PostgreSQL", () => {
  const tag = runTag(),
    teacher = tag + "t",
    other = tag + "o",
    kids = ["a", "b", "c", "d", "outside"].map((s) => tag + s);
  const day = 86400000,
    ago = (days: number) => new Date(Date.now() - days * day);
  let db: typeof import("../../utils/prisma").default;
  let gameForBoundary: string;
  let app: typeof import("../../server").default;
  let course: string, empty: string;
  const read = (id: string, user = teacher, role = "teacher") =>
    request(app)
      .get("/api/teacher/courses/" + id + "/weekly-evidence")
      .set(
        "Authorization",
        "Bearer " +
          generateToken({ id: user, role, sessionVersion: 0 }, "password"),
      );
  beforeAll(async () => {
    db = (await import("../../utils/prisma")).default;
    app = (await import("../../server")).default;
    await db.user.createMany({
      data: [teacher, other, ...kids].map((id) => ({
        id,
        name: "Test",
        role: kids.includes(id) ? "student" : "teacher",
      })),
    });
    course = (
      await db.course.create({ data: { teacherId: teacher, name: "Weekly" } })
    ).id;
    empty = (
      await db.course.create({ data: { teacherId: teacher, name: "Empty" } })
    ).id;
    await db.enrollment.createMany({
      data: kids.slice(0, 4).map((studentId, i) => ({
        courseId: course,
        studentId,
        enrolledAt: ago(i === 3 ? 1 : 14),
      })),
    });
    const module = await db.module.create({
      data: { slug: tag, title: "Weekly", description: "Test", level: "K-2" },
    });
    const unit = await db.unit.create({
      data: {
        moduleId: module.id,
        teacherId: teacher,
        title: "Unit",
        order: 0,
      },
    });
    const lesson = await db.lesson.create({
      data: { unitId: unit.id, title: "Lesson", order: 0 },
    });
    const [game, game2, quiz] = await Promise.all(
      ["tank_trek", "fast_lane", null].map((key, i) =>
        db.activity.create({
          data: {
            lessonId: lesson.id,
            order: i,
            title: "Activity",
            kind: "INTERACT",
            content: JSON.stringify(
              key ? { type: "game", gameKey: key } : { type: "quiz" },
            ),
          },
        }),
      ),
    );
    gameForBoundary = game.id;
    const progress = async (
      studentId: string,
      activityId: string,
      days: number,
      receipts: number[],
      status: "IN_PROGRESS" | "COMPLETED" = "COMPLETED",
    ) => {
      const p = await db.progress.create({
        data: {
          studentId,
          activityId,
          moduleSlug: tag,
          status,
          updatedAt: ago(days),
        },
      });
      for (const [i, d] of receipts.entries())
        await db.activityFinishReceipt.create({
          data: {
            progressId: p.id,
            attemptId: randomUUID(),
            isReplay: i > 0,
            createdAt: ago(d),
          },
        });
    };
    // An old Progress timestamp with two recent replays: exactly one weekly game.
    await progress(kids[0], game.id, 9, [9, 3, 2]);
    await progress(kids[0], game2.id, 1, [1]);
    await progress(kids[1], game.id, 1, [], "IN_PROGRESS");
    await progress(kids[1], quiz.id, 1, [1]);
    await progress(kids[2], game.id, 10, [10]);
    await progress(kids[3], game.id, 2, [2]); // before enrollment
    await progress(kids[4], game.id, 1, [1]); // not in class
  });
  it("uses the same seven-day boundaries in Chicago and UTC, including a just-saved game", async () => {
    const { readWeeklyClassEvidence } =
      await import("../../services/weeklyClassEvidence");
    const end = new Date("2026-03-10T02:05:00.000Z"),
      start = new Date(end.getTime() - 7 * day);
    const c = await db.course.create({
      data: { teacherId: teacher, name: "Boundary" },
    });
    // Use a separate (old) window; these rows are never current activity for the main case.
    const boundaryKids = [tag + "edge1", tag + "edge2", tag + "edge3"];
    try {
      for (const [i, at] of [
        start,
        end,
        new Date(end.getTime() + 1),
      ].entries()) {
        const id = boundaryKids[i];
        await db.user.create({ data: { id, role: "student", name: "Test" } });
        await db.enrollment.create({
          data: {
            studentId: id,
            courseId: c.id,
            enrolledAt: i === 1 ? end : start,
          },
        });
        const p = await db.progress.create({
          data: {
            studentId: id,
            activityId: gameForBoundary,
            moduleSlug: tag,
            status: "COMPLETED",
            updatedAt: at,
          },
        });
        await db.activityFinishReceipt.create({
          data: {
            progressId: p.id,
            attemptId: randomUUID(),
            isReplay: false,
            createdAt: at,
          },
        });
      }
      for (const zone of ["America/Chicago", "UTC"]) {
        const result = await db.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT set_config('TimeZone', ${zone}, true)`;
          return readWeeklyClassEvidence(tx, c.id, teacher, end);
        });
        expect(result, zone).toMatchObject({
          rosterSize: 3,
          activeStudents: 2,
          studentsWithGameFinish: 2,
          gameCompletions: 2,
        });
      }
    } finally {
      await db.progress.deleteMany({
        where: { studentId: { in: boundaryKids } },
      });
      await db.enrollment.deleteMany({ where: { courseId: c.id } });
      await db.user.deleteMany({ where: { id: { in: boundaryKids } } });
    }
  });
  afterAll(async () => {
    await db.progress.deleteMany({ where: { studentId: { in: kids } } });
    await db.enrollment.deleteMany({ where: { studentId: { in: kids } } });
    await db.course.deleteMany({ where: { teacherId: teacher } });
    await db.activity.deleteMany({
      where: { Lesson: { Unit: { Module: { slug: tag } } } },
    });
    await db.lesson.deleteMany({ where: { Unit: { Module: { slug: tag } } } });
    await db.unit.deleteMany({ where: { Module: { slug: tag } } });
    await db.module.deleteMany({ where: { slug: tag } });
    await db.user.deleteMany({
      where: { id: { in: [teacher, other, ...kids] } },
    });
    await db.$disconnect();
  });
  it("keeps game finishes distinct from saved progress, counts a replay once and excludes old or outside work", async () => {
    const result = await read(course);
    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      rosterSize: 4,
      activeStudents: 2,
      gameCompletions: 2,
      studentsWithGameFinish: 1,
      windowStart: expect.any(String),
      windowEnd: expect.any(String),
    });
    expect(
      Date.parse(result.body.windowEnd) - Date.parse(result.body.windowStart),
    ).toBe(7 * day);
  });
  it("distinguishes an empty class and restricts who may read", async () => {
    expect((await read(empty)).body).toMatchObject({
      rosterSize: 0,
      activeStudents: 0,
      gameCompletions: 0,
    });
    expect((await read(course, other)).status).toBe(404);
    expect((await read("missing", other)).status).toBe(404);
    expect((await read(course, kids[0], "student")).status).toBe(403);
    expect(
      (
        await request(app).get(
          "/api/teacher/courses/" + course + "/weekly-evidence",
        )
      ).status,
    ).toBe(401);
  });
});
