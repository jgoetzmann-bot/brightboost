import type { Prisma } from "@prisma/client";
import prisma from "../utils/prisma";
import { declaredGameKey } from "../validation/gameSpecific";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function weeklyClassEvidence(
  courseId: string,
  teacherId: string,
  end = new Date(),
) {
  return prisma.$transaction(
    (tx) => readWeeklyClassEvidence(tx, courseId, teacherId, end),
    { isolationLevel: "RepeatableRead" },
  );
}

export async function readWeeklyClassEvidence(
  tx: Prisma.TransactionClient,
  courseId: string,
  teacherId: string,
  end: Date,
) {
  const start = new Date(end.getTime() - WEEK_MS);
  const course = await tx.course.findFirst({
    where: { id: courseId, teacherId },
    select: {
      _count: {
        select: { enrollments: { where: { enrolledAt: { lte: end } } } },
      },
    },
  });
  if (!course) return null;
  const summary = {
    windowStart: start.toISOString(),
    windowEnd: end.toISOString(),
    rosterSize: course._count.enrollments,
    activeStudents: 0,
    gameCompletions: 0,
    studentsWithGameFinish: 0,
  };
  if (!summary.rosterSize) return summary;
  // A receipt dates an actual finish, including replays that do not update Progress.
  // A recently touched Progress row alone proves activity, not when a game was won.
  // Prisma stores UTC instants in timestamp-without-time-zone columns. Convert
  // bounds explicitly so the reporting window never shifts with the SQL session.
  const rows = await tx.$queryRaw<
    { studentId: string; activityId: string; finished: boolean }[]
  >`
      WITH bounds AS (
        SELECT (${start.toISOString()}::timestamptz AT TIME ZONE 'UTC') AS since,
               (${end.toISOString()}::timestamptz AT TIME ZONE 'UTC') AS until
      )
      SELECT p."studentId", p."activityId", receipt.finished IS TRUE AS finished
      FROM "Enrollment" e CROSS JOIN bounds
      JOIN "Progress" p ON p."studentId" = e."studentId"
      LEFT JOIN LATERAL (
        SELECT true AS finished FROM "ActivityFinishReceipt" f
        WHERE f."progressId" = p.id
          AND f."createdAt" >= greatest(e."enrolledAt", bounds.since) AND f."createdAt" <= bounds.until
        LIMIT 1
      ) receipt ON true
      WHERE e."courseId" = ${courseId} AND e."enrolledAt" <= bounds.until
        AND ((p."updatedAt" >= greatest(e."enrolledAt", bounds.since) AND p."updatedAt" <= bounds.until)
             OR receipt.finished IS TRUE)`;
  summary.activeStudents = new Set(rows.map((r) => r.studentId)).size;
  const finished = rows.filter((r) => r.finished);
  if (!finished.length) return summary;
  const activities = await tx.activity.findMany({
    where: {
      kind: "INTERACT",
      id: { in: [...new Set(finished.map((r) => r.activityId))] },
    },
    select: { id: true, content: true },
  });
  const games = new Set(
    activities.filter((a) => declaredGameKey(a.content)).map((a) => a.id),
  );
  const gameFinishes = finished.filter((r) => games.has(r.activityId));
  summary.gameCompletions = gameFinishes.length;
  summary.studentsWithGameFinish = new Set(
    gameFinishes.map((r) => r.studentId),
  ).size;
  return summary;
}
