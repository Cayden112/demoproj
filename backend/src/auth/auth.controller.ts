import { Body, Controller, Get, Post, Req, Res } from "@nestjs/common";
import { AuthService } from "./auth.service";
import type { Response } from "express";

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get("me")
  async me(@Req() req: any) {
    return this.auth.getMe(req.headers);
  }

  @Post("auth/login")
  async login(
    @Res({ passthrough: true }) res: Response,
    @Body() body: { email: string }
  ) {
    const { user, accessToken } = await this.auth.loginOrCreateDemoUser({ email: body.email });

    const isProd = process.env.NODE_ENV === "production";
    const cookie = [
      `access_token=${encodeURIComponent(accessToken)}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      isProd ? "Secure" : "",
      // 30 days
      `Max-Age=${60 * 60 * 24 * 30}`,
    ]
      .filter(Boolean)
      .join("; ");

    res.header("Set-Cookie", cookie);
    return { ok: true, user };
  }

  @Post("auth/logout")
  async logout(@Res({ passthrough: true }) res: Response) {
    const isProd = process.env.NODE_ENV === "production";
    const cookie = [
      `access_token=`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      isProd ? "Secure" : "",
      "Max-Age=0",
    ]
      .filter(Boolean)
      .join("; ");

    res.header("Set-Cookie", cookie);
    return { ok: true };
  }
}

