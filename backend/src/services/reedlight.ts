import type { Prisma } from "@prisma/client";
import { REEDLIGHT_ACTIVITY_ID } from "@brightboost/greatwork-engine/dist/progression/advanced";
import {
  CONDITIONS,
  type Band,
  type FieldReport,
} from "@brightboost/greatwork-engine/dist/progression/reedlight";
import prisma from "../utils/prisma";

export async function reedlightBand(studentId: string): Promise<Band | null> {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId },
    select: { course: { select: { gradeBand: true } } },
  });
  if (!enrollments.length) return null;
  return enrollments.some(({ course }) => course.gradeBand === "g3_5")
    ? "g3_5"
    : "k2";
}
export async function completedConditions(studentId: string, gradeBand: Band) {
  const rows = await prisma.reedlightFinding.findMany({
    where: {
      progress: { studentId, activityId: REEDLIGHT_ACTIVITY_ID },
      gradeBand,
    },
    select: { conditionId: true },
  });
  return CONDITIONS.filter((id) => rows.some((row) => row.conditionId === id));
}
export type ValidatedFinding = { gradeBand: Band; report: FieldReport };
export function recordFinding(
  tx: Prisma.TransactionClient,
  progressId: string,
  finding: ValidatedFinding,
) {
  return tx.reedlightFinding.createMany({
    data: {
      progressId,
      gradeBand: finding.gradeBand,
      conditionId: finding.report.conditionId,
      report: finding.report,
    },
    skipDuplicates: true,
  });
}
