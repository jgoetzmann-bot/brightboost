-- Retire the enrichment module without deleting work, assignments or progress.
-- The same family still serves the playable-1 version of Bounce & Buds.
UPDATE "Module" SET "published" = false
WHERE "slug" = 'g35-data-dash-sort-discover' AND "published";

UPDATE "ModuleVariant" v SET "status" = 'archived'
WHERE v."status" <> 'archived' AND (
  v."moduleSlug" = 'g35-data-dash-sort-discover'
  OR (v."moduleSlug" IS NULL AND v."band" = 'g3_5' AND v."version" = '1.0'
      AND v."familyId" IN (SELECT "id" FROM "ModuleFamily" WHERE "key" = 'sorting'))
);
