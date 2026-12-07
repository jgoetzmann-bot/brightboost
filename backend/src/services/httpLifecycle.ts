import { createServer, type RequestListener } from "node:http";

export const DEFAULT_DRAIN_MS = 8000;
export function shutdownGraceMs(raw?: string) {
  const ms = Number(raw);
  return Number.isSafeInteger(ms) && ms >= 100 && ms <= 120_000
    ? ms
    : DEFAULT_DRAIN_MS;
}

type Options = {
  port: number;
  host?: string;
  graceMs: number;
  flushAnalytics: () => Promise<void>;
  disconnectDatabase: () => Promise<void>;
  onListening?: () => void;
};

/** The HTTP listener and its dependencies share one shutdown budget. */
export function startHttpServer(handler: RequestListener, options: Options) {
  let draining = false;
  const server = createServer((req, res) => {
    // A new request can still arrive on a connection serving an earlier request.
    if (draining) {
      res.writeHead(503, { Connection: "close" });
      res.end();
      return;
    }
    handler(req, res);
  });
  function shutdown(signal: NodeJS.Signals) {
    if (draining) return;
    draining = true;
    console.info(`[server] ${signal}: draining active requests`);
    const deadline = setTimeout(() => {
      console.error("[server] shutdown deadline exceeded");
      server.closeAllConnections();
      process.exit(1);
    }, options.graceMs);
    server.close(async (err) => {
      // Neither cleanup may start while a handler is still saving. A failure in
      // one cleanup must not stop us from attempting the other.
      const results = await Promise.allSettled([
        Promise.resolve().then(options.flushAnalytics),
        Promise.resolve().then(options.disconnectDatabase),
      ]);
      const failed = !!err || results.some((r) => r.status === "rejected");
      clearTimeout(deadline);
      if (failed) console.error("[server] shutdown cleanup failed");
      process.exit(failed ? 1 : 0);
    });
    server.closeIdleConnections();
  }
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
  return server.listen(
    { port: options.port, host: options.host },
    options.onListening,
  );
}
