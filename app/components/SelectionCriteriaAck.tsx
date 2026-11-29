'use client';

import React, { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';

export interface CriteriaAck {
  acknowledged: boolean;
  version: string;
  signed_name: string;
  language: 'es' | 'en';
}

interface Criteria {
  version: string;
  es: string;
  en: string;
  acknowledgment: { es: string; en: string };
}

/**
 * Tenant selection criteria + signed acknowledgment, required with every rental
 * application (Texas Property Code § 92.3515).
 */
export default function SelectionCriteriaAck({ value, onChange }: { value: CriteriaAck | null; onChange: (v: CriteriaAck | null) => void }) {
  const [criteria, setCriteria] = useState<Criteria | null>(null);
  const [lang, setLang] = useState<'es' | 'en'>('es');
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/public/tenant-selection-criteria')
      .then(r => r.json())
      .then(d => setCriteria(d.criteria))
      .catch(() => setError('No se pudieron cargar los criterios de selección. Recarga la página.'));
  }, []);

  useEffect(() => {
    if (!criteria) return;
    const ok = checked && name.trim().length >= 2;
    onChange(ok ? { acknowledged: true, version: criteria.version, signed_name: name.trim(), language: lang } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, name, lang, criteria]);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!criteria) return null;

  return (
    <div className="rounded-xl border border-gray-200 p-3 space-y-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setOpen(o => !o)} className="flex items-center gap-1.5 font-semibold text-primary hover:underline">
          <FileText className="w-4 h-4" />
          {lang === 'es' ? 'Criterios de selección de inquilinos' : 'Tenant selection criteria'}
        </button>
        <button type="button" onClick={() => setLang(l => (l === 'es' ? 'en' : 'es'))} className="text-xs text-gray-500 hover:underline">
          {lang === 'es' ? 'English' : 'Español'}
        </button>
      </div>
      {open && (
        <div className="max-h-56 overflow-y-auto whitespace-pre-wrap text-gray-700 bg-gray-50 rounded-lg p-3 text-xs leading-relaxed">
          {criteria[lang]}
        </div>
      )}
      <label className="flex items-start gap-2 text-gray-700">
        <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} className="mt-0.5" />
        <span>{criteria.acknowledgment[lang]}</span>
      </label>
      <input
        type="text"
        placeholder={lang === 'es' ? 'Escribe tu nombre completo como firma *' : 'Type your full name as signature *'}
        value={name}
        onChange={e => setName(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
      />
      {!value && (checked || name) && (
        <p className="text-xs text-gray-500">{lang === 'es' ? 'Marca la casilla y escribe tu nombre para continuar.' : 'Tick the box and type your name to continue.'}</p>
      )}
    </div>
  );
}
