import * as React from 'react';

import { AuthContext, type AuthContextValue } from './AuthProvider';

/** Access the auth session + helpers. Must be used under an <AuthProvider />. */
export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return ctx;
}
