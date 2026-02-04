import { swaggerUI } from "@hono/swagger-ui";
import { Hono } from "hono";
import { timing } from "hono/timing";
import { prettyJSON } from "hono/pretty-json";
import { logger } from "hono/logger";
import { Effect } from "effect";
import { Logger } from "./services/logger";
import { serve } from "bun";
import { AppLive } from "./layers/app";
import { healthRouter } from "./routes/health";
import { PgClientLive } from "./layers/db";

const openApiDoc = {
  openapi: "3.0.0", // This is the required version field
  info: {
    title: "API Documentation",
    version: "1.0.0",
    description: "API documentation for your service",
  },
  paths: {
    // Add your API paths here
    "/health": {
      get: {
        summary: "Health check",
        responses: {
          "200": {
            description: "OK",
          },
        },
      },
    },
    // Add more endpoints as needed
  },
};

const app = new Hono();

app.use("*", timing());
app.use("*", prettyJSON());
app.use("*", logger());

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

// Serve the OpenAPI document
app.get("/doc", (c) => c.json(openApiDoc));

// Use the middleware to serve Swagger UI at /ui
app.get("/ui", swaggerUI({ url: "/doc" }));

app.route("/health", healthRouter);

const program = Effect.gen(function* () {
  const logger = yield* Logger;
  yield* logger.info("Starting server");

  yield* Effect.async<void>((resume) => {
    const server = serve({
      fetch: app.fetch,
      port: 3000,
    });

    console.log(`Server is running on ${server.url}`);

    process.on("SIGINT", () => {
      console.log("\n👋 Shutting down server...");
      server.stop();
      resume(Effect.succeed(undefined));
    });

    process.on("SIGTERM", () => {
      console.log("\n👋 Shutting down server...");
      server.stop();
      resume(Effect.succeed(undefined));
    });
  });
});

const runnable = program.pipe(
  Effect.provide(AppLive),
  Effect.tapErrorCause((cause) =>
    Effect.sync(() => console.error("Application failed to start:", cause)),
  ),
);

Effect.runPromise(runnable).catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
