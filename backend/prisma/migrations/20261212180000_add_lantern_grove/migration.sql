-- Upgrade existing classrooms using SparBots's curriculum owner. Empty databases use the seed.
DO $$
DECLARE owner_id text; module_id text;
BEGIN
  SELECT "teacherId" INTO owner_id FROM "Unit" WHERE id='sparbots-coaching';
  IF owner_id IS NULL THEN RETURN; END IF;
  INSERT INTO "Module" (id,slug,title,description,level,published)
    VALUES ('advanced-ai-lantern-grove','advanced-ai-lantern-grove','Lantern Grove','Teach Pip with examples, test a new friend and find a missing clue.','K-2',true) ON CONFLICT (slug) DO NOTHING;
  SELECT id INTO STRICT module_id FROM "Module" WHERE slug='advanced-ai-lantern-grove';
  INSERT INTO "Unit" (id,"moduleId","teacherId",title,"order") VALUES ('lantern-trail',module_id,owner_id,'The lantern trail',1) ON CONFLICT (id) DO NOTHING;
  INSERT INTO "Lesson" (id,"unitId",title,"order") VALUES ('lantern-grove-trail','lantern-trail','Test a new friend',1) ON CONFLICT (id) DO NOTHING;
  INSERT INTO "Activity" (id,"lessonId",title,kind,"order",content) VALUES ('lantern-grove','lantern-grove-trail','Lantern Grove','INTERACT',1,'{"gameKey":"lantern_grove"}') ON CONFLICT (id) DO NOTHING;
END $$;
