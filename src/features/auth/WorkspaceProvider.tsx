import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

export interface WorkspaceContextValue {
  /** Active workspace id, or null while loading / when none resolved. */
  workspaceId: string | null;
  /** True while the membership query is in flight. */
  loading: boolean;
}

export const WorkspaceContext =
  React.createContext<WorkspaceContextValue | null>(null);

/**
 * Resolve the active workspace for the authenticated user by querying
 * `workspace_members` for the first membership row (single-workspace MVP).
 * Renders a lightweight loading state while resolving.
 */
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const { data, isLoading } = useQuery({
    queryKey: ['active-workspace', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', userId as string)
        .limit(1);
      if (error) throw error;
      return rows?.[0]?.workspace_id ?? null;
    },
  });

  const loading = !!userId && isLoading;
  const workspaceId = data ?? null;

  const value = React.useMemo<WorkspaceContextValue>(
    () => ({ workspaceId, loading }),
    [workspaceId, loading]
  );

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-brand-system">
        <div className="flex flex-col items-center gap-3 text-brand">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center shadow-sm animate-pulse">
            <Activity size={22} strokeWidth={2} />
          </div>
          <p className="text-sm font-medium text-ink-muted">
            Loading workspace…
          </p>
        </div>
      </div>
    );
  }

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export default WorkspaceProvider;
