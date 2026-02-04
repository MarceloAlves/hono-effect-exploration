import { PgClient } from "@effect/sql-pg";
import { defineRelations } from "drizzle-orm";
import * as PgDrizzle from "drizzle-orm/effect-postgres";
import { Context, Effect, Layer } from "effect";
import { types } from "pg";
import { AppConfig } from "../config/env";
import * as schema from "../schema";

export const PgClientLive = Layer.unwrapEffect(
  Effect.gen(function* () {
    const dbUrl = yield* AppConfig.databaseUrl;
    return PgClient.layer({
      url: dbUrl,
      types: {
        getTypeParser: (typeId, format) => {
          if (
            [1184, 1114, 1082, 1186, 1231, 1115, 1185, 1187, 1182].includes(
              typeId,
            )
          ) {
            return (val: any) => val;
          }
          return types.getTypeParser(typeId, format);
        },
      },
    });
  }),
);

const relations = defineRelations(schema);

const dbEffect = PgDrizzle.make({ schema, relations }).pipe(
  Effect.provide(PgDrizzle.DefaultServices),
);

// Define a DB service tag for dependency injection
export class DB extends Context.Tag("DB")<
  DB,
  Effect.Effect.Success<typeof dbEffect>
>() {}

// Create a layer that provides the DB service
export const DBLive = Layer.effect(
  DB,
  Effect.gen(function* () {
    return yield* dbEffect;
  }),
);
