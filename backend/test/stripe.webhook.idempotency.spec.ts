import { StripeService } from "../src/stripe/stripe.service";
import { createHmac } from "crypto";

describe("StripeService.handleWebhook", () => {
  const WH_SECRET = "whsec_test";

  beforeEach(() => {
    process.env.STRIPE_WEBHOOK_SECRET = WH_SECRET;
  });

  it("processes a webhook event only once (idempotency via StripeWebhookEvent)", async () => {
    const evt = {
      id: "evt_1",
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_1",
          status: "active",
          current_period_end: 1700000000,
        },
      },
    };

    const rawBody = JSON.stringify(evt);
    const timestamp = Math.floor(Date.now() / 1000);
    const signedPayload = `${timestamp}.${rawBody}`;
    const sigHex = createHmac("sha256", WH_SECRET).update(signedPayload).digest("hex");
    const signatureHeader = `t=${timestamp},v1=${sigHex}`;

    const calls = {
      create: 0,
      updateMany: 0,
    };

    const fakePrisma: any = {
      stripeWebhookEvent: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ stripeEventId: "evt_1" }),
        create: jest.fn(async () => {
          calls.create += 1;
          return { id: "db_evt_1" };
        }),
      },
      subscription: {
        updateMany: jest.fn(async () => {
          calls.updateMany += 1;
          return { count: 1 };
        }),
      },
    };

    const stripe = new StripeService(fakePrisma, {} as any);

    await stripe.handleWebhook(
      { "stripe-signature": signatureHeader } as any,
      rawBody
    );

    await stripe.handleWebhook(
      { "stripe-signature": signatureHeader } as any,
      rawBody
    );

    expect(calls.create).toBe(1);
    expect(calls.updateMany).toBe(1);
  });
});

