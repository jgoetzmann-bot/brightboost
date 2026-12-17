export const SPECIALTIES = ["AI", "QUANTUM", "BIOTECH"] as const;
export type Specialty = (typeof SPECIALTIES)[number];
export function isSpecialty(value: unknown): value is Specialty {
  return SPECIALTIES.some((item) => item === value);
}
import {
  LAGOON_SLUG,
  LAGOON_LESSON_ID,
  LAGOON_ACTIVITY_ID,
  LANTERN_SLUG,
  LANTERN_ACTIVITY_ID,
  LANTERN_LESSON_ID,
  BIOTRAIL_SLUG,
  REEDLIGHT_SLUG,
  REEDLIGHT_LESSON_ID,
  REEDLIGHT_ACTIVITY_ID,
  SPARBOTS_SLUG,
  QUBIT_COVE_SLUG,
  QUBIT_COVE_LESSON_ID,
  QUBIT_COVE_ACTIVITY_ID,
  SPARBOTS_LESSON_ID,
  SPARBOTS_ACTIVITY_ID,
} from "@shared/progression/advanced";
export { BIOTRAIL_SLUG, SPARBOTS_SLUG, QUBIT_COVE_SLUG };
export const QUBIT_COVE_PATH = `/student/modules/${QUBIT_COVE_SLUG}/lessons/${QUBIT_COVE_LESSON_ID}/activities/${QUBIT_COVE_ACTIVITY_ID}`;
export const BIOTRAIL_PATH = `/student/modules/${BIOTRAIL_SLUG}/lessons/biotrail-field-lab/activities/biotrail`;
export const SPARBOTS_PATH = `/student/modules/${SPARBOTS_SLUG}/lessons/${SPARBOTS_LESSON_ID}/activities/${SPARBOTS_ACTIVITY_ID}`;
export const REEDLIGHT_PATH = `/student/modules/${REEDLIGHT_SLUG}/lessons/${REEDLIGHT_LESSON_ID}/activities/${REEDLIGHT_ACTIVITY_ID}`;
export const LANTERN_PATH = `/student/modules/${LANTERN_SLUG}/lessons/${LANTERN_LESSON_ID}/activities/${LANTERN_ACTIVITY_ID}`;
export const LAGOON_PATH = `/student/modules/${LAGOON_SLUG}/lessons/${LAGOON_LESSON_ID}/activities/${LAGOON_ACTIVITY_ID}`;
export const SPECIALTY_UPDATED = "brightboost:specialty-updated";
export type SpecialtyStatus = {
  unlocked: boolean;
  specialty: Specialty | null;
  completed: number;
  required: number;
  sparbotsCompleted?: boolean;
  biotrailCompleted?: boolean;
  qubitCoveCompleted?: boolean;
};
export function parseSpecialtyStatus(value: unknown): SpecialtyStatus {
  if (!value || typeof value !== "object")
    throw new Error("Invalid specialty status");
  const v = value as Record<string, unknown>;
  if (
    typeof v.unlocked !== "boolean" ||
    !(v.specialty === null || isSpecialty(v.specialty)) ||
    !Number.isInteger(v.completed) ||
    !Number.isInteger(v.required) ||
    Number(v.required) <= 0 ||
    Number(v.completed) < 0 ||
    Number(v.completed) > Number(v.required) ||
    (v.unlocked && v.completed !== v.required)
  )
    throw new Error("Invalid specialty status");
  return {
    unlocked: v.unlocked,
    specialty: v.specialty as Specialty | null,
    completed: Number(v.completed),
    required: Number(v.required),
    sparbotsCompleted: v.sparbotsCompleted === true,
    biotrailCompleted: v.biotrailCompleted === true,
    qubitCoveCompleted: v.qubitCoveCompleted === true,
  };
}
