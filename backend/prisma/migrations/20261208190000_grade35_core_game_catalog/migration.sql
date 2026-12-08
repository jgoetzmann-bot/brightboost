-- Make the ten existing Exploration and Mastery games available in the upper-elementary
-- class picker. No courses, assignments, students, progress, or specialty branches change.
WITH goals(activity, objective) AS (VALUES
  ('maze-maps','Plan a multi-step route, test it, and debug a wrong turn.'),
  ('move-measure','Measure the first run and adjust your design using the evidence.'),
  ('sky-shield','Read the repeating signal pattern and predict what comes next.'),
  ('fast-lane','Compare forecasts for two and three turns before choosing a lane.'),
  ('qualify-tune-race','Compare race trials and choose a tuning change.'),
  ('track-maker','Predict route length, redesign one section and compare two measured rides.'),
  ('great-work','Debug a repeating program that delivers three drops.'),
  ('echo-avenue','Layer two performers on a sixteen-slot rhythm grid.'),
  ('waterworks','Design a waterway that serves fields while keeping homes dry.'),
  ('biome-buddy','Vary traits and compare how the same creature fits different habitats.')
), games AS (
  SELECT g.*, m.title, m.slug FROM goals g JOIN "Module" m
    ON m.slug = 'k2-stem-' || g.activity AND m.published
), families AS (
  INSERT INTO "ModuleFamily" (id, key, title)
  SELECT 'core-game-' || activity, 'core-game-' || activity, title FROM games
  ON CONFLICT (key) DO UPDATE SET title = EXCLUDED.title RETURNING id, key
)
INSERT INTO "ModuleVariant" (id, "familyId", band, version, title, subtitle, status, "moduleSlug")
SELECT 'classroom-g35-' || g.activity, f.id, 'g3_5', 'playable-1', g.title, g.objective, 'active', g.slug
FROM games g JOIN families f ON f.key = 'core-game-' || g.activity
ON CONFLICT ("familyId",band,version) DO UPDATE SET
  title = EXCLUDED.title, subtitle = EXCLUDED.subtitle, "moduleSlug" = EXCLUDED."moduleSlug";
