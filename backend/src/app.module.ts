import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller";
import { LocalModule } from "./local/local.module";
import { S3Module } from "./s3/s3.module";

@Module({
  imports: [LocalModule, S3Module],
  controllers: [HealthController],
})
export class AppModule {}
