'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Lock, RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';

interface Feature {
  key: string;
  label: string;
  enabled: boolean;
}

// Why each module is off by default and what turning it on changes.
const DETAILS: Record<string, { requirement: string; effect: string }> = {
  property_management: {
    requirement: 'Requiere licencia de bienes raíces de la TREC (broker o agente con broker patrocinador) antes de administrar casas de otros dueños.',
    effect: 'Abre el registro de dueños externos, el portal y el dashboard de dueños, y la página de Administración de Propiedades.',
  },
  investor_portal: {
    requirement: 'Vender participaciones en un proyecto suele ser una oferta de valores: confirma la exención o el registro con un abogado de valores.',
    effect: 'Permite que los inversionistas inicien sesión en el portal /inversor.',
  },
};

export default function Modulos({ headers }: { headers: () => Record<string, string> }) {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/features', { headers: headers() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'No se pudieron cargar los módulos');
      setFeatures(data.features || []);
    } catch (e: any) {
      setError(e.message || 'Error de conexión');
    }
    setLoading(false);
  }, [headers]);

  useEffect(() => { load(); }, [load]);

  const toggle = async (f: Feature) => {
    const next = !f.enabled;
    if (next) {
      const detail = DETAILS[f.key];
      const ok = window.confirm(
        `¿Activar "${f.label}"?\n\n${detail?.requirement || ''}\n\nConfirma que ya cumples este requisito.`,
      );
      if (!ok) return;
    }
    setSaving(f.key);
    setError('');
    try {
      const res = await fetch(`/api/admin/features/${f.key}`, {
        method: 'PUT',
        headers: { ...headers(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'No se pudo guardar');
      setFeatures(prev => prev.map(x => (x.key === f.key ? { ...x, enabled: next } : x)));
    } catch (e: any) {
      setError(e.message || 'Error de conexión');
    }
    setSaving(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-500/25 bg-amber-500/10">
        <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-100/90">
          Estos módulos vienen apagados. Mientras estén apagados, nadie puede registrarse ni iniciar sesión con ese rol,
          y sus páginas no aparecen en la web ni en la app. Tú, como administrador, no te ves afectado.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-gray-500" /></div>
      ) : (
        features.map(f => {
          const detail = DETAILS[f.key];
          return (
            <div key={f.key} className="p-5 rounded-xl border border-white/[0.06] bg-white/[0.02] flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-white font-semibold">{f.label}</h3>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${f.enabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-gray-500/15 text-gray-400'}`}>
                    {f.enabled ? 'Activo' : 'Apagado'}
                  </span>
                </div>
                {detail && (
                  <>
                    <p className="text-xs text-gray-400">{detail.effect}</p>
                    <p className="text-xs text-amber-300/80">{detail.requirement}</p>
                  </>
                )}
              </div>
              <button
                onClick={() => toggle(f)}
                disabled={saving === f.key}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition disabled:opacity-50 ${
                  f.enabled
                    ? 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10'
                    : 'border-white/[0.1] text-gray-300 hover:bg-white/[0.04]'
                }`}
              >
                {saving === f.key ? <Loader2 className="w-4 h-4 animate-spin" />
                  : f.enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                {f.enabled ? 'Apagar' : 'Activar'}
              </button>
            </div>
          );
        })
      )}

      <button onClick={load} className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300">
        <RefreshCw className="w-3.5 h-3.5" /> Actualizar
      </button>
    </div>
  );
}
