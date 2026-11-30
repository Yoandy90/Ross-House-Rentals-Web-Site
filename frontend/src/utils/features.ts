import { useEffect, useState } from 'react';
import { apiCall } from './api';

export type FeatureKey = 'property_management' | 'investor_portal';

/**
 * Optional modules the admin switches on from the web admin panel
 * (Configuración → Módulos). Anything unknown or unreachable counts as off.
 */
export function useFeature(key: FeatureKey): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    apiCall<{ features?: Record<string, boolean> }>('/public/features', { auth: false })
      .then(d => { if (alive) setEnabled(Boolean(d?.features?.[key])); })
      .catch(() => { if (alive) setEnabled(false); });
    return () => { alive = false; };
  }, [key]);
  return enabled;
}
