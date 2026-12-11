import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { runTag, bindTestDatabase } from "../../__tests__/helpers/testDb";

/**
 * #628 — banded XP against a real PostgreSQL: the learner's band is read
 * from Enrollment → Course.gradeBand by the route's own query, so the
 * relation filter, the "any g3_5 course" rule and the K–2 fallback are
 * proven on the database, not on a model of it (progressBandedXp.test.ts).
 *
 * Skipped unless TEST_DATABASE_URL names a designated test database (see
 * helpers/testDb.ts).
 */
const dbUrl = bindTestDatabase();

type Prisma = typeof import("../../utils/prisma").default;

describe.skipIf(!dbUrl)("#628 banded XP (real PostgreSQL)", () => {
  const tag = runTag();
  const ids = {
    teacher: `t-628-${tag}`,
    module: `m-628-${tag}`,
    slug: `banded-xp-${tag}`,
    unit: `u-628-${tag}`,
    lesson: `l-628-${tag}`,
    activity: `a-628-${tag}`,
  };
  /** Each learner's enrolled courses, by the course's stored gradeBand. */
  const LEARNERS: Record<string, string[]> = {
    k2: ["k2"],
    g35: ["g3_5"],
    both: ["k2", "g3_5"],
    unknown: ["g6_8"],
    none: [],
    partial: ["g3_5"],
    over: ["g3_5"],
  };
  const student = (k: string) => `s-628-${k}-${tag}`;
  const course = (band: string) => `c-628-${band}-${tag}`;
  const BANDS = ["k2", "g3_5", "g6_8"];

  let app: typeof import("../../server").default;
  let prisma: Prisma;
  let ipSeq = 0;

  const complete = (key: string, roundsCompleted?: number) => {
    ipSeq += 1;
    return request(app)
      .post("/api/progress/complete-activity")
      .set({
        "x-user-id": student(key),
        "x-role": "student",
        "X-Forwarded-For": `192.0.2.${ipSeq}`,
      })
      .send({
        moduleSlug: ids.slug,
        activityId: ids.activity,
        // The body's band is analytics only; it never sets the award.
        gradeBand: "k2",
        ...(roundsCompleted === undefined
          ? {}
          : { result: { roundsCompleted } }),
      });
  };

  /** The reply's xpDelta, checked against what the Avatar actually stored. */
  async function award(key: string, roundsCompleted?: number) {
    const res = await complete(key, roundsCompleted);
    expect(res.status).toBe(200);
    const avatar = await prisma.avatar.findUniqueOrThrow({
      where: { studentId: student(key) },
    });
    // A fresh learner starts at xp 0, level 1; one completion stays level 1.
    expect(avatar.xp).toBe(res.body.reward.xpDelta);
    return res.body.reward.xpDelta as number;
  }

  beforeAll(async () => {
    process.env.ALLOW_DEV_ROLE_HEADER = "1";
    app = (await import("../../server")).default;
    prisma = (await import("../../utils/prisma")).default;
    expect(process.env.DATABASE_URL).toBe(dbUrl);

    await prisma.user.createMany({
      data: [
        {
          id: ids.teacher,
          name: "T",
          role: "teacher",
          email: `${ids.teacher}@t.test`,
        },
        ...Object.keys(LEARNERS).map((k) => ({
          id: student(k),
          name: k,
          role: "student",
          email: `${student(k)}@s.test`,
        })),
      ],
    });
    await prisma.course.createMany({
      data: BANDS.map((band) => ({
        id: course(band),
        name: band,
        teacherId: ids.teacher,
        gradeBand: band,
      })),
    });
    await prisma.enrollment.createMany({
      data: Object.entries(LEARNERS).flatMap(([k, bands]) =>
        bands.map((band) => ({
          studentId: student(k),
          courseId: course(band),
        })),
      ),
    });
    await prisma.module.create({
      data: {
        id: ids.module,
        slug: ids.slug,
        title: "Banded XP",
        description: "#628",
        level: "3-5",
        published: true,
      },
    });
    await prisma.unit.create({
      data: {
        id: ids.unit,
        moduleId: ids.module,
        title: "Unit",
        order: 1,
        teacherId: ids.teacher,
      },
    });
    await prisma.lesson.create({
      data: { id: ids.lesson, unitId: ids.unit, title: "Lesson", order: 1 },
    });
    await prisma.activity.create({
      data: {
        id: ids.activity,
        lessonId: ids.lesson,
        title: "Eight rounds",
        kind: "INTERACT",
        order: 1,
        content: JSON.stringify({
          rounds: Array.from({ length: 8 }, (_, i) => ({ id: i })),
        }),
      },
    });
  }, 30000);

  afterAll(async () => {
    const all = Object.keys(LEARNERS).map(student);
    await prisma.progress.deleteMany({ where: { studentId: { in: all } } });
    await prisma.enrollment.deleteMany({ where: { studentId: { in: all } } });
    await prisma.course.deleteMany({
      where: { id: { in: BANDS.map(course) } },
    });
    await prisma.activity.delete({ where: { id: ids.activity } });
    await prisma.lesson.delete({ where: { id: ids.lesson } });
    await prisma.unit.delete({ where: { id: ids.unit } });
    await prisma.module.delete({ where: { id: ids.module } });
    await prisma.user.deleteMany({
      where: { id: { in: [ids.teacher, ...all] } },
    });
    await prisma.$disconnect();
  }, 30000);

  it("DB-628-1: g3_5 enrollment earns 60; K–2, unknown and no enrollment earn 50; replay earns 0", async () => {
    expect(await award("k2")).toBe(50);
    expect(await award("g35")).toBe(60);
    expect(await award("both")).toBe(60);
    expect(await award("unknown")).toBe(50);
    expect(await award("none")).toBe(50);
    // Replay of a completed g3_5 activity: no XP, stored XP unchanged.
    const replay = await complete("g35");
    expect(replay.status).toBe(200);
    expect(replay.body.reward.xpDelta).toBe(0);
    expect(
      (
        await prisma.avatar.findUniqueOrThrow({
          where: { studentId: student("g35") },
        })
      ).xp,
    ).toBe(60);
  });

  it("DB-628-2: partial and over-reported rounds scale before the clamp and stay under the g3_5 ceiling", async () => {
    expect(await award("partial", 1)).toBe(8); // round(1/8 × 60)
    expect(await award("over", 1000)).toBe(60);
  });
});
