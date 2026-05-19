import { ref } from "vue";

export function useAsyncState() {
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function run<T>(fn: () => Promise<T>): Promise<T | null> {
    loading.value = true;
    error.value = null;
    try {
      return await fn();
    } catch (err) {
      error.value = err instanceof Error ? err.message : "请求失败";
      return null;
    } finally {
      loading.value = false;
    }
  }

  return {
    loading,
    error,
    run,
  };
}
