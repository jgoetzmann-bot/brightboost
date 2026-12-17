-- Upgrade the original seeded activity in place. Never recreate a lesson,
-- touch progress or overwrite edited rounds, band overrides, or non-JSON.
DO $workshop$
DECLARE
  candidate jsonb;
  stock jsonb;
BEGIN
  BEGIN
    SELECT "content"::jsonb INTO candidate FROM "Activity"
    WHERE "id" = 'gotcha-gears' FOR UPDATE;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN;
  END;
  IF candidate IS NULL THEN RETURN; END IF;

  SELECT jsonb_agg(jsonb_build_object(
    'clueText', jsonb_build_object('i18nKey', prefix || 'clue'),
    'correctLabel', jsonb_build_object('i18nKey', prefix || 'correct'),
    'hint', jsonb_build_object('i18nKey', prefix || 'hint'),
    'distractors', jsonb_build_array(
        jsonb_build_object('i18nKey', prefix || 'd1'),
        jsonb_build_object('i18nKey', prefix || 'd2'))
  ) ORDER BY n) INTO stock
  FROM (SELECT n, 'content.gotchaGame.r' || n || '.' AS prefix FROM generate_series(1,7) n) r;

  IF candidate->>'gameKey' = 'gotcha_gears_unity'
     AND candidate->'rounds' = stock
     AND coalesce(candidate->>'roundsGradeBand', 'k2') = 'k2'
     AND (candidate - ARRAY['gameKey','rounds','roundsGradeBand','settings']) = '{}'::jsonb
  THEN
    UPDATE "Activity" SET "content" = '{"gameKey":"gotcha_gears_unity","machineVersion":2}'
    WHERE "id" = 'gotcha-gears';
    UPDATE "Module" SET "description" = 'Fix the gears to ring a bell, then build a puzzle for a partner! ⚙️'
    WHERE "slug" = 'k2-stem-gotcha-gears'
      AND "description" = 'Catch the right gear to solve AI thinking puzzles! ⚙️🤖';
  END IF;
END $workshop$;
