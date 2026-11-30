'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';

export type FeatureKey = 'property_management' | 'investor_portal';

/** Reads which optional modules the admin has switched on. Off on any error. */
export function useFeature(key: FeatureKey): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/public/features')
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (alive) setEnabled(Boolean(d?.features?.[key])); })
      .catch(() => { if (alive) setEnabled(false); });
    return () => { alive = false; };
  }, [key]);
  return enabled;
}

/** Renders children only while the module is switched on in the admin panel. */
export default function FeatureGate({ feature, children }: { feature: FeatureKey; children: React.ReactNode }) {
  const enabled = useFeature(feature);
  if (enabled === null) {
    return <div className="min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" /></div>;
  }
  if (!enabled) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center">
            <Lock className="w-7 h-7 text-gray-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Esta sección aún no está disponible</h1>
          <p className="text-gray-600">Estará disponible próximamente. Si tienes preguntas, contáctanos.</p>
          <Link href="/" className="inline-block text-blue-600 font-semibold hover:underline">Volver al inicio</Link>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
