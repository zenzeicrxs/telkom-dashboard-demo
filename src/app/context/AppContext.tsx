import React, { useSyncExternalStore } from 'react';
import {
  User, Simulation, SimulationStatus, BudgetInput, ServiceParameter, Product,
  DUMMY_USERS, INITIAL_SIMULATIONS, DUMMY_PRODUCTS,
  calculateTariff, calculateRevenueSplitting, generateSimCode,
} from '../data/mockData';

interface AppState {
  currentUser: User | null;
  simulations: Simulation[];
  products: Product[];
}

const STORAGE_KEY_USER = 'telkom_presales_user';
const STORAGE_KEY_SIMS = 'telkom_presales_sims';
const STORAGE_KEY_PRODUCTS = 'telkom_presales_products';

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
  try { const r = localStorage.getItem(STORAGE_KEY_USER); if (r) currentUser = JSON.parse(r); } catch {}
  try { const r = localStorage.getItem(STORAGE_KEY_SIMS); if (r) simulations = migrateSims(JSON.parse(r)); } catch {}
  try { const r = localStorage.getItem(STORAGE_KEY_PRODUCTS); if (r) products = JSON.parse(r); } catch {}
  return { currentUser, simulations, products };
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
    if (_state.currentUser) localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(_state.currentUser));
    else localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.setItem(STORAGE_KEY_SIMS, JSON.stringify(_state.simulations));
    localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(_state.products));
  } catch {}
  _notify();
}

// ── Auth ──────────────────────────────────────────────────────
const login = (username: string, password: string): boolean => {
  const user = DUMMY_USERS.find(u => u.username === username && u.password === password);
  if (user) { _setState(s => ({ ...s, currentUser: user })); return true; }
  return false;
};
const logout = () => _setState(s => ({ ...s, currentUser: null }));

// ── Simulations ───────────────────────────────────────────────
const createSimulation = (): Simulation => {
  const nextIndex = _state.simulations.length + 1;
  const newSim: Simulation = {
    id: `sim-${Date.now()}`,
    sim_code: generateSimCode(nextIndex),
    sales_id: _state.currentUser!.id,
    sales_name: _state.currentUser!.name,
    status: 'Draft',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    service_parameters: [],
    revision_count: 0,
    legal_unread: false,
  };
  _setState(s => ({ ...s, simulations: [...s.simulations, newSim] }));
  return newSim;
};

const getSimulation = (id: string): Simulation | undefined =>
  _state.simulations.find(s => s.id === id);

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

const removeServiceParameter = (simId: string, paramId: string) =>
  _updateSim(simId, s => ({
    ...s, service_parameters: s.service_parameters.filter(p => p.id !== paramId),
  }));

const runSimulation = (simId: string) => {
  _updateSim(simId, s => {
    const paramsWithTariff = s.service_parameters.map(p => {
      const product = _state.products.find(pr => pr.id === p.product_id);
      const tarif_total = product
        ? calculateTariff(product.base_price, p.bandwidth, p.durasi_kontrak, p.sla, p.custom_price, p.discount_percent)
        : 0;
      return { ...p, tarif_total };
    });
    const totalContract = paramsWithTariff.reduce((sum, p) => sum + (p.tarif_total || 0), 0);
    return { ...s, service_parameters: paramsWithTariff, revenue_splitting: calculateRevenueSplitting(totalContract) };
  });
};

const sendToLegal = (simId: string) =>
  _updateSim(simId, s => ({
    ...s,
    status: 'Menunggu Legal',
    legal_unread: true,
    legal_review: s.legal_review?.status === 'ditolak'
      ? { ...s.legal_review!, status: 'pending', notes: '', reviewed_at: '' }
      : { reviewer_id: '', reviewer_name: '', notes: '', status: 'pending', reviewed_at: '', revision_history: s.legal_review?.revision_history ?? [] },
  }));

const legalReview = (simId: string, notes: string, decision: 'disetujui' | 'ditolak') =>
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

const finalizeSimulation = (simId: string) =>
  _updateSim(simId, s => ({ ...s, status: 'Final', legal_unread: false }));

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
const addProduct = (product: Omit<Product, 'id'>) => {
  const newProduct: Product = { ...product, id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` };
  _setState(s => ({ ...s, products: [...s.products, newProduct] }));
};
const updateProduct = (product: Product) =>
  _setState(s => ({ ...s, products: s.products.map(p => p.id === product.id ? product : p) }));
const deleteProduct = (id: string) =>
  _setState(s => ({ ...s, products: s.products.filter(p => p.id !== id) }));

// ── Hook ──────────────────────────────────────────────────────
export const useApp = () => {
  const state = useSyncExternalStore(_subscribe, _getSnapshot);
  return {
    currentUser: state.currentUser,
    simulations: state.simulations,
    products: state.products,
    login, logout,
    createSimulation, getSimulation,
    updateBudget, deleteBudget,
    addServiceParameter, updateServiceParameter, removeServiceParameter,
    runSimulation, sendToLegal, legalReview, finalizeSimulation, updateStatus,
    cancelSimulation, markLegalViewed,
    addProduct, updateProduct, deleteProduct,
  };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>{children}</>
);