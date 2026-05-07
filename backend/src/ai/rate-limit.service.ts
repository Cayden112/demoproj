import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

type Bucket = {
  windowStartMs: number;
  count: number;
};

@Injectable()
export class RateLimitService {
  // MVP: in-memory buckets (not safe for multi-instance, but good for early dev).
  private readonly buckets = new Map<string, Bucket>();

  private get rpm() {
    const v = Number(process.env.RATE_LIMIT_RPM ?? 60);
    return Number.isFinite(v) && v > 0 ? v : 60;
  }

  async enforce(key: string) {
    const now = Date.now();
    const windowMs = 60_000;
    const bucket = this.buckets.get(key);

    if (!bucket) {
      this.buckets.set(key, { windowStartMs: now, count: 1 });
      return;
    }

    if (now - bucket.windowStartMs > windowMs) {
      this.buckets.set(key, { windowStartMs: now, count: 1 });
      return;
    }

    if (bucket.count >= this.rpm) {
      throw new HttpException("Rate limit exceeded", HttpStatus.TOO_MANY_REQUESTS);
    }

    bucket.count += 1;
  }
}

