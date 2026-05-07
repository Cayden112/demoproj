import { Module } from "@nestjs/common";
import { HealthModule } from "./health/health.module";
import { AuthModule } from "./auth/auth.module";
import { StripeModule } from "./stripe/stripe.module";
import { TemplatesModule } from "./templates/templates.module";
import { AiModule } from "./ai/ai.module";

@Module({
  imports: [HealthModule, AuthModule, StripeModule, TemplatesModule, AiModule],
})
export class AppModule {}

