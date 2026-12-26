import { Module, Logger, MiddlewareConsumer } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { MongooseModule } from "@nestjs/mongoose";
import { SequelizeModule } from "@nestjs/sequelize";
import { Connection } from "mongoose";

import { getConnectionOptions } from "@/models/sequelize.options";

import { AliasModule } from "./alias/alias.module";
import { AppController } from "./app.controller";
import { ArticleModule } from "./article/article.module";
import { AuthModule } from "./auth/auth.module";
import { BrandModule } from "./brand/brand.module";
import { BuildModule } from "./build/build.module";
import { CdnModule } from "./cdn/cdn.module";
import { CrawlerModule } from "./crawler/crawler.module";
import { MapperModule } from "./mapper/mapper.module";
import { PartModule } from "./part/part.module";
import { RetailModule } from "./retail/retail.module";
import { SavedBuildModule } from "./saved-build/saved-build.module";
import { SeriesModule } from "./series/series.module";
import { UserModule } from "./user/user.module";
import { AppExceptionFilter } from "./utils/filters/exception.filter";
import { MigrationService } from "./utils/migration.service";
import { AuthGuard } from "./utils/role/role.guard";
import { SessionExtractionMiddleware } from "./utils/session.middleware";

const sequelizeLogger = new Logger("Sequelize");

@Module({
  controllers: [AppController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>("JWT_SECRET"),
        signOptions: { expiresIn: "30m" },
      }),
    }),
    SequelizeModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...getConnectionOptions(),
        host:
          config.get<string>("MYSQL_HOST") || config.get<string>("DATABASE_HOST") || "localhost",
        port: Number(config.get("MYSQL_PORT") || config.get("DATABASE_PORT") || 3306),
        username: config.get<string>("DATABASE_USERNAME") || "NestjsApp",
        password: config.get<string>("DATABASE_PASSWORD"),
        database: config.get<string>("DATABASE_NAME") || "PC_Builder",
        autoLoadModels: true,
        // The schema is managed by the migrations (models/migrations), never synced from the models.
        synchronize: false,
        // Every query, at verbose level (enabled with LOG_LEVEL=verbose)
        logging: (sql: string) => sequelizeLogger.verbose(sql),
      }),
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const username = config.get<string>("DATABASE_USERNAME");
        const password = config.get<string>("DATABASE_PASSWORD");
        const host = config.get<string>("MONGO_HOST") || "localhost:27017";
        const database = config.get<string>("DATABASE_NAME") || "PC_Builder";
        const auth =
          username && password
            ? `${encodeURIComponent(username)}:${encodeURIComponent(password)}@`
            : "";
        return {
          uri: `mongodb://${auth}${host}/${database}`,
          onConnectionCreate: (connection: Connection) => {
            const logger = new Logger("Mongodb");

            connection.on("connected", () => logger.log("Mongodb database connected"));
            connection.on("open", () => logger.verbose("Mongodb database open"));
            connection.on("disconnected", () => logger.warn("Mongodb database disconnected"));
            connection.on("reconnected", () => logger.log("Mongodb database reconnected"));
            connection.on("disconnecting", () => logger.verbose("Mongodb database disconnecting"));
            connection.on("error", (err: Error) =>
              logger.error(`Mongodb connection error: ${err.message}`, err.stack)
            );
          },
        };
      },
    }),
    ArticleModule,
    AuthModule,
    CdnModule,
    PartModule,
    BuildModule,
    SavedBuildModule,
    UserModule,
    AliasModule,
    MapperModule,
    CrawlerModule,
    RetailModule,
    BrandModule,
    SeriesModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_FILTER,
      useClass: AppExceptionFilter,
    },
    MigrationService,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SessionExtractionMiddleware).forRoutes("*path");
  }
}
