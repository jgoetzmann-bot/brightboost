// Stable IDs let the catalog, classroom game, and progress gate refer to the same activity.
const labs = [
  {
    activityId: "waterworks",
    gameKey: "waterworks",
    title: "Waterworks",
    description: "Build a waterway and run it to water a field.",
    lesson: "My working waterway",
  },
  {
    activityId: "biome-buddy",
    gameKey: "biome_buddy",
    title: "Biome Buddy",
    description:
      "Build a creature, change a trait, and test how it fits its home.",
    lesson: "My creature experiment",
  },
];

async function seedMasteryLabs(prisma, teacherId) {
  await prisma.$transaction(async (tx) => {
    for (const { activityId, gameKey, title, description, lesson } of labs) {
      const slug = "k2-stem-" + activityId;
      const details = { title, description, level: "K-2", published: true };
      const mod = await tx.module.upsert({
        where: { slug },
        create: { id: slug, slug, ...details },
        update: details,
      });
      const unitId = activityId + "-workshop",
        lessonId = activityId + "-lab";
      const unit = { moduleId: mod.id, title, order: 1 };
      await tx.unit.upsert({
        where: { id: unitId },
        create: { id: unitId, teacherId, ...unit },
        update: unit,
      });
      const lessonData = { unitId, title: lesson, order: 1 };
      await tx.lesson.upsert({
        where: { id: lessonId },
        create: { id: lessonId, ...lessonData },
        update: lessonData,
      });
      const activity = {
        lessonId,
        title,
        kind: "INTERACT",
        order: 1,
        content: JSON.stringify({ gameKey }),
      };
      await tx.activity.upsert({
        where: { id: activityId },
        create: { id: activityId, ...activity },
        update: activity,
      });
    }
  });
}
module.exports = { seedMasteryLabs };
