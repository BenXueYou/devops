import { Injectable } from "@nestjs/common";
import { RetryPolicy } from "./retry-policy";

export interface RetryContext {
  retryCount: number;
  maxRetry: number;
  delayMs: number;
  error: unknown;
}

export interface RetryHooks {
  onRetry?: (context: RetryContext) => Promise<void> | void;
  onSuccessAfterRetry?: (retryCount: number) => Promise<void> | void;
}

@Injectable()
export class RetryExecutor {
  async execute<T>(operation: () => Promise<T>, policy: RetryPolicy, hooks?: RetryHooks): Promise<T> {
    let retryCount = 0;

    while (true) {
      try {
        const result = await operation();
        if (retryCount > 0) {
          await hooks?.onSuccessAfterRetry?.(retryCount);
        }
        return result;
      } catch (error) {
        if (retryCount >= policy.maxRetry) {
          throw error;
        }

        retryCount += 1;
        const delayMs = policy.getRetryDelayMs(retryCount);

        await hooks?.onRetry?.({
          retryCount,
          maxRetry: policy.maxRetry,
          delayMs,
          error,
        });

        await this.delay(delayMs);
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
