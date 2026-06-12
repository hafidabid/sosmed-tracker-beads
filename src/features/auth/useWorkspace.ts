import * as React from 'react';

import {
  WorkspaceContext,
  type WorkspaceContextValue,
} from './WorkspaceProvider';

/**
 * Full workspace context (including the loading flag) for callers that need it.
 * Must be used under a <WorkspaceProvider />.
 */
export function useWorkspace(): WorkspaceContextValue {
  const ctx = React.useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a <WorkspaceProvider>');
  }
  return ctx;
}

/**
 * The active workspace id. Throws if no workspace is resolved or if used
 * outside a <WorkspaceProvider />. This is the hook most feature modules call.
 */
export function useWorkspaceId(): string {
  const { workspaceId } = useWorkspace();
  if (!workspaceId) {
    throw new Error('No active workspace resolved');
  }
  return workspaceId;
}
