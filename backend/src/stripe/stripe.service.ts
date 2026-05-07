import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "../auth/auth.service";
import { createHmac, timingSafeEqual } from "crypto";

type StripeCheckoutSession = any;
type StripeEvent = any;

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService
  ) {}

  private get stripeSecretKey() {
    const v = process.env.STRIPE_SECRET_KEY;
    if (!v) throw new Error("Missing STRIPE_SECRET_KEY env var");
    return v;
  }

  private get stripeWebhookSecret() {
    const v = process.env.STRIPE_WEBHOOK_SECRET;
    if (!v) throw new Error("Missing STRIPE_WEBHOOK_SECRET env var");
    return v;
  }

  private mapStripeSubscriptionStatus(status: string): string {
    switch (status) {
      case "trialing":
        return "trialing";
      case "active":
        return "active";
      case "past_due":
        return "past_due";
      case "canceled":
        return "canceled";
      case "incomplete":
        return "incomplete";
      case "unpaid":
        return "unpaid";
      default:
        // Fallback for forward-compatible Stripe statuses.
        return "incomplete";
    }
  }

  async createCheckoutSession(input: { userId: string; email: string; priceId: string }) {
    const successUrl = process.env.CHECKOUT_SUCCESS_URL ?? "http://localhost:3000/dashboard";
    const cancelUrl = process.env.CHECKOUT_CANCEL_URL ?? "http://localhost:3000/pricing";

    const params = new URLSearchParams();
    params.set("mode", "subscription");
    params.set("line_items[0][price]", input.priceId);
    params.set("payment_method_types[]", "card");
    params.set("success_url", successUrl);
    params.set("cancel_url", cancelUrl);
    params.set("customer_email", input.email);
    params.set("metadata[userId]", input.userId);

    const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`Stripe checkout session create failed: ${resp.status} ${text}`);
    }

    const data = (await resp.json()) as StripeCheckoutSession;
    if (!data?.url) throw new Error("Stripe response missing checkout URL");
    return { url: data.url as string };
  }

  // Minimal Stripe signature verification (Stripe “v1” format).
  private verifyStripeSignature(rawBody: string, signatureHeader: string) {
    const secret = this.stripeWebhookSecret;

    // Format: t=1492774577,v1=...[,v1=...]
    const parts = signatureHeader.split(",");
    const timestampPart = parts.find((p) => p.startsWith("t="));
    const sigParts = parts.filter((p) => p.startsWith("v1="));
    if (!timestampPart || sigParts.length === 0) throw new Error("Invalid Stripe-Signature header");

    const timestamp = Number(timestampPart.split("=")[1]);
    const toleranceSeconds = Number(process.env.STRIPE_WEBHOOK_TOLERANCE_SECONDS ?? 300);
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(timestamp) || Math.abs(now - timestamp) > toleranceSeconds) {
      throw new Error("Stripe signature timestamp outside tolerance");
    }

    // Recreate signed payload: `${t}.${payload}`
    const signedPayload = `${timestamp}.${rawBody}`;

    // Compute expected HMAC and compare.
    // Note: This is intentionally dependency-free; for production you may prefer Stripe SDK.
    const computed = createHmac("sha256", secret).update(signedPayload).digest();
    // Compare against each provided signature using constant-time comparison.
    for (const sp of sigParts) {
      const providedHex = sp.split("=")[1];
      const providedBuf = Buffer.from(providedHex, "hex");
      if (providedBuf.length === computed.length && timingSafeEqual(providedBuf, computed)) {
        return true;
      }
    }

    throw new Error("Stripe signature verification failed");
  }

  private async parseAndVerifyWebhookEvent(rawBody: string, signatureHeader: string): Promise<StripeEvent> {
    if (!signatureHeader) throw new Error("Missing Stripe-Signature header");
    this.verifyStripeSignature(rawBody, signatureHeader);
    return JSON.parse(rawBody) as StripeEvent;
  }

  async handleWebhook(headers: Record<string, any>, rawBody: string) {
    const signature = headers["stripe-signature"] as string | undefined;
    const event = await this.parseAndVerifyWebhookEvent(rawBody, signature ?? "");

    const stripeEventId = event?.id as string | undefined;
    const eventType = event?.type as string | undefined;
    if (!stripeEventId || !eventType) throw new Error("Malformed Stripe event");

    this.logger.log(`Stripe webhook received: ${eventType} (${stripeEventId})`);

    // Idempotency guard.
    const existing = await this.prisma.stripeWebhookEvent.findUnique({
      where: { stripeEventId },
      select: { stripeEventId: true },
    });
    if (existing) {
      this.logger.log(`Stripe webhook already processed: ${stripeEventId}`);
      return { alreadyProcessed: true };
    }

    // Apply side effects first; only write idempotency record after success.
    if (eventType === "checkout.session.completed") {
      const session = event.data?.object;
      const userId = session?.metadata?.userId as string | undefined;
      const stripeSubscriptionId = session?.subscription as string | undefined;
      if (!userId || !stripeSubscriptionId) {
        this.logger.warn(`checkout.session.completed missing metadata.userId or subscription id`);
      } else {
        await this.prisma.subscription.upsert({
          where: { stripeSubscriptionId },
          update: { status: "incomplete" },
          create: {
            userId,
            stripeSubscriptionId,
            status: "incomplete",
          },
        });
      }
    } else if (eventType === "customer.subscription.updated") {
      const sub = event.data?.object;
      const stripeSubscriptionId = sub?.id as string | undefined;
      const status = this.mapStripeSubscriptionStatus(sub?.status);
      const currentPeriodEndEpoch = sub?.current_period_end as number | undefined;

      if (stripeSubscriptionId) {
        const currentPeriodEnd = currentPeriodEndEpoch
          ? new Date(currentPeriodEndEpoch * 1000)
          : null;

        // If the subscription row doesn’t exist yet, we skip for now.
        await this.prisma.subscription.updateMany({
          where: { stripeSubscriptionId },
          data: { status, currentPeriodEnd },
        });
      }
    } else if (eventType === "customer.subscription.deleted") {
      const sub = event.data?.object;
      const stripeSubscriptionId = sub?.id as string | undefined;
      if (stripeSubscriptionId) {
        await this.prisma.subscription.updateMany({
          where: { stripeSubscriptionId },
          data: { status: "canceled" },
        });
      }
    } else {
      this.logger.log(`Unhandled Stripe event type: ${eventType}`);
    }

    await this.prisma.stripeWebhookEvent.create({
      data: {
        stripeEventId,
        type: eventType,
        rawPayload: event,
      },
    });

    return { processed: true };
  }
}

