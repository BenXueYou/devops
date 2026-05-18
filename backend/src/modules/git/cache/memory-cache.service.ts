import { Injectable } from "@nestjs/common";

interface CacheValue<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class MemoryCacheService {
  private readonly store = new Map<string, CacheValue<unknown>>();

  get<T>(key: string): T | null {
    const item = this.store.get(key);
    if (!item) {
      return null;
    }

    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return item.value as T;
  }

  set<T>(key: string, value: T, ttlMs = 30000): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  deleteByPrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}
