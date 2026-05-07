import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtService, parseCookies } from "./jwt.service";

@Injectable()
export class AuthService {
  private readonly jwt = new JwtService();

  constructor(private readonly prisma: PrismaService) {}

  private extractToken(headers: Record<string, any>) {
    const authHeader = headers["authorization"] as string | undefined;
    if (authHeader?.startsWith("Bearer ")) return authHeader.slice("Bearer ".length).trim();

    const cookieHeader = headers["cookie"] as string | undefined;
    const cookies = parseCookies(cookieHeader);
    return cookies["access_token"];
  }

  private async getUserFromToken(headers: Record<string, any>) {
    const token = this.extractToken(headers);
    if (!token) throw new UnauthorizedException("Missing auth token");

    let payload: { sub: string; email?: string };
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }

    const userId = payload.sub;
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });

    if (!user) throw new UnauthorizedException("User not found");

    return user;
  }

  async getMe(headers: Record<string, any>) {
    const user = await this.getUserFromToken(headers);

    // Subscription gating: allow “active” or “trialing” for MVP.
    const subscription = await this.prisma.subscription.findFirst({
      where: { userId: user.id, status: { in: ["active", "trialing"] } },
      select: { status: true },
    });

    if (!subscription) throw new ForbiddenException("Subscription inactive");

    return { id: user.id, email: user.email, subscriptionStatus: subscription.status };
  }

  async getIdentity(headers: Record<string, any>) {
    const user = await this.getUserFromToken(headers);
    return { id: user.id, email: user.email };
  }

  async loginOrCreateDemoUser(input: { email: string }) {
    const email = input.email.trim().toLowerCase();
    if (!email || !email.includes("@")) throw new UnauthorizedException("Invalid email");

    const user =
      (await this.prisma.user.findUnique({ where: { email } })) ??
      (await this.prisma.user.create({
        data: { email },
      }));

    // For the MVP, auto-provision an active subscription record so the app is usable in dev.
    // Stripe webhooks can later replace this with a real stripeSubscriptionId.
    const existing = await this.prisma.subscription.findFirst({
      where: { userId: user.id, status: { in: ["active", "trialing"] } },
      select: { id: true },
    });

    if (!existing) {
      await this.prisma.subscription.create({
        data: {
          userId: user.id,
          stripeSubscriptionId: `demo_${user.id}`,
          status: "trialing",
          currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });
    }

    const accessToken = this.jwt.sign({ sub: user.id, email: user.email }, { expiresInSeconds: 60 * 60 * 24 * 30 });

    return { user: { id: user.id, email: user.email }, accessToken };
  }
}

