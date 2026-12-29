'use client';

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Plus,
  Edit2,
  Save,
  CheckCircle2,
  AlertCircle,
  FileText,
  Layers,
  Landmark,
  Settings2,
  RefreshCw,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import { CatalogParameter } from '@/components/CatalogParametersModal';

const CATALOG_CATEGORIES = [
  { key: 'IDENTITY_DOCUMENT_TYPE', label: 'Tipos de Documento' },
  { key: 'TAX_REGIME', label: 'Regímenes Tributarios' },
  { key: 'FISCAL_RESPONSIBILITY', label: 'Responsabilidades DIAN' },
  { key: 'CIIU_ACTIVITY', label: 'Actividades CIIU' },
  { key: 'PAYMENT_TERM', label: 'Condiciones de Pago' }
];

type MainTab = 'CATALOGS' | 'DOCUMENT_TYPES' | 'COST_CENTERS' | 'BANKS' | 'SALESPEOPLE' | 'ACCOUNT_TYPES';

export default function ParametersAndMastersPage() {
  const [mainTab, setMainTab] = useState<MainTab>('CATALOGS');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // 1. Catálogos DIAN / Fiscales
  const [selectedCat, setSelectedCat] = useState('IDENTITY_DOCUMENT_TYPE');
  const [catItems, setCatItems] = useState<CatalogParameter[]>([]);
  const [catEditingId, setCatEditingId] = useState<number | null>(null);
  const [catForm, setCatForm] = useState({
    code: '',
    dianCode: '',
    name: '',
    description: '',
    sortOrder: 0,
    isActive: true
  });

  // 2. Tipos de Comprobante (DocumentType)
  const [docTypes, setDocTypes] = useState<any[]>([]);
  const [dtEditingId, setDtEditingId] = useState<number | null>(null);
  const [dtForm, setDtForm] = useState({
    code: '',
    name: '',
    prefix: '',
    isAutomatic: true,
    isActive: true
  });

  // 3. Centros de Costo
  const [costCenters, setCostCenters] = useState<any[]>([]);
  const [ccEditingId, setCcEditingId] = useState<number | null>(null);
  const [ccForm, setCcForm] = useState({
    code: '',
    name: '',
    level: 1,
    isActive: true
  });

  // 4. Bancos
  const [banks, setBanks] = useState<any[]>([]);
  const [bankEditingId, setBankEditingId] = useState<number | null>(null);
  const [bankForm, setBankForm] = useState({
    code: '',
    name: '',
    nit: '',
    phone: '',
    contactName: '',
    isActive: true
  });

  // 5. Vendedores
  const [salespeople, setSalespeople] = useState<any[]>([]);
  const [spEditingId, setSpEditingId] = useState<number | null>(null);
  const [spForm, setSpForm] = useState({
    code: '',
    name: '',
    documentNumber: '',
    email: '',
    phone: '',
    commissionRate: 0,
    isActive: true
  });

  // 6. Tipos de Cuenta (Parámetros obligatorios)
  const [accountTypes, setAccountTypes] = useState<any[]>([]);
  const [atEditingId, setAtEditingId] = useState<number | null>(null);
  const [atForm, setAtForm] = useState({
    code: '',
    name: '',
    requiresThirdParty: false,
    requiresCostCenter: false,
    requiresInvoice: false,
    requiresDueDate: false,
    requiresSalesperson: false,
    isActive: true
  });

  const showMessage = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 4000);
  };

  const loadCatalogs = async (cat = selectedCat) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/catalog-parameters?category=${encodeURIComponent(cat)}`);
      const json = await res.json();
      if (json.success) setCatItems(json.data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDocTypes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/document-types');
      const json = await res.json();
      if (json.success) setDocTypes(json.data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadCostCenters = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/cost-centers');
      const json = await res.json();
      if (json.success) setCostCenters(json.data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadBanks = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/banks');
      const json = await res.json();
      if (json.success) setBanks(json.data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSalespeople = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/salespeople');
      const json = await res.json();
      if (json.success) setSalespeople(json.data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAccountTypes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/account-types');
      const json = await res.json();
      if (json.success) setAccountTypes(json.data || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setError(null);
    if (mainTab === 'CATALOGS') loadCatalogs(selectedCat);
    if (mainTab === 'DOCUMENT_TYPES') loadDocTypes();
    if (mainTab === 'COST_CENTERS') loadCostCenters();
    if (mainTab === 'BANKS') loadBanks();
    if (mainTab === 'SALESPEOPLE') loadSalespeople();
    if (mainTab === 'ACCOUNT_TYPES') loadAccountTypes();
  }, [mainTab, selectedCat]);

  const handleSaveCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/catalog-parameters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: catEditingId, category: selectedCat, ...catForm })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setCatEditingId(null);
      setCatForm({ code: '', dianCode: '', name: '', description: '', sortOrder: 0, isActive: true });
      await loadCatalogs(selectedCat);
      showMessage('Parámetro guardado correctamente.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDocType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/document-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: dtEditingId, ...dtForm })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setDtEditingId(null);
      setDtForm({ code: '', name: '', prefix: '', isAutomatic: true, isActive: true });
      await loadDocTypes();
      showMessage('Tipo de comprobante guardado correctamente.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCostCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/cost-centers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: ccEditingId, ...ccForm })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setCcEditingId(null);
      setCcForm({ code: '', name: '', level: 1, isActive: true });
      await loadCostCenters();
      showMessage('Centro de costo guardado correctamente.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/banks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bankEditingId, ...bankForm })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setBankEditingId(null);
      setBankForm({ code: '', name: '', nit: '', phone: '', contactName: '', isActive: true });
      await loadBanks();
      showMessage('Banco guardado correctamente.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSalesperson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/salespeople', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: spEditingId, ...spForm })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setSpEditingId(null);
      setSpForm({ code: '', name: '', documentNumber: '', email: '', phone: '', commissionRate: 0, isActive: true });
      await loadSalespeople();
      showMessage('Vendedor guardado correctamente.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAccountType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/account-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: atEditingId, ...atForm })
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setAtEditingId(null);
      setAtForm({ code: '', name: '', requiresThirdParty: false, requiresCostCenter: false, requiresInvoice: false, requiresDueDate: false, requiresSalesperson: false, isActive: true });
      await loadAccountTypes();
      showMessage('Tipo de cuenta guardado correctamente.');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Maestros y Parámetros Contables</h1>
            <p className="text-sm text-slate-500">
              Crea y modifica parámetros fiscales DIAN, tipos de documento, vendedores, tipos de cuenta, centros de costo y bancos
            </p>
          </div>
        </div>
      </div>

      {/* Pestañas principales */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        {[
          { key: 'CATALOGS' as MainTab, label: 'Parámetros DIAN y Fiscales', icon: Settings2 },
          { key: 'DOCUMENT_TYPES' as MainTab, label: 'Tipos de Comprobante', icon: FileText },
          { key: 'COST_CENTERS' as MainTab, label: 'Centros de Costo', icon: Layers },
          { key: 'BANKS' as MainTab, label: 'Bancos', icon: Landmark },
          { key: 'SALESPEOPLE' as MainTab, label: 'Vendedores', icon: UserCheck },
          { key: 'ACCOUNT_TYPES' as MainTab, label: 'Tipos de Cuenta', icon: ShieldCheck }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mainTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMainTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* TAB 1: PARÁMETROS DIAN Y FISCALES */}
      {mainTab === 'CATALOGS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {CATALOG_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setSelectedCat(c.key);
                  setCatEditingId(null);
                  setCatForm({ code: '', dianCode: '', name: '', description: '', sortOrder: 0, isActive: true });
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  selectedCat === c.key ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSaveCatalog} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                {catEditingId ? 'Modificar Parámetro' : 'Crear Nuevo Parámetro'}
              </h3>
              {catEditingId && (
                <button
                  type="button"
                  onClick={() => {
                    setCatEditingId(null);
                    setCatForm({ code: '', dianCode: '', name: '', description: '', sortOrder: 0, isActive: true });
                  }}
                  className="text-xs text-slate-500 underline"
                >
                  Cancelar edición
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código *</label>
                <input
                  type="text"
                  value={catForm.code}
                  onChange={(e) => setCatForm({ ...catForm, code: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código DIAN</label>
                <input
                  type="text"
                  value={catForm.dianCode}
                  onChange={(e) => setCatForm({ ...catForm, dianCode: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre *</label>
                <input
                  type="text"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  required
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={catForm.isActive}
                    onChange={(e) => setCatForm({ ...catForm, isActive: e.target.checked })}
                  />
                  Activo
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                >
                  {catEditingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {catEditingId ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </div>
          </form>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2.5">Código</th>
                  <th className="px-4 py-2.5">DIAN</th>
                  <th className="px-4 py-2.5">Nombre</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="p-6 text-center text-slate-400">Cargando...</td></tr>
                ) : (
                  catItems.map((item) => (
                    <tr key={`${item.category}-${item.code}`} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">{item.code}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-indigo-600">{item.dianCode || '-'}</td>
                      <td className="px-4 py-2.5 font-medium">{item.name}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${item.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {item.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCatEditingId(item.id || null);
                            setCatForm({
                              code: item.code,
                              dianCode: item.dianCode || '',
                              name: item.name,
                              description: item.description || '',
                              sortOrder: item.sortOrder || 0,
                              isActive: item.isActive !== false
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Editar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: TIPOS DE COMPROBANTE */}
      {mainTab === 'DOCUMENT_TYPES' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <form onSubmit={handleSaveDocType} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-800">{dtEditingId ? 'Editar Tipo de Comprobante' : 'Crear Tipo de Comprobante'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código *</label>
                <input type="text" value={dtForm.code} onChange={(e) => setDtForm({ ...dtForm, code: e.target.value })} placeholder="Ej: CC, FV" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre *</label>
                <input type="text" value={dtForm.name} onChange={(e) => setDtForm({ ...dtForm, name: e.target.value })} placeholder="Comprobante de Contabilidad" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Prefijo</label>
                <input type="text" value={dtForm.prefix} onChange={(e) => setDtForm({ ...dtForm, prefix: e.target.value })} placeholder="CC-" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={dtForm.isActive} onChange={(e) => setDtForm({ ...dtForm, isActive: e.target.checked })} />
                  Activo
                </label>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg">
                  <Save className="w-3.5 h-3.5" /> {dtEditingId ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </div>
          </form>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2.5">Código</th>
                  <th className="px-4 py-2.5">Nombre</th>
                  <th className="px-4 py-2.5">Prefijo</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docTypes.map((dt) => (
                  <tr key={dt.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{dt.code}</td>
                    <td className="px-4 py-2.5 font-medium">{dt.name}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{dt.prefix || '-'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${dt.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {dt.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setDtEditingId(dt.id);
                          setDtForm({ code: dt.code, name: dt.name, prefix: dt.prefix || '', isAutomatic: Boolean(dt.isAutomatic), isActive: Boolean(dt.isActive) });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CENTROS DE COSTO */}
      {mainTab === 'COST_CENTERS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <form onSubmit={handleSaveCostCenter} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-800">{ccEditingId ? 'Editar Centro de Costo' : 'Crear Centro de Costo'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código *</label>
                <input type="text" value={ccForm.code} onChange={(e) => setCcForm({ ...ccForm, code: e.target.value })} placeholder="Ej: 04" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre *</label>
                <input type="text" value={ccForm.name} onChange={(e) => setCcForm({ ...ccForm, name: e.target.value })} placeholder="Nombre del centro de costo" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" required />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={ccForm.isActive} onChange={(e) => setCcForm({ ...ccForm, isActive: e.target.checked })} />
                  Activo
                </label>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg">
                  <Save className="w-3.5 h-3.5" /> {ccEditingId ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </div>
          </form>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2.5">Código</th>
                  <th className="px-4 py-2.5">Nombre</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {costCenters.map((cc) => (
                  <tr key={cc.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{cc.code}</td>
                    <td className="px-4 py-2.5 font-medium">{cc.name}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${cc.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {cc.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setCcEditingId(cc.id);
                          setCcForm({ code: cc.code, name: cc.name, level: cc.level || 1, isActive: Boolean(cc.isActive) });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: BANCOS */}
      {mainTab === 'BANKS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <form onSubmit={handleSaveBank} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-800">{bankEditingId ? 'Editar Banco' : 'Crear Banco'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código *</label>
                <input type="text" value={bankForm.code} onChange={(e) => setBankForm({ ...bankForm, code: e.target.value })} placeholder="Ej: 019" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" required />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre Banco *</label>
                <input type="text" value={bankForm.name} onChange={(e) => setBankForm({ ...bankForm, name: e.target.value })} placeholder="Nombre entidad bancaria" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">NIT</label>
                <input type="text" value={bankForm.nit} onChange={(e) => setBankForm({ ...bankForm, nit: e.target.value })} placeholder="890903938-8" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={bankForm.isActive} onChange={(e) => setBankForm({ ...bankForm, isActive: e.target.checked })} />
                  Activo
                </label>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg">
                  <Save className="w-3.5 h-3.5" /> {bankEditingId ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </div>
          </form>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2.5">Código</th>
                  <th className="px-4 py-2.5">Banco</th>
                  <th className="px-4 py-2.5">NIT</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {banks.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{b.code}</td>
                    <td className="px-4 py-2.5 font-medium">{b.name}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{b.nit || '-'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {b.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setBankEditingId(b.id);
                          setBankForm({ code: b.code, name: b.name, nit: b.nit || '', phone: b.phone || '', contactName: b.contactName || '', isActive: Boolean(b.isActive) });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: VENDEDORES */}
      {mainTab === 'SALESPEOPLE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveSalesperson} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 h-fit">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              {spEditingId ? 'Editar Vendedor' : 'Nuevo Vendedor'}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código *</label>
                <input
                  required
                  value={spForm.code}
                  onChange={(e) => setSpForm({ ...spForm, code: e.target.value })}
                  placeholder="VEND-01"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Cédula / NIT</label>
                <input
                  value={spForm.documentNumber}
                  onChange={(e) => setSpForm({ ...spForm, documentNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre Completo *</label>
              <input
                required
                value={spForm.name}
                onChange={(e) => setSpForm({ ...spForm, name: e.target.value })}
                placeholder="Nombre del vendedor"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono</label>
                <input
                  value={spForm.phone}
                  onChange={(e) => setSpForm({ ...spForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">% Comisión</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={spForm.commissionRate}
                  onChange={(e) => setSpForm({ ...spForm, commissionRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Correo</label>
              <input
                type="email"
                value={spForm.email}
                onChange={(e) => setSpForm({ ...spForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={spForm.isActive}
                onChange={(e) => setSpForm({ ...spForm, isActive: e.target.checked })}
                className="rounded border-slate-300"
              />
              Vendedor activo
            </label>
            <div className="flex gap-2">
              {spEditingId && (
                <button
                  type="button"
                  onClick={() => {
                    setSpEditingId(null);
                    setSpForm({ code: '', name: '', documentNumber: '', email: '', phone: '', commissionRate: 0, isActive: true });
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="w-4 h-4" /> Guardar Vendedor
              </button>
            </div>
          </form>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Catálogo de Vendedores ({salespeople.length})</h3>
              <button type="button" onClick={loadSalespeople} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Documento / Tel.</th>
                  <th className="px-4 py-3 text-right">Comisión %</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salespeople.map((sp) => (
                  <tr key={sp.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{sp.code}</td>
                    <td className="px-4 py-2.5 font-medium">{sp.name}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{sp.documentNumber || '-'} • {sp.phone || '-'}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">{Number(sp.commissionRate || 0).toFixed(2)}%</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${sp.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {sp.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSpEditingId(sp.id);
                          setSpForm({
                            code: sp.code,
                            name: sp.name,
                            documentNumber: sp.documentNumber || '',
                            email: sp.email || '',
                            phone: sp.phone || '',
                            commissionRate: Number(sp.commissionRate || 0),
                            isActive: Boolean(sp.isActive)
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: TIPOS DE CUENTA Y PARÁMETROS OBLIGATORIOS */}
      {mainTab === 'ACCOUNT_TYPES' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveAccountType} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 h-fit">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              {atEditingId ? 'Editar Tipo de Cuenta' : 'Nuevo Tipo de Cuenta'}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Código *</label>
              <input
                required
                value={atForm.code}
                onChange={(e) => setAtForm({ ...atForm, code: e.target.value })}
                placeholder="CXC, CXP, GASTOS..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre *</label>
              <input
                required
                value={atForm.name}
                onChange={(e) => setAtForm({ ...atForm, name: e.target.value })}
                placeholder="Cuentas por Cobrar..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700">Parámetros obligatorios por defecto:</p>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={atForm.requiresThirdParty} onChange={(e) => setAtForm({ ...atForm, requiresThirdParty: e.target.checked })} />
                Exige Tercero
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={atForm.requiresCostCenter} onChange={(e) => setAtForm({ ...atForm, requiresCostCenter: e.target.checked })} />
                Exige Centro de Costo
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={atForm.requiresInvoice} onChange={(e) => setAtForm({ ...atForm, requiresInvoice: e.target.checked })} />
                Exige Factura / Doc. Cruce
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={atForm.requiresDueDate} onChange={(e) => setAtForm({ ...atForm, requiresDueDate: e.target.checked })} />
                Exige Fecha de Vencimiento
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={atForm.requiresSalesperson} onChange={(e) => setAtForm({ ...atForm, requiresSalesperson: e.target.checked })} />
                Exige Vendedor
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-2">
              <input type="checkbox" checked={atForm.isActive} onChange={(e) => setAtForm({ ...atForm, isActive: e.target.checked })} />
              Activo
            </label>
            <div className="flex gap-2">
              {atEditingId && (
                <button
                  type="button"
                  onClick={() => {
                    setAtEditingId(null);
                    setAtForm({ code: '', name: '', requiresThirdParty: false, requiresCostCenter: false, requiresInvoice: false, requiresDueDate: false, requiresSalesperson: false, isActive: true });
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="w-4 h-4" /> Guardar Tipo
              </button>
            </div>
          </form>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Tipos de Cuenta y Reglas ({accountTypes.length})</h3>
              <button type="button" onClick={loadAccountTypes} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Parámetros Obligatorios</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accountTypes.map((at) => (
                  <tr key={at.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{at.code}</td>
                    <td className="px-4 py-2.5 font-medium">{at.name}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                        {at.requiresThirdParty && <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">Tercero</span>}
                        {at.requiresCostCenter && <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700">C. Costo</span>}
                        {at.requiresInvoice && <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">Factura</span>}
                        {at.requiresDueDate && <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700">Vencimiento</span>}
                        {at.requiresSalesperson && <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">Vendedor</span>}
                        {!at.requiresThirdParty && !at.requiresCostCenter && !at.requiresInvoice && !at.requiresDueDate && !at.requiresSalesperson && (
                          <span className="text-slate-400 font-normal">Ninguno</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setAtEditingId(at.id);
                          setAtForm({
                            code: at.code,
                            name: at.name,
                            requiresThirdParty: Boolean(at.requiresThirdParty),
                            requiresCostCenter: Boolean(at.requiresCostCenter),
                            requiresInvoice: Boolean(at.requiresInvoice),
                            requiresDueDate: Boolean(at.requiresDueDate),
                            requiresSalesperson: Boolean(at.requiresSalesperson),
                            isActive: Boolean(at.isActive)
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
