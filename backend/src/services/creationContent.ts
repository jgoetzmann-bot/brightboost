// Phase 0 — Creation content allowlist + per-type validation hook.
//
// `Creation.content` is a free-form JSON blob at the DB layer, so the safety of
// the feature depends on validating it per `type` at write time. This module is
// the single place that decides (a) which creation types exist and (b) whether a
// given content payload is acceptable for that type.
//
import type { ContentValidation } from "./contentValidation";
export type { ContentValidation } from "./contentValidation";
import {
  validCard,
  validMachine,
} from "@brightboost/greatwork-engine/dist/progression/workshop";
import { deriveRaceTrackTitle, validateRaceTrack } from "./raceTrack";
import { deriveSoundDuetTitle, validateSoundDuet } from "./soundDuet";

export const CREATION_TYPES = [
  "race_track",
  "sound_duet",
  "coach_card",
  "gear_pair",
] as const;
export type CreationType = (typeof CREATION_TYPES)[number];

export function isCreationType(value: unknown): value is CreationType {
  return (
    typeof value === "string" &&
    (CREATION_TYPES as readonly string[]).includes(value)
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validate a creation's `content` against the rules for its `type`.
 *
 * Keep this the ONLY gate on stored content — both POST (create) and PATCH
 * (edit) call it, so an invalid payload can never reach the group gallery.
 */
export function validateCreationContent(
  type: CreationType,
  content: unknown,
): ContentValidation {
  if (!isPlainObject(content)) {
    return { ok: false, error: "content must be a JSON object" };
  }

  switch (type) {
    case "coach_card":
      return validCard(content)
        ? { ok: true }
        : { ok: false, error: "invalid_coach_card" };
    case "gear_pair":
      return validMachine(content)
        ? { ok: true }
        : { ok: false, error: "invalid_gear_pair" };
    case "race_track":
      // Strict-parsed (zod .strict() at every level — unknown keys rejected)
      // plus a start→finish rideability guard so every shared track is playable.
      return validateRaceTrack(content);

    case "sound_duet":
      return validateSoundDuet(content);

    default:
      // Exhaustiveness guard — a new CreationType must declare its rules here.
      return { ok: false, error: `unsupported creation type: ${type}` };
  }
}

export function deriveCreationTitle(
  type: CreationType,
  content: unknown,
): string | null {
  if (!isPlainObject(content)) return null;

  switch (type) {
    case "race_track":
      // The kid's chosen name from the structured name-kit (schema-bounded).
      return deriveRaceTrackTitle(content);

    case "sound_duet":
      return deriveSoundDuetTitle(content);

    default:
      return null;
  }
}
