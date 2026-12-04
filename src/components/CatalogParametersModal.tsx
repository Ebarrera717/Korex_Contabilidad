'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Edit2, Save, Settings2, CheckCircle2, AlertCircle } from 'lucide-react';

export interface CatalogParameter {
  id?: number;
  category: string;
  code: string;
  name: string;
  dianCode?: string | null;
  description?: string | null;
  sortOrder?: number;
  isSystem?: boolean;
  isActive: boolean;
}

const PARAMETER_CATEGORIES = [
  { key: 'IDENTITY_DOCUMENT_TYPE', label: 'Tipos de Documento de Identidad' },
  { key: 'TAX_REGIME', label: 'Regímenes Tributarios' },
  { key: 'FISCAL_RESPONSIBILITY', label: 'Responsabilidades Fiscales DIAN' },
  { key: 'CIIU_ACTIVITY', label: 'Actividades Económicas (CIIU)' },
  { key: 'PAYMENT_TERM', label: 'Condiciones de Pago' }
];

interface Props {
  isOpen: boolean;
  initialCategory?: string;
  onClose: () => void;
  onUpdated?: () => void;
}

export default function CatalogParametersModal({
  isOpen,
  initialCategory = 'IDENTITY_DOCUMENT_TYPE',
  onClose,
  onUpdated
}: Props) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [items, setItems] = useState<CatalogParameter[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    dianCode: '',
    description: '',
    sortOrder: 0,
    isActive: true
  });

  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(initialCategory);
      resetForm();
    }
  }, [isOpen, initialCategory]);

  useEffect(() => {
    if (isOpen) {
      loadParameters(selectedCategory);
    }
  }, [isOpen, selectedCategory]);

  const loadParameters = async (cat: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/catalog-parameters?category=${encodeURIComponent(cat)}`);
      const json = await res.json();
      if (json.success) {
        setItems(json.data || []);
      } else {
        setError(json.message || 'Error al cargar parámetros');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      code: '',
      name: '',
      dianCode: '',
      description: '',
      sortOrder: 0,
      isActive: true
    });
  };

  const handleEdit = (item: CatalogParameter) => {
    setEditingId(item.id || null);
    setForm({
      code: item.code,
      name: item.name,
      dianCode: item.dianCode || '',
      description: item.description || '',
      sortOrder: item.sortOrder || 0,
      isActive: item.isActive !== false
    });
    setError(null);
    setSuccessMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      setError('El código y el nombre son obligatorios.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccessMsg(null);
      const res = await fetch('/api/catalog-parameters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          category: selectedCategory,
          code: form.code.trim(),
          name: form.name.trim(),
          dianCode: form.dianCode.trim() || null,
          description: form.description.trim() || null,
          sortOrder: Number(form.sortOrder) || 0,
          isActive: form.isActive
        })
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.message || 'No se pudo guardar el parámetro');
        return;
      }

      setSuccessMsg(editingId ? 'Parámetro actualizado correctamente.' : 'Parámetro creado correctamente.');
      resetForm();
      await loadParameters(selectedCategory);
      if (onUpdated) onUpdated();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Parámetros Contables y Fiscales (DIAN / NIIF)</h2>
              <p className="text-xs text-slate-500">Crea o modifica los catálogos maestros usados en todo el sistema</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Selector de categoría */}
          <div className="flex flex-wrap gap-2">
            {PARAMETER_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.key);
                  resetForm();
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedCategory === cat.key
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Formulario Crear / Modificar */}
          <form onSubmit={handleSave} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                {editingId ? 'Modificar Parámetro Existente' : 'Crear Nuevo Parámetro'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Cancelar edición (crear nuevo)
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código Interno *</label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="Ej: NIT, 48, O-13"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Código Oficial DIAN</label>
                <input
                  type="text"
                  value={form.dianCode}
                  onChange={(e) => setForm({ ...form, dianCode: e.target.value })}
                  placeholder="Ej: 31, 13, O-47"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre / Descripción Corta *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Nombre visible en listas y reportes"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Descripción / Notas Normativas</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detalle opcional"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Orden</label>
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Activo
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50"
                >
                  {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Agregar'}
                </button>
              </div>
            </div>
          </form>

          {/* Tabla de parámetros */}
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
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">Cargando parámetros...</td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">No hay parámetros registrados en esta categoría.</td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={`${item.category}-${item.code}`} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800">{item.code}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-indigo-600">{item.dianCode || '-'}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-800">{item.name}</div>
                        {item.description && <div className="text-xs text-slate-400">{item.description}</div>}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {item.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
