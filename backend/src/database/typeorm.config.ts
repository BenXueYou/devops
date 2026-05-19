import path from "node:path";
import { TypeOrmModuleOptions } from "@nestjs/typeorm";
import { DataSourceOptions } from "typeorm";

function getDatabasePort() {
  return Number(process.env.DB_PORT || 5432);
}

function createBaseOptions(): DataSourceOptions {
  const username = process.env.DB_USER || process.env.DB_USERNAME || "postgres";
  const database = process.env.DB_NAME || process.env.DB_DATABASE || "devops_studio";
  const isTsRuntime = [...process.argv, ...process.execArgv].some((arg) => arg.includes("ts-node"));
  const entities = isTsRuntime
    ? [path.join(process.cwd(), "src/**/*.entity.ts")]
    : [path.join(process.cwd(), "dist/**/*.entity.js")];
  const migrations = isTsRuntime
    ? [path.join(process.cwd(), "src/migrations/*.ts")]
    : [path.join(process.cwd(), "dist/migrations/*.js")];

  return {
    type: "postgres",
    host: process.env.DB_HOST || "127.0.0.1",
    port: getDatabasePort(),
    username,
    password: process.env.DB_PASSWORD || "postgres",
    database,
    entities,
    migrations,
    synchronize: false,
  };
}

export function createTypeOrmOptions(): TypeOrmModuleOptions {
  return createBaseOptions() as TypeOrmModuleOptions;
}

export function createDataSourceOptions(): DataSourceOptions {
  return createBaseOptions();
}