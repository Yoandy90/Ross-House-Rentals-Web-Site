'use client';

import { createContext, useContext } from 'react';

// Lives outside layout.tsx: Next.js layouts may only export the layout itself.
export interface AdminAuthContextType {
  user: any;
  token: string;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithToken: (token: string | null, user: any) => void;
  logout: () => void;
  headers: () => Record<string, string>;
}

export const AdminAuthContext = createContext<AdminAuthContextType>({
  user: null, token: '', isLoading: true,
  login: async () => ({ ok: false }),
  loginWithToken: () => {},
  logout: () => {},
  headers: () => ({}),
});

export const useAdminAuth = () => useContext(AdminAuthContext);
