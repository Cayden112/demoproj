import { createHmac, timingSafeEqual } from "crypto";

function base64UrlEncode(input: Buffer) {
  return input.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(input: string) {
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  return Buffer.from(b64 + pad, "base64");
}

export type JwtPayload = {
  sub: string; // userId
  email?: string;
  iat?: number;
  exp?: number;
};

export class JwtService {
  private get secret() {
    const s = process.env.JWT_SECRET;
    if (!s) throw new Error("Missing JWT_SECRET env var");
    return s;
  }

  sign(payload: JwtPayload, opts?: { expiresInSeconds?: number }) {
    const header = { alg: "HS256", typ: "JWT" };
    const now = Math.floor(Date.now() / 1000);
    const exp = opts?.expiresInSeconds ? now + opts.expiresInSeconds : undefined;
    const fullPayload: JwtPayload = { ...payload, iat: now, ...(exp ? { exp } : {}) };

    const encodedHeader = base64UrlEncode(Buffer.from(JSON.stringify(header), "utf8"));
    const encodedPayload = base64UrlEncode(Buffer.from(JSON.stringify(fullPayload), "utf8"));
    const toSign = `${encodedHeader}.${encodedPayload}`;

    const sig = createHmac("sha256", this.secret).update(toSign).digest();
    const encodedSig = base64UrlEncode(sig);

    return `${toSign}.${encodedSig}`;
  }

  verify(token: string): JwtPayload {
    const parts = token.split(".");
    if (parts.length !== 3) throw new Error("Invalid token format");

    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const toSign = `${encodedHeader}.${encodedPayload}`;
    const expectedSig = base64UrlEncode(createHmac("sha256", this.secret).update(toSign).digest());

    // Timing-safe compare to reduce side channels.
    const a = Buffer.from(expectedSig);
    const b = Buffer.from(encodedSig);
    const minLen = Math.min(a.length, b.length);
    if (a.length !== b.length || !timingSafeEqual(a.subarray(0, minLen), b.subarray(0, minLen))) {
      throw new Error("Invalid token signature");
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload).toString("utf8")) as JwtPayload;
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error("Token expired");
    }

    return payload;
  }
}

export function parseCookies(cookieHeader: string | undefined) {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader
      .split(";")
      .map((c) => c.trim())
      .filter(Boolean)
      .map((c) => {
        const idx = c.indexOf("=");
        if (idx === -1) return [c, ""];
        const k = c.slice(0, idx).trim();
        const v = c.slice(idx + 1).trim();
        return [k, decodeURIComponent(v)];
      })
  ) as Record<string, string>;
}

