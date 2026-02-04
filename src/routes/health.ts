import { Effect } from "effect";
import { Hono } from "hono";
import { DB } from "../layers/db";
import { Logger } from "../services/logger";
import { runEffect } from "../utils/effect-hono";

export const healthRouter = new Hono();

healthRouter.get(
  "/",
  runEffect((c) =>
    Effect.gen(function* () {
      const logger = yield* Logger;
      const db = yield* DB;

      const result = yield* db.query.userTable.findMany();
      console.log(result);

      yield* logger.debug("Health check requested");

      return {
        status: "healthy",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: "1.0.0",
      };
    }),
  ),
);
