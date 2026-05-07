import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import express from "express";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Stripe webhooks must use the raw request body for signature verification.
  app.use("/webhooks/stripe", express.raw({ type: "application/json" }));

  app.enableCors({
    origin: true,
    credentials: true,
  });

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);
}

bootstrap();

