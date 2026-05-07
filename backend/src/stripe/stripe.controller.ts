import { BadRequestException, Body, Controller, Headers, Post, Req } from "@nestjs/common";
import { StripeService } from "./stripe.service";
import { AuthService } from "../auth/auth.service";

@Controller()
export class StripeController {
  constructor(
    private readonly stripe: StripeService,
    private readonly auth: AuthService
  ) {}

  @Post("auth/checkout-session")
  async createCheckoutSession(@Body() body: { priceId: string }, @Req() req: any) {
    const { priceId } = body;
    if (!priceId) throw new BadRequestException("Missing priceId");

    const identity = await this.auth.getIdentity(req.headers);
    const checkout = await this.stripe.createCheckoutSession({
      userId: identity.id,
      email: identity.email,
      priceId,
    });

    return checkout;
  }

  @Post("webhooks/stripe")
  async stripeWebhook(
    @Req() req: any,
    @Headers("stripe-signature") signatureHeader: string
  ) {
    // express.raw gives us a Buffer
    const rawBody =
      typeof req.body === "string" ? req.body : (req.body?.toString("utf8") ?? "");

    await this.stripe.handleWebhook(req.headers, rawBody);
    return { received: true };
  }
}

