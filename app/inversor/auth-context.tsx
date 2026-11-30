'use client';

import { createContext, useContext } from 'react';

// Lives outside layout.tsx: Next.js layouts may only export the layout itself.
export type InvestorCtx = {
  user: any;
  token: string;
  headers: () => HeadersInit;
  logout: () => void;
};

export const Ctx = createContext<InvestorCtx | null>(null);

export const useInvestorAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useInvestorAuth must be inside InvestorLayout');
  return v;
};
