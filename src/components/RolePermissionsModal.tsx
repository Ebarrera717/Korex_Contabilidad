'use client';

import React, { useState, useEffect } from 'react';
import { Shield, X, Save, CheckSquare, Eye, AlertCircle } from 'lucide-react';

export interface RoleItem {
  id?: number;
  name: string;
  description?: string | null;
  permissions?: Record<string, any>;
  isActive?: boolean;
}

const SYSTEM_MODULES = [
  { key: 'dashboard', label: 'Tablero Ejecutivo' },
  { key: 'puc', label: 'Plan de Cuentas (PUC)' },
  { key: 'thirdParties', label: 'Terceros, Clientes y Proveedores' },
  { key: 'parameters', label: 'Maestros y Parámetros' },
  { key: 'journalEntries', label: 'Comprobantes y Asientos' },
  { key: 'treasury', label: 'Tesorería y Bancos' },
  { key: 'receivables', label: 'Cartera (CxC)' },
  { key: 'payables', label: 'Proveedores (CxP)' },
  { key: 'fixedAssets', label: 'Activos Fijos' },
  { key: 'reports', label: 'Estados Financieros y Libros' },
  { key: 'taxes', label: 'Impuestos y DIAN (Exógena)' },
  { key: 'interfaces', label: 'Interfaces e Importación' },
  { key: 'settings', label: 'Configuración, Usuarios y Roles' }
];

interface Props {
  isOpen: boolean;
  editingRole: RoleItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function RolePermissionsModal({ isOpen, editingRole, onClose, onSaved }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [allAccess, setAllAccess] = useState(false);
  const [perms, setPerms] = useState<Record<string, { view?: boolean; edit?: boolean; approve?: boolean }>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingRole) {
      setName(editingRole.name || '');
      setDescription(editingRole.description || '');
      setIsActive(editingRole.isActive !== false);
      const rawPerms = editingRole.permissions || {};
      setAllAccess(Boolean(rawPerms.all));
      const mapped: Record<string, { view?: boolean; edit?: boolean; approve?: boolean }> = {};
      for (const m of SYSTEM_MODULES) {
        mapped[m.key] = {
          view: Boolean(rawPerms.all || rawPerms[m.key]?.view),
          edit: Boolean(rawPerms.all || rawPerms[m.key]?.edit),
          approve: Boolean(rawPerms.all || rawPerms[m.key]?.approve)
        };
      }
      setPerms(mapped);
    } else {
      setName('');
      setDescription('');
      setIsActive(true);
      setAllAccess(false);
      const empty: Record<string, { view?: boolean; edit?: boolean; approve?: boolean }> = {};
      for (const m of SYSTEM_MODULES) {
        empty[m.key] = { view: true, edit: false, approve: false };
      }
      setPerms(empty);
    }
  }, [isOpen, editingRole]);

  const togglePerm = (moduleKey: string, action: 'view' | 'edit' | 'approve') => {
    setAllAccess(false);
    setPerms((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [action]: !prev[moduleKey]?.[action]
      }
    }));
  };

  const setAllModules = (mode: 'FULL' | 'READ_ONLY' | 'NONE') => {
    setAllAccess(mode === 'FULL');
    const next: Record<string, { view?: boolean; edit?: boolean; approve?: boolean }> = {};
    for (const m of SYSTEM_MODULES) {
      next[m.key] =
        mode === 'FULL'
          ? { view: true, edit: true, approve: true }
          : mode === 'READ_ONLY'
            ? { view: true, edit: false, approve: false }
            : { view: false, edit: false, approve: false };
    }
    setPerms(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('El nombre del rol es obligatorio.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const payloadPerms = allAccess ? { all: true, ...perms } : perms;
      const res = await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingRole?.id || null,
          name: name.trim(),
          description: description.trim(),
          permissions: payloadPerms,
          isActive
        })
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.message || 'No se pudo guardar el rol.');
        return;
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editingRole ? `Editar Rol: ${editingRole.name}` : 'Crear Nuevo Rol y Permisos'}
              </h3>
              <p className="text-xs text-slate-500">Define el alcance de acceso por módulo contable</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del Rol *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Jefe de Tesorería"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Descripción</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Breve descripción de responsabilidades"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Rol Activo
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAllModules('FULL')}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-[11px] font-semibold"
              >
                <CheckSquare className="w-3.5 h-3.5" /> Acceso Total
              </button>
              <button
                type="button"
                onClick={() => setAllModules('READ_ONLY')}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-200/70 text-slate-700 hover:bg-slate-200 rounded-lg text-[11px] font-semibold"
              >
                <Eye className="w-3.5 h-3.5" /> Solo Lectura
              </button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-2.5">Módulo del Sistema</th>
                  <th className="px-4 py-2.5 text-center">Ver / Consultar</th>
                  <th className="px-4 py-2.5 text-center">Crear / Editar</th>
                  <th className="px-4 py-2.5 text-center">Aprobar / Contabilizar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SYSTEM_MODULES.map((m) => (
                  <tr key={m.key} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium text-slate-800">{m.label}</td>
                    <td className="px-4 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(perms[m.key]?.view)}
                        onChange={() => togglePerm(m.key, 'view')}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                    </td>
                    <td className="px-4 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(perms[m.key]?.edit)}
                        onChange={() => togglePerm(m.key, 'edit')}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                    </td>
                    <td className="px-4 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(perms[m.key]?.approve)}
                        onChange={() => togglePerm(m.key, 'approve')}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar Rol y Permisos'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
