import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.PORT || 4000);
  const serverName = process.env.SERVER_NAME || "Server";

  app.enableCors({
    origin: true,
    exposedHeaders: ["X-Served-By", "Content-Range", "Accept-Ranges"],
  });
  app.setGlobalPrefix("api");

  await app.listen(port, "0.0.0.0");
  console.log(`[${serverName}] NestJS listening on http://0.0.0.0:${port}`);
}

void bootstrap();
