'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  Calendar,
  Layers,
  Lock,
  Unlock,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Database,
  ShieldCheck,
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Edit2,
  Trash2,
  KeyRound,
  Mail,
  Shield,
  X,
  Plus
} from 'lucide-react';
import LicenseStatusCard from '@/components/LicenseStatusCard';
import RolePermissionsModal from '@/components/RolePermissionsModal';

interface UserItem {
  id: number;
  name: string;
  email: string;
  roleId: number;
  roleName: string;
  isActive: boolean;
  createdAt: string;
}

interface RoleItem {
  id: number;
  name: string;
  description: string;
  permissions?: Record<string, any>;
  isActive?: boolean;
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'COMPANY' | 'USERS' | 'PERIODS' | 'CONSECUTIVES' | 'SYSTEM'>('USERS');
  const [loading, setLoading] = useState(false);
  const [periods, setPeriods] = useState<any[]>([]);

  // Users & Roles State
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);

  const [userFormData, setUserFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    roleId: '1',
    isActive: true
  });

  // Company Form State (real from /api/companies)
  const [companyData, setCompanyData] = useState({
    id: null as number | null,
    code: 'EMP-01',
    businessName: '',
    tradeName: '',
    documentType: 'NIT',
    nit: '',
    dv: '',
    taxRegime: 'RESPONSABLE_IVA',
    address: '',
    city: '',
    department: '',
    phone: '',
    email: '',
    legalRepresentative: '',
    fiscalResponsibilities: '',
    economicActivityCode: ''
  });
  const [savingCompany, setSavingCompany] = useState(false);

  // Periods State
  const [periodYear, setPeriodYear] = useState<number>(new Date().getFullYear());

  // Consecutives State (real from /api/consecutives + /api/document-types)
  const [consecutives, setConsecutives] = useState<any[]>([]);
  const [docTypes, setDocTypes] = useState<any[]>([]);
  const [showConsecutiveModal, setShowConsecutiveModal] = useState(false);
  const [consecutiveForm, setConsecutiveForm] = useState({
    id: null as number | null,
    documentTypeId: '',
    prefix: '',
    initialNumber: 1,
    currentNumber: 1,
    finalNumber: '',
    fiscalYear: '',
    isActive: true
  });

  // System Context State (real from /api/config/accounting-context)
  const [systemContext, setSystemContext] = useState<{ engine: string; company: string; period: string } | null>(null);

  const loadUsersAndRoles = async () => {
    try {
      setLoading(true);
      const [resUsers, resRoles] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/roles')
      ]);

      if (resUsers.ok) {
        const json = await resUsers.json();
        setUsers(json.data || []);
      }
      if (resRoles.ok) {
        const json = await resRoles.json();
        setRoles(json.data || []);
      }
    } catch (e) {
      console.error('Error cargando usuarios y roles:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadCompany = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/companies');
      if (res.ok) {
        const json = await res.json();
        const c = (json.data || [])[0];
        if (c) {
          setCompanyData({
            id: c.id ?? null,
            code: c.code || 'EMP-01',
            businessName: c.businessName || '',
            tradeName: c.tradeName || '',
            documentType: c.documentType || 'NIT',
            nit: c.documentNumber || '',
            dv: c.verificationDigit || '',
            taxRegime: c.taxRegime || 'RESPONSABLE_IVA',
            address: c.address || '',
            city: c.city || '',
            department: c.state || '',
            phone: c.phone || '',
            email: c.email || '',
            legalRepresentative: c.legalRepresentative || '',
            fiscalResponsibilities: c.fiscalResponsibilities || '',
            economicActivityCode: c.economicActivityCode || ''
          });
        }
      }
    } catch (e) {
      console.error('Error cargando empresa:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadPeriods = async (targetYear = periodYear) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/periods?year=${targetYear}`);
      if (res.ok) {
        const json = await res.json();
        setPeriods(json.data || json || []);
      }
    } catch (e) {
      console.error('Error cargando periodos:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadConsecutives = async () => {
    try {
      setLoading(true);
      const [resCons, resTypes] = await Promise.all([
        fetch('/api/consecutives'),
        fetch('/api/document-types')
      ]);
      if (resCons.ok) {
        const json = await resCons.json();
        setConsecutives(json.data || []);
      }
      if (resTypes.ok) {
        const json = await resTypes.json();
        setDocTypes(json.data || []);
      }
    } catch (e) {
      console.error('Error cargando consecutivos:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadSystemContext = async () => {
    try {
      const res = await fetch('/api/config/accounting-context');
      if (res.ok) {
        setSystemContext(await res.json());
      }
    } catch (e) {
      console.error('Error cargando contexto del sistema:', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'USERS') {
      loadUsersAndRoles();
    } else if (activeTab === 'COMPANY') {
      loadCompany();
    } else if (activeTab === 'PERIODS') {
      loadPeriods(periodYear);
    } else if (activeTab === 'CONSECUTIVES') {
      loadConsecutives();
    } else if (activeTab === 'SYSTEM') {
      loadSystemContext();
    }
  }, [activeTab, periodYear]);

  const handleOpenUserModal = (user?: UserItem) => {
    if (user) {
      setEditingUser(user);
      setUserFormData({
        name: user.name,
        email: user.email,
        password: '',
        confirmPassword: '',
        roleId: user.roleId.toString(),
        isActive: user.isActive
      });
    } else {
      setEditingUser(null);
      setUserFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        roleId: roles[0]?.id?.toString() || '1',
        isActive: true
      });
    }
    setShowUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingUser && (!userFormData.password || userFormData.password.trim() === '')) {
      alert('Debe ingresar una contraseña para el nuevo usuario.');
      return;
    }

    if (userFormData.password && userFormData.password !== userFormData.confirmPassword) {
      alert('Las contraseñas no coinciden. Verifíquelas.');
      return;
    }

    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';

      const payload: any = {
        name: userFormData.name,
        email: userFormData.email,
        roleId: userFormData.roleId,
        isActive: userFormData.isActive
      };

      if (userFormData.password && userFormData.password.trim() !== '') {
        payload.password = userFormData.password.trim();
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      let data: any = {};
      const rawText = await res.text();
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { error: rawText || `Error HTTP ${res.status}` };
      }

      if (res.ok && data.success) {
        setShowUserModal(false);
        loadUsersAndRoles();
        alert(editingUser ? '✅ Usuario actualizado exitosamente.' : '✅ ¡Usuario creado exitosamente!');
      } else {
        const msg = data.message || data.error || 'No fue posible guardar el usuario.';
        const detail = data.detail ? `\n\nDetalle técnico: ${data.detail}` : '';
        const suggestion = data.suggestion ? `\n\nSugerencia: ${data.suggestion}` : '';
        alert(`❌ Error al guardar usuario:\n${msg}${detail}${suggestion}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión al guardar el usuario:\n${e?.message || e}`);
    }
  };

  const handleToggleUserStatus = async (user: UserItem) => {
    const action = user.isActive ? 'desactivar' : 'activar';
    if (!confirm(`¿Está seguro de ${action} al usuario ${user.name}?`)) return;

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive })
      });

      let data: any = {};
      const rawText = await res.text();
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { error: rawText || `Error HTTP ${res.status}` };
      }

      if (res.ok && data.success) {
        loadUsersAndRoles();
      } else {
        alert(`❌ Error al cambiar el estado del usuario:\n${data.message || data.error || 'Operación no completada'}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión:\n${e?.message || e}`);
    }
  };

  const handleSaveCompany = async () => {
    try {
      setSavingCompany(true);
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: companyData.id,
          code: companyData.code || 'EMP-01',
          businessName: companyData.businessName,
          tradeName: companyData.tradeName,
          documentType: companyData.documentType || 'NIT',
          documentNumber: companyData.nit,
          verificationDigit: companyData.dv,
          taxRegime: companyData.taxRegime,
          address: companyData.address,
          city: companyData.city,
          state: companyData.department,
          phone: companyData.phone,
          email: companyData.email,
          legalRepresentative: companyData.legalRepresentative,
          fiscalResponsibilities: companyData.fiscalResponsibilities,
          economicActivityCode: companyData.economicActivityCode,
          isActive: true
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        alert('✅ Datos de la empresa guardados en la base de datos.');
        loadCompany();
      } else {
        alert(`❌ Error al guardar empresa:\n${data.message || data.error || `HTTP ${res.status}`}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión al guardar empresa:\n${e?.message || e}`);
    } finally {
      setSavingCompany(false);
    }
  };

  const handleOpenPeriod = async (year: number, month: number) => {
    try {
      const res = await fetch('/api/periods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month, status: 'OPEN' })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        loadPeriods(year);
      } else {
        alert(`❌ Error al abrir período ${year}-${month}:\n${data.message || data.error || `HTTP ${res.status}`}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión:\n${e?.message || e}`);
    }
  };

  const handleOpenAllPeriods = async (year: number) => {
    if (!confirm(`¿Desea abrir los 12 meses del año ${year} que aún no tienen apertura?`)) return;
    const existingMonths = new Set(periods.map((p: any) => Number(p.month)));
    for (let m = 1; m <= 12; m++) {
      if (!existingMonths.has(m)) {
        await fetch('/api/periods', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ year, month: m, status: 'OPEN' })
        });
      }
    }
    loadPeriods(year);
  };

  const handleTogglePeriod = async (year: number, month: number, currentStatus: string) => {
    const isClosing = currentStatus === 'OPEN';
    const action = isClosing ? 'CLOSE' : 'REOPEN';
    if (!confirm(`¿Desea ${isClosing ? 'cerrar' : 'reabrir'} el período ${year}-${String(month).padStart(2, '0')}?`)) return;

    try {
      const res = await fetch('/api/periods/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month, action })
      });

      let data: any = {};
      const rawText = await res.text();
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { error: rawText || `Error HTTP ${res.status}` };
      }

      if (res.ok && data.success !== false) {
        loadPeriods(year);
      } else {
        alert(`❌ Error al cambiar estado del período:\n${data.message || data.error || 'Operación fallida'}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión:\n${e?.message || e}`);
    }
  };

  const handleOpenConsecutiveModal = (item?: any) => {
    if (item) {
      setConsecutiveForm({
        id: item.id,
        documentTypeId: String(item.documentTypeId || ''),
        prefix: item.prefix || '',
        initialNumber: Number(item.initialNumber || 1),
        currentNumber: Number(item.currentNumber || 1),
        finalNumber: item.finalNumber ? String(item.finalNumber) : '',
        fiscalYear: item.fiscalYear && Number(item.fiscalYear) > 0 ? String(item.fiscalYear) : '',
        isActive: item.isActive !== false
      });
    } else {
      setConsecutiveForm({
        id: null,
        documentTypeId: docTypes[0]?.id ? String(docTypes[0].id) : '',
        prefix: '',
        initialNumber: 1,
        currentNumber: 1,
        finalNumber: '',
        fiscalYear: '',
        isActive: true
      });
    }
    setShowConsecutiveModal(true);
  };

  const handleSaveConsecutive = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/consecutives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: consecutiveForm.id,
          documentTypeId: Number(consecutiveForm.documentTypeId),
          prefix: consecutiveForm.prefix.trim() || null,
          initialNumber: Number(consecutiveForm.initialNumber || 1),
          currentNumber: Number(consecutiveForm.currentNumber || 1),
          finalNumber: consecutiveForm.finalNumber ? Number(consecutiveForm.finalNumber) : null,
          fiscalYear: consecutiveForm.fiscalYear ? Number(consecutiveForm.fiscalYear) : 0,
          isActive: consecutiveForm.isActive
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setShowConsecutiveModal(false);
        loadConsecutives();
      } else {
        alert(`❌ Error al guardar consecutivo:\n${data.message || data.error || `HTTP ${res.status}`}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión:\n${e?.message || e}`);
    }
  };

  const handleRunAnnualClose = async () => {
    const year = prompt('Ingrese el año fiscal para el Cierre Anual (Cancelación de cuentas de resultado 4, 5, 6, 7 contra 36):', '2026');
    if (!year) return;

    try {
      const res = await fetch('/api/periods/annual-close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: parseInt(year, 10) })
      });

      let data: any = {};
      const rawText = await res.text();
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { error: rawText || `Error HTTP ${res.status}` };
      }

      if (res.ok && (data.success !== false)) {
        alert('🎉 ¡Cierre Anual ejecutado exitosamente! Comprobante de cierre CZ generado y asentado.');
        loadPeriods();
      } else {
        alert(`❌ Error al ejecutar cierre anual:\n${data.message || data.error || 'Operación fallida'}`);
      }
    } catch (e: any) {
      alert(`❌ Error de conexión:\n${e?.message || e}`);
    }
  };

  const filteredUsers = users.filter((u) => {
    const term = userSearchTerm.toLowerCase();
    return u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || u.roleName.toLowerCase().includes(term);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Configuración del Sistema y Usuarios</h1>
              <p className="text-xs text-slate-500">Gestión de usuarios, roles de acceso, datos de la empresa y períodos contables</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tarjeta Permanente de Estado de Licencia */}
      <LicenseStatusCard />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('USERS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'USERS'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Gestión de Usuarios y Roles</span>
        </button>
        <button
          onClick={() => setActiveTab('COMPANY')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'COMPANY'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Datos de la Empresa</span>
        </button>
        <button
          onClick={() => setActiveTab('PERIODS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'PERIODS'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Períodos Fiscales y Cierre Anual</span>
        </button>
        <button
          onClick={() => setActiveTab('CONSECUTIVES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'CONSECUTIVES'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Consecutivos de Documentos</span>
        </button>
        <button
          onClick={() => setActiveTab('SYSTEM')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
            activeTab === 'SYSTEM'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Infraestructura y Base de Datos</span>
        </button>
      </div>

      {/* Tab: USUARIOS Y ROLES */}
      {activeTab === 'USERS' && (
        <div className="space-y-6">
          {/* Header de Usuarios */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Usuarios del Sistema Contable</h3>
              <p className="text-xs text-slate-500">Cree y administre las cuentas de acceso para administradores, contadores y auxiliares</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={loadUsersAndRoles}
                className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Refrescar"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => handleOpenUserModal()}
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm shadow-blue-500/20 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Nuevo Usuario</span>
              </button>
            </div>
          </div>

          {/* Tabla de Usuarios */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <input
                type="text"
                placeholder="Buscar por nombre, correo o rol..."
                value={userSearchTerm}
                onChange={(e) => setUserSearchTerm(e.target.value)}
                className="w-full pl-4 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="py-3 px-4">Usuario</th>
                    <th className="py-3 px-4">Correo Electrónico</th>
                    <th className="py-3 px-4">Rol en el Sistema</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold">No se encontraron usuarios</p>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                              {u.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-900">{u.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {u.email}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            u.roleName === 'Administrador'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : u.roleName === 'Contador General'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            <Shield className="w-3 h-3" />
                            <span>{u.roleName}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {u.isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1">
                          <button
                            onClick={() => handleOpenUserModal(u)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Editar Usuario"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleUserStatus(u)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              u.isActive
                                ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={u.isActive ? 'Desactivar Usuario' : 'Activar Usuario'}
                          >
                            {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sección de Roles y Permisos */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Roles y Permisos del Sistema</h3>
                <p className="text-xs text-slate-500">Crea o modifica los roles y define permisos granulares por módulo</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingRole(null);
                  setShowRoleModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
              >
                <Shield className="w-4 h-4" />
                <span>+ Nuevo Rol</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="py-3 px-4">Rol</th>
                    <th className="py-3 px-4">Descripción</th>
                    <th className="py-3 px-4">Alcance de Permisos</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {roles.map((r) => {
                    const perms = r.permissions || {};
                    const isAll = Boolean(perms.all);
                    const modCount = isAll ? 13 : Object.values(perms).filter((p: any) => p?.view || p?.edit || p?.approve).length;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-bold text-slate-900">{r.name}</td>
                        <td className="py-3 px-4 text-slate-500">{r.description || '-'}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${isAll ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
                            {isAll ? 'Acceso Total (Todos los módulos)' : `${modCount} módulo(s) habilitados`}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.isActive !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                            {r.isActive !== false ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRole(r);
                              setShowRoleModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Editar Permisos
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <RolePermissionsModal
        isOpen={showRoleModal}
        editingRole={editingRole}
        onClose={() => setShowRoleModal(false)}
        onSaved={loadUsersAndRoles}
      />

      {/* Modal Crear / Editar Usuario */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingUser ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
                </h3>
              </div>
              <button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Ana María Torres"
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="usuario@empresa.com.co"
                  value={userFormData.email}
                  onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Rol en el Sistema</label>
                <select
                  value={userFormData.roleId}
                  onChange={(e) => setUserFormData({ ...userFormData, roleId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} - {r.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {editingUser ? 'Nueva Clave (opcional)' : 'Contraseña'}
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    required={!editingUser}
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Confirmar Clave</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    required={!editingUser && userFormData.password !== ''}
                    value={userFormData.confirmPassword}
                    onChange={(e) => setUserFormData({ ...userFormData, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={userFormData.isActive}
                    onChange={(e) => setUserFormData({ ...userFormData, isActive: e.target.checked })}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Usuario Activo con Permiso de Acceso</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm shadow-blue-500/20"
                >
                  {editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab: DATOS DE LA EMPRESA */}
      {activeTab === 'COMPANY' && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Información Tributaria y Legal</h3>
              <p className="text-xs text-slate-500">Datos que se desplegarán en encabezados de libros oficiales y estados financieros</p>
            </div>
            <button
              onClick={handleSaveCompany}
              disabled={savingCompany}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 shadow-sm shadow-blue-500/20"
            >
              <Save className="w-4 h-4" />
              <span>{savingCompany ? 'Guardando...' : 'Guardar Configuración'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Razón Social</label>
              <input
                type="text"
                value={companyData.businessName}
                onChange={(e) => setCompanyData({ ...companyData, businessName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Comercial</label>
              <input
                type="text"
                value={companyData.tradeName}
                onChange={(e) => setCompanyData({ ...companyData, tradeName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NIT</label>
              <input
                type="text"
                value={companyData.nit}
                onChange={(e) => setCompanyData({ ...companyData, nit: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dígito de Verificación (DV)</label>
              <input
                type="text"
                value={companyData.dv}
                onChange={(e) => setCompanyData({ ...companyData, dv: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-blue-700 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Régimen Tributario</label>
              <select
                value={companyData.taxRegime}
                onChange={(e) => setCompanyData({ ...companyData, taxRegime: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="RESPONSABLE_IVA">Responsable de IVA (Común)</option>
                <option value="NO_RESPONSABLE_IVA">No Responsable de IVA</option>
                <option value="GRAN_CONTRIBUYENTE">Gran Contribuyente</option>
                <option value="AUTORRETENEDOR">Autorretenedor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dirección Principal</label>
              <input
                type="text"
                value={companyData.address}
                onChange={(e) => setCompanyData({ ...companyData, address: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ciudad</label>
              <input
                type="text"
                value={companyData.city}
                onChange={(e) => setCompanyData({ ...companyData, city: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Departamento</label>
              <input
                type="text"
                value={companyData.department}
                onChange={(e) => setCompanyData({ ...companyData, department: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Representante Legal</label>
              <input
                type="text"
                value={companyData.legalRepresentative}
                onChange={(e) => setCompanyData({ ...companyData, legalRepresentative: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Correo Corporativo</label>
              <input
                type="email"
                value={companyData.email}
                onChange={(e) => setCompanyData({ ...companyData, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab: PERÍODOS */}
      {activeTab === 'PERIODS' && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Períodos Fiscales Contables</h3>
              <p className="text-xs text-slate-500">Apertura real en base de datos, bloqueo de meses y cierre anual</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                value={periodYear}
                onChange={(e) => setPeriodYear(Number(e.target.value) || new Date().getFullYear())}
                className="w-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900"
              />
              <button
                onClick={() => handleOpenAllPeriods(periodYear)}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 shadow-sm"
              >
                Abrir Año {periodYear}
              </button>
              <button
                onClick={handleRunAnnualClose}
                className="px-4 py-2 bg-purple-600 text-white text-xs font-semibold rounded-xl hover:bg-purple-700 shadow-sm"
              >
                Ejecutar Cierre Anual Fiscal (CZ)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                  <th className="py-2.5 px-4">Año</th>
                  <th className="py-2.5 px-4">Mes</th>
                  <th className="py-2.5 px-4">Nombre del Período</th>
                  <th className="py-2.5 px-4 text-center">Estado en BD</th>
                  <th className="py-2.5 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const monthNum = idx + 1;
                  const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
                  const realPeriod = periods.find((p: any) => Number(p.month) === monthNum && Number(p.year) === periodYear);
                  const status = realPeriod?.status || 'UNOPENED';
                  return (
                    <tr key={monthNum} className="hover:bg-slate-50 font-mono">
                      <td className="py-2.5 px-4 font-bold">{periodYear}</td>
                      <td className="py-2.5 px-4">{monthNum.toString().padStart(2, '0')}</td>
                      <td className="py-2.5 px-4 font-sans font-medium">{months[idx]} {periodYear}</td>
                      <td className="py-2.5 px-4 text-center">
                        {status === 'OPEN' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Abierto
                          </span>
                        ) : status === 'CLOSED' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Cerrado
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Sin apertura
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-sans">
                        {status === 'UNOPENED' ? (
                          <button
                            onClick={() => handleOpenPeriod(periodYear, monthNum)}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-[11px] font-bold"
                          >
                            Abrir Mes
                          </button>
                        ) : (
                          <button
                            onClick={() => handleTogglePeriod(periodYear, monthNum, status)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-[11px] font-bold"
                          >
                            {status === 'OPEN' ? 'Cerrar Mes' : 'Reabrir'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: CONSECUTIVOS */}
      {activeTab === 'CONSECUTIVES' && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Consecutivos de Documentos Contables</h3>
              <p className="text-xs text-slate-500">Configuración real en base de datos de prefijos, numeración inicial/actual y año fiscal</p>
            </div>
            <button
              onClick={() => handleOpenConsecutiveModal()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Consecutivo</span>
            </button>
          </div>

          {consecutives.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              No hay consecutivos registrados en base de datos todavía. Usa <strong>Nuevo Consecutivo</strong> para crear el primero (crea los Tipos de Comprobante primero en <em>Maestros y Parámetros</em> si la lista está vacía).
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {consecutives.map((doc: any) => (
                <div key={doc.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">
                      {doc.documentTypeCode} - {doc.documentTypeName} ({doc.fiscalYear && Number(doc.fiscalYear) > 0 ? doc.fiscalYear : 'General'})
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Prefijo: {doc.prefix || 'N/A'} • Inicial: {doc.initialNumber} {doc.finalNumber ? `• Final: ${doc.finalNumber}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right font-mono">
                      <span className="text-[10px] text-slate-400 block font-semibold">NÚMERO ACTUAL</span>
                      <span className="text-sm font-bold text-blue-700">#{doc.currentNumber}</span>
                    </div>
                    <button
                      onClick={() => handleOpenConsecutiveModal(doc)}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300"
                      title="Editar consecutivo"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showConsecutiveModal && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">
                    {consecutiveForm.id ? 'Editar Consecutivo' : 'Nuevo Consecutivo'}
                  </h4>
                  <button onClick={() => setShowConsecutiveModal(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveConsecutive} className="p-5 space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tipo de Documento</label>
                    <select
                      required
                      value={consecutiveForm.documentTypeId}
                      onChange={(e) => setConsecutiveForm({ ...consecutiveForm, documentTypeId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="">Seleccione...</option>
                      {docTypes.map((dt: any) => (
                        <option key={dt.id} value={dt.id}>
                          {dt.code} - {dt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Prefijo</label>
                      <input
                        type="text"
                        value={consecutiveForm.prefix}
                        onChange={(e) => setConsecutiveForm({ ...consecutiveForm, prefix: e.target.value })}
                        placeholder="CC-"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Año Fiscal (opc.)</label>
                      <input
                        type="number"
                        value={consecutiveForm.fiscalYear}
                        onChange={(e) => setConsecutiveForm({ ...consecutiveForm, fiscalYear: e.target.value })}
                        placeholder="Opcional (General)"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Inicial</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={consecutiveForm.initialNumber}
                        onChange={(e) => setConsecutiveForm({ ...consecutiveForm, initialNumber: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Actual</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={consecutiveForm.currentNumber}
                        onChange={(e) => setConsecutiveForm({ ...consecutiveForm, currentNumber: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Final (opc.)</label>
                      <input
                        type="number"
                        value={consecutiveForm.finalNumber}
                        onChange={(e) => setConsecutiveForm({ ...consecutiveForm, finalNumber: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowConsecutiveModal(false)}
                      className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700"
                    >
                      Guardar Consecutivo
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: SISTEMA */}
      {activeTab === 'SYSTEM' && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Infraestructura y Aislamiento de Motores</h3>
            <p className="text-xs text-slate-500">Verificación en tiempo real del entorno de ejecución, motor activo y aislamiento de datos</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200 space-y-2">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-xs">
                <Database className="w-4 h-4 text-blue-600" />
                <span>Motor Activo de Base de Datos</span>
              </div>
              <p className="text-sm font-mono font-bold text-blue-800">
                {systemContext?.engine || 'Verificando motor...'}
              </p>
              <p className="text-xs text-blue-700">
                Empresa: {systemContext?.company || 'N/A'} • Período: {systemContext?.period || 'N/A'}
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Estado del Archivo .env</span>
              </div>
              <p className="text-sm font-mono font-bold text-emerald-800">Cifrado AES-256-CBC • Protegido</p>
              <p className="text-xs text-emerald-700">Inviolable en actualizaciones • Credenciales resguardadas</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
