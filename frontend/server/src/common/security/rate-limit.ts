import { HttpException } from '@nestjs/common';
import { createHmac, randomBytes } from 'crypto';

const salt = randomBytes(32);
export const privateKey = (value: string) =>
  createHmac('sha256', salt).update(value).digest('hex');

// Per-process, bounded store. Use an external WAF/shared store for multiple replicas.
export class RateLimiter {
  private readonly buckets = new Map<
    string,
    { count: number; expires: number }
  >();
  private lastCleanup = 0;

  consume(key: string, limit: number, windowMs: number, now = Date.now()) {
    if (now - this.lastCleanup >= 60000) {
      for (const [id, bucket] of this.buckets) {
        if (bucket.expires <= now) this.buckets.delete(id);
      }
      this.lastCleanup = now;
    }
    const id = privateKey(key);
    let bucket = this.buckets.get(id);
    if (!bucket || bucket.expires <= now) {
      if (!bucket && this.buckets.size >= 50000) this.block();
      bucket = { count: 0, expires: now + windowMs };
      this.buckets.set(id, bucket);
    }
    if (++bucket.count > limit) this.block();
  }

  private block(): never {
    throw new HttpException(
      'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
      429,
    );
  }
}
export const rateLimiter = new RateLimiter();
