export interface RetryPolicy {
  maxRetry: number;
  getRetryDelayMs(retryAttempt: number): number;
}

const retryDelays = [2000, 5000, 10000];

export const CLONE_RETRY_POLICY: RetryPolicy = {
  maxRetry: 3,
  getRetryDelayMs(retryAttempt: number): number {
    return retryDelays[retryAttempt - 1] ?? retryDelays[retryDelays.length - 1];
  },
};
