'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  Building,
  UserCheck,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Settings2,
  ShoppingBag,
  CreditCard,
  ShieldCheck
} from 'lucide-react';
import CatalogParametersModal, { CatalogParameter } from '@/components/CatalogParametersModal';

interface Subdivision {
  id?: number;
  thirdPartyId?: number;
  subdivisionType: 'CUSTOMER' | 'SUPPLIER';
  code: string;
  name: string;
  commercialName?: string;
  branchAddress?: string;
  city?: string;
  municipalityCode?: string;
  phone?: string;
  contactName?: string;
  billingEmail?: string;
  paymentTermCode?: string;
  paymentDays: number;
  creditLimit: number;
  accountId?: number | null;
  salespersonId?: number | null;
  applyRetefuente: boolean;
  applyReteica: boolean;
  applyReteiva: boolean;
  priceList?: string;
  notes?: string;
  isActive: boolean;
}

interface ThirdParty {
  id: number;
  documentType: string;
  documentNumber: string;
  verificationDigit?: string | null;
  businessName?: string | null;
  tradeName?: string | null;
  firstName?: string | null;
  secondName?: string | null;
  firstLastName?: string | null;
  secondLastName?: string | null;
  fullName: string;
  personType: string;
  taxpayerType?: string;
  taxRegime?: string | null;
  fiscalResponsibilities?: string | null;
  ciiuCode?: string | null;
  mercantileRegistration?: string | null;
  isCustomer: boolean;
  isSupplier: boolean;
  isEmployee: boolean;
  isPartner: boolean;
  isOther: boolean;
  email?: string | null;
  billingEmail?: string | null;
  phone?: string | null;
  mobilePhone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  countryCode?: string | null;
  departmentCode?: string | null;
  municipalityCode?: string | null;
  postalCode?: string | null;
  isActive: boolean;
  subdivisions?: Subdivision[];
  customerCount?: number;
  supplierCount?: number;
}

interface AccountOption {
  id: number;
  code: string;
  name: string;
  allowsMovement: boolean;
}

const emptySubdivision = (type: 'CUSTOMER' | 'SUPPLIER', index: number): Subdivision => ({
  subdivisionType: type,
  code: `${type === 'CUSTOMER' ? 'CLI' : 'PROV'}-${String(index).padStart(2, '0')}`,
  name: type === 'CUSTOMER' ? `Sede Cliente ${index}` : `Sede Proveedor ${index}`,
  commercialName: '',
  branchAddress: '',
  city: '',
  municipalityCode: '',
  phone: '',
  contactName: '',
  billingEmail: '',
  paymentTermCode: 'CONTADO',
  paymentDays: 0,
  creditLimit: 0,
  accountId: null,
  salespersonId: null,
  applyRetefuente: true,
  applyReteica: false,
  applyReteiva: false,
  priceList: '',
  notes: '',
  isActive: true
});

export default function ThirdPartiesPage() {
  const [thirdParties, setThirdParties] = useState<ThirdParty[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Catálogos desde BD
  const [docTypes, setDocTypes] = useState<CatalogParameter[]>([]);
  const [taxRegimes, setTaxRegimes] = useState<CatalogParameter[]>([]);
  const [fiscalResps, setFiscalResps] = useState<CatalogParameter[]>([]);
  const [ciiuList, setCiiuList] = useState<CatalogParameter[]>([]);
  const [paymentTerms, setPaymentTerms] = useState<CatalogParameter[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [salespeople, setSalespeople] = useState<{ id: number; code: string; name: string }[]>([]);

  // Modal de Parámetros
  const [paramsModalOpen, setParamsModalOpen] = useState(false);
  const [paramsInitialCategory, setParamsInitialCategory] = useState('IDENTITY_DOCUMENT_TYPE');

  // Modal de Tercero + Subdivisiones
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'SUBDIVISIONS'>('GENERAL');
  const [editingItem, setEditingItem] = useState<ThirdParty | null>(null);
  const [deletedSubIds, setDeletedSubIds] = useState<number[]>([]);
  const [subdivisions, setSubdivisions] = useState<Subdivision[]>([]);

  const [formData, setFormData] = useState({
    documentType: 'NIT',
    documentNumber: '',
    verificationDigit: '',
    personType: 'JURIDICA',
    taxpayerType: '1',
    businessName: '',
    tradeName: '',
    firstName: '',
    secondName: '',
    firstLastName: '',
    secondLastName: '',
    taxRegime: 'RESPONSABLE_IVA',
    fiscalResponsibilities: 'R-99-PN',
    ciiuCode: '',
    mercantileRegistration: '',
    email: '',
    billingEmail: '',
    phone: '',
    mobilePhone: '',
    address: '',
    country: 'Colombia',
    countryCode: 'CO',
    state: 'Cundinamarca',
    departmentCode: '11',
    city: 'Bogotá D.C.',
    municipalityCode: '11001',
    postalCode: '',
    isEmployee: false,
    isPartner: false,
    isOther: false,
    isActive: true
  });

  const loadCatalogs = async () => {
    try {
      const [catRes, pucRes, spRes] = await Promise.all([
        fetch('/api/catalog-parameters?onlyActive=true'),
        fetch('/api/puc'),
        fetch('/api/salespeople?onlyActive=true')
      ]);

      if (catRes.ok) {
        const catJson = await catRes.json();
        const all: CatalogParameter[] = catJson.data || [];
        setDocTypes(all.filter((p) => p.category === 'IDENTITY_DOCUMENT_TYPE'));
        setTaxRegimes(all.filter((p) => p.category === 'TAX_REGIME'));
        setFiscalResps(all.filter((p) => p.category === 'FISCAL_RESPONSIBILITY'));
        setCiiuList(all.filter((p) => p.category === 'CIIU_ACTIVITY'));
        setPaymentTerms(all.filter((p) => p.category === 'PAYMENT_TERM'));
      }

      if (pucRes.ok) {
        const pucJson = await pucRes.json();
        const pucRows: AccountOption[] = (pucJson.data || pucJson || []).filter((a: any) => a.allowsMovement);
        setAccounts(pucRows);
      }

      if (spRes.ok) {
        const spJson = await spRes.json();
        setSalespeople(spJson.data || []);
      }
    } catch (e) {
      console.error('Error cargando catálogos:', e);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/third-parties');
      if (res.ok) {
        const json = await res.json();
        setThirdParties(json.data || json || []);
      }
    } catch (e) {
      console.error('Error cargando terceros:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalogs();
    loadData();
  }, []);

  // Cálculo Dígito de Verificación DIAN (Módulo 11)
  const calculateDV = (nit: string): string => {
    const vpri = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
    const cleanNit = nit.replace(/\D/g, '');
    if (!cleanNit) return '';
    let total = 0;
    for (let i = 0; i < cleanNit.length; i++) {
      total += parseInt(cleanNit.charAt(cleanNit.length - 1 - i), 10) * vpri[i];
    }
    const residue = total % 11;
    if (residue === 0 || residue === 1) return residue.toString();
    return (11 - residue).toString();
  };

  const handleDocumentChange = (docNum: string) => {
    const dv = formData.documentType === 'NIT' ? calculateDV(docNum) : formData.verificationDigit;
    setFormData((prev) => ({
      ...prev,
      documentNumber: docNum,
      verificationDigit: formData.documentType === 'NIT' ? dv : prev.verificationDigit
    }));
  };

  const openParamsManager = (category: string) => {
    setParamsInitialCategory(category);
    setParamsModalOpen(true);
  };

  const handleOpenModal = (item?: ThirdParty) => {
    setErrorMsg(null);
    setActiveTab('GENERAL');
    setDeletedSubIds([]);

    if (item) {
      setEditingItem(item);
      setFormData({
        documentType: item.documentType || 'NIT',
        documentNumber: item.documentNumber || '',
        verificationDigit: item.verificationDigit || '',
        personType: item.personType || 'JURIDICA',
        taxpayerType: item.taxpayerType || (item.personType === 'NATURAL' ? '2' : '1'),
        businessName: item.businessName || '',
        tradeName: item.tradeName || '',
        firstName: item.firstName || '',
        secondName: item.secondName || '',
        firstLastName: item.firstLastName || '',
        secondLastName: item.secondLastName || '',
        taxRegime: item.taxRegime || 'RESPONSABLE_IVA',
        fiscalResponsibilities: item.fiscalResponsibilities || 'R-99-PN',
        ciiuCode: item.ciiuCode || '',
        mercantileRegistration: item.mercantileRegistration || '',
        email: item.email || '',
        billingEmail: item.billingEmail || item.email || '',
        phone: item.phone || '',
        mobilePhone: item.mobilePhone || '',
        address: item.address || '',
        country: item.country || 'Colombia',
        countryCode: item.countryCode || 'CO',
        state: item.state || '',
        departmentCode: item.departmentCode || '',
        city: item.city || '',
        municipalityCode: item.municipalityCode || '',
        postalCode: item.postalCode || '',
        isEmployee: Boolean(item.isEmployee),
        isPartner: Boolean(item.isPartner),
        isOther: Boolean(item.isOther),
        isActive: item.isActive !== false
      });
      setSubdivisions(
        (item.subdivisions || []).map((s) => ({
          ...s,
          paymentDays: Number(s.paymentDays) || 0,
          creditLimit: Number(s.creditLimit) || 0
        }))
      );
    } else {
      setEditingItem(null);
      setFormData({
        documentType: 'NIT',
        documentNumber: '',
        verificationDigit: '',
        personType: 'JURIDICA',
        taxpayerType: '1',
        businessName: '',
        tradeName: '',
        firstName: '',
        secondName: '',
        firstLastName: '',
        secondLastName: '',
        taxRegime: 'RESPONSABLE_IVA',
        fiscalResponsibilities: 'R-99-PN',
        ciiuCode: '',
        mercantileRegistration: '',
        email: '',
        billingEmail: '',
        phone: '',
        mobilePhone: '',
        address: '',
        country: 'Colombia',
        countryCode: 'CO',
        state: 'Cundinamarca',
        departmentCode: '11',
        city: 'Bogotá D.C.',
        municipalityCode: '11001',
        postalCode: '',
        isEmployee: false,
        isPartner: false,
        isOther: false,
        isActive: true
      });
      setSubdivisions([]);
    }
    setShowModal(true);
  };

  const toggleFiscalResp = (code: string) => {
    const current = formData.fiscalResponsibilities
      ? formData.fiscalResponsibilities.split(';').map((s) => s.trim()).filter(Boolean)
      : [];
    const exists = current.includes(code);
    const updated = exists ? current.filter((c) => c !== code) : [...current, code];
    setFormData((prev) => ({ ...prev, fiscalResponsibilities: updated.join(';') }));
  };

  const addSubdivision = (type: 'CUSTOMER' | 'SUPPLIER') => {
    const count = subdivisions.filter((s) => s.subdivisionType === type).length + 1;
    const base = emptySubdivision(type, count);
    const docNum = (formData.documentNumber || '').trim();
    const fullName =
      formData.personType === 'NATURAL'
        ? [formData.firstName, formData.secondName, formData.firstLastName, formData.secondLastName]
            .filter(Boolean)
            .join(' ')
            .trim()
        : (formData.businessName || formData.tradeName || '').trim();
    if (docNum) {
      base.code = count === 1 ? docNum : `${docNum}-${String(count).padStart(2, '0')}`;
    }
    if (fullName) {
      base.name = fullName;
    }
    base.branchAddress = formData.address;
    base.city = formData.city;
    base.municipalityCode = formData.municipalityCode;
    base.phone = formData.phone;
    base.billingEmail = formData.billingEmail || formData.email;
    setSubdivisions((prev) => [...prev, base]);
  };

  const updateSubdivision = (idx: number, patch: Partial<Subdivision>) => {
    setSubdivisions((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const removeSubdivision = (idx: number) => {
    const target = subdivisions[idx];
    if (target?.id) {
      setDeletedSubIds((prev) => [...prev, target.id!]);
    }
    setSubdivisions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formData.documentNumber.trim()) {
      setErrorMsg('El Número de Documento es obligatorio.');
      setActiveTab('GENERAL');
      return;
    }

    if (formData.personType === 'JURIDICA' && !formData.businessName.trim()) {
      setErrorMsg('La Razón Social es obligatoria para Persona Jurídica.');
      setActiveTab('GENERAL');
      return;
    }

    if (formData.personType === 'NATURAL' && (!formData.firstName.trim() || !formData.firstLastName.trim())) {
      setErrorMsg('Primer Nombre y Primer Apellido son obligatorios para Persona Natural (Exógena DIAN).');
      setActiveTab('GENERAL');
      return;
    }

    for (const sub of subdivisions) {
      if (!sub.code.trim() || !sub.name.trim()) {
        setErrorMsg('Todas las subdivisiones (Clientes/Proveedores) deben tener Código y Nombre.');
        setActiveTab('SUBDIVISIONS');
        return;
      }
      if (sub.subdivisionType === 'CUSTOMER' && !sub.salespersonId) {
        setErrorMsg(`El Cliente "${sub.name}" debe tener un Vendedor asignado.`);
        setActiveTab('SUBDIVISIONS');
        return;
      }
    }

    try {
      setSaving(true);
      const res = await fetch('/api/third-parties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem?.id || null,
          ...formData,
          isCustomer: subdivisions.some((s) => s.subdivisionType === 'CUSTOMER' && s.isActive),
          isSupplier: subdivisions.some((s) => s.subdivisionType === 'SUPPLIER' && s.isActive),
          subdivisions,
          deletedSubdivisionIds: deletedSubIds
        })
      });

      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || 'Error al guardar el tercero.');
        return;
      }

      setSuccessMsg('Tercero y subdivisiones guardados correctamente.');
      setShowModal(false);
      await loadData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredList = useMemo(() => {
    return thirdParties.filter((tp) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (tp.documentNumber || '').toLowerCase().includes(q) ||
        (tp.fullName || '').toLowerCase().includes(q) ||
        (tp.tradeName || '').toLowerCase().includes(q) ||
        (tp.subdivisions || []).some(
          (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
        );

      const matchesFilter =
        filterType === 'ALL' ||
        (filterType === 'CUSTOMER' && (tp.isCustomer || (tp.customerCount || 0) > 0)) ||
        (filterType === 'SUPPLIER' && (tp.isSupplier || (tp.supplierCount || 0) > 0)) ||
        (filterType === 'EMPLOYEE' && tp.isEmployee) ||
        (filterType === 'OTHER' && (tp.isOther || tp.isPartner));

      return matchesSearch && matchesFilter;
    });
  }, [thirdParties, searchTerm, filterType]);

  const selectedResps = formData.fiscalResponsibilities
    ? formData.fiscalResponsibilities.split(';').map((s) => s.trim()).filter(Boolean)
    : [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Maestro de Terceros, Clientes y Proveedores</h1>
            <p className="text-sm text-slate-500">
              Gestión unificada de información tributaria DIAN (FE / Exógena) y múltiples subdivisiones comerciales por Tercero
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openParamsManager('IDENTITY_DOCUMENT_TYPE')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors"
          >
            <Settings2 className="w-4 h-4 text-indigo-600" />
            Parámetros Contables
          </button>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo Tercero
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filtros y búsqueda */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por NIT, cédula, razón social o sucursal..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'ALL', label: 'Todos' },
            { key: 'CUSTOMER', label: 'Con Clientes' },
            { key: 'SUPPLIER', label: 'Con Proveedores' },
            { key: 'EMPLOYEE', label: 'Empleados' },
            { key: 'OTHER', label: 'Otros / Socios' }
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilterType(f.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterType === f.key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={loadData}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg"
            title="Recargar"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tabla principal */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-5 py-3.5">Identificación</th>
                <th className="px-5 py-3.5">Tercero / Razón Social</th>
                <th className="px-5 py-3.5">Info Tributaria (DIAN)</th>
                <th className="px-5 py-3.5">Subdivisiones (Clientes / Proveedores)</th>
                <th className="px-5 py-3.5">Contacto FE</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">Cargando terceros...</td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No se encontraron terceros registrados. Haz clic en &quot;Nuevo Tercero&quot; para comenzar.
                  </td>
                </tr>
              ) : (
                filteredList.map((tp) => {
                  const custCount = tp.subdivisions?.filter((s) => s.subdivisionType === 'CUSTOMER').length || 0;
                  const suppCount = tp.subdivisions?.filter((s) => s.subdivisionType === 'SUPPLIER').length || 0;
                  return (
                    <tr key={tp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-mono font-semibold text-slate-900">
                          {tp.documentType} {tp.documentNumber}
                          {tp.verificationDigit ? `-${tp.verificationDigit}` : ''}
                        </div>
                        <span className="text-xs text-slate-500">{tp.personType === 'JURIDICA' ? 'Persona Jurídica' : 'Persona Natural'}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{tp.fullName}</div>
                        {tp.tradeName && <div className="text-xs text-slate-500">Comercial: {tp.tradeName}</div>}
                        {tp.city && (
                          <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" /> {tp.city} {tp.municipalityCode ? `(${tp.municipalityCode})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-xs font-medium text-slate-700">{tp.taxRegime || 'Sin régimen'}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Resp: {tp.fiscalResponsibilities || 'R-99-PN'} {tp.ciiuCode ? `• CIIU ${tp.ciiuCode}` : ''}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {(custCount > 0 || tp.isCustomer) && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              <CreditCard className="w-3 h-3" />
                              Clientes ({custCount || 1})
                            </span>
                          )}
                          {(suppCount > 0 || tp.isSupplier) && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <ShoppingBag className="w-3 h-3" />
                              Proveedores ({suppCount || 1})
                            </span>
                          )}
                          {tp.isEmployee && (
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700">Empleado</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {(tp.billingEmail || tp.email) && (
                          <div className="flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span>{tp.billingEmail || tp.email}</span>
                          </div>
                        )}
                        {(tp.mobilePhone || tp.phone) && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{tp.mobilePhone || tp.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(tp)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Editar / Subdivisiones
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Unificado: Tercero General + Subdivisiones (Clientes / Proveedores) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Header Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingItem ? `Editar Tercero: ${editingItem.fullName}` : 'Registrar Nuevo Tercero y Subdivisiones'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Información general/tributaria DIAN y múltiples Clientes y Proveedores en la misma pantalla
                  </p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Pestañas */}
            <div className="flex border-b border-slate-200 px-6 bg-white gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('GENERAL')}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === 'GENERAL'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                1. Tercero General (Básico, Tributario y FE)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('SUBDIVISIONS')}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === 'SUBDIVISIONS'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                2. Clientes y Proveedores ({subdivisions.length})
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
              {errorMsg && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {activeTab === 'GENERAL' && (
                <div className="space-y-6">
                  {/* Identificación */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Persona *</label>
                      <select
                        value={formData.personType}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            personType: e.target.value,
                            taxpayerType: e.target.value === 'NATURAL' ? '2' : '1'
                          }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        <option value="JURIDICA">Persona Jurídica</option>
                        <option value="NATURAL">Persona Natural</option>
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-600">Tipo de Documento *</label>
                        <button
                          type="button"
                          onClick={() => openParamsManager('IDENTITY_DOCUMENT_TYPE')}
                          className="text-[11px] text-indigo-600 hover:underline font-medium"
                        >
                          + Parámetro
                        </button>
                      </div>
                      <select
                        value={formData.documentType}
                        onChange={(e) => {
                          const dt = e.target.value;
                          setFormData((prev) => ({
                            ...prev,
                            documentType: dt,
                            verificationDigit: dt === 'NIT' ? calculateDV(prev.documentNumber) : ''
                          }));
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        {docTypes.length > 0 ? (
                          docTypes.map((dt) => (
                            <option key={dt.code} value={dt.code}>
                              {dt.dianCode ? `[${dt.dianCode}] ` : ''}{dt.name}
                            </option>
                          ))
                        ) : (
                          <>
                            <option value="NIT">NIT</option>
                            <option value="CC">Cédula de Ciudadanía</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Número de Documento *</label>
                      <input
                        type="text"
                        value={formData.documentNumber}
                        onChange={(e) => handleDocumentChange(e.target.value)}
                        placeholder="900123456"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Dígito Verificación (DV)</label>
                      <input
                        type="text"
                        maxLength={2}
                        value={formData.verificationDigit}
                        onChange={(e) => setFormData({ ...formData, verificationDigit: e.target.value })}
                        placeholder="-"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl text-center font-mono bg-slate-50"
                      />
                    </div>
                  </div>

                  {/* Nombres / Razón Social */}
                  {formData.personType === 'JURIDICA' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Razón Social *</label>
                        <input
                          type="text"
                          value={formData.businessName}
                          onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                          placeholder="Ej. Comercializadora Andina S.A.S."
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre Comercial (FE DIAN)</label>
                        <input
                          type="text"
                          value={formData.tradeName}
                          onChange={(e) => setFormData({ ...formData, tradeName: e.target.value })}
                          placeholder="Nombre comercial o establecimiento"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Primer Nombre *</label>
                        <input
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Segundo Nombre</label>
                        <input
                          type="text"
                          value={formData.secondName}
                          onChange={(e) => setFormData({ ...formData, secondName: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Primer Apellido *</label>
                        <input
                          type="text"
                          value={formData.firstLastName}
                          onChange={(e) => setFormData({ ...formData, firstLastName: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Segundo Apellido</label>
                        <input
                          type="text"
                          value={formData.secondLastName}
                          onChange={(e) => setFormData({ ...formData, secondLastName: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                        />
                      </div>
                    </div>
                  )}

                  {/* Información Tributaria DIAN */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Información Tributaria y Fiscal (Facturación Electrónica / Exógena DIAN)
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-slate-600">Régimen Tributario *</label>
                          <button
                            type="button"
                            onClick={() => openParamsManager('TAX_REGIME')}
                            className="text-[11px] text-indigo-600 hover:underline font-medium"
                          >
                            + Parámetro
                          </button>
                        </div>
                        <select
                          value={formData.taxRegime}
                          onChange={(e) => setFormData({ ...formData, taxRegime: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                        >
                          {taxRegimes.map((tr) => (
                            <option key={tr.code} value={tr.code}>
                              {tr.dianCode ? `[${tr.dianCode}] ` : ''}{tr.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-slate-600">Actividad Económica (CIIU)</label>
                          <button
                            type="button"
                            onClick={() => openParamsManager('CIIU_ACTIVITY')}
                            className="text-[11px] text-indigo-600 hover:underline font-medium"
                          >
                            + Parámetro
                          </button>
                        </div>
                        <select
                          value={formData.ciiuCode}
                          onChange={(e) => setFormData({ ...formData, ciiuCode: e.target.value })}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                        >
                          <option value="">-- Seleccione CIIU --</option>
                          {ciiuList.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} - {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Matrícula Mercantil</label>
                        <input
                          type="text"
                          value={formData.mercantileRegistration}
                          onChange={(e) => setFormData({ ...formData, mercantileRegistration: e.target.value })}
                          placeholder="Ej. 00123456"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-slate-600">
                          Responsabilidades Fiscales DIAN (Casilla 53 RUT)
                        </label>
                        <button
                          type="button"
                          onClick={() => openParamsManager('FISCAL_RESPONSIBILITY')}
                          className="text-[11px] text-indigo-600 hover:underline font-medium"
                        >
                          + Parámetro
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {fiscalResps.map((resp) => {
                          const active = selectedResps.includes(resp.code);
                          return (
                            <button
                              key={resp.code}
                              type="button"
                              onClick={() => toggleFiscalResp(resp.code)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                                active
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {resp.code} - {resp.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Contacto y Ubicación DANE / FE */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Correo Facturación Electrónica (DIAN) *</label>
                      <input
                        type="email"
                        value={formData.billingEmail}
                        onChange={(e) => setFormData({ ...formData, billingEmail: e.target.value })}
                        placeholder="facturacion@empresa.com"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Correo General</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="contacto@empresa.com"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono / Celular</label>
                      <input
                        type="text"
                        value={formData.mobilePhone || formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value, mobilePhone: e.target.value })}
                        placeholder="601 123 4567"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Dirección Fiscal *</label>
                      <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="Calle 100 # 15-20"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Departamento</label>
                      <input
                        type="text"
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cód. DANE Depto</label>
                      <input
                        type="text"
                        value={formData.departmentCode}
                        onChange={(e) => setFormData({ ...formData, departmentCode: e.target.value })}
                        placeholder="11"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Ciudad / Municipio</label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cód. DANE Mpio</label>
                      <input
                        type="text"
                        value={formData.municipalityCode}
                        onChange={(e) => setFormData({ ...formData, municipalityCode: e.target.value })}
                        placeholder="11001"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Código Postal</label>
                      <input
                        type="text"
                        value={formData.postalCode}
                        onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                        placeholder="110111"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">País (Código ISO)</label>
                      <input
                        type="text"
                        value={formData.countryCode}
                        onChange={(e) => setFormData({ ...formData, countryCode: e.target.value })}
                        placeholder="CO"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                    <div className="md:col-span-2 flex flex-wrap gap-4 pt-4">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isEmployee}
                          onChange={(e) => setFormData({ ...formData, isEmployee: e.target.checked })}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Empleado
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isPartner}
                          onChange={(e) => setFormData({ ...formData, isPartner: e.target.checked })}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Socio / Accionista
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isOther}
                          onChange={(e) => setFormData({ ...formData, isOther: e.target.checked })}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Otro
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-emerald-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isActive}
                          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        Tercero Activo
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'SUBDIVISIONS' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        Subdivisiones del Tercero (Clientes y Proveedores múltiples)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Puedes asignar uno o más Clientes y uno o más Proveedores a este mismo Tercero (sucursales, líneas de negocio, cuentas CxC/CxP).
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => addSubdivision('CUSTOMER')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Agregar Cliente
                      </button>
                      <button
                        type="button"
                        onClick={() => addSubdivision('SUPPLIER')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Agregar Proveedor
                      </button>
                    </div>
                  </div>

                  {subdivisions.length === 0 ? (
                    <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-sm">
                      Este tercero aún no tiene subdivisiones de Cliente o Proveedor. Usa los botones superiores para agregar una o varias.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {subdivisions.map((sub, idx) => (
                        <div
                          key={sub.id ? `sub-${sub.id}` : `new-${idx}`}
                          className={`p-4 rounded-xl border space-y-3 ${
                            sub.subdivisionType === 'CUSTOMER'
                              ? 'bg-blue-50/40 border-blue-200'
                              : 'bg-amber-50/40 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${
                                sub.subdivisionType === 'CUSTOMER'
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-amber-600 text-white'
                              }`}
                            >
                              {sub.subdivisionType === 'CUSTOMER' ? <CreditCard className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
                              {sub.subdivisionType === 'CUSTOMER' ? 'CLIENTE' : 'PROVEEDOR'} #{idx + 1}
                            </span>

                            <div className="flex items-center gap-3">
                              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={sub.isActive}
                                  onChange={(e) => updateSubdivision(idx, { isActive: e.target.checked })}
                                  className="rounded border-slate-300"
                                />
                                Activo
                              </label>
                              <button
                                type="button"
                                onClick={() => removeSubdivision(idx)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Quitar
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Código / Sucursal *</label>
                              <input
                                type="text"
                                value={sub.code}
                                onChange={(e) => updateSubdivision(idx, { code: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                                required
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre Subdivisión / Sede *</label>
                              <input
                                type="text"
                                value={sub.name}
                                onChange={(e) => updateSubdivision(idx, { name: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Correo FE Específico</label>
                              <input
                                type="email"
                                value={sub.billingEmail || ''}
                                onChange={(e) => updateSubdivision(idx, { billingEmail: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Dirección Sede</label>
                              <input
                                type="text"
                                value={sub.branchAddress || ''}
                                onChange={(e) => updateSubdivision(idx, { branchAddress: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Ciudad</label>
                              <input
                                type="text"
                                value={sub.city || ''}
                                onChange={(e) => updateSubdivision(idx, { city: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Contacto</label>
                              <input
                                type="text"
                                value={sub.contactName || ''}
                                onChange={(e) => updateSubdivision(idx, { contactName: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono</label>
                              <input
                                type="text"
                                value={sub.phone || ''}
                                onChange={(e) => updateSubdivision(idx, { phone: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-xs font-semibold text-slate-600">Condición de Pago</label>
                                <button
                                  type="button"
                                  onClick={() => openParamsManager('PAYMENT_TERM')}
                                  className="text-[11px] text-indigo-600 hover:underline"
                                >
                                  +
                                </button>
                              </div>
                              <select
                                value={sub.paymentTermCode || 'CONTADO'}
                                onChange={(e) => updateSubdivision(idx, { paymentTermCode: e.target.value })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              >
                                {paymentTerms.map((pt) => (
                                  <option key={pt.code} value={pt.code}>
                                    {pt.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Días Plazo</label>
                              <input
                                type="number"
                                value={sub.paymentDays}
                                onChange={(e) => updateSubdivision(idx, { paymentDays: Number(e.target.value) })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Cupo de Crédito (COP)</label>
                              <input
                                type="number"
                                value={sub.creditLimit}
                                onChange={(e) => updateSubdivision(idx, { creditLimit: Number(e.target.value) })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">Cuenta Contable (CxC / CxP)</label>
                              <select
                                value={sub.accountId || ''}
                                onChange={(e) => updateSubdivision(idx, { accountId: e.target.value ? Number(e.target.value) : null })}
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              >
                                <option value="">-- Predeterminada --</option>
                                {accounts.map((acc) => (
                                  <option key={acc.id} value={acc.id}>
                                    {acc.code} - {acc.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {sub.subdivisionType === 'CUSTOMER' && (
                              <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">Vendedor Asignado *</label>
                                <select
                                  required
                                  value={sub.salespersonId || ''}
                                  onChange={(e) => updateSubdivision(idx, { salespersonId: e.target.value ? Number(e.target.value) : null })}
                                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="">-- Seleccione Vendedor --</option>
                                  {salespeople.map((sp) => (
                                    <option key={sp.id} value={sp.id}>
                                      {sp.code} - {sp.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-4 pt-1">
                            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sub.applyRetefuente}
                                onChange={(e) => updateSubdivision(idx, { applyRetefuente: e.target.checked })}
                                className="rounded border-slate-300"
                              />
                              Aplica ReteFuente
                            </label>
                            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sub.applyReteica}
                                onChange={(e) => updateSubdivision(idx, { applyReteica: e.target.checked })}
                                className="rounded border-slate-300"
                              />
                              Aplica ReteICA
                            </label>
                            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sub.applyReteiva}
                                onChange={(e) => updateSubdivision(idx, { applyReteiva: e.target.checked })}
                                className="rounded border-slate-300"
                              />
                              Aplica ReteIVA
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Footer Modal */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <div className="text-xs text-slate-500">
                  Subdivisiones configuradas: <strong>{subdivisions.filter((s) => s.subdivisionType === 'CUSTOMER').length} Clientes</strong>,{' '}
                  <strong>{subdivisions.filter((s) => s.subdivisionType === 'SUPPLIER').length} Proveedores</strong>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 disabled:opacity-50"
                  >
                    {saving ? 'Guardando...' : 'Guardar Tercero y Subdivisiones'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Parámetros Contables y Fiscales (CRUD Universal) */}
      <CatalogParametersModal
        isOpen={paramsModalOpen}
        initialCategory={paramsInitialCategory}
        onClose={() => setParamsModalOpen(false)}
        onUpdated={loadCatalogs}
      />
    </div>
  );
}
