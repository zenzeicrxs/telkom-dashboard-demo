import React, { useSyncExternalStore } from 'react';
import {
  User, Simulation, SimulationStatus, BudgetInput, ServiceParameter, Product,
  AuditLog, DUMMY_USERS, INITIAL_SIMULATIONS, DUMMY_PRODUCTS,
  calculateTariff, calculateRevenueSplitting, generateSimCode, getEffectivePrice,
} from '../data/mockData';
import { apiRequest, getAuthToken } from '../lib/api';

interface RevenueRule {
  id: string;
  name: string;
  status: string;
  witel: number;
  regional: number;
  dws: number;
  hq: number;
  description: string;
}

interface AppState {
  currentUser: User | null;
  simulations: Simulation[];
  products: Product[];
  revenueRules: RevenueRule[];
  auditLogs: AuditLog[];
}

const STORAGE_KEY_USER = 'telkom_presales_user';
const STORAGE_KEY_SIMS = 'telkom_presales_sims';
const STORAGE_KEY_PRODUCTS = 'telkom_presales_products';
const STORAGE_KEY_RULES = 'telkom_presales_revenue_rules';
const STORAGE_KEY_AUDIT = 'telkom_presales_audit_logs';

const normalizeUserRole = (role?: string): User['role'] => {
  const value = (role ?? 'sales').toString().toLowerCase();
  return value === 'legal' ? 'legal' : value === 'admin' ? 'admin' : 'sales';
};

const normalizeBackendUser = (user: any): User => ({
  id: user.id,
  username: user.username,
  password: '',
  role: normalizeUserRole(user.role),
  name: user.name,
  unit: user.unit ?? '',
  email: user.email ?? '',
});

const mapBackendStatus = (status?: string): SimulationStatus => {
  const s = (status ?? 'DRAFT').toString().toUpperCase();
  switch (s) {
    case 'DRAFT': return 'Draft';
    case 'SIMULATED': return 'Draft';
    case 'SUBMITTED':
    case 'MENUNGGU_LEGAL':
    case 'UNDER_REVIEW': return 'Menunggu Legal';
    case 'REVISION_REQUIRED':
    case 'REVISI': return 'Revisi';
    case 'APPROVED':
    case 'DISETUJUI': return 'Disetujui';
    case 'FINAL':
    case 'COMPLETED': return 'Final';
    case 'DIBATALKAN': return 'Dibatalkan';
    default: return 'Draft';
  }
};

const mapLegalStatus = (status?: string): 'pending' | 'disetujui' | 'ditolak' => {
  const s = (status ?? 'pending').toString().toLowerCase();
  if (s === 'approved' || s === 'disetujui' || s === 'approve') return 'disetujui';
  if (s === 'rejected' || s === 'ditolak' || s === 'reject') return 'ditolak';
  return 'pending';
};

const normalizeSimulationFromApi = (simulation: any): Simulation => ({
  id: simulation.id,
  sim_code: simulation.sim_code ?? simulation.simCode,
  sales_id: simulation.sales_id ?? simulation.salesId ?? 'unknown',
  sales_name: simulation.sales_name ?? simulation.salesName ?? 'Sales',
  selected_scenario: simulation.selected_scenario,
  status: mapBackendStatus(simulation.status),
  created_at: simulation.created_at ?? simulation.createdAt ?? new Date().toISOString(),
  updated_at: simulation.updated_at ?? simulation.updatedAt ?? new Date().toISOString(),
  budget_input: simulation.budget_input ?? undefined,
  service_parameters: Array.isArray(simulation.service_parameters) ? simulation.service_parameters : [],
  revenue_splitting: simulation.revenue_splitting ?? undefined,
  legal_review: simulation.legal_review ? {
    reviewer_id: simulation.legal_review.reviewer_id ?? '',
    reviewer_name: simulation.legal_review.reviewer_name ?? '',
    notes: simulation.legal_review.notes ?? '',
    status: mapLegalStatus(simulation.legal_review.status),
    reviewed_at: simulation.legal_review.reviewed_at ?? '',
    revision_history: Array.isArray(simulation.legal_review.revision_history)
      ? simulation.legal_review.revision_history
      : [],
  } : undefined,
  revision_count: simulation.revision_count ?? 0,
  legal_unread: Boolean(simulation.legal_unread),
  cancelled_notes: simulation.cancelled_notes ?? '',
});

const migrateSims = (sims: any[]): Simulation[] =>
  sims.map((s: any) => {
    if (s.budget_input && 'tahun_pengajuan' in s.budget_input && !('tanggal_pengajuan' in s.budget_input)) {
      const yr = s.budget_input.tahun_pengajuan ?? new Date().getFullYear();
      return {
        ...s,
        budget_input: { ...s.budget_input, tanggal_pengajuan: `${yr}-01-01`, tahun_pengajuan: undefined },
      };
    }
    return s;
  });

function loadInitialState(): AppState {
  let currentUser: User | null = null;
  let simulations: Simulation[] = INITIAL_SIMULATIONS;
  let products: Product[] = DUMMY_PRODUCTS;
  let revenueRules: RevenueRule[] = [];
  let auditLogs: AuditLog[] = [];
  try {
    const r = localStorage.getItem(STORAGE_KEY_USER);
    if (r) {
      const parsed = JSON.parse(r);
      currentUser = parsed ? { ...parsed, role: normalizeUserRole(parsed.role), password: parsed.password ?? '' } : null;
    }
  } catch {}
  try { const r = localStorage.getItem(STORAGE_KEY_SIMS); if (r) simulations = migrateSims(JSON.parse(r)); } catch {}
  try { const r = localStorage.getItem(STORAGE_KEY_PRODUCTS); if (r) products = JSON.parse(r); } catch {}
  try { const r = localStorage.getItem(STORAGE_KEY_RULES); if (r) revenueRules = JSON.parse(r); } catch {}
  try {
    const r = localStorage.getItem('telkom_presales_audit_logs');
    if (r) auditLogs = JSON.parse(r);
  } catch {}
  return { currentUser, simulations, products, revenueRules, auditLogs };
}

let _state: AppState = loadInitialState();
const _listeners = new Set<() => void>();

function _notify() { _listeners.forEach(l => l()); }
function _subscribe(listener: () => void) {
  _listeners.add(listener);
  return () => { _listeners.delete(listener); };
}
function _getSnapshot(): AppState { return _state; }

function _setState(updater: (prev: AppState) => AppState) {
  _state = updater(_state);
  try {
    if (_state.currentUser) localStorage.setItem(STORAGE_KEY_USER, JSON.stringify({ ..._state.currentUser, role: _state.currentUser.role.toLowerCase() }));
    else localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.setItem(STORAGE_KEY_SIMS, JSON.stringify(_state.simulations));
    localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(_state.products));
    localStorage.setItem(STORAGE_KEY_RULES, JSON.stringify(_state.revenueRules));
    localStorage.setItem(STORAGE_KEY_AUDIT, JSON.stringify(_state.auditLogs));
  } catch {}
  _notify();
}

const appendAuditLog = (action: string, entityType: AuditLog['entity_type'], entityId: string | undefined, details: string) => {
  const actor = _state.currentUser ?? DUMMY_USERS[0];
  const log: AuditLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    actor_id: actor.id,
    actor_name: actor.name,
    actor_role: actor.role,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  };
  _state = { ..._state, auditLogs: [log, ..._state.auditLogs].slice(0, 200) };
  try { localStorage.setItem(STORAGE_KEY_AUDIT, JSON.stringify(_state.auditLogs)); } catch {}
};

const refreshFromBackend = async () => {
  const token = getAuthToken();
  if (!token) return;

  try {
    const [products, simulations, rules] = await Promise.all([
      apiRequest<any[]>('/products'),
      apiRequest<any[]>('/simulations'),
      apiRequest<any[]>('/revenue-rules').catch(() => []),
    ]);

    _setState(prev => ({
      ...prev,
      products: products.map((p: any) => ({
        id: p.id,
        product_name: p.product_name ?? p.name,
        category: p.category,
        base_price: Number(p.base_price ?? p.basePrice ?? 0),
        description: p.description ?? '',
      })),
      simulations: simulations.map(normalizeSimulationFromApi),
      revenueRules: rules.map((r: any) => ({
        id: r.id,
        name: r.name,
        status: r.status ?? 'ACTIVE',
        witel: Number(r.witel ?? 40),
        regional: Number(r.regional ?? 20),
        dws: Number(r.dws ?? 25),
        hq: Number(r.hq ?? 15),
        description: r.description ?? '',
      })),
    }));
  } catch {
    // keep local fallback if backend is unavailable
  }
};

// ── Auth ──────────────────────────────────────────────────────
const login = async (username: string, password: string): Promise<boolean> => {
  try {
    const response = await apiRequest<{ token: string; user: any }>('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    const normalizedUser = normalizeBackendUser(response.user);
    localStorage.setItem('telkom_presales_token', response.token);
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify({ ...normalizedUser, role: normalizedUser.role.toLowerCase() }));

    _setState(s => ({ ...s, currentUser: normalizedUser }));
    appendAuditLog('login', 'user', normalizedUser.id, `${normalizedUser.name} berhasil login ke sistem`);

    await refreshFromBackend();
    return true;
  } catch {
    return false;
  }
};
const logout = () => {
  if (_state.currentUser) {
    appendAuditLog('logout', 'user', _state.currentUser.id, `${_state.currentUser.name} logout dari sistem`);
  }
  localStorage.removeItem('telkom_presales_token');
  _setState(s => ({ ...s, currentUser: null }));
};

// ── Simulations ───────────────────────────────────────────────
const createSimulation = async (): Promise<Simulation> => {
  const nextIndex = _state.simulations.length + 1;
  const actor = _state.currentUser ?? DUMMY_USERS[0];
  const fallback: Simulation = {
    id: `sim-${Date.now()}`,
    sim_code: generateSimCode(nextIndex),
    sales_id: actor.id,
    sales_name: actor.name,
    status: 'Draft',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    service_parameters: [],
    revision_count: 0,
    legal_unread: false,
  };

  _setState(s => ({ ...s, simulations: [fallback, ...s.simulations] }));
  appendAuditLog('create_simulation', 'simulation', fallback.id, `${actor.name} membuat simulasi baru ${fallback.sim_code}`);
  return fallback;
};

const getSimulation = (id: string): Simulation | undefined =>
  _state.simulations.find(s => s.id === id);

// Data mock dan fallback lokal memakai ID seperti `sim-...`; hanya UUID dari
// backend yang boleh dikirim kembali ke endpoint API.
const isBackendSimulationId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

const _updateSim = (id: string, updater: (s: Simulation) => Simulation) => {
  _setState(prev => ({
    ...prev,
    simulations: prev.simulations.map(s =>
      s.id === id ? { ...updater(s), updated_at: new Date().toISOString() } : s
    ),
  }));
};

const updateBudget = (simId: string, budget: BudgetInput) =>
  _updateSim(simId, s => ({ ...s, budget_input: budget }));

const saveBudget = async (simId: string): Promise<Simulation> => {
  const simulation = _state.simulations.find(s => s.id === simId);
  if (!simulation) throw new Error('Simulasi tidak ditemukan');

  const token = getAuthToken();
  if (token && isBackendSimulationId(simulation.id)) {
    await apiRequest(`/simulations/${simId}/draft`, {
      method: 'PUT',
      body: JSON.stringify({ budget_input: simulation.budget_input }),
    });
  }

  const savedSimulation = { ...simulation, updated_at: new Date().toISOString() };
  _setState(s => ({
    ...s,
    simulations: s.simulations.map(item => item.id === simId ? savedSimulation : item),
  }));
  appendAuditLog('save_budget', 'simulation', simId, `${simulation.sim_code} menyimpan pagu anggaran`);
  return savedSimulation;
};

const deleteDraft = async (simId: string) => {
  const simulation = _state.simulations.find(s => s.id === simId);
  if (!simulation) return;

  const token = getAuthToken();
  if (token && !isBackendSimulationId(simulation.id)) {
    throw new Error('Draft belum memiliki ID backend yang valid');
  }
  if (token) await apiRequest(`/simulations/${simId}/draft`, { method: 'DELETE' });

  _setState(s => ({ ...s, simulations: s.simulations.filter(item => item.id !== simId) }));
  appendAuditLog('delete_draft', 'simulation', simId, `${simulation.sim_code} dihapus`);
};

const deleteBudget = (simId: string) =>
  _updateSim(simId, s => ({ ...s, budget_input: undefined }));

const addServiceParameter = (simId: string, param: Omit<ServiceParameter, 'id' | 'tarif_total'>) => {
  const newParam: ServiceParameter = {
    ...param,
    id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tarif_total: 0,
  };
  _updateSim(simId, s => ({ ...s, service_parameters: [...s.service_parameters, newParam] }));
};

const updateServiceParameter = (simId: string, param: ServiceParameter) =>
  _updateSim(simId, s => ({
    ...s, service_parameters: s.service_parameters.map(p => p.id === param.id ? param : p),
  }));

const applyScenario = (simId: string, scenarioId: 'standard' | 'efficient' | 'premium' | 'negotiated') => {
  _updateSim(simId, simulation => ({
    ...simulation,
    service_parameters: simulation.service_parameters.map(parameter => {
      const product = _state.products.find(item => item.id === parameter.product_id);
      if (!product) return parameter;

      if (scenarioId === simulation.selected_scenario || scenarioId === 'standard') return parameter;
      if (scenarioId === 'efficient') {
        return { ...parameter, bandwidth: Math.max(1, Math.round(parameter.bandwidth * 0.75)), tarif_total: 0 };
      }
      if (scenarioId === 'premium') {
        return { ...parameter, sla: 99, tarif_total: 0 };
      }

      // Gunakan harga efektif yang tampil di pembanding (termasuk diskon aktif)
      // agar nilai sesudah "Terapkan skenario" sama dengan nilai pratinjau.
      const currentPrice = getEffectivePrice(product.base_price, parameter.custom_price, parameter.discount_percent);
      return { ...parameter, custom_price: currentPrice * 0.9, discount_percent: undefined, tarif_total: 0 };
    }),
    status: 'Draft',
    legal_review: undefined,
  }));
  appendAuditLog('apply_scenario', 'simulation', simId, `Skenario ${scenarioId} diterapkan pada simulasi ${simId}`);
  runSimulation(simId, scenarioId);
};

const removeServiceParameter = (simId: string, paramId: string) =>
  _updateSim(simId, s => ({
    ...s, service_parameters: s.service_parameters.filter(p => p.id !== paramId),
  }));

const runSimulation = (simId: string, selectedScenario: Simulation['selected_scenario'] = null) => {
  _updateSim(simId, s => {
    const paramsWithTariff = s.service_parameters.map(p => {
      const product = _state.products.find(pr => pr.id === p.product_id);
      const tarif_total = product
        ? calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla, p.custom_price, p.discount_percent)
        : 0;
      return { ...p, tarif_total };
    });

    const totalContract = paramsWithTariff.reduce((sum, p) => sum + (p.tarif_total || 0), 0);
    const activeRule = _state.revenueRules.find(rule =>
      String(rule.status).toUpperCase() === 'ACTIVE'
    ) ?? _state.revenueRules[0] ?? {
      id: 'fallback',
      name: 'Default',
      status: 'ACTIVE',
      witel: 40,
      regional: 20,
      dws: 25,
      hq: 15,
      description: 'Default',
    };

    const revenueSplit = calculateRevenueSplitting(totalContract);
    const effectivePercentages = {
      percentage_witel: activeRule.witel,
      percentage_regional: activeRule.regional,
      percentage_dws: activeRule.dws,
      percentage_hq: activeRule.hq,
    };

    const nominal_witel = totalContract * (activeRule.witel / 100);
    const nominal_regional = totalContract * (activeRule.regional / 100);
    const nominal_dws = totalContract * (activeRule.dws / 100);
    const nominal_hq = totalContract * (activeRule.hq / 100);

    return {
      ...s,
      status: 'Draft',
      selected_scenario: selectedScenario,
      service_parameters: paramsWithTariff,
      revenue_splitting: {
        ...revenueSplit,
        ...effectivePercentages,
        nominal_witel,
        nominal_regional,
        nominal_dws,
        nominal_hq,
      },
      legal_review: s.legal_review?.status === 'ditolak'
        ? { ...s.legal_review!, status: 'pending', notes: '', reviewed_at: '' }
        : { reviewer_id: '', reviewer_name: '', notes: '', status: 'pending', reviewed_at: '', revision_history: s.legal_review?.revision_history ?? [] },
    };
  });
  appendAuditLog('simulate_tariff', 'simulation', simId, `Simulasi ${simId} dihitung dan siap dikirim ke Legal`);
};

const persistSimulation = async (simId: string): Promise<string> => {
  const simulation = getSimulation(simId);
  if (!simulation?.revenue_splitting) throw new Error('Jalankan simulasi terlebih dahulu');
  if (!getAuthToken()) return simId;
  let savedId = simId;
  if (!isBackendSimulationId(simId)) {
    const created = await apiRequest<{ id: string; sim_code: string }>('/simulations', {
      method: 'POST', body: JSON.stringify({ customerName: simulation.budget_input?.nama_pelanggan }),
    });
    savedId = created.id;
    _updateSim(simId, s => ({ ...s, id: savedId, sim_code: created.sim_code }));
  }
  const calculated = await apiRequest<Pick<Simulation, 'service_parameters' | 'revenue_splitting'>>('/simulations/' + savedId, { method: 'PUT', body: JSON.stringify(simulation) });
  _updateSim(savedId, s => ({ ...s, ...calculated }));
  return savedId;
};

const sendToLegal = async (simId: string) => {
  const token = getAuthToken();
  const simulation = _state.simulations.find(s => s.id === simId);

  if (token && simulation) {
    const calculated = await apiRequest<Pick<Simulation, 'service_parameters' | 'revenue_splitting'>>(`/simulations/${simId}`, {
      method: 'PUT',
      body: JSON.stringify({
        selected_scenario: simulation.selected_scenario,
        budget_input: simulation.budget_input,
        service_parameters: simulation.service_parameters,
        revenue_splitting: simulation.revenue_splitting,
      }),
    });
    _updateSim(simId, s => ({ ...s, ...calculated }));
    await apiRequest(`/simulations/${simId}/submit`, { method: 'POST' });
  }

  _updateSim(simId, s => ({
    ...s,
    status: 'Menunggu Legal',
    legal_unread: true,
    legal_review: {
      reviewer_id: '',
      reviewer_name: '',
      notes: '',
      status: 'pending',
      reviewed_at: '',
      revision_history: s.legal_review?.revision_history ?? [],
    },
  }));
  appendAuditLog('submit_for_review', 'simulation', simId, `Simulasi ${simId} dikirim ke Legal untuk review`);
  if (token) await refreshFromBackend();
};

const legalReview = async (simId: string, notes: string, decision: 'disetujui' | 'ditolak') => {
  const token = getAuthToken();
  if (token) {
    await apiRequest(`/simulations/${simId}/review`, {
      method: 'POST',
      body: JSON.stringify({ notes, decision: decision === 'disetujui' ? 'approve' : 'reject' }),
    });
  }

  _updateSim(simId, s => ({
    ...s,
    status: decision === 'disetujui' ? 'Disetujui' : 'Revisi',
    revision_count: decision === 'ditolak' ? s.revision_count + 1 : s.revision_count,
    legal_unread: false,
    legal_review: {
      reviewer_id: _state.currentUser!.id,
      reviewer_name: _state.currentUser!.name,
      notes,
      status: decision,
      reviewed_at: new Date().toISOString(),
      revision_history: [
        ...(s.legal_review?.revision_history ?? []),
        { date: new Date().toISOString(), status: decision, notes },
      ],
    },
  }));
  appendAuditLog(decision === 'disetujui' ? 'approve_simulation' : 'reject_simulation', 'simulation', simId, `Legal ${_state.currentUser?.name ?? 'unknown'} ${decision === 'disetujui' ? 'menyetujui' : 'menolak'} simulasi ${simId}`);
};

const finalizeSimulation = async (simId: string) => {
  const token = getAuthToken();
  if (token) {
    await apiRequest(`/simulations/${simId}/finalize`, { method: 'POST' });
  }

  _updateSim(simId, s => ({ ...s, status: 'Final', legal_unread: false }));
  appendAuditLog('finalize_simulation', 'simulation', simId, `Simulasi ${simId} difinalisasi`);
};

const updateStatus = (simId: string, status: SimulationStatus) =>
  _updateSim(simId, s => ({ ...s, status }));

/** Sales membatalkan simulasi — legal mendapat notifikasi unread */
const cancelSimulation = (simId: string, notes: string) => {
  const sim = _state.simulations.find(s => s.id === simId);
  // Hanya beri notifikasi ke legal jika simulasi pernah dikirim ke legal
  const wasSeenByLegal = sim && ['Menunggu Legal', 'Revisi', 'Disetujui'].includes(sim.status);
  _updateSim(simId, s => ({
    ...s,
    status: 'Dibatalkan',
    legal_unread: wasSeenByLegal ? true : false,
    cancelled_notes: notes,
  }));
};

/** Legal menandai simulasi sebagai sudah dibaca */
const markLegalViewed = (simId: string) =>
  _updateSim(simId, s => ({ ...s, legal_unread: false }));

// ── Products CRUD ─────────────────────────────────────────────
const addProduct = async (product: Omit<Product, 'id'>) => {
  try {
    const token = getAuthToken();
    if (token) {
      const created = await apiRequest<any>('/master/services', {
        method: 'POST',
        body: JSON.stringify({
          product_name: product.product_name,
          category: product.category,
          base_price: product.base_price,
          description: product.description,
        }),
      });

      const newProduct: Product = {
        id: created.id,
        product_name: created.product_name ?? created.name,
        category: created.category,
        base_price: Number(created.base_price ?? created.basePrice ?? 0),
        description: created.description ?? '',
      };
      _setState(s => ({ ...s, products: [...s.products, newProduct] }));
      return newProduct;
    }
  } catch {
    // fallback to local state below
  }

  const newProduct: Product = { ...product, id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` };
  _setState(s => ({ ...s, products: [...s.products, newProduct] }));
  return newProduct;
};
const updateProduct = async (product: Product) => {
  try {
    const token = getAuthToken();
    if (token) {
      const updated = await apiRequest<any>(`/master/services/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          product_name: product.product_name,
          category: product.category,
          base_price: product.base_price,
          description: product.description,
        }),
      });
      const normalized: Product = {
        id: updated.id,
        product_name: updated.product_name ?? updated.name,
        category: updated.category,
        base_price: Number(updated.base_price ?? updated.basePrice ?? 0),
        description: updated.description ?? '',
      };
      _setState(s => ({ ...s, products: s.products.map(p => p.id === product.id ? normalized : p) }));
      return normalized;
    }
  } catch {
    // fallback to local state below
  }

  _setState(s => ({ ...s, products: s.products.map(p => p.id === product.id ? product : p) }));
  return product;
};
const deleteProduct = async (id: string) => {
  try {
    const token = getAuthToken();
    if (token) {
      await apiRequest(`/master/services/${id}`, { method: 'DELETE' });
    }
  } catch {
    // fallback to local state below
  }

  _setState(s => ({ ...s, products: s.products.filter(p => p.id !== id) }));
};

// ── Hook ──────────────────────────────────────────────────────
export const useApp = () => {
  const state = useSyncExternalStore(_subscribe, _getSnapshot);
  return {
    currentUser: state.currentUser,
    simulations: state.simulations,
    products: state.products,
    revenueRules: state.revenueRules,
    auditLogs: state.auditLogs,
    login, logout,
    createSimulation, getSimulation,
    updateBudget, deleteBudget,
    saveBudget, deleteDraft,
    addServiceParameter, updateServiceParameter, removeServiceParameter,
    applyScenario,
    runSimulation, persistSimulation, sendToLegal, legalReview, finalizeSimulation, updateStatus,
    cancelSimulation, markLegalViewed,
    addProduct, updateProduct, deleteProduct,
  };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>{children}</>
);
