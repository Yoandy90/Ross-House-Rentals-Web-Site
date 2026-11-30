'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Save } from 'lucide-react';

/**
 * Written tenant selection criteria shown with every rental application
 * (Texas Property Code § 92.3515). Saving a new text creates a new version:
 * applicants acknowledge the version they saw.
 */
export default function CriteriosSeleccion({ headers }: { headers: () => Record<string, string> }) {
  const [es, setEs] = useState('');
  const [en, setEn] = useState('');
  const [meta, setMeta] = useState<{ version: string; is_default: boolean; updated_at: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/tenant-selection-criteria', { headers: headers() });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Error');
      setEs(d.criteria.es); setEn(d.criteria.en);
      setMeta({ version: d.criteria.version, is_default: d.criteria.is_default, updated_at: d.criteria.updated_at });
    } catch (e: any) {
      setMsg({ text: e.message || 'Error de conexión', ok: false });
    }
    setLoading(false);
  }, [headers]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const res = await fetch('/api/admin/tenant-selection-criteria', {
        method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify({ es, en }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail === 'criteria_text_invalid' ? 'Cada texto debe tener entre 50 y 20,000 caracteres.' : (d.detail || 'Error'));
      setMeta({ version: d.criteria.version, is_default: d.criteria.is_default, updated_at: d.criteria.updated_at });
      setMsg({ text: 'Criterios guardados. Las nuevas solicitudes usarán esta versión.', ok: true });
    } catch (e: any) {
      setMsg({ text: e.message, ok: false });
    }
    setSaving(false);
  };

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-gray-500" /></div>;

  const area = 'w-full h-64 p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-sm text-gray-200 font-mono';
  return (
    <div className="space-y-4">
      {meta?.is_default && (
        <div className="flex items-start gap-2 p-3 rounded-xl border border-amber-500/25 bg-amber-500/10 text-sm text-amber-100/90">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          Este es un texto de ejemplo. Escribe tus criterios reales (ingreso mínimo, historial de crédito, antecedentes, desalojos, mascotas, ocupantes) antes de recibir solicitudes.
        </div>
      )}
      <p className="text-xs text-gray-500">
        Se muestran con cada solicitud de renta y el solicitante firma que los recibió (Tex. Prop. Code § 92.3515).
        Versión actual: <span className="font-mono">{meta?.version}</span>
      </p>
      <div className="grid lg:grid-cols-2 gap-4">
        <label className="space-y-1">
          <span className="text-xs font-bold text-gray-400">Español</span>
          <textarea className={area} value={es} onChange={e => setEs(e.target.value)} />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold text-gray-400">English</span>
          <textarea className={area} value={en} onChange={e => setEn(e.target.value)} />
        </label>
      </div>
      {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
      <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-40">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Guardar criterios
      </button>
    </div>
  );
}
