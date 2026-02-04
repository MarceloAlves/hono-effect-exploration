import { Console, Effect, Exit } from "effect";
import type { Context as HonoContext } from "hono";
import { AppLive } from "../layers/app";

export type EffectHandler<E, A, R = never> = (
  c: HonoContext,
) => Effect.Effect<A, E, R>;

export const runEffect = <E, A, R = any>(handler: EffectHandler<E, A, R>) => {
  return async (c: HonoContext) => {
    const effect = Effect.provide(handler(c), AppLive) as Effect.Effect<
      A,
      E,
      never
    >;
    const exit = await Effect.runPromiseExit(effect);

    return Exit.match(exit, {
      onFailure: (cause) => {
        const error =
          cause._tag === "Fail" ? cause.error : new Error("Unknown error");

        console.error("Unhandled error:", error);

        return c.json({ error: "Internal server error" }, 500);
      },
      onSuccess: (value: any) => {
        if (typeof value === "object" && value !== null) {
          return c.json(value);
        }
        return c.json({ data: value });
      },
    });
  };
};

const parseJson = (json: string) => Effect.try(() => JSON.parse(json));

const fetchData = (url: string) => Effect.tryPromise(() => fetch(url));

const safeOperation = (input: string) =>
  parseJson(input).pipe(
    Effect.flatMap((data) => Effect.succeed(data.value)),
    Effect.tap((result) => Console.log(`Success: ${result}`)),
    Effect.catchAll((error) =>
      Effect.fail(new Error(`Operation failed: ${error.message}`)),
    ),
  );
