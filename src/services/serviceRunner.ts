import { ALLOW_MOCK_FALLBACK, USE_MOCK_API } from '@/api/axiosClient';

type ModeSwitchCallback = () => void;
let onFallbackTriggered: ModeSwitchCallback | null = null;

export function registerMockFallbackListener(cb: ModeSwitchCallback): void {
  onFallbackTriggered = cb;
}

/**
 * Executes a real FastAPI request under /api/v1, or routes to the isolated
 * mockAdapter when VITE_USE_MOCK_API=true or when the backend is unreachable
 * and VITE_ALLOW_MOCK_FALLBACK=true.
 */
export async function executeWithMockFallback<T>(
  apiCall: () => Promise<T>,
  mockCall: () => Promise<T>
): Promise<T> {
  if (USE_MOCK_API) {
    return mockCall();
  }
  try {
    return await apiCall();
  } catch (err) {
    const isNetworkError =
      err instanceof Error &&
      (err.message.includes('Network Error') ||
        err.message.includes('ECONNREFUSED') ||
        err.message.includes('timeout'));
    if (ALLOW_MOCK_FALLBACK && isNetworkError) {
      onFallbackTriggered?.();
      return mockCall();
    }
    throw err;
  }
}
