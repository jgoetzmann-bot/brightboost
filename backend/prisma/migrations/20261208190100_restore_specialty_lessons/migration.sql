-- Some existing classrooms have no specialty lessons because the old seed
-- silently skipped lowercase teacher accounts. Reuse the existing curriculum owner.
DO $$
DECLARE owner_id text; module_id text; game record;
BEGIN
  SELECT u."teacherId" INTO owner_id FROM "Unit" u JOIN "Module" m ON m.id=u."moduleId"
  WHERE m.slug IN ('k2-stem-great-work','k2-stem-echo-avenue','k2-stem-track-maker','k2-stem-bounce-buds','k2-stem-rhyme-ride','k2-stem-gotcha-gears','k2-stem-tank-trek','k2-stem-quantum-quest')
  ORDER BY (m.slug='k2-stem-great-work') DESC, u.id LIMIT 1;
  IF owner_id IS NULL THEN RETURN; END IF; -- Fresh, empty databases use the seed.
  FOR game IN SELECT * FROM (VALUES
    ('advanced-biotech-biotrail','BioTrail: Adaptation Islands','Design nature-inspired tools, explore habitats, and improve your invention.',
      'biotrail-expedition','The Living Archipelago','biotrail-field-lab','Observe, design, test, improve','biotrail'),
    ('advanced-ai-sparbots','SparBots: Training Tower','Teach a bot with examples, test its choices, and improve its playbook.',
      'sparbots-coaching','My First AI Playbook','sparbots-training-tower','Show, train, test, improve','sparbots'),
    ('advanced-quantum-qubit-cove','Qubit Cove','Explore islands and measure a qubit to see a 0 or a 1.',
      'qubit-cove-islands','The quantum islands','qubit-cove-expedition','My first qubit','qubit_cove')
  ) AS games(slug,title,description,unit,unit_title,lesson,lesson_title,activity) LOOP
    INSERT INTO "Module" (id,slug,title,description,level,published)
    VALUES(game.slug,game.slug,game.title,game.description,'K-2',true)
    ON CONFLICT (slug) DO NOTHING;
    SELECT id INTO STRICT module_id FROM "Module" WHERE slug=game.slug;
    INSERT INTO "Unit" (id,"moduleId","teacherId",title,"order") VALUES(game.unit,module_id,owner_id,game.unit_title,1)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO "Lesson" (id,"unitId",title,"order") VALUES(game.lesson,game.unit,game.lesson_title,1)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO "Activity" (id,"lessonId",title,kind,"order",content)
    VALUES(game.activity,game.lesson,game.title,'INTERACT',1,json_build_object('gameKey',game.activity)::text)
    ON CONFLICT (id) DO NOTHING;
  END LOOP;
END $$;
