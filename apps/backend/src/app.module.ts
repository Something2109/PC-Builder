import { Module, Logger, MiddlewareConsumer } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_PIPE } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { SequelizeModule } from "@nestjs/sequelize";

import { getConnectionOptions } from "@/models/sequelize.options";

import { AliasModule } from "./alias/alias.module";
import { AppController } from "./app.controller";
import { ArticleModule } from "./article/article.module";
import { AuthModule } from "./auth/auth.module";
import { BrandModule } from "./brand/brand.module";
import { BuildModule } from "./build/build.module";
import { CdnModule } from "./cdn/cdn.module";
import { Env, EnvSchema } from "./config/env";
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
import { validationPipe } from "./utils/validation.pipe";

const sequelizeLogger = new Logger("Sequelize");

@Module({
  controllers: [AppController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: EnvSchema,
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get("JWT_SECRET", { infer: true }),
        signOptions: { expiresIn: "30m" },
      }),
    }),
    SequelizeModule.forRootAsync({
      // Not before ConfigModule has read the .env file
      useFactory: () => ({
        ...getConnectionOptions(),
        autoLoadModels: true,
        // The schema is managed by the migrations (models/migrations), never synced from the models.
        synchronize: false,
        // Every query, at verbose level (enabled with LOG_LEVEL=verbose)
        logging: (sql: string) => sequelizeLogger.verbose(sql),
      }),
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
    {
      provide: APP_PIPE,
      useValue: validationPipe,
    },
    MigrationService,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SessionExtractionMiddleware).forRoutes("*path");
  }
}
