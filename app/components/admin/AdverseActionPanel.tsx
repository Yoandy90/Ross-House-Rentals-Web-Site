'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Send } from 'lucide-react';

export interface AdverseAction {
  action: string;
  agency: { name: string; address: string; phone: string; website?: string };
  sent_to: string;
  sent_at: string;
  sent_by: string;
}

const ACTIONS: Record<string, string> = {
  denied: 'Solicitud rechazada',
  cosigner_required: 'Se requiere codeudor',
  higher_deposit: 'Se requiere depósito mayor',
  other: 'Otra decisión desfavorable',
};

// Pre-fill only the agency name: the address and phone must be copied from the
// screening report, because they are what the applicant uses to request it.
const AGENCY_NAMES: Record<string, string> = {
  smartmove: 'TransUnion Rental Screening Solutions (SmartMove)',
  boomscreen: 'BoomScreen',
};

/**
 * FCRA § 615(a) adverse action notice. Required before rejecting an applicant
 * whose screening report was used (also when asking for a co-signer or a
 * larger deposit). The backend refuses "Rechazada" on a screened application
 * until this notice has been sent.
 */
export default function AdverseActionPanel({ appId, provider, sent, headers, onSent, notify }: {
  appId: string;
  provider?: string;
  sent?: AdverseAction | null;
  headers: () => Record<string, string>;
  onSent: () => void;
  notify: (msg: string, ok: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    action: 'denied',
    name: AGENCY_NAMES[provider || ''] || '',
    address: '',
    phone: '',
    website: '',
    useScore: false,
    score: '',
    range: '',
    factors: '',
  });

  if (sent) {
    return (
      <div className="flex items-start gap-2 p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-200">
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Aviso de acción adversa enviado ({ACTIONS[sent.action] || sent.action}) a {sent.sent_to} el{' '}
          {new Date(sent.sent_at).toLocaleString('es-ES')} — agencia: {sent.agency?.name}.
        </span>
      </div>
    );
  }

  const send = async () => {
    setBusy(true);
    try {
      const body: any = {
        action: form.action,
        agency: { name: form.name, address: form.address, phone: form.phone, website: form.website },
      };
      if (form.useScore) body.credit_score = { score: form.score, range: form.range, key_factors: form.factors };
      const res = await fetch(`/api/admin/rental-applications/${appId}/adverse-action`, {
        method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || 'No se pudo enviar');
      notify('Aviso de acción adversa enviado', true);
      setOpen(false);
      onSent();
    } catch (e: any) {
      notify(`Error: ${e.message}`, false);
    }
    setBusy(false);
  };

  const input = 'w-full px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.08] text-sm text-white placeholder-gray-500';
  const ready = form.name && form.address && form.phone && (!form.useScore || (form.score && form.factors));

  return (
    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 space-y-3">
      <button type="button" onClick={() => setOpen(o => !o)} className="flex items-center gap-2 text-xs font-bold text-amber-300">
        <AlertTriangle className="w-4 h-4" /> Aviso de acción adversa (FCRA) — obligatorio antes de rechazar si usaste el reporte
      </button>
      {open && (
        <div className="space-y-2">
          <select value={form.action} onChange={e => setForm({ ...form, action: e.target.value })} className={input}>
            {Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k} className="bg-gray-900">{v}</option>)}
          </select>
          <input className={input} placeholder="Agencia de reportes (nombre) *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input className={input} placeholder="Dirección de la agencia (del reporte) *" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          <input className={input} placeholder="Teléfono gratuito de la agencia (del reporte) *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          <input className={input} placeholder="Sitio web de la agencia (opcional)" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input type="checkbox" checked={form.useScore} onChange={e => setForm({ ...form, useScore: e.target.checked })} />
            Se usó un puntaje de crédito en la decisión (hay que revelarlo)
          </label>
          {form.useScore && (
            <div className="grid grid-cols-2 gap-2">
              <input className={input} placeholder="Puntaje *" value={form.score} onChange={e => setForm({ ...form, score: e.target.value })} />
              <input className={input} placeholder="Rango (ej. 300–850)" value={form.range} onChange={e => setForm({ ...form, range: e.target.value })} />
              <input className={`${input} col-span-2`} placeholder="Factores principales que lo afectaron *" value={form.factors} onChange={e => setForm({ ...form, factors: e.target.value })} />
            </div>
          )}
          <button type="button" onClick={send} disabled={busy || !ready}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500/20 text-amber-200 text-sm font-semibold border border-amber-500/30 disabled:opacity-40">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Enviar aviso por email
          </button>
        </div>
      )}
    </div>
  );
}
