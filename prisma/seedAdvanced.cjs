/** Curriculum-only helper. Caller owns the seed's target gate and teacher identity. */
async function seedAdvanced(prisma, teacherId) {
  const module = await prisma.module.upsert({
    where: { slug: "advanced-biotech-biotrail" },
    update: {
      title: "BioTrail: Adaptation Islands",
      description:
        "Design nature-inspired tools, explore habitats, and improve your invention.",
      level: "K-2",
      published: true,
    },
    create: {
      slug: "advanced-biotech-biotrail",
      title: "BioTrail: Adaptation Islands",
      description:
        "Design nature-inspired tools, explore habitats, and improve your invention.",
      level: "K-2",
      published: true,
    },
  });
  const unit = await prisma.unit.upsert({
    where: { id: "biotrail-expedition" },
    update: { moduleId: module.id, title: "The Living Archipelago", order: 1 },
    create: {
      id: "biotrail-expedition",
      moduleId: module.id,
      teacherId,
      title: "The Living Archipelago",
      order: 1,
    },
  });
  const lesson = await prisma.lesson.upsert({
    where: { id: "biotrail-field-lab" },
    update: {
      unitId: unit.id,
      title: "Observe, design, test, improve",
      order: 1,
    },
    create: {
      id: "biotrail-field-lab",
      unitId: unit.id,
      title: "Observe, design, test, improve",
      order: 1,
    },
  });
  await prisma.activity.upsert({
    where: { id: "biotrail" },
    update: {
      lessonId: lesson.id,
      title: "BioTrail: Adaptation Islands",
      kind: "INTERACT",
      order: 1,
      content: JSON.stringify({ gameKey: "biotrail" }),
    },
    create: {
      id: "biotrail",
      lessonId: lesson.id,
      title: "BioTrail: Adaptation Islands",
      kind: "INTERACT",
      order: 1,
      content: JSON.stringify({ gameKey: "biotrail" }),
    },
  });
  const aiModule = await prisma.module.upsert({
    where: { slug: "advanced-ai-sparbots" },
    update: {
      title: "SparBots: Training Tower",
      description:
        "Teach a bot with examples, test its choices, and improve its playbook.",
      level: "K-2",
      published: true,
    },
    create: {
      slug: "advanced-ai-sparbots",
      title: "SparBots: Training Tower",
      description:
        "Teach a bot with examples, test its choices, and improve its playbook.",
      level: "K-2",
      published: true,
    },
  });
  const aiUnit = await prisma.unit.upsert({
    where: { id: "sparbots-coaching" },
    update: { moduleId: aiModule.id, title: "My First AI Playbook", order: 1 },
    create: {
      id: "sparbots-coaching",
      moduleId: aiModule.id,
      teacherId,
      title: "My First AI Playbook",
      order: 1,
    },
  });
  const aiLesson = await prisma.lesson.upsert({
    where: { id: "sparbots-training-tower" },
    update: {
      unitId: aiUnit.id,
      title: "Show, train, test, improve",
      order: 1,
    },
    create: {
      id: "sparbots-training-tower",
      unitId: aiUnit.id,
      title: "Show, train, test, improve",
      order: 1,
    },
  });
  await prisma.activity.upsert({
    where: { id: "sparbots" },
    update: {
      lessonId: aiLesson.id,
      title: "SparBots: Training Tower",
      kind: "INTERACT",
      order: 1,
      content: JSON.stringify({ gameKey: "sparbots" }),
    },
    create: {
      id: "sparbots",
      lessonId: aiLesson.id,
      title: "SparBots: Training Tower",
      kind: "INTERACT",
      order: 1,
      content: JSON.stringify({ gameKey: "sparbots" }),
    },
  });
  const coveDetails = {
    title: "Qubit Cove",
    description: "Explore islands and measure a qubit to see a 0 or a 1.",
    level: "K-2",
    published: true,
  };
  const cove = await prisma.module.upsert({
    where: { slug: "advanced-quantum-qubit-cove" },
    update: coveDetails,
    create: { slug: "advanced-quantum-qubit-cove", ...coveDetails },
  });
  const coveUnitData = {
    moduleId: cove.id,
    title: "The quantum islands",
    order: 1,
  };
  const coveUnit = await prisma.unit.upsert({
    where: { id: "qubit-cove-islands" },
    update: coveUnitData,
    create: { id: "qubit-cove-islands", teacherId, ...coveUnitData },
  });
  const coveLessonData = {
    unitId: coveUnit.id,
    title: "My first qubit",
    order: 1,
  };
  const coveLesson = await prisma.lesson.upsert({
    where: { id: "qubit-cove-expedition" },
    update: coveLessonData,
    create: { id: "qubit-cove-expedition", ...coveLessonData },
  });
  const coveActivityData = {
    lessonId: coveLesson.id,
    title: coveDetails.title,
    kind: "INTERACT",
    order: 1,
    content: JSON.stringify({ gameKey: "qubit_cove" }),
  };
  await prisma.activity.upsert({
    where: { id: "qubit_cove" },
    update: coveActivityData,
    create: { id: "qubit_cove", ...coveActivityData },
  });
  const reedlightDetails = {
    title: "Reedlight Expedition",
    description:
      "Compare two marsh windows and use matched observations to explain what changed.",
    level: "K-2",
    published: true,
  };
  const reedlight = await prisma.module.upsert({
    where: { slug: "advanced-biotech-reedlight" },
    update: reedlightDetails,
    create: { slug: "advanced-biotech-reedlight", ...reedlightDetails },
  });
  const reedlightUnitData = {
    moduleId: reedlight.id,
    title: "Reedlight Marsh",
    order: 1,
  };
  const reedlightUnit = await prisma.unit.upsert({
    where: { id: "reedlight-marsh" },
    update: reedlightUnitData,
    create: { id: "reedlight-marsh", teacherId, ...reedlightUnitData },
  });
  const reedlightLessonData = {
    unitId: reedlightUnit.id,
    title: "Siltglass Dock",
    order: 1,
  };
  const reedlightLesson = await prisma.lesson.upsert({
    where: { id: "reedlight-siltglass-dock" },
    update: reedlightLessonData,
    create: { id: "reedlight-siltglass-dock", ...reedlightLessonData },
  });
  const reedlightActivityData = {
    lessonId: reedlightLesson.id,
    title: reedlightDetails.title,
    kind: "INTERACT",
    order: 1,
    content: JSON.stringify({ gameKey: "reedlight_expedition" }),
  };
  await prisma.activity.upsert({
    where: { id: "reedlight-expedition" },
    update: reedlightActivityData,
    create: { id: "reedlight-expedition", ...reedlightActivityData },
  });
  const lanternDetails = {
    title: "Lantern Grove",
    description:
      "Teach Pip with examples, test a new friend and find a missing clue.",
    level: "K-2",
    published: true,
  };
  const lantern = await prisma.module.upsert({
    where: { slug: "advanced-ai-lantern-grove" },
    update: lanternDetails,
    create: { slug: "advanced-ai-lantern-grove", ...lanternDetails },
  });
  const lanternUnitData = {
    moduleId: lantern.id,
    title: "The lantern trail",
    order: 1,
  };
  const lanternUnit = await prisma.unit.upsert({
    where: { id: "lantern-trail" },
    update: lanternUnitData,
    create: { id: "lantern-trail", teacherId, ...lanternUnitData },
  });
  const lanternLessonData = {
    unitId: lanternUnit.id,
    title: "Test a new friend",
    order: 1,
  };
  const lanternLesson = await prisma.lesson.upsert({
    where: { id: "lantern-grove-trail" },
    update: lanternLessonData,
    create: { id: "lantern-grove-trail", ...lanternLessonData },
  });
  const lanternActivityData = {
    lessonId: lanternLesson.id,
    title: lanternDetails.title,
    kind: "INTERACT",
    order: 1,
    content: JSON.stringify({ gameKey: "lantern_grove" }),
  };
  await prisma.activity.upsert({
    where: { id: "lantern-grove" },
    update: lanternActivityData,
    create: { id: "lantern-grove", ...lanternActivityData },
  });
  const lagoonDetails = {
    title: "Lupa's Lagoon",
    description:
      "Lay a stone path for a qubit, choose when Lupa looks, and see what the order changes.",
    level: "K-2",
    published: true,
  };
  const lagoon = await prisma.module.upsert({
    where: { slug: "advanced-quantum-lupas-lagoon" },
    update: lagoonDetails,
    create: { slug: "advanced-quantum-lupas-lagoon", ...lagoonDetails },
  });
  const lagoonUnitData = {
    moduleId: lagoon.id,
    title: "The lagoon trail",
    order: 1,
  };
  const lagoonUnit = await prisma.unit.upsert({
    where: { id: "lupas-lagoon-trail" },
    update: lagoonUnitData,
    create: { id: "lupas-lagoon-trail", teacherId, ...lagoonUnitData },
  });
  const lagoonLessonData = {
    unitId: lagoonUnit.id,
    title: "Order the stones",
    order: 1,
  };
  const lagoonLesson = await prisma.lesson.upsert({
    where: { id: "lupas-lagoon-stone-path" },
    update: lagoonLessonData,
    create: { id: "lupas-lagoon-stone-path", ...lagoonLessonData },
  });
  const lagoonActivityData = {
    lessonId: lagoonLesson.id,
    title: lagoonDetails.title,
    kind: "INTERACT",
    order: 1,
    content: JSON.stringify({ gameKey: "lupas_lagoon" }),
  };
  await prisma.activity.upsert({
    where: { id: "lupas-lagoon" },
    update: lagoonActivityData,
    create: { id: "lupas-lagoon", ...lagoonActivityData },
  });
}
module.exports = { seedAdvanced };
