// Only called by httpShutdown.db.test.ts against its disposable database.
const { appendFileSync } = require("node:fs");
const { startHttpServer } = require("../../services/httpLifecycle");
const db = require("../../utils/prisma").default;
const [, , progressId, log, grace] = process.argv;
let release;
const gate = new Promise((done) => {
  release = done;
});
process.on("message", (msg) => {
  if (msg === "release") release();
});
const server = startHttpServer(
  async (_req, res) => {
    try {
      await db.$transaction(async (tx) => {
        await tx.progress.update({
          where: { id: progressId },
          data: { status: "COMPLETED", timeSpentS: 42 },
        });
        await tx.activityFinishReceipt.create({
          data: {
            progressId,
            attemptId: require("node:crypto").randomUUID(),
            isReplay: false,
          },
        });
        process.send("saving");
        await gate;
      });
      res.end("saved");
    } catch {
      res.writeHead(500).end();
    }
  },
  {
    port: 0,
    host: "127.0.0.1",
    graceMs: Number(grace),
    onListening: () => process.send(server.address().port),
    flushAnalytics: async () => appendFileSync(log, "flush\n"),
    disconnectDatabase: async () => {
      await db.$disconnect();
      appendFileSync(log, "disconnect\n");
    },
  },
);
process.once("SIGTERM", () => process.send("draining"));
