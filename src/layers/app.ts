import { Context, Layer } from "effect";
import { AppConfig } from "../config/env";
import { Logger, LoggerLive } from "../services/logger";
import { DBLive, PgClientLive } from "./db";

class AppConfigService extends Context.Tag("AppConfig")<
  AppConfigService,
  typeof AppConfig
>() {}

export const AppConfigLive = Layer.succeed(AppConfigService, AppConfig);

export const AppLive = Layer.mergeAll(
  AppConfigLive,
  Layer.succeed(Logger, LoggerLive),
  DBLive.pipe(Layer.provide(PgClientLive)),
);

export { AppConfigService };
