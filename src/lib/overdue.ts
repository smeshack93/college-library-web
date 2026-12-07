// src/lib/overdue.ts
// Read-only helper. Fetches the current user's overdue info from
// GET /api/overdue/me. Never mutates auth state, never logs out.
import { api } from '../api';
import type { OverdueInfo } from './types';

/**
 * Resolves to an OverdueInfo object. On any network / server failure
 * returns { overdueCount: 0, items: [] } so a transient backend hiccup
 * never blocks the UI.
 */
export async function fetchOverdueInfo(): Promise<OverdueInfo> {
  try {
    const { data } = await api.get('/api/overdue/me', { timeout: 5000 });
    if (data && data.success) {
      return {
        overdueCount: Number(data.overdueCount) || 0,
        oldestDueDate: data.oldestDueDate ?? null,
        items: Array.isArray(data.items) ? data.items : [],
      };
    }
  } catch {
    // Silent fail — see docstring.
  }
  return { overdueCount: 0, oldestDueDate: null, items: [] };
}
