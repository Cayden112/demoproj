import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "../src/auth/auth.service";
import { JwtService } from "../src/auth/jwt.service";

describe("AuthService.getMe", () => {
  const JWT_SECRET = "test_jwt_secret";
  const userId = "user_1";
  const email = "user@example.com";

  beforeEach(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  it("returns user info for valid token when subscription is active", async () => {
    const fakePrisma: any = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: userId, email }),
      },
      subscription: {
        findFirst: jest.fn().mockResolvedValue({ status: "active" }),
      },
    };

    const auth = new AuthService(fakePrisma);
    const token = new JwtService().sign({ sub: userId, email });

    const res = await auth.getMe({ authorization: `Bearer ${token}` });
    expect(res).toEqual({ id: userId, email, subscriptionStatus: "active" });
  });

  it("throws ForbiddenException when subscription is inactive", async () => {
    const fakePrisma: any = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: userId, email }),
      },
      subscription: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };

    const auth = new AuthService(fakePrisma);
    const token = new JwtService().sign({ sub: userId, email });

    await expect(auth.getMe({ authorization: `Bearer ${token}` })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("throws UnauthorizedException when token is missing", async () => {
    const fakePrisma: any = {};
    const auth = new AuthService(fakePrisma);

    await expect(auth.getMe({})).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

