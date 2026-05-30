type Level = "debug" | "info" | "warn" | "error";

const levelOrder: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const minLevel: Level = process.env.NODE_ENV === "production" ? "info" : "debug";

function should(level: Level) {
  return levelOrder[level] >= levelOrder[minLevel];
}

function emit(level: Level, message: string, meta?: Record<string, unknown>) {
  if (!should(level)) return;
  const line = { level, message, ...(meta ?? {}), ts: new Date().toISOString() };
  // eslint-disable-next-line no-console
  console[level === "debug" ? "log" : level](JSON.stringify(line));
}

export const log = {
  debug: (msg: string, meta?: Record<string, unknown>) => emit("debug", msg, meta),
  info:  (msg: string, meta?: Record<string, unknown>) => emit("info", msg, meta),
  warn:  (msg: string, meta?: Record<string, unknown>) => emit("warn", msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => emit("error", msg, meta),
};
