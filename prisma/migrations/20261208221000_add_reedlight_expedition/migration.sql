-- One first finding per condition and band. Single-activity XP remains owned by Progress.
CREATE TABLE "ReedlightFinding" (
  "progressId" TEXT NOT NULL REFERENCES "Progress"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "gradeBand" TEXT NOT NULL, "conditionId" TEXT NOT NULL, "report" JSONB NOT NULL,
  "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("progressId", "gradeBand", "conditionId")
);
-- Upgrade existing classrooms using BioTrail's curriculum owner. Empty databases use the seed.
DO $$
DECLARE owner_id text; module_id text;
BEGIN
  SELECT "teacherId" INTO owner_id FROM "Unit" WHERE id='biotrail-expedition';
  IF owner_id IS NULL THEN RETURN; END IF;
  INSERT INTO "Module" (id,slug,title,description,level,published)
    VALUES ('advanced-biotech-reedlight','advanced-biotech-reedlight','Reedlight Expedition','Compare two marsh windows and use matched observations to explain what changed.','K-2',true) ON CONFLICT (slug) DO NOTHING;
  SELECT id INTO STRICT module_id FROM "Module" WHERE slug='advanced-biotech-reedlight';
  INSERT INTO "Unit" (id,"moduleId","teacherId",title,"order") VALUES ('reedlight-marsh',module_id,owner_id,'Reedlight Marsh',1) ON CONFLICT (id) DO NOTHING;
  INSERT INTO "Lesson" (id,"unitId",title,"order") VALUES ('reedlight-siltglass-dock','reedlight-marsh','Siltglass Dock',1) ON CONFLICT (id) DO NOTHING;
  INSERT INTO "Activity" (id,"lessonId",title,kind,"order",content) VALUES ('reedlight-expedition','reedlight-siltglass-dock','Reedlight Expedition','INTERACT',1,'{"gameKey":"reedlight_expedition"}') ON CONFLICT (id) DO NOTHING;
END $$;
