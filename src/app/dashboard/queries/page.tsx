'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Printer,
  FileSpreadsheet,
  FileText,
  BookmarkPlus,
  Bookmark,
  Trash2,
  RefreshCw,
  RotateCcw,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface QueryFilters {
  startDate: string;
  endDate: string;
  viewMode: 'DETAIL' | 'SUMMARY';
  documentTypeId: string;
  status: string;
  accountId: string;
  accountFrom: string;
  accountTo: string;
  thirdPartyId: string;
  costCenterId: string;
  documentReference: string;
  searchText: string;
  minAmount: string;
  maxAmount: string;
}

const DEFAULT_FILTERS: QueryFilters = {
  startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0],
  viewMode: 'DETAIL',
  documentTypeId: '',
  status: 'ALL',
  accountId: '',
  accountFrom: '',
  accountTo: '',
  thirdPartyId: '',
  costCenterId: '',
  documentReference: '',
  searchText: '',
  minAmount: '',
  maxAmount: ''
};

interface SavedQuery {
  id: number;
  name: string;
  description?: string;
  filters: QueryFilters;
}

export default function AdvancedQueriesPage() {
  const [filters, setFilters] = useState<QueryFilters>(DEFAULT_FILTERS);
  const [rows, setRows] = useState<any[]>([]);
  const [totals, setTotals] = useState({ totalDebit: 0, totalCredit: 0, count: 0 });
  const [loading, setLoading] = useState(false);

  // Catálogos para filtros
  const [accounts, setAccounts] = useState<any[]>([]);
  const [thirdParties, setThirdParties] = useState<any[]>([]);
  const [costCenters, setCostCenters] = useState<any[]>([]);
  const [documentTypes, setDocumentTypes] = useState<any[]>([]);

  // Consultas recurrentes guardadas
  const [savedQueries, setSavedQueries] = useState<SavedQuery[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveDesc, setSaveDesc] = useState('');
  const [savingQuery, setSavingQuery] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const notify = (type: 'ok' | 'err', msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadCatalogs = async () => {
    try {
      const [rPuc, rTp, rCc, rDt, rSaved] = await Promise.all([
        fetch('/api/puc'),
        fetch('/api/third-parties'),
        fetch('/api/cost-centers'),
        fetch('/api/document-types'),
        fetch('/api/queries/saved')
      ]);
      if (rPuc.ok) setAccounts((await rPuc.json()).data || []);
      if (rTp.ok) setThirdParties((await rTp.json()).data || []);
      if (rCc.ok) setCostCenters((await rCc.json()).data || []);
      if (rDt.ok) setDocumentTypes((await rDt.json()).data || []);
      if (rSaved.ok) setSavedQueries((await rSaved.json()).data || []);
    } catch (e) {
      console.error('Error cargando catálogos de consulta:', e);
    }
  };

  const runQuery = async (customFilters?: QueryFilters) => {
    const active = customFilters || filters;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      Object.entries(active).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          params.set(k, String(v));
        }
      });
      const res = await fetch(`/api/queries/accounting?${params.toString()}`);
      const json = await res.json();
      if (!json.success) {
        notify('err', json.message || 'Error ejecutando consulta');
        return;
      }
      setRows(json.data || []);
      setTotals(json.totals || { totalDebit: 0, totalCredit: 0, count: 0 });
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalogs();
    runQuery(DEFAULT_FILTERS);
  }, []);

  const handleSaveRecurrentQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim()) return;
    try {
      setSavingQuery(true);
      const res = await fetch('/api/queries/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: saveName.trim(),
          description: saveDesc.trim(),
          filters
        })
      });
      const json = await res.json();
      if (!json.success) {
        notify('err', json.message || 'No se pudo guardar');
        return;
      }
      setShowSaveModal(false);
      setSaveName('');
      setSaveDesc('');
      const rSaved = await fetch('/api/queries/saved');
      if (rSaved.ok) setSavedQueries((await rSaved.json()).data || []);
      notify('ok', 'Consulta recurrente guardada.');
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setSavingQuery(false);
    }
  };

  const handleDeleteSaved = async (id: number) => {
    try {
      const res = await fetch(`/api/queries/saved?id=${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setSavedQueries((prev) => prev.filter((q) => q.id !== id));
        notify('ok', 'Consulta eliminada.');
      }
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const handleLoadSaved = (sq: SavedQuery) => {
    const merged = { ...DEFAULT_FILTERS, ...(sq.filters || {}) };
    setFilters(merged);
    runQuery(merged);
  };

  const formatMoney = (val: any) =>
    Number(val || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const formatDate = (val: any) => (val ? String(val).substring(0, 10) : '');

  const handleExportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Consulta Contable');

    ws.addRow(['KOREX CONTABILIDAD - CONSULTA AVANZADA DE MOVIMIENTOS']);
    ws.addRow([`Rango: ${filters.startDate || 'Inicio'} a ${filters.endDate || 'Hoy'} | Registros: ${rows.length}`]);
    ws.addRow([]);

    if (filters.viewMode === 'SUMMARY') {
      ws.addRow(['Fecha', 'Tipo', 'Número', 'Estado', 'NIT/Doc', 'Tercero', 'Concepto', 'Débito', 'Crédito']);
      rows.forEach((r) => {
        ws.addRow([
          formatDate(r.entryDate),
          r.documentTypeCode,
          r.entryNumber,
          r.status,
          r.thirdPartyDoc || '',
          r.thirdPartyName || '',
          r.concept || '',
          Number(r.debit || 0),
          Number(r.credit || 0)
        ]);
      });
      ws.addRow(['', '', '', '', '', '', 'TOTALES', totals.totalDebit, totals.totalCredit]);
    } else {
      ws.addRow([
        'Fecha', 'Tipo', 'Comprobante', 'Estado', 'Cuenta', 'Nombre Cuenta',
        'NIT/Doc', 'Tercero', 'Centro Costo', 'Doc. Ref', 'Detalle', 'Base', 'Débito', 'Crédito'
      ]);
      rows.forEach((r) => {
        ws.addRow([
          formatDate(r.entryDate),
          r.documentTypeCode,
          r.entryNumber,
          r.status,
          r.accountCode,
          r.accountName,
          r.thirdPartyDoc || '',
          r.thirdPartyName || '',
          r.costCenterCode ? `${r.costCenterCode} - ${r.costCenterName}` : '',
          r.documentReference || '',
          r.description || '',
          Number(r.baseAmount || 0),
          Number(r.debit || 0),
          Number(r.credit || 0)
        ]);
      });
      ws.addRow(['', '', '', '', '', '', '', '', '', '', 'TOTALES', '', totals.totalDebit, totals.totalCredit]);
    }

    ws.columns.forEach((col) => {
      col.width = 18;
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Consulta_Contable_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
    doc.setFontSize(13);
    doc.text('KOREX CONTABILIDAD - CONSULTA CONTABLE', 40, 36);
    doc.setFontSize(9);
    doc.text(
      `Fecha: ${filters.startDate || '-'} a ${filters.endDate || '-'} | Vista: ${filters.viewMode === 'SUMMARY' ? 'Resumen' : 'Detalle'} | Registros: ${rows.length} | Débito: $${formatMoney(totals.totalDebit)} | Crédito: $${formatMoney(totals.totalCredit)}`,
      40,
      54
    );

    if (filters.viewMode === 'SUMMARY') {
      autoTable(doc, {
        startY: 68,
        styles: { fontSize: 7.5 },
        head: [['Fecha', 'Tipo', 'Número', 'Estado', 'Tercero', 'Concepto', 'Débito', 'Crédito']],
        body: rows.map((r) => [
          formatDate(r.entryDate),
          r.documentTypeCode,
          r.entryNumber,
          r.status,
          r.thirdPartyName || '-',
          r.concept || '',
          formatMoney(r.debit),
          formatMoney(r.credit)
        ])
      });
    } else {
      autoTable(doc, {
        startY: 68,
        styles: { fontSize: 7 },
        head: [['Fecha', 'Comp.', 'Cuenta', 'Nombre Cuenta', 'Tercero', 'C.Costo', 'Ref.', 'Detalle', 'Débito', 'Crédito']],
        body: rows.map((r) => [
          formatDate(r.entryDate),
          `${r.documentTypeCode}-${r.entryNumber || ''}`,
          r.accountCode,
          (r.accountName || '').substring(0, 26),
          (r.thirdPartyName || '-').substring(0, 22),
          r.costCenterCode || '-',
          r.documentReference || '-',
          (r.description || '').substring(0, 28),
          formatMoney(r.debit),
          formatMoney(r.credit)
        ])
      });
    }

    doc.save(`Consulta_Contable_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:shadow-none print:border-0">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md print:hidden">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Consultas Avanzadas Contables</h1>
            <p className="text-xs text-slate-500">
              Filtros multidimensionales, consultas recurrentes guardadas, impresión y exportación a Excel / PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl border border-indigo-200"
          >
            <BookmarkPlus className="w-4 h-4" />
            Guardar Consulta
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 p-3 rounded-xl text-xs font-medium border print:hidden ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Consultas Recurrentes Guardadas */}
      {savedQueries.length > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm print:hidden">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2.5">
            <Bookmark className="w-4 h-4 text-indigo-600" />
            <span>Consultas Recurrentes Guardadas</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedQueries.map((sq) => (
              <div
                key={sq.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs"
              >
                <button
                  type="button"
                  onClick={() => handleLoadSaved(sq)}
                  className="font-semibold text-indigo-800 hover:underline"
                  title={sq.description || 'Cargar consulta'}
                >
                  {sq.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSaved(sq.id)}
                  className="text-indigo-400 hover:text-red-600 ml-1"
                  title="Eliminar consulta guardada"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Panel Completo de Filtros */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 print:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Filtros de Consulta</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                runQuery(DEFAULT_FILTERS);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Limpiar
            </button>
            <button
              type="button"
              onClick={() => runQuery()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Consultando...' : 'Ejecutar Consulta'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fecha Desde</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fecha Hasta</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Vista</label>
            <select
              value={filters.viewMode}
              onChange={(e: any) => setFilters({ ...filters, viewMode: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="DETAIL">Detalle (Líneas Auxiliares)</option>
              <option value="SUMMARY">Resumen por Comprobante</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tipo Comprobante</label>
            <select
              value={filters.documentTypeId}
              onChange={(e) => setFilters({ ...filters, documentTypeId: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="">Todos</option>
              {documentTypes.map((dt) => (
                <option key={dt.id} value={dt.id}>{dt.code} - {dt.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Estado</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="ALL">Todos</option>
              <option value="POSTED">Contabilizado</option>
              <option value="DRAFT">Borrador</option>
              <option value="ANNULLED">Anulado</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Doc. Referencia</label>
            <input
              type="text"
              value={filters.documentReference}
              onChange={(e) => setFilters({ ...filters, documentReference: e.target.value })}
              placeholder="Ej: FV-100"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Cuenta PUC Específica</label>
            <SearchableSelect
              value={filters.accountId}
              onChange={(val) => setFilters({ ...filters, accountId: val })}
              placeholder="-- Todas las cuentas --"
              searchPlaceholder="Código o nombre..."
              options={accounts.map((a) => ({ value: a.id, label: `${a.code} - ${a.name}` }))}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Cuenta Desde</label>
            <input
              type="text"
              value={filters.accountFrom}
              onChange={(e) => setFilters({ ...filters, accountFrom: e.target.value })}
              placeholder="Ej: 1105"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Cuenta Hasta</label>
            <input
              type="text"
              value={filters.accountTo}
              onChange={(e) => setFilters({ ...filters, accountTo: e.target.value })}
              placeholder="Ej: 1399"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tercero</label>
            <SearchableSelect
              value={filters.thirdPartyId}
              onChange={(val) => setFilters({ ...filters, thirdPartyId: val })}
              placeholder="-- Todos los terceros --"
              searchPlaceholder="NIT, cédula o nombre..."
              options={thirdParties.map((t) => ({ value: t.id, label: `${t.documentNumber} - ${t.fullName || t.businessName}` }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Centro de Costo</label>
            <SearchableSelect
              value={filters.costCenterId}
              onChange={(val) => setFilters({ ...filters, costCenterId: val })}
              placeholder="-- Todos los centros --"
              searchPlaceholder="Código o nombre..."
              options={costCenters.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }))}
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Concepto / Detalle / N° Comprobante</label>
            <input
              type="text"
              value={filters.searchText}
              onChange={(e) => setFilters({ ...filters, searchText: e.target.value })}
              placeholder="Buscar texto en concepto o detalle..."
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Monto Mínimo</label>
            <input
              type="number"
              value={filters.minAmount}
              onChange={(e) => setFilters({ ...filters, minAmount: e.target.value })}
              placeholder="0"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Monto Máximo</label>
            <input
              type="number"
              value={filters.maxAmount}
              onChange={(e) => setFilters({ ...filters, maxAmount: e.target.value })}
              placeholder="Sin límite"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
        </div>
      </div>

      {/* Totales */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Registros Encontrados</div>
          <div className="text-xl font-bold text-slate-900 mt-0.5">{totals.count}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Débitos</div>
          <div className="text-xl font-bold text-blue-700 font-mono mt-0.5">${formatMoney(totals.totalDebit)}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Total Créditos</div>
          <div className="text-xl font-bold text-emerald-700 font-mono mt-0.5">${formatMoney(totals.totalCredit)}</div>
        </div>
      </div>

      {/* Tabla de Resultados */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              {filters.viewMode === 'SUMMARY' ? (
                <tr>
                  <th className="px-3 py-3">Fecha</th>
                  <th className="px-3 py-3">Tipo</th>
                  <th className="px-3 py-3">Número</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3">Tercero</th>
                  <th className="px-3 py-3">Concepto</th>
                  <th className="px-3 py-3 text-right">Débito</th>
                  <th className="px-3 py-3 text-right">Crédito</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-3 py-3">Fecha</th>
                  <th className="px-3 py-3">Comprobante</th>
                  <th className="px-3 py-3">Cuenta PUC</th>
                  <th className="px-3 py-3">Tercero</th>
                  <th className="px-3 py-3">Centro Costo</th>
                  <th className="px-3 py-3">Ref.</th>
                  <th className="px-3 py-3">Detalle</th>
                  <th className="px-3 py-3 text-right">Débito</th>
                  <th className="px-3 py-3 text-right">Crédito</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">Ejecutando consulta...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    No se encontraron movimientos para los filtros seleccionados.
                  </td>
                </tr>
              ) : filters.viewMode === 'SUMMARY' ? (
                rows.map((r, i) => (
                  <tr key={r.id || i} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono">{formatDate(r.entryDate)}</td>
                    <td className="px-3 py-2 font-semibold">{r.documentTypeCode}</td>
                    <td className="px-3 py-2 font-mono">{r.entryNumber || '-'}</td>
                    <td className="px-3 py-2">{r.status}</td>
                    <td className="px-3 py-2">{r.thirdPartyName || '-'}</td>
                    <td className="px-3 py-2">{r.concept}</td>
                    <td className="px-3 py-2 text-right font-mono">${formatMoney(r.debit)}</td>
                    <td className="px-3 py-2 text-right font-mono">${formatMoney(r.credit)}</td>
                  </tr>
                ))
              ) : (
                rows.map((r, i) => (
                  <tr key={r.id || i} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono">{formatDate(r.entryDate)}</td>
                    <td className="px-3 py-2 font-mono">{r.documentTypeCode}-{r.entryNumber || r.journalEntryId}</td>
                    <td className="px-3 py-2">
                      <span className="font-mono font-semibold text-blue-700">{r.accountCode}</span>{' '}
                      <span className="text-slate-600">{r.accountName}</span>
                    </td>
                    <td className="px-3 py-2">{r.thirdPartyName || '-'}</td>
                    <td className="px-3 py-2">{r.costCenterCode ? `${r.costCenterCode} - ${r.costCenterName}` : '-'}</td>
                    <td className="px-3 py-2 font-mono">{r.documentReference || '-'}</td>
                    <td className="px-3 py-2">{r.description}</td>
                    <td className="px-3 py-2 text-right font-mono">${formatMoney(r.debit)}</td>
                    <td className="px-3 py-2 text-right font-mono">${formatMoney(r.credit)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Guardar Consulta Recurrente */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 print:hidden">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Guardar Consulta Recurrente</h3>
              <button onClick={() => setShowSaveModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRecurrentQuery} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la Consulta *</label>
                <input
                  type="text"
                  required
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Ej. Movimientos Bancos Mes Actual"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Descripción (opcional)</label>
                <input
                  type="text"
                  value={saveDesc}
                  onChange={(e) => setSaveDesc(e.target.value)}
                  placeholder="Uso mensual de auditoría o tesorería"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingQuery}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
                >
                  {savingQuery ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
