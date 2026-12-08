import {
  CONDITIONS,
  FINDINGS,
} from "@brightboost/greatwork-engine/dist/progression/reedlight";
import { z } from "zod";
import {
  GAME_SPECIFIC_MAX_BYTES,
  GAME_SPECIFIC_SCHEMAS,
  isRegisteredGameKey,
} from "./gameSpecific";

// 🛡️ Sentinel: Shared validation schemas for consistent security

// 🛡️ Sentinel: Prevent XSS by disallowing HTML tags in user input
export const safeString = z
  .string()
  .regex(/^[^<>]*$/, "Input cannot contain HTML characters (< or >)");

// 🛡️ Sentinel: ID validation for CUIDs/UUIDs
export const idSchema = z
  .string()
  .min(1, "ID is required")
  .max(50, "ID too long")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid ID format");

export const nameSchema = safeString
  .min(1, "Name is required")
  .max(100, "Name too long");

// 🛡️ Sentinel: Enforce email normalization to prevent duplicate accounts via case variance
export const emailSchema = z
  .string()
  .email("Invalid email")
  .max(255, "Email too long")
  .toLowerCase();

// 🛡️ Sentinel: Enforce reasonable limits on time spent to prevent integer overflow and data corruption
// Cap at 24 hours (86400 seconds)
export const timeSpentSchema = z
  .number()
  .int()
  .nonnegative()
  .max(86400, "Time spent cannot exceed 24 hours");

export const slugSchema = z
  .string()
  .min(1, "Slug is required")
  .max(100, "Slug too long")
  .regex(
    /^[a-z0-9-]+$/,
    "Invalid slug format (only lowercase, numbers, hyphens)",
  );

export const levelSchema = z
  .string()
  .min(1, "Level is required")
  .max(20, "Level too long")
  .regex(
    /^[a-zA-Z0-9-]+$/,
    "Invalid level format (only alphanumeric and hyphens)",
  );

export const checkpointSchema = z.object({
  studentId: z.string().max(100),
  moduleSlug: slugSchema,
  lessonId: z.string().max(100),
  activityId: z.string().max(100),
  timeSpentS: timeSpentSchema,
  // #876: kept in the schema so Zod does not strip it; the checkpoint route
  // refuses `true` outright — POST /progress/complete-activity is the only
  // writer of COMPLETED.
  completed: z.boolean().optional(),
});

export type CheckpointData = z.infer<typeof checkpointSchema>;

const reading = z.number().int().min(0).max(6);
const reedlightReport = z
  .object({
    conditionId: z.enum(CONDITIONS),
    prediction: z.enum(FINDINGS),
    inflowMatched: z.boolean(),
    intervalMatched: z.boolean(),
    trials: z
      .array(z.tuple([reading, reading]))
      .min(1)
      .max(5),
    controlAnswer: z.enum(["fixed", "module", "value"]).nullable(),
    claimAnswer: z.enum(["mesh", "reed", "close", "drink"]),
  })
  .strict();

export const completeActivitySchema = z.object({
  attemptId: z.string().uuid().optional(),
  gradeBand: z.enum(["k2", "g3_5"]).optional(),
  moduleSlug: slugSchema,
  lessonId: z.string().max(100).optional().nullable(),
  activityId: z.string().min(1, "Activity ID required").max(100),
  timeSpentS: timeSpentSchema.optional().default(0),
  result: z
    .object({
      // #809: shape-validated, not just length-bounded — every registered key
      // is snake_case ascii (see GAME_SPECIFIC_SCHEMAS), and GamePersonalBest
      // rows are keyed by this string, so arbitrary bytes never reach storage.
      // An allowlist was considered and deferred: only 5 of 10 games register
      // gameSpecific schemas, so isRegisteredGameKey is not a drop-in gate.
      gameKey: z
        .string()
        .regex(
          /^[a-z][a-z0-9_]{0,49}$/,
          "gameKey must be snake_case ascii (max 50)",
        )
        .optional(),
      score: z.number().int().nonnegative().max(10000).optional(),
      total: z.number().int().nonnegative().max(10000).optional(),
      streakMax: z.number().int().nonnegative().max(10000).optional(),
      roundsCompleted: z.number().int().nonnegative().max(1000).optional(),
      reedlightReport: reedlightReport.optional(),
      greatWorkSave: z
        .object({
          id: z.string().uuid(),
          revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
        })
        .strict()
        .optional(),
      // Declared so zod does not strip it; shape enforced by superRefine.
      gameSpecific: z.unknown().optional(),
    })
    .superRefine((val, ctx) => {
      if (val.gameSpecific === undefined) return;

      if (!val.gameKey) {
        ctx.addIssue({
          code: "custom",
          path: ["gameSpecific"],
          message: "gameSpecific requires gameKey",
        });
        return;
      }

      if (!isRegisteredGameKey(val.gameKey)) {
        ctx.addIssue({
          code: "custom",
          path: ["gameSpecific"],
          message: `gameSpecific not accepted for gameKey "${val.gameKey}"`,
        });
        return;
      }

      let serialized: string;
      try {
        serialized = JSON.stringify(val.gameSpecific);
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["gameSpecific"],
          message: `gameSpecific failed validation for gameKey "${val.gameKey}"`,
        });
        return;
      }

      if (Buffer.byteLength(serialized, "utf8") > GAME_SPECIFIC_MAX_BYTES) {
        ctx.addIssue({
          code: "custom",
          path: ["gameSpecific"],
          message: `gameSpecific failed validation for gameKey "${val.gameKey}"`,
        });
        return;
      }

      const parsed = GAME_SPECIFIC_SCHEMAS[val.gameKey].safeParse(
        val.gameSpecific,
      );
      if (!parsed.success) {
        ctx.addIssue({
          code: "custom",
          path: ["gameSpecific"],
          message: `gameSpecific failed validation for gameKey "${val.gameKey}"`,
        });
      }
    })
    .optional(),
});

export const selectArchetypeSchema = z.object({
  archetype: z.enum(["AI", "QUANTUM", "BIOTECH"]),
});
