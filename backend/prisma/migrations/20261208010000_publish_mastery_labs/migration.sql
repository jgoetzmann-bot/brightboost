-- Publish the new Mastery activities on existing classrooms without running
-- the demo seed, creating a user, or rewriting any completion or assignment.
DO $$
DECLARE
  curriculum_owner text;
  mod_id text;
  lab record;
BEGIN
  SELECT u."teacherId" INTO curriculum_owner FROM "Unit" u
  JOIN "Module" m ON m.id = u."moduleId"
  WHERE m.slug IN ('k2-stem-great-work', 'k2-stem-track-maker', 'k2-stem-echo-avenue',
    'k2-stem-bounce-buds', 'k2-stem-gotcha-gears', 'k2-stem-rhyme-ride', 'k2-stem-tank-trek', 'k2-stem-quantum-quest')
  ORDER BY (m.slug = 'k2-stem-great-work') DESC, u.id LIMIT 1;
  -- New installations get these same records from the curriculum seed.
  IF curriculum_owner IS NULL THEN RETURN; END IF;
  FOR lab IN SELECT * FROM (VALUES
    ('waterworks', 'waterworks', 'Waterworks', 'Build a waterway and run it to water a field.', 'My working waterway'),
    ('biome-buddy', 'biome_buddy', 'Biome Buddy', 'Build a creature, change a trait, and test how it fits its home.', 'My creature experiment')
  ) AS labs(activity, game, title, description, lesson) LOOP
    INSERT INTO "Module" (id, slug, title, description, level, published)
    VALUES ('k2-stem-' || lab.activity, 'k2-stem-' || lab.activity, lab.title, lab.description, 'K-2', true)
    ON CONFLICT (slug) DO UPDATE SET published = true RETURNING id INTO mod_id;
    INSERT INTO "Unit" (id, "moduleId", title, "order", "teacherId")
    VALUES (lab.activity || '-workshop', mod_id, lab.title, 1, curriculum_owner) ON CONFLICT (id) DO NOTHING;
    INSERT INTO "Lesson" (id, "unitId", title, "order")
    VALUES (lab.activity || '-lab', lab.activity || '-workshop', lab.lesson, 1) ON CONFLICT (id) DO NOTHING;
    INSERT INTO "Activity" (id, "lessonId", title, kind, "order", content)
    VALUES (lab.activity, lab.activity || '-lab', lab.title, 'INTERACT', 1,
      json_build_object('gameKey', lab.game)::text) ON CONFLICT (id) DO NOTHING;
  END LOOP;
END $$;
