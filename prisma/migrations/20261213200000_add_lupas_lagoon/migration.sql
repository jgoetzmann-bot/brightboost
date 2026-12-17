-- Upgrade existing classrooms using Qubit Cove's curriculum owner. Empty databases use the seed.
DO $$
DECLARE owner_id text; module_id text;
BEGIN
  SELECT "teacherId" INTO owner_id FROM "Unit" WHERE id='qubit-cove-islands';
  IF owner_id IS NULL THEN RETURN; END IF;
  INSERT INTO "Module" (id,slug,title,description,level,published)
    VALUES ('advanced-quantum-lupas-lagoon','advanced-quantum-lupas-lagoon','Lupa''s Lagoon','Lay a stone path for a qubit, choose when Lupa looks, and see what the order changes.','K-2',true) ON CONFLICT (slug) DO NOTHING;
  SELECT id INTO STRICT module_id FROM "Module" WHERE slug='advanced-quantum-lupas-lagoon';
  INSERT INTO "Unit" (id,"moduleId","teacherId",title,"order") VALUES ('lupas-lagoon-trail',module_id,owner_id,'The lagoon trail',1) ON CONFLICT (id) DO NOTHING;
  INSERT INTO "Lesson" (id,"unitId",title,"order") VALUES ('lupas-lagoon-stone-path','lupas-lagoon-trail','Order the stones',1) ON CONFLICT (id) DO NOTHING;
  INSERT INTO "Activity" (id,"lessonId",title,kind,"order",content) VALUES ('lupas-lagoon','lupas-lagoon-stone-path','Lupa''s Lagoon','INTERACT',1,'{"gameKey":"lupas_lagoon"}') ON CONFLICT (id) DO NOTHING;
END $$;
