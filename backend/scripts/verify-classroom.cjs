// Run once against the release database, never on the public readiness path.
const { PrismaClient } = require("@prisma/client");
const {
  STEM_SET_1_IDS,
  STEM_SET_2_IDS,
  STEM_SET_3_IDS,
} = require("@brightboost/greatwork-engine/dist/progression/stemSetIds");
const {
  ADVANCED_ACTIVITIES,
} = require("@brightboost/greatwork-engine/dist/progression/advanced");

const db = new PrismaClient();
async function verify() {
  // Validate critical columns without reading student records.
  await db.$queryRaw`SELECT "id", "sessionVersion" FROM "User" LIMIT 0`;
  await db.$queryRaw`SELECT "studentId", "activityId", "status" FROM "Progress" LIMIT 0`;

  const core = [...STEM_SET_1_IDS, ...STEM_SET_2_IDS, ...STEM_SET_3_IDS];
  const expected = new Map(core.map((id) => [id, "k2-stem-" + id]));
  for (const { activityId, slug } of ADVANCED_ACTIVITIES)
    expected.set(activityId, slug);
  const games = await db.activity.findMany({
    where: { id: { in: [...expected.keys()] }, kind: "INTERACT" },
    select: {
      id: true,
      Lesson: {
        select: {
          Unit: {
            select: {
              Module: {
                select: { slug: true, published: true },
              },
            },
          },
        },
      },
    },
  });
  for (const game of games) {
    const course = game.Lesson.Unit.Module;
    if (course.published && course.slug === expected.get(game.id))
      expected.delete(game.id);
  }
  if (expected.size) {
    console.error(
      "Missing, unpublished or misplaced games:",
      [...expected.keys()].join(", "),
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    "Classroom schema and curriculum checked:",
    games.length,
    "games",
  );
}

verify()
  .catch(() => {
    console.error(
      "Classroom check failed: verify database access and migrations.",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
