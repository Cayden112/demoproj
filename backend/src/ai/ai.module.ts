import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LlmService } from "./llm.service";
import { RateLimitService } from "./rate-limit.service";
import { AiController } from "./ai.controller";
import { AiService } from "./ai.service";

@Module({
  imports: [AuthModule],
  controllers: [AiController],
  providers: [AiService, LlmService, RateLimitService],
})
export class AiModule {}

