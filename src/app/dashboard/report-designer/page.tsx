'use client';

import React, { useState, useEffect } from 'react';
import {
  PieChart,
  Plus,
  Play,
  Edit2,
  Trash2,
  ArrowLeft,
  Save,
  CheckSquare,
  Square,
  Search,
  ArrowUp,
  ArrowDown,
  Filter,
  Printer,
  FileSpreadsheet,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal
} from 'lucide-react';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ColumnMeta {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean';
}

interface SourceMeta {
  key: string;
  label: string;
  description: string;
  columns: ColumnMeta[];
}

interface SelectedColumn {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean';
  totalize: boolean;
}

interface ReportFilter {
  id: string;
  columnKey: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean';
  operator: 'CONTAINS' | 'EQUALS' | 'GTE' | 'LTE';
  defaultValue: string;
}

export default function ReportDesignerPage() {
  const [view, setView] = useState<'list' | 'builder' | 'viewer'>('list');
  const [reports, setReports] = useState<any[]>([]);
  const [sources, setSources] = useState<SourceMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Builder State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [reportName, setReportName] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [baseTable, setBaseTable] = useState('JournalEntryLine');
  const [selectedColumns, setSelectedColumns] = useState<SelectedColumn[]>([]);
  const [reportFilters, setReportFilters] = useState<ReportFilter[]>([]);

  // Field Selector Modal
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');

  // Viewer State
  const [activeReport, setActiveReport] = useState<any>(null);
  const [runtimeFilterValues, setRuntimeFilterValues] = useState<Record<string, string>>({});
  const [viewerColumns, setViewerColumns] = useState<SelectedColumn[]>([]);
  const [viewerRows, setViewerRows] = useState<any[]>([]);
  const [running, setRunning] = useState(false);

  const notify = (type: 'ok' | 'err', msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      const [rMeta, rList] = await Promise.all([
        fetch('/api/custom-reports/metadata'),
        fetch('/api/custom-reports')
      ]);
      if (rMeta.ok) setSources((await rMeta.json()).data || []);
      if (rList.ok) setReports((await rList.json()).data || []);
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentSource = sources.find((s) => s.key === baseTable);

  const startNewReport = () => {
    setEditingId(null);
    setReportName('');
    setReportDesc('');
    setBaseTable('JournalEntryLine');
    const src = sources.find((s) => s.key === 'JournalEntryLine');
    if (src) {
      setSelectedColumns(
        src.columns.slice(0, 6).map((c) => ({
          key: c.key,
          label: c.label,
          type: c.type,
          totalize: c.type === 'number'
        }))
      );
    } else {
      setSelectedColumns([]);
    }
    setReportFilters([]);
    setView('builder');
  };

  const startEditReport = (rep: any) => {
    const cfg = rep.config || {};
    setEditingId(rep.id);
    setReportName(rep.name || '');
    setReportDesc(rep.description || '');
    setBaseTable(cfg.baseTable || 'JournalEntryLine');
    setSelectedColumns(cfg.selectedColumns || []);
    setReportFilters(cfg.filters || []);
    setView('builder');
  };

  const handleSourceChange = (newTable: string) => {
    setBaseTable(newTable);
    setSelectedColumns([]);
    setReportFilters([]);
  };

  const toggleColumn = (col: ColumnMeta) => {
    setSelectedColumns((prev) => {
      const exists = prev.some((c) => c.key === col.key);
      if (exists) return prev.filter((c) => c.key !== col.key);
      return [
        ...prev,
        {
          key: col.key,
          label: col.label,
          type: col.type,
          totalize: col.type === 'number'
        }
      ];
    });
  };

  const moveColumn = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= selectedColumns.length) return;
    const copy = [...selectedColumns];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setSelectedColumns(copy);
  };

  const addFilter = () => {
    if (!currentSource || currentSource.columns.length === 0) return;
    const first = currentSource.columns[0];
    setReportFilters((prev) => [
      ...prev,
      {
        id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        columnKey: first.key,
        label: first.label,
        type: first.type,
        operator: first.type === 'date' ? 'GTE' : 'CONTAINS',
        defaultValue: ''
      }
    ]);
  };

  const handleSaveReport = async () => {
    if (!reportName.trim()) {
      notify('err', 'Debe ingresar un nombre para el reporte.');
      return;
    }
    if (selectedColumns.length === 0) {
      notify('err', 'Debe seleccionar al menos una columna/campo.');
      return;
    }
    try {
      setSaving(true);
      const res = await fetch('/api/custom-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          name: reportName.trim(),
          description: reportDesc.trim(),
          baseTable,
          selectedColumns,
          filters: reportFilters
        })
      });
      const json = await res.json();
      if (!json.success) {
        notify('err', json.message || 'Error guardando reporte.');
        return;
      }
      await loadAll();
      notify('ok', 'Reporte guardado correctamente.');
      setView('list');
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReport = async (id: number) => {
    try {
      const res = await fetch(`/api/custom-reports?id=${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setReports((prev) => prev.filter((r) => r.id !== id));
        notify('ok', 'Reporte eliminado.');
      }
    } catch (e: any) {
      notify('err', e.message);
    }
  };

  const runReport = async (rep: any, customValues?: Record<string, string>) => {
    const cfg = rep.config || {};
    const vals: Record<string, string> = customValues || {};
    if (!customValues) {
      for (const f of cfg.filters || []) {
        vals[f.id || f.columnKey] = f.defaultValue || '';
      }
      setRuntimeFilterValues(vals);
    }

    try {
      setRunning(true);
      setActiveReport(rep);
      const res = await fetch(`/api/custom-reports/${rep.id || 'preview'}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          rep.id
            ? { runtimeFilterValues: vals }
            : {
                name: reportName || 'Vista Previa',
                baseTable,
                selectedColumns,
                filters: reportFilters,
                runtimeFilterValues: vals
              }
        )
      });
      const json = await res.json();
      if (!json.success) {
        notify('err', json.message || 'Error ejecutando reporte.');
        return;
      }
      setViewerColumns(json.columns || []);
      setViewerRows(json.data || []);
      setView('viewer');
    } catch (e: any) {
      notify('err', e.message);
    } finally {
      setRunning(false);
    }
  };

  const formatCell = (val: any, type: string) => {
    if (val === null || val === undefined || val === '') return '-';
    if (type === 'number') {
      return Number(val).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    if (type === 'date') {
      return String(val).substring(0, 10);
    }
    if (type === 'boolean') {
      return val === true || val === 1 ? 'Sí' : 'No';
    }
    return String(val);
  };

  const handleExportExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Reporte');
    ws.addRow([activeReport?.name || 'REPORTE PERSONALIZADO']);
    ws.addRow([`Generado: ${new Date().toISOString().slice(0, 10)} | Registros: ${viewerRows.length}`]);
    ws.addRow([]);
    ws.addRow(viewerColumns.map((c) => c.label));

    viewerRows.forEach((row) => {
      ws.addRow(
        viewerColumns.map((c) => {
          const v = row[c.key];
          if (c.type === 'number') return Number(v || 0);
          if (c.type === 'date' && v) return String(v).substring(0, 10);
          if (c.type === 'boolean') return v ? 'Sí' : 'No';
          return v ?? '';
        })
      );
    });

    if (viewerColumns.some((c) => c.totalize)) {
      ws.addRow(
        viewerColumns.map((c, idx) => {
          if (idx === 0) return 'TOTALES';
          if (c.totalize && c.type === 'number') {
            return viewerRows.reduce((s, r) => s + Number(r[c.key] || 0), 0);
          }
          return '';
        })
      );
    }

    ws.columns.forEach((col) => {
      col.width = 20;
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeReport?.name || 'Reporte').replace(/\s+/g, '_')}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
    doc.setFontSize(13);
    doc.text(activeReport?.name || 'REPORTE PERSONALIZADO', 40, 36);
    doc.setFontSize(9);
    doc.text(`Registros: ${viewerRows.length} | Fecha: ${new Date().toISOString().slice(0, 10)}`, 40, 52);

    autoTable(doc, {
      startY: 66,
      styles: { fontSize: 7.5 },
      head: [viewerColumns.map((c) => c.label)],
      body: viewerRows.map((row) => viewerColumns.map((c) => formatCell(row[c.key], c.type)))
    });

    doc.save(`${(activeReport?.name || 'Reporte').replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      {/* Header Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm print:hidden">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Centro y Diseñador de Reportes</h1>
            <p className="text-xs text-slate-500">
              Crea, personaliza columnas/campos, filtra y exporta tus informes contables a tu medida
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {view !== 'list' && (
            <button
              type="button"
              onClick={() => setView('list')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al Centro
            </button>
          )}
          {view === 'list' && (
            <button
              type="button"
              onClick={startNewReport}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20"
            >
              <Plus className="w-4 h-4" />
              Diseñar Nuevo Reporte
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl text-xs font-medium border print:hidden ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* VISTA 1: LISTADO DE REPORTES */}
      {view === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-slate-400 text-sm">Cargando reportes diseñados...</div>
          ) : reports.length === 0 ? (
            <div className="col-span-full bg-white p-12 rounded-2xl border-2 border-dashed border-slate-200 text-center space-y-3">
              <PieChart className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">Aún no has diseñado reportes personalizados</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Haz clic en &quot;Diseñar Nuevo Reporte&quot; para escoger la fuente de datos, seleccionar tus columnas, definir filtros y guardar tu informe.
              </p>
              <button
                type="button"
                onClick={startNewReport}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl"
              >
                <Plus className="w-4 h-4" /> Diseñar Primer Reporte
              </button>
            </div>
          ) : (
            reports.map((rep) => {
              const cfg = rep.config || {};
              const srcLabel = sources.find((s) => s.key === cfg.baseTable)?.label || cfg.baseTable;
              return (
                <div
                  key={rep.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => runReport(rep)}
                        className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                        title="Generar Reporte"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditReport(rep)}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                        title="Editar Diseño"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReport(rep.id)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                        title="Eliminar Reporte"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">{rep.name}</h3>
                    {rep.description && <p className="text-xs text-slate-500 mt-0.5">{rep.description}</p>}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-500 font-semibold uppercase tracking-wide truncate">
                      FUENTE: {srcLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => runReport(rep)}
                      className="text-blue-600 font-bold hover:underline shrink-0"
                    >
                      Generar ▷
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VISTA 2: DISEÑADOR (BUILDER) */}
      {view === 'builder' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del Reporte *</label>
              <input
                type="text"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="Ej. Auxiliar por Centro de Costo"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fuente de Datos *</label>
              <select
                value={baseTable}
                onChange={(e) => handleSourceChange(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
              >
                {sources.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Descripción (opcional)</label>
              <input
                type="text"
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Para qué se utiliza este informe"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          {/* Selección de Columnas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Columnas / Campos Seleccionados ({selectedColumns.length})</h3>
                <p className="text-xs text-slate-500">Elige los campos exactos que aparecerán en el informe y su orden</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFieldSearch('');
                  setFieldModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
              >
                <CheckSquare className="w-4 h-4" />
                Seleccionar Campos / Columnas
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-2.5">Orden</th>
                    <th className="px-4 py-2.5">Campo Origen</th>
                    <th className="px-4 py-2.5">Etiqueta en Reporte</th>
                    <th className="px-4 py-2.5 text-center">Totalizar</th>
                    <th className="px-4 py-2.5 text-right">Quitar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedColumns.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Haz clic en &quot;Seleccionar Campos / Columnas&quot; para agregar columnas al reporte.
                      </td>
                    </tr>
                  ) : (
                    selectedColumns.map((col, idx) => (
                      <tr key={col.key} className="hover:bg-slate-50">
                        <td className="px-4 py-2 flex items-center gap-1">
                          <button type="button" onClick={() => moveColumn(idx, -1)} className="p-1 hover:bg-slate-200 rounded">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => moveColumn(idx, 1)} className="p-1 hover:bg-slate-200 rounded">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </td>
                        <td className="px-4 py-2 font-mono text-slate-600">{col.key}</td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={col.label}
                            onChange={(e) => {
                              const next = [...selectedColumns];
                              next[idx] = { ...next[idx], label: e.target.value };
                              setSelectedColumns(next);
                            }}
                            className="w-full px-2.5 py-1 border border-slate-200 rounded-lg text-xs"
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          {col.type === 'number' ? (
                            <input
                              type="checkbox"
                              checked={col.totalize}
                              onChange={(e) => {
                                const next = [...selectedColumns];
                                next[idx] = { ...next[idx], totalize: e.target.checked };
                                setSelectedColumns(next);
                              }}
                              className="rounded border-slate-300 text-indigo-600"
                            />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedColumns((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Filtros del Reporte */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Filtros Dinámicos ({reportFilters.length})</h3>
                <p className="text-xs text-slate-500">Agrega filtros configurables al momento de generar el reporte</p>
              </div>
              <button
                type="button"
                onClick={addFilter}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
              >
                <Filter className="w-3.5 h-3.5" />
                + Agregar Filtro
              </button>
            </div>

            {reportFilters.length > 0 && (
              <div className="space-y-2">
                {reportFilters.map((f, idx) => (
                  <div key={f.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="md:col-span-4">
                      <select
                        value={f.columnKey}
                        onChange={(e) => {
                          const meta = currentSource?.columns.find((c) => c.key === e.target.value);
                          const next = [...reportFilters];
                          next[idx] = {
                            ...next[idx],
                            columnKey: e.target.value,
                            label: meta?.label || e.target.value,
                            type: meta?.type || 'text'
                          };
                          setReportFilters(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {(currentSource?.columns || []).map((c) => (
                          <option key={c.key} value={c.key}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-3">
                      <select
                        value={f.operator}
                        onChange={(e: any) => {
                          const next = [...reportFilters];
                          next[idx] = { ...next[idx], operator: e.target.value };
                          setReportFilters(next);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="CONTAINS">Contiene</option>
                        <option value="EQUALS">Igual a (=)</option>
                        <option value="GTE">Desde / Mayor o igual (&gt;=)</option>
                        <option value="LTE">Hasta / Menor o igual (&lt;=)</option>
                      </select>
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'}
                        value={f.defaultValue}
                        onChange={(e) => {
                          const next = [...reportFilters];
                          next[idx] = { ...next[idx], defaultValue: e.target.value };
                          setReportFilters(next);
                        }}
                        placeholder="Valor por defecto (o dejar vacío)"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="md:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => setReportFilters((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-500 hover:bg-rose-100 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => runReport({ id: null, name: reportName || 'Vista Previa', config: { baseTable, selectedColumns, filters: reportFilters } })}
              disabled={running || selectedColumns.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              Previsualizar Reporte
            </button>
            <button
              type="button"
              onClick={handleSaveReport}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar Reporte'}
            </button>
          </div>
        </div>
      )}

      {/* VISTA 3: VISOR (VIEWER) */}
      {view === 'viewer' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 print:border-0 print:shadow-none">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{activeReport?.name || 'Reporte Personalizado'}</h2>
                <p className="text-xs text-slate-500">{viewerRows.length} registros generados</p>
              </div>
              <div className="flex flex-wrap gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  <Printer className="w-4 h-4" /> Imprimir
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={viewerRows.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Excel
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={viewerRows.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" /> PDF
                </button>
              </div>
            </div>

            {/* Filtros en tiempo de ejecución */}
            {(activeReport?.config?.filters || []).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 print:hidden">
                {(activeReport.config.filters as ReportFilter[]).map((f) => (
                  <div key={f.id}>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {f.label} ({f.operator})
                    </label>
                    <input
                      type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'}
                      value={runtimeFilterValues[f.id || f.columnKey] || ''}
                      onChange={(e) =>
                        setRuntimeFilterValues((prev) => ({
                          ...prev,
                          [f.id || f.columnKey]: e.target.value
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                ))}
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => runReport(activeReport, runtimeFilterValues)}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <Play className="w-3.5 h-3.5" /> Aplicar Filtros
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <tr>
                    {viewerColumns.map((c) => (
                      <th key={c.key} className={`px-3 py-3 ${c.type === 'number' ? 'text-right' : ''}`}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewerRows.length === 0 ? (
                    <tr>
                      <td colSpan={Math.max(1, viewerColumns.length)} className="py-10 text-center text-slate-400">
                        Sin resultados para este reporte.
                      </td>
                    </tr>
                  ) : (
                    viewerRows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50">
                        {viewerColumns.map((c) => (
                          <td
                            key={c.key}
                            className={`px-3 py-2 ${c.type === 'number' ? 'text-right font-mono' : ''} ${c.type === 'date' ? 'font-mono' : ''}`}
                          >
                            {formatCell(row[c.key], c.type)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
                {viewerRows.length > 0 && viewerColumns.some((c) => c.totalize && c.type === 'number') && (
                  <tfoot className="bg-slate-100 border-t-2 border-slate-200 font-bold text-slate-900">
                    <tr>
                      {viewerColumns.map((c, idx) => (
                        <td key={c.key} className={`px-3 py-2.5 ${c.type === 'number' ? 'text-right font-mono' : ''}`}>
                          {idx === 0 && !c.totalize
                            ? 'TOTALES'
                            : c.totalize && c.type === 'number'
                              ? formatCell(
                                  viewerRows.reduce((s, r) => s + Number(r[c.key] || 0), 0),
                                  'number'
                                )
                              : ''}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SELECTOR DE CAMPOS / COLUMNAS */}
      {fieldModalOpen && currentSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">Seleccionar Campos de {currentSource.label}</h3>
                <p className="text-xs text-slate-500">Marca las columnas que deseas incluir en tu reporte</p>
              </div>
              <button onClick={() => setFieldModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={fieldSearch}
                  onChange={(e) => setFieldSearch(e.target.value)}
                  placeholder="Buscar campo..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedColumns(
                      currentSource.columns.map((c) => ({
                        key: c.key,
                        label: c.label,
                        type: c.type,
                        totalize: c.type === 'number'
                      }))
                    )
                  }
                  className="px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg"
                >
                  Marcar Todos
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedColumns([])}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-lg"
                >
                  Limpiar
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentSource.columns
                .filter(
                  (c) =>
                    !fieldSearch.trim() ||
                    c.label.toLowerCase().includes(fieldSearch.toLowerCase()) ||
                    c.key.toLowerCase().includes(fieldSearch.toLowerCase())
                )
                .map((col) => {
                  const checked = selectedColumns.some((sc) => sc.key === col.key);
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => toggleColumn(col)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-all ${
                        checked ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {checked ? <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" /> : <Square className="w-4 h-4 text-slate-400 shrink-0" />}
                      <div className="truncate">
                        <div className="truncate">{col.label}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{col.key} ({col.type})</div>
                      </div>
                    </button>
                  );
                })}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setFieldModalOpen(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
              >
                Listo ({selectedColumns.length} seleccionados)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
