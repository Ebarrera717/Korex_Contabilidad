'use client';

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  CheckCircle2,
  Filter,
  RefreshCw,
  X,
  Database,
  Upload,
  AlertCircle
} from 'lucide-react';

interface Account {
  id?: string | number;
  code: string;
  name: string;
  level: number;
  nature: 'DEBIT' | 'CREDIT';
  allowsMovement?: boolean;
  isMovement?: boolean;
  accountTypeCode?: string | null;
  requiresThirdParty?: boolean;
  requiresCostCenter?: boolean;
  requiresInvoice?: boolean;
  requiresDueDate?: boolean;
  requiresSalesperson?: boolean;
  isActive?: boolean;
}

type ImportSourceType = 'ZEUS_SQLSERVER' | 'EXTERNAL_SQLSERVER' | 'CSV_EXCEL';

export default function PucPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountTypes, setAccountTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [showModal, setShowModal] = useState(false);

  // Import Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const [sourceType, setSourceType] = useState<ImportSourceType>('ZEUS_SQLSERVER');
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [connConfig, setConnConfig] = useState({
    server: 'ZEUSAGENCIAS10',
    port: '1433',
    database: 'ZeusContabilidad_Db',
    user: 'zeusagencias',
    password: 'zzeusagencias',
    customQuery: 'SELECT CODICTA AS code, DESCCTA AS name, NIVELCTA AS level, NATURALEZACTA AS nature, CASE WHEN TIPOCTA = \'D\' THEN 1 ELSE 0 END AS allowsMovement FROM dbo.MAECONT'
  });
  const [csvContent, setCsvContent] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<{ total: number; byLevel: Record<string, number>; sample: any[] } | null>(null);

  const emptyForm = {
    id: null as number | null,
    code: '',
    name: '',
    nature: 'DEBIT' as 'DEBIT' | 'CREDIT',
    allowsMovement: true,
    accountTypeCode: '',
    requiresThirdParty: false,
    requiresCostCenter: false,
    requiresInvoice: false,
    requiresDueDate: false,
    requiresSalesperson: false
  };
  const [formData, setFormData] = useState(emptyForm);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const [resPuc, resTypes] = await Promise.all([
        fetch('/api/puc'),
        fetch('/api/account-types?onlyActive=true')
      ]);
      if (resPuc.ok) {
        const json = await resPuc.json();
        const data = json.data || json || [];
        setAccounts(data);
      }
      if (resTypes.ok) {
        const jsonTypes = await resTypes.json();
        setAccountTypes(jsonTypes.data || []);
      }
    } catch (e) {
      console.error('Error cargando PUC:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const handleOpenEditAccount = (acc: Account) => {
    setFormData({
      id: acc.id ? Number(acc.id) : null,
      code: acc.code,
      name: acc.name,
      nature: acc.nature || 'DEBIT',
      allowsMovement: acc.allowsMovement !== undefined ? Boolean(acc.allowsMovement) : Boolean(acc.isMovement),
      accountTypeCode: acc.accountTypeCode || '',
      requiresThirdParty: Boolean(acc.requiresThirdParty),
      requiresCostCenter: Boolean(acc.requiresCostCenter),
      requiresInvoice: Boolean(acc.requiresInvoice),
      requiresDueDate: Boolean(acc.requiresDueDate),
      requiresSalesperson: Boolean(acc.requiresSalesperson)
    });
    setShowModal(true);
  };

  const handleSelectAccountType = (typeCode: string) => {
    const found = accountTypes.find((t) => t.code === typeCode);
    if (found) {
      setFormData((prev) => ({
        ...prev,
        accountTypeCode: typeCode,
        requiresThirdParty: Boolean(found.requiresThirdParty),
        requiresCostCenter: Boolean(found.requiresCostCenter),
        requiresInvoice: Boolean(found.requiresInvoice),
        requiresDueDate: Boolean(found.requiresDueDate),
        requiresSalesperson: Boolean(found.requiresSalesperson)
      }));
    } else {
      setFormData((prev) => ({ ...prev, accountTypeCode: typeCode }));
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/puc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setShowModal(false);
        setFormData(emptyForm);
        loadAccounts();
      } else {
        const err = await res.json();
        alert(`Error al guardar cuenta: ${err.message || err.error}`);
      }
    } catch (e) {
      alert('Error de conexión');
    }
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvContent(text);
    setPreviewData(null);
  };

  const handlePreviewImport = async () => {
    try {
      setImportLoading(true);
      setImportError(null);
      setImportSuccess(null);
      const res = await fetch('/api/puc/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'PREVIEW',
          sourceType,
          replaceExisting,
          connection: connConfig,
          csvContent
        })
      });
      const json = await res.json();
      if (!json.success) {
        setImportError(json.message || 'No se pudo validar el origen.');
        setPreviewData(null);
        return;
      }
      setPreviewData({ total: json.total, byLevel: json.byLevel, sample: json.sample });
    } catch (err: any) {
      setImportError(err.message);
    } finally {
      setImportLoading(false);
    }
  };

  const handleExecuteImport = async () => {
    try {
      setImportLoading(true);
      setImportError(null);
      setImportSuccess(null);
      const res = await fetch('/api/puc/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'IMPORT',
          sourceType,
          replaceExisting,
          connection: connConfig,
          csvContent
        })
      });
      const json = await res.json();
      if (!json.success) {
        setImportError(json.message || 'Error durante la importación.');
        return;
      }
      setImportSuccess(json.message);
      setPreviewData(null);
      await loadAccounts();
    } catch (err: any) {
      setImportError(err.message);
    } finally {
      setImportLoading(false);
    }
  };

  const filtered = accounts.filter(acc => {
    const matchesSearch = acc.code.toLowerCase().includes(searchTerm.toLowerCase()) || acc.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClass === 'ALL' || acc.code.startsWith(selectedClass);
    return matchesSearch && matchesClass;
  });

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Plan Único de Cuentas (PUC)</h1>
              <p className="text-xs text-slate-500">
                Catálogo contable colombiano de 5 niveles bajo normas NIIF / NIC ({accounts.length} cuentas cargadas)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadAccounts}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            title="Refrescar"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => {
              setImportError(null);
              setImportSuccess(null);
              setPreviewData(null);
              setShowImportModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Database className="w-4 h-4" />
            <span>Importar PUC (Zeus / Otro)</span>
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm shadow-blue-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Cuenta PUC</span>
          </button>
        </div>
      </div>

      {/* Filtros y Búsqueda */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por código (ej: 1105) o nombre de cuenta..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
          >
            <option value="ALL">Todas las Clases</option>
            <option value="1">1. Activo</option>
            <option value="2">2. Pasivo</option>
            <option value="3">3. Patrimonio</option>
            <option value="4">4. Ingresos</option>
            <option value="5">5. Gastos</option>
            <option value="6">6. Costos de Ventas</option>
            <option value="7">7. Costos de Producción</option>
          </select>
        </div>
      </div>

      {/* Tabla Jerárquica */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-100">
            <tr>
              <th className="py-3 px-4">Código</th>
              <th className="py-3 px-4">Nombre de la Cuenta</th>
              <th className="py-3 px-4 text-center">Nivel</th>
              <th className="py-3 px-4 text-center">Naturaleza</th>
              <th className="py-3 px-4 text-center">Movimiento</th>
              <th className="py-3 px-4">Parámetros Obligatorios</th>
              <th className="py-3 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((acc, idx) => {
              const isMov = acc.allowsMovement !== undefined ? acc.allowsMovement : acc.isMovement;
              return (
                <tr key={acc.id || idx} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2.5 px-4 font-mono font-semibold text-blue-600">
                    {acc.code}
                  </td>
                  <td className="py-2.5 px-4" style={{ paddingLeft: `${(acc.level || 1) * 16}px` }}>
                    <span className={(acc.level || 1) <= 2 ? 'font-bold text-slate-900' : 'text-slate-700'}>
                      {acc.name}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[10px]">
                      Nivel {acc.level || (acc.code.length <= 1 ? 1 : acc.code.length <= 2 ? 2 : acc.code.length <= 4 ? 3 : acc.code.length <= 6 ? 4 : 5)}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${acc.nature === 'DEBIT' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                      {acc.nature === 'DEBIT' ? 'Débito' : 'Crédito'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    {isMov ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sí (Auxiliar)</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px]">No (Mayor)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                      {acc.accountTypeCode && <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">{acc.accountTypeCode}</span>}
                      {acc.requiresThirdParty && <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">Tercero</span>}
                      {acc.requiresCostCenter && <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">C. Costo</span>}
                      {acc.requiresInvoice && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">Factura</span>}
                      {acc.requiresDueDate && <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">Venc.</span>}
                      {acc.requiresSalesperson && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">Vendedor</span>}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpenEditAccount(acc)}
                      className="text-blue-600 hover:underline font-semibold text-[11px]"
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Crear / Editar Cuenta */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {formData.id ? 'Editar Cuenta PUC y Parámetros' : 'Crear Nueva Cuenta PUC'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Código de Cuenta</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. 11050502"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la Cuenta</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Caja Menor Sucursal Norte"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Naturaleza</label>
                  <select
                    value={formData.nature}
                    onChange={(e: any) => setFormData({ ...formData, nature: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  >
                    <option value="DEBIT">Débito</option>
                    <option value="CREDIT">Crédito</option>
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.allowsMovement}
                      onChange={(e) => setFormData({ ...formData, allowsMovement: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Cuenta de Movimiento</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Cuenta (autocompleta reglas)</label>
                  <select
                    value={formData.accountTypeCode}
                    onChange={(e) => handleSelectAccountType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  >
                    <option value="">-- Personalizada / Sin tipo --</option>
                    {accountTypes.map((at) => (
                      <option key={at.id} value={at.code}>
                        {at.code} - {at.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresThirdParty}
                      onChange={(e) => setFormData({ ...formData, requiresThirdParty: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Exige Tercero</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresCostCenter}
                      onChange={(e) => setFormData({ ...formData, requiresCostCenter: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Exige Centro de Costo</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresInvoice}
                      onChange={(e) => setFormData({ ...formData, requiresInvoice: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Exige Factura / Cruce</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresDueDate}
                      onChange={(e) => setFormData({ ...formData, requiresDueDate: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Exige Vencimiento</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresSalesperson}
                      onChange={(e) => setFormData({ ...formData, requiresSalesperson: e.target.checked })}
                      className="rounded text-blue-600"
                    />
                    <span>Exige Vendedor</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm"
                >
                  Guardar Cuenta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Importar PUC (Zeus Contabilidad / Otro Sistema / CSV) */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Importar Plan de Cuentas (PUC)</h3>
                  <p className="text-xs text-slate-500">Elige el origen (Zeus Contabilidad, otro SQL Server o CSV/Excel) y valida antes de importar</p>
                </div>
              </div>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {/* Selector de origen */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">1. Seleccione el Origen del Plan de Cuentas</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { key: 'ZEUS_SQLSERVER' as ImportSourceType, label: 'Zeus Contabilidad (MAECONT)' },
                    { key: 'EXTERNAL_SQLSERVER' as ImportSourceType, label: 'Otro Sistema (SQL Server)' },
                    { key: 'CSV_EXCEL' as ImportSourceType, label: 'Archivo CSV / Excel' }
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setSourceType(opt.key);
                        setPreviewData(null);
                        setImportError(null);
                      }}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-left transition-all ${
                        sourceType === opt.key
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {(sourceType === 'ZEUS_SQLSERVER' || sourceType === 'EXTERNAL_SQLSERVER') && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Servidor SQL</label>
                      <input
                        type="text"
                        value={connConfig.server}
                        onChange={(e) => setConnConfig({ ...connConfig, server: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Puerto</label>
                      <input
                        type="text"
                        value={connConfig.port}
                        onChange={(e) => setConnConfig({ ...connConfig, port: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Base de Datos</label>
                      <input
                        type="text"
                        value={connConfig.database}
                        onChange={(e) => setConnConfig({ ...connConfig, database: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Usuario SQL</label>
                      <input
                        type="text"
                        value={connConfig.user}
                        onChange={(e) => setConnConfig({ ...connConfig, user: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Contraseña</label>
                      <input
                        type="password"
                        value={connConfig.password}
                        onChange={(e) => setConnConfig({ ...connConfig, password: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  {sourceType === 'EXTERNAL_SQLSERVER' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Consulta SELECT (debe retornar: code, name, level, nature, allowsMovement)
                      </label>
                      <textarea
                        rows={3}
                        value={connConfig.customQuery}
                        onChange={(e) => setConnConfig({ ...connConfig, customQuery: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {sourceType === 'CSV_EXCEL' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Cargar archivo CSV (columnas: codigo;nombre;nivel;naturaleza;movimiento)
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold cursor-pointer hover:bg-slate-100">
                      <Upload className="w-3.5 h-3.5" />
                      Seleccionar .csv
                      <input type="file" accept=".csv,.txt" onChange={handleCsvFileChange} className="hidden" />
                    </label>
                  </div>
                  <textarea
                    rows={5}
                    value={csvContent}
                    onChange={(e) => setCsvContent(e.target.value)}
                    placeholder="1;ACTIVO;1;DB;N&#10;11;DISPONIBLE;2;DB;N&#10;11050501;CAJA GENERAL;5;DB;S"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Reemplazar cuentas semilla actuales (solo si no existen asientos contables registrados)
              </label>

              {importError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}
              {importSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{importSuccess}</span>
                </div>
              )}

              {previewData && (
                <div className="border border-indigo-200 bg-indigo-50/40 rounded-xl p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-900">
                      Validación exitosa: {previewData.total} cuentas detectadas
                    </span>
                    <div className="flex gap-2 text-[11px] text-indigo-700">
                      {Object.entries(previewData.byLevel).map(([lvl, cnt]) => (
                        <span key={lvl} className="px-2 py-0.5 bg-white rounded-md border border-indigo-200">
                          Nivel {lvl}: {cnt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="max-h-40 overflow-y-auto border border-indigo-100 rounded-lg bg-white">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-3 py-1.5">Código</th>
                          <th className="px-3 py-1.5">Nombre</th>
                          <th className="px-3 py-1.5">Nivel</th>
                          <th className="px-3 py-1.5">Nat.</th>
                          <th className="px-3 py-1.5">Mov.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {previewData.sample.map((s, i) => (
                          <tr key={i}>
                            <td className="px-3 py-1 font-mono font-semibold">{s.code}</td>
                            <td className="px-3 py-1">{s.name}</td>
                            <td className="px-3 py-1">{s.level}</td>
                            <td className="px-3 py-1">{s.nature}</td>
                            <td className="px-3 py-1">{s.allowsMovement ? 'Sí' : 'No'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={importLoading}
                onClick={handlePreviewImport}
                className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-xl disabled:opacity-50"
              >
                {importLoading ? 'Procesando...' : 'Validar y Previsualizar'}
              </button>
              <button
                type="button"
                disabled={importLoading || !previewData}
                onClick={handleExecuteImport}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50"
              >
                Confirmar e Importar PUC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
