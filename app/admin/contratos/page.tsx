'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useAdminAuth } from '../auth-context';
import {
  FileText, Plus, Search, Calendar, DollarSign, Home, Users,
  Edit3, Trash2, CheckCircle2, Clock, AlertTriangle, X, Save,
  RefreshCw, Download, ChevronDown, ChevronUp, FileSignature, Mail,
  Send, Eye, Printer, Building, User, Phone, CreditCard,
  PenTool, Tablet, RotateCcw,
} from 'lucide-react';

// Dynamically import TopazSignaturePad to avoid SSR issues
const TopazSignaturePad = dynamic(
  () => import('../../components/TopazSignaturePad'),
  { ssr: false, loading: () => <div className="p-4 text-center text-gray-400">Cargando componente Topaz...</div> }
);

const fmt = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; border: string }> = {
  draft: { label: 'Borrador', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/20' },
  active: { label: 'Activo', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  expired: { label: 'Vencido', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  terminated: { label: 'Terminado', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
  pending_signature: { label: 'Pendiente Firma', color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
  pending_tenant: { label: 'Pendiente Inquilino', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
};

export default function ContratosPage() {
  const { headers } = useAdminAuth();
  const [contracts, setContracts] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({ property_id: '', unit_id: '', tenant_id: '', start_date: '', end_date: '', rent_amount: '', deposit_amount: '', payment_day: '1', status: 'draft', late_fee: '25', grace_period_days: '5', terms: '' });

  const fetchAll = useCallback(async () => {
    try {
      const [cRes, pRes, tRes] = await Promise.all([
        fetch('/api/admin/rental-contracts', { headers: headers() }),
        fetch('/api/admin/properties', { headers: headers() }),
        fetch('/api/admin/tenants', { headers: headers() }),
      ]);
      if (cRes.ok) { const d = await cRes.json(); setContracts(d.contracts || []); }
      if (pRes.ok) { const d = await pRes.json(); setProperties(d.properties || []); }
      if (tRes.ok) { const d = await tRes.json(); setTenants(d.tenants || []); }
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const getPropDisplayName = (p: any) => {
    if (!p) return 'Propiedad desconocida';
    const name = p.name?.trim();
    const address = p.address?.trim();
    const propNum = p.property_number?.trim();
    const idShort = p._id?.slice(-4) || '';
    return name || address || (propNum ? `Propiedad ${propNum}` : `Propiedad #${idShort}`);
  };
  const getPropName = (id: string) => {
    const p = properties.find(p => p._id === id);
    return getPropDisplayName(p);
  };
  const getTenantName = (id: string) => { const t = tenants.find(t => t._id === id); return t ? `${t.first_name} ${t.last_name}` : 'N/A'; };

  const resetForm = () => { setForm({ property_id: '', unit_id: '', tenant_id: '', start_date: '', end_date: '', rent_amount: '', deposit_amount: '', payment_day: '1', status: 'draft', late_fee: '25', grace_period_days: '5', terms: '' }); setUnits([]); setEditing(null); setShowForm(false); };

  // Unidades de la propiedad seleccionada (multi-unidad)
  const [units, setUnits] = useState<any[]>([]);
  useEffect(() => {
    if (!form.property_id) { setUnits([]); return; }
    (async () => {
      try {
        const res = await fetch(`/api/admin/properties/${form.property_id}/units`, { headers: headers() });
        if (res.ok) setUnits((await res.json()).units || []);
        else setUnits([]);
      } catch { setUnits([]); }
    })();
  }, [form.property_id]);

  const handleSave = async () => {
    setSaving(true);
    const body = { ...form, rent_amount: parseFloat(form.rent_amount) || 0, deposit_amount: parseFloat(form.deposit_amount) || 0, payment_day: parseInt(form.payment_day) || 1, late_fee: parseFloat(form.late_fee) || 25, grace_period_days: parseInt(form.grace_period_days) || 5 };
    const url = editing ? `/api/admin/rental-contracts/${editing._id}` : '/api/admin/rental-contracts';
    const method = editing ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: headers(), body: JSON.stringify(body) });
    if (res.ok) { resetForm(); fetchAll(); }
    setSaving(false);
  };

  const handleDelete = async (id: string, status?: string) => { 
    const isActive = status === 'active';
    const msg = isActive 
      ? '⚠️ Este contrato está ACTIVO. ¿Estás seguro de eliminarlo? Esta acción no se puede deshacer.'
      : '¿Eliminar este contrato?';
    if (!confirm(msg)) return; 
    try {
      const url = isActive 
        ? `/api/admin/rental-contracts/${id}?force=true`
        : `/api/admin/rental-contracts/${id}`;
      const res = await fetch(url, { method: 'DELETE', headers: headers() }); 
      if (res.ok) {
        fetchAll();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.detail || 'Error al eliminar el contrato');
      }
    } catch (e) {
      alert('Error de conexión al eliminar');
    }
  };

  const downloadPdf = async (id: string) => {
    const res = await fetch(`/api/admin/rental-contracts/${id}/pdf`, { headers: headers() });
    if (res.ok) { const data = await res.json(); if (data.pdf_base64) { const link = document.createElement('a'); link.href = `data:application/pdf;base64,${data.pdf_base64}`; link.download = `contrato_${id}.pdf`; link.click(); }}
  };

  const emailPdf = async (id: string, tenantName: string) => {
    if (!confirm(`¿Enviar el PDF del contrato por email a ${tenantName} y a tu cuenta de administración?`)) return;
    try {
      const res = await fetch(`/api/admin/rental-contracts/${id}/email-pdf`, {
        method: 'POST', headers: headers(),
      });
      if (res.ok) {
        alert('✅ Email enviado (revisa también tu bandeja de spam)');
      } else {
        const e = await res.json().catch(() => ({}));
        alert(`❌ ${e.detail || 'Error enviando email'}`);
      }
    } catch (e: any) {
      alert(`❌ ${e.message || 'Error de red'}`);
    }
  };

  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState<string | null>(null);

  const sendContractEmail = async (id: string, tenantEmail: string) => {
    if (!tenantEmail) { alert('El inquilino no tiene email registrado'); return; }
    if (!confirm(`¿Enviar contrato por email a ${tenantEmail}?`)) return;
    setSendingEmail(id);
    try {
      const res = await fetch(`/api/rental/admin/rental-contracts/${id}/send-email`, { 
        method: 'POST', 
        headers: headers(), 
        body: JSON.stringify({ email: tenantEmail }) 
      });
      if (res.ok) { 
        setEmailSent(id);
        setTimeout(() => setEmailSent(null), 3000);
        alert('✅ Contrato enviado por email exitosamente');
      } else {
        const err = await res.json();
        alert(`❌ Error: ${err.detail || 'No se pudo enviar el email'}`);
      }
    } catch (e) { 
      console.error(e); 
      alert('❌ Error enviando email');
    }
    setSendingEmail(null);
  };

  const getTenantEmail = (id: string) => { const t = tenants.find(t => t._id === id); return t?.email || ''; };

  // Office Signing States
  const [showSignModal, setShowSignModal] = useState(false);
  const [signingContract, setSigningContract] = useState<any>(null);
  const [signMode, setSignMode] = useState<'canvas' | 'topaz'>('canvas');
  const [signerName, setSignerName] = useState('');
  const [signerRole, setSignerRole] = useState<'tenant' | 'admin'>('tenant');
  const [signing, setSigning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [savedAdminSig, setSavedAdminSig] = useState<string | null>(null);
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [autoAdmin, setAutoAdmin] = useState(false);

  const openSignModal = (contract: any) => {
    const tenant = tenants.find(t => t._id === contract.tenant_id);
    setSigningContract(contract);
    setSignerName(tenant ? `${tenant.first_name || ''} ${tenant.last_name || ''}`.trim() : '');
    setSignerRole('tenant');
    setSignMode('canvas');
    setSaveAsDefault(false);
    setAutoAdmin(false);
    setShowSignModal(true);
    // cargar la firma guardada del admin (configurada una sola vez)
    fetch('/api/admin/admin-signature', { headers: headers() })
      .then(r => r.ok ? r.json() : null)
      .then(d => setSavedAdminSig(d?.signature || null))
      .catch(() => setSavedAdminSig(null));
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e) e.preventDefault();
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = ('touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left) * scaleX;
    const y = ('touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top) * scaleY;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e) e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = ('touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left) * scaleX;
    const y = ('touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top) * scaleY;
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const submitOfficeSignature = async (signatureOverride?: string, useSaved?: boolean) => {
    if (!signingContract) return;
    if (!useSaved && !signerName.trim()) {
      alert('Por favor ingrese el nombre del firmante');
      return;
    }

    // Firma: la del pad Topaz (override), la guardada del admin, o el canvas dibujado
    let signature = signatureOverride || '';
    if (!signature && !useSaved) {
      const canvas = canvasRef.current;
      if (!canvas) { alert('No hay firma para guardar'); return; }
      // validar que el canvas no esté en blanco
      const ctx = canvas.getContext('2d');
      const blank = document.createElement('canvas');
      blank.width = canvas.width; blank.height = canvas.height;
      if (canvas.toDataURL() === blank.toDataURL()) {
        alert('El canvas está vacío — dibuje la firma primero');
        return;
      }
      signature = canvas.toDataURL('image/png');
    }

    setSigning(true);
    try {
      const res = await fetch(`/api/admin/rental-contracts/${signingContract._id}/office-sign`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          type: signatureOverride ? 'topaz' : useSaved ? 'saved' : signMode,
          signature: useSaved ? '' : signature,
          signer_name: signerName,
          signer_role: signerRole,
          use_saved_admin: !!useSaved,
          auto_admin: signerRole === 'tenant' && autoAdmin,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        // guardar como firma predeterminada del admin si lo pidió
        if (saveAsDefault && signerRole === 'admin' && signature) {
          try {
            await fetch('/api/admin/admin-signature', {
              method: 'PUT', headers: headers(),
              body: JSON.stringify({ signature }),
            });
          } catch { /* noop */ }
        }
        alert(data.fully_signed
          ? '✅ Contrato completamente firmado y ACTIVADO — se envió el PDF por email'
          : `✅ Firma de ${signerRole === 'tenant' ? 'inquilino' : 'administrador'} guardada.\nFalta la firma ${data.new_status === 'pending_signature' ? 'del administrador' : 'del inquilino'} para activar el contrato.`);
        setShowSignModal(false);
        fetchAll();
      } else {
        const err = await res.json();
        alert(`❌ Error: ${err.detail || 'No se pudo guardar la firma'}`);
      }
    } catch (e) {
      console.error(e);
      alert('❌ Error al guardar la firma');
    }
    setSigning(false);
  };

  const filtered = contracts.filter(c => !search || `${getPropName(c.property_id)} ${getTenantName(c.tenant_id)}`.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 relative">
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-emerald-500/[0.02] rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 border border-emerald-500/20 flex items-center justify-center"><FileText className="w-6 h-6 text-emerald-400" /></div>
          <div><h2 className="text-2xl font-bold text-white">Contratos</h2><p className="text-sm text-gray-500">{contracts.length} contrato(s)</p></div>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchAll} className="p-2 border border-white/[0.08] rounded-lg text-gray-400 hover:bg-white/[0.04]"><RefreshCw className="w-3.5 h-3.5" /></button>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-sm font-semibold hover:bg-emerald-500/20 transition"><Plus className="w-4 h-4" /> Nuevo</button>
        </div>
      </div>

      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" /><input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por propiedad o inquilino..." className="w-full pl-10 pr-4 py-2.5 bg-[#0C1220]/60 border border-white/[0.08] rounded-xl text-sm text-white focus:border-emerald-500 focus:outline-none placeholder:text-gray-600" /></div>

      {showForm && (
        <div className="bg-white/[0.03] backdrop-blur-xl rounded-2xl border border-emerald-500/20 p-6">
          <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-bold text-white">{editing ? 'Editar Contrato' : 'Nuevo Contrato'}</h3><button onClick={resetForm} className="text-gray-500 hover:text-white"><X className="w-5 h-5" /></button></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">Propiedad <span className="text-emerald-500">*</span></label><select value={form.property_id} onChange={e => setForm({...form, property_id: e.target.value, unit_id: ''})} className="w-full px-3 py-2.5 bg-[#0a1020]/60 border border-white/[0.08] rounded-xl text-white text-sm focus:border-emerald-500 focus:outline-none appearance-none"><option value="">Seleccionar...</option>{properties.map(p => <option key={p._id} value={p._id}>{getPropDisplayName(p)}</option>)}</select></div>
            {units.length > 0 && (
              <div><label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">Unidad <span className="text-emerald-500">*</span></label>
                <select value={form.unit_id} onChange={e => { const u = units.find(x => x._id === e.target.value); setForm({ ...form, unit_id: e.target.value, rent_amount: u?.rent_amount ? String(u.rent_amount) : form.rent_amount, deposit_amount: u?.deposit_amount ? String(u.deposit_amount) : form.deposit_amount }); }} className="w-full px-3 py-2.5 bg-[#0a1020]/60 border border-white/[0.08] rounded-xl text-white text-sm focus:border-emerald-500 focus:outline-none appearance-none">
                  <option value="">Seleccionar unidad...</option>
                  {units.map(u => <option key={u._id} value={u._id} disabled={u.status === 'rented'}>{u.unit_name} — ${u.rent_amount || 0}{u.status === 'rented' ? ` (ocupada${u.tenant_name ? ': ' + u.tenant_name : ''})` : u.status === 'maintenance' ? ' (mantenimiento)' : ''}</option>)}
                </select>
              </div>
            )}
            <div><label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">Inquilino <span className="text-emerald-500">*</span></label><select value={form.tenant_id} onChange={e => setForm({...form, tenant_id: e.target.value})} className="w-full px-3 py-2.5 bg-[#0a1020]/60 border border-white/[0.08] rounded-xl text-white text-sm focus:border-emerald-500 focus:outline-none appearance-none"><option value="">Seleccionar...</option>{tenants.map(t => <option key={t._id} value={t._id}>{t.first_name} {t.last_name}</option>)}</select></div>
            <div><label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">Estado</label><select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full px-3 py-2.5 bg-[#0a1020]/60 border border-white/[0.08] rounded-xl text-white text-sm focus:border-emerald-500 focus:outline-none appearance-none"><option value="draft">Borrador</option><option value="active">Activo</option><option value="pending_signature">Pendiente Firma</option></select></div>
            <FInput label="Fecha Inicio" value={form.start_date} onChange={v => setForm({...form, start_date: v})} type="date" required />
            <FInput label="Fecha Fin" value={form.end_date} onChange={v => setForm({...form, end_date: v})} type="date" required />
            <FInput label="Día de Pago" value={form.payment_day} onChange={v => setForm({...form, payment_day: v})} type="number" />
            <FInput label="Renta Mensual ($)" value={form.rent_amount} onChange={v => setForm({...form, rent_amount: v})} type="number" required />
            <FInput label="Depósito ($)" value={form.deposit_amount} onChange={v => setForm({...form, deposit_amount: v})} type="number" />
            <FInput label="Cargo Tardío ($)" value={form.late_fee} onChange={v => setForm({...form, late_fee: v})} type="number" />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={resetForm} className="px-4 py-2 border border-white/[0.08] rounded-lg text-sm text-gray-400 hover:bg-white/[0.04]">Cancelar</button>
            <button onClick={handleSave} disabled={saving || !form.property_id || !form.tenant_id || !form.rent_amount || (units.length > 0 && !form.unit_id)} className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-lg text-sm font-bold hover:opacity-90 disabled:opacity-30 shadow-[0_0_15px_rgba(16,185,129,0.3)]">{saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save className="w-4 h-4" /> {editing ? 'Guardar' : 'Crear'}</>}</button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-12"><div className="w-16 h-16 mx-auto bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-4"><FileText className="w-8 h-8 text-emerald-400" /></div><p className="text-gray-400 text-sm">No hay contratos aún</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map(c => {
            const st = STATUS_MAP[c.status] || STATUS_MAP.draft;
            const isExp = expanded === c._id;
            return (
              <div key={c._id} className={`relative overflow-hidden bg-white/[0.03] backdrop-blur-sm rounded-2xl border transition-all ${isExp ? 'border-emerald-500/20' : 'border-white/[0.06] hover:border-emerald-500/15'}`}>
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500/40 to-transparent rounded-t-2xl" />
                <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-emerald-500/[0.04] rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between p-4 cursor-pointer" onClick={() => setExpanded(isExp ? null : c._id)}>
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 rounded-xl flex items-center justify-center"><FileText className="w-5 h-5 text-emerald-400" /></div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-white truncate">{getPropName(c.property_id)}{c.unit_name ? ` — ${c.unit_name}` : ''}</div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-2"><Users className="w-3 h-3" /> {getTenantName(c.tenant_id)} <span>•</span> <Calendar className="w-3 h-3" /> {c.start_date} → {c.end_date}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right hidden md:block"><div className="font-bold text-sm text-emerald-400">{fmt(c.rent_amount || 0)}/mes</div></div>
                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${st.bg} ${st.color} border ${st.border}`}>{st.label}</span>
                    {isExp ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                  </div>
                </div>
                {isExp && (
                  <div className="border-t border-white/[0.06] p-4 bg-white/[0.01]">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                      <DtI label="Renta" value={fmt(c.rent_amount || 0)} />
                      <DtI label="Depósito" value={fmt(c.deposit_amount || 0)} />
                      <DtI label="Día de Pago" value={`Día ${c.payment_day || 1}`} />
                      <DtI label="Cargo Tardío" value={fmt(c.late_fee || 25)} />
                    </div>
                    {/* Estado de firmas */}
                    <div className="flex flex-wrap gap-2 mb-3" data-testid="sig-status">
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold border ${c.tenant_signature ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-gray-500/10 text-gray-500 border-gray-500/20'}`}>
                        {c.tenant_signature ? '✓ Inquilino firmó' : '○ Falta firma inquilino'}
                      </span>
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold border ${(c.admin_signature || c.landlord_signature) ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-gray-500/10 text-gray-500 border-gray-500/20'}`}>
                        {(c.admin_signature || c.landlord_signature) ? '✓ Admin firmó' : '○ Falta firma admin'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => downloadPdf(c._id)} className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg hover:bg-blue-500/20 transition"><Download className="w-3 h-3" /> PDF</button>
                      <button onClick={() => emailPdf(c._id, c.tenant_name || 'inquilino')} className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition"><Mail className="w-3 h-3" /> Email PDF</button>
                      <button 
                        onClick={() => sendContractEmail(c._id, getTenantEmail(c.tenant_id))} 
                        disabled={sendingEmail === c._id}
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition ${
                          emailSent === c._id 
                            ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                            : 'bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20'
                        }`}
                      >
                        {sendingEmail === c._id ? (
                          <><div className="w-3 h-3 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" /> Enviando...</>
                        ) : emailSent === c._id ? (
                          <><CheckCircle2 className="w-3 h-3" /> Enviado!</>
                        ) : (
                          <><Mail className="w-3 h-3" /> Email</>
                        )}
                      </button>
                      <button 
                        onClick={() => openSignModal(c)} 
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg hover:bg-indigo-500/20 transition"
                      >
                        <PenTool className="w-3 h-3" /> Firmar en Oficina
                      </button>
                      <button onClick={() => { setForm({ property_id: c.property_id, unit_id: c.unit_id || '', tenant_id: c.tenant_id, start_date: c.start_date || '', end_date: c.end_date || '', rent_amount: String(c.rent_amount || ''), deposit_amount: String(c.deposit_amount || ''), payment_day: String(c.payment_day || 1), status: c.status || 'draft', late_fee: String(c.late_fee || 25), grace_period_days: String(c.grace_period_days || 5), terms: c.terms || '' }); setEditing(c); setShowForm(true); }} className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition"><Edit3 className="w-3 h-3" /> Editar</button>
                      <button onClick={() => handleDelete(c._id, c.status)} className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition"><Trash2 className="w-3 h-3" /> Eliminar</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Office Signing Modal */}
      {showSignModal && signingContract && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0d1526] rounded-2xl border border-white/10 w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
                  <PenTool className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Firmar en Oficina</h3>
                  <p className="text-xs text-gray-500">{getPropName(signingContract.property_id)}</p>
                </div>
              </div>
              <button onClick={() => setShowSignModal(false)} className="p-2 hover:bg-white/5 rounded-lg transition">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Mode Selector */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSignMode('canvas')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition ${
                    signMode === 'canvas'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  <PenTool className="w-4 h-4" />
                  Canvas
                </button>
                <button
                  onClick={() => setSignMode('topaz')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition ${
                    signMode === 'topaz'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  <Tablet className="w-4 h-4" />
                  Topaz Pad
                </button>
              </div>

              {/* Signer Role */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSignerRole('tenant')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${
                    signerRole === 'tenant'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-gray-700/30 text-gray-400 border border-gray-700'
                  }`}
                >
                  Inquilino
                </button>
                <button
                  onClick={() => setSignerRole('admin')}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${
                    signerRole === 'admin'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-gray-700/30 text-gray-400 border border-gray-700'
                  }`}
                >
                  Administrador
                </button>
              </div>

              {/* Signer Name */}
              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-wider">Nombre del Firmante</label>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Nombre completo"
                  className="w-full px-3 py-2.5 bg-gray-900/60 border border-white/10 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Firma guardada del admin (1 clic) */}
              {signerRole === 'admin' && savedAdminSig && (
                <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl space-y-2" data-testid="saved-sig-box">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300">✍️ Tu firma guardada</span>
                    <button
                      onClick={() => submitOfficeSignature(undefined, true)}
                      disabled={signing}
                      className="px-3 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold hover:bg-amber-500/30 transition disabled:opacity-50"
                      data-testid="use-saved-sig-btn"
                    >
                      {signing ? 'Firmando...' : 'Firmar con esta (1 clic)'}
                    </button>
                  </div>
                  <div className="bg-white rounded-lg p-2 flex items-center justify-center">
                    <img src={savedAdminSig} alt="Firma guardada" className="h-12 object-contain" />
                  </div>
                  <p className="text-[10px] text-gray-500">O dibuja una nueva abajo. Puedes cambiarla en Configuración → Firma Admin.</p>
                </div>
              )}
              {signerRole === 'admin' && !savedAdminSig && (
                <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none p-2 bg-white/[0.02] border border-white/[0.06] rounded-lg">
                  <input type="checkbox" checked={saveAsDefault} onChange={e => setSaveAsDefault(e.target.checked)} className="accent-amber-500" />
                  Guardar esta firma como mi firma predeterminada (no tendrás que firmar de nuevo)
                </label>
              )}
              {signerRole === 'tenant' && savedAdminSig && (
                <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none p-2 bg-emerald-500/5 border border-emerald-500/20 rounded-lg" data-testid="auto-admin-check">
                  <input type="checkbox" checked={autoAdmin} onChange={e => setAutoAdmin(e.target.checked)} className="accent-emerald-500" />
                  <span>Aplicar también <b className="text-emerald-300">mi firma guardada de administrador</b> — el contrato quedará completamente firmado y activo</span>
                </label>
              )}

              {/* Canvas */}
              {signMode === 'canvas' && (
                <div className="relative">
                  <canvas
                    ref={canvasRef}
                    width={440}
                    height={150}
                    className="w-full bg-white rounded-xl border-2 border-dashed border-gray-600 cursor-crosshair touch-none"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                  <p className="absolute bottom-2 left-1/2 -translate-x-1/2 text-gray-400 text-xs pointer-events-none">
                    Firme aquí con el mouse o dedo
                  </p>
                </div>
              )}

              {/* Topaz Mode */}
              {signMode === 'topaz' && (
                <TopazSignaturePad
                  signerName={signerName}
                  width={440}
                  height={150}
                  onSignatureCapture={(imageBase64: string) => {
                    // Enviar la firma del pad DIRECTAMENTE (el canvas de preview no existe en modo Topaz)
                    submitOfficeSignature(imageBase64);
                  }}
                  onError={(err) => {
                    console.error('Topaz error:', err);
                    alert(`Error de Topaz: ${err}`);
                  }}
                />
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={clearSignature}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-700/50 text-gray-300 rounded-xl hover:bg-gray-700 text-sm transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  Limpiar
                </button>
                <button
                  onClick={() => submitOfficeSignature()}
                  disabled={signing || !signerName.trim()}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {signing ? (
                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Guardando...</>
                  ) : (
                    <><CheckCircle2 className="w-4 h-4" /> Guardar Firma</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FInput({ label, value, onChange, type = 'text', required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (<div><label className="block text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">{label}{required && <span className="text-emerald-500"> *</span>}</label><input type={type} value={value} onChange={e => onChange(e.target.value)} className="w-full px-3 py-2.5 bg-[#0a1020]/60 border border-white/[0.08] rounded-xl text-white text-sm focus:border-emerald-500 focus:outline-none" /></div>);
}

function DtI({ label, value }: { label: string; value: string }) {
  return (<div><div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">{label}</div><div className="text-sm text-gray-300 font-semibold">{value}</div></div>);
}
