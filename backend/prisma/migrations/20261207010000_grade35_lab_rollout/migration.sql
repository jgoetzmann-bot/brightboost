-- Keep the four unbuilt lab specifications for authors, out of the active catalog.
UPDATE "ModuleVariant" v SET "status" = 'draft'
FROM "ModuleFamily" f
WHERE v."familyId" = f."id" AND v."band" = 'g3_5' AND v."version" = '1.0'
  AND v."moduleSlug" IS NULL AND v."status" = 'active'
  AND f."key" IN ('quantum_quest', 'motion', 'plant_variables', 'bridge');

-- UPPER35 is the seeded demo. Preserve customized assignments, other courses
-- and student work. Data Dash itself stays active and can still be assigned.
DELETE FROM "ClassModuleAssignment" a
USING "Course" c, "ModuleVariant" v, "ModuleFamily" f
WHERE a."courseId" = c."id" AND c."joinCode" = 'UPPER35'
  AND a."moduleVariantId" = v."id" AND v."familyId" = f."id"
  AND v."band" = 'g3_5' AND v."version" = '1.0'
  AND NOT a."isLocked" AND a."dueAt" IS NULL
  AND ((f."key" = 'sorting' AND v."moduleSlug" = 'g35-data-dash-sort-discover')
    OR (f."key" IN ('quantum_quest', 'motion', 'plant_variables', 'bridge') AND v."moduleSlug" IS NULL));
