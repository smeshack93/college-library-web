// src/lib/OverdueContext.tsx
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { fetchOverdueInfo } from './overdue';
import type { OverdueInfo } from './types';
import { useAuth } from './auth';

interface OverdueContextType {
  overdue: OverdueInfo;
  isOverdue: boolean;
  refresh: () => Promise<void>;
}

const EMPTY: OverdueInfo = { overdueCount: 0, oldestDueDate: null, items: [] };

const OverdueContext = createContext<OverdueContextType>({
  overdue: EMPTY,
  isOverdue: false,
  refresh: async () => {},
});

export function OverdueProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [overdue, setOverdue] = useState<OverdueInfo>(EMPTY);

  const refresh = useCallback(async () => {
    // Only students can be overdue on borrowed books.
    if (!user || user.role !== 'STUDENT') {
      setOverdue(EMPTY);
      return;
    }
    const info = await fetchOverdueInfo();
    setOverdue(info);
  }, [user]);

  // Refresh when the logged-in user changes (login / logout / switch).
  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <OverdueContext.Provider
      value={{ overdue, isOverdue: overdue.overdueCount > 0, refresh }}
    >
      {children}
    </OverdueContext.Provider>
  );
}

export function useOverdue() {
  return useContext(OverdueContext);
}
