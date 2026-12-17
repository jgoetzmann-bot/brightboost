import prisma from "../utils/prisma";

const TIMEOUT_MS = 1500;
let inFlight: Promise<boolean> | undefined;

/** One probe per process, even if a stalled driver outlives the HTTP deadline. */
export function databaseReady(): Promise<boolean> {
  if (inFlight) return inFlight;
  inFlight = new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), TIMEOUT_MS);
    // Prisma does not cancel a query when its caller times out. Keep returning
    // the bounded result until the query settles, then require a fresh probe.
    prisma.$queryRaw`SELECT 1`.then(
      () => finish(true),
      () => finish(false),
    );
    function finish(ready: boolean) {
      clearTimeout(timer);
      inFlight = undefined;
      resolve(ready);
    }
  });
  return inFlight;
}
