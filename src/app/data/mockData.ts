// ============================================================
// TYPES & INTERFACES
// ============================================================

export type SimulationStatus =
  | 'Draft'
  | 'Simulated'
  | 'Submitted'
  | 'Menunggu Legal'
  | 'Under Review'
  | 'Revisi'
  | 'Revision Required'
  | 'Disetujui'
  | 'Approved'
  | 'Final'
  | 'Completed'
  | 'Dibatalkan';
export type UserRole = 'sales' | 'legal' | 'admin';

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  name: string;
  unit: string;
  email: string;
}

export interface Product {
  id: string;
  product_name: string;
  category: string;
  base_price: number; // IDR per Mbps per month
  description: string;
}

export interface BudgetInput {
  pagu_anggaran: number;
  tanggal_pengajuan: string; // ISO date string: "YYYY-MM-DD"
  nama_pelanggan: string;
  sektor: string;
  lokasi: string;
  keterangan: string;
  nomor_pengajuan: string;
}

export interface ServiceParameter {
  id: string;
  product_id: string;
  bandwidth: number;
  sla: 95 | 97 | 99;
  durasi_kontrak: number;
  komponen_layanan_lain: string;
  tarif_total?: number;
  custom_price?: number;     // Override harga per Mbps/bln (opsional)
  discount_percent?: number; // Diskon dalam persen 0-100 (opsional)
}

export interface RevenueSplitting {
  total_contract: number;
  percentage_witel: number;
  percentage_regional: number;
  percentage_dws: number;
  percentage_hq: number;
  nominal_witel: number;
  nominal_regional: number;
  nominal_dws: number;
  nominal_hq: number;
}

export interface LegalReview {
  reviewer_id: string;
  reviewer_name: string;
  notes: string;
  status: 'pending' | 'disetujui' | 'ditolak';
  reviewed_at: string;
  revision_history: { date: string; status: string; notes: string }[];
}

export const scenarioLabels = {
  standard: 'Konfigurasi Utama',
  efficient: 'Efisiensi',
  premium: 'Premium',
  negotiated: 'Negosiasi',
} as const;

export interface Simulation {
  selected_scenario?: keyof typeof scenarioLabels | null;
  id: string;
  sim_code: string;
  sales_id: string;
  sales_name: string;
  status: SimulationStatus;
  created_at: string;
  updated_at: string;
  budget_input?: BudgetInput;
  service_parameters: ServiceParameter[];
  revenue_splitting?: RevenueSplitting;
  legal_review?: LegalReview;
  revision_count: number;
  legal_unread?: boolean;     // true = ada notifikasi baru untuk tim legal
  cancelled_notes?: string;  // Catatan ketika simulasi dibatalkan
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  entity_type: 'simulation' | 'customer' | 'service' | 'user' | 'document';
  entity_id?: string;
  details: string;
  created_at: string;
}

// ============================================================
// CONSTANTS
// ============================================================

export const SLA_MODIFIER: Record<number, number> = {
  95: 1.00,
  97: 1.10,
  99: 1.20,
};

export const REVENUE_SPLIT = {
  witel: 0.40,
  regional: 0.20,
  dws: 0.25,
  hq: 0.15,
};

export const SEKTOR_OPTIONS = [
  'Pemerintahan', 'Pendidikan', 'Perbankan & Keuangan',
  'Manufaktur', 'Energi & Pertambangan', 'Retail & Distribusi',
  'Kesehatan', 'Properti', 'Transportasi & Logistik', 'BUMN/BUMD', 'Lainnya'
];

export const STATUS_COLORS: Record<SimulationStatus, string> = {
  'Draft': 'bg-gray-100 text-gray-700',
  'Simulated': 'bg-sky-100 text-sky-700',
  'Submitted': 'bg-violet-100 text-violet-700',
  'Menunggu Legal': 'bg-amber-100 text-amber-700',
  'Under Review': 'bg-amber-100 text-amber-700',
  'Revisi': 'bg-orange-100 text-orange-700',
  'Revision Required': 'bg-orange-100 text-orange-700',
  'Disetujui': 'bg-green-100 text-green-700',
  'Approved': 'bg-emerald-100 text-emerald-700',
  'Final': 'bg-blue-100 text-blue-700',
  'Completed': 'bg-indigo-100 text-indigo-700',
  'Dibatalkan': 'bg-slate-100 text-slate-500',
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR',
    minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(amount);
};

export const formatNumber = (n: number): string =>
  new Intl.NumberFormat('id-ID').format(n);

/** Harga efektif setelah custom price dan diskon */
export const getEffectivePrice = (
  basePrice: number, customPrice?: number, discountPercent?: number
): number => {
  const price = customPrice !== undefined ? customPrice : basePrice;
  return price * (1 - (discountPercent ?? 0) / 100);
};

export const calculateTariff = (
  basePrice: number, bandwidth: number, durasi: number, sla: number,
  customPrice?: number, discountPercent?: number
): number => {
  const effectivePrice = getEffectivePrice(basePrice, customPrice, discountPercent);
  return effectivePrice * bandwidth * durasi * (SLA_MODIFIER[sla] ?? 1.0);
};

export const calculateRevenueSplitting = (totalContract: number): RevenueSplitting => ({
  total_contract: totalContract,
  percentage_witel: 40,
  percentage_regional: 20,
  percentage_dws: 25,
  percentage_hq: 15,
  nominal_witel: totalContract * REVENUE_SPLIT.witel,
  nominal_regional: totalContract * REVENUE_SPLIT.regional,
  nominal_dws: totalContract * REVENUE_SPLIT.dws,
  nominal_hq: totalContract * REVENUE_SPLIT.hq,
});

export const generateSimCode = (index: number): string =>
  `SIM-${String(index).padStart(3, '0')}`;

// ============================================================
// DUMMY DATA
// ============================================================

export const DUMMY_USERS: User[] = [
  {
    id: 'user-001',
    username: 'sales01',
    password: 'Password123',
    role: 'sales',
    name: 'Ahmad Fauzan',
    unit: 'Account Management Witel Sulbagsel',
    email: 'ahmad.fauzan@telkom.co.id',
  },
  {
    id: 'user-002',
    username: 'legal01',
    password: 'Password123',
    role: 'legal',
    name: 'Siti Rahmawati',
    unit: 'Tim Legal & Compliance Witel Sulbagsel',
    email: 'siti.rahmawati@telkom.co.id',
  },
  {
    id: 'user-003',
    username: 'admin01',
    password: 'Password123',
    role: 'admin',
    name: 'Admin Telkom DSS',
    unit: 'Administrasi Sistem & Master Data',
    email: 'admin.dss@telkom.co.id',
  },
];

export const DUMMY_PRODUCTS: Product[] = [
  { id: 'p-01', product_name: 'Metro Ethernet', category: 'Konektivitas Enterprise', base_price: 450000, description: 'Layanan koneksi ethernet metropolitan berkecepatan tinggi untuk enterprise.' },
  { id: 'p-02', product_name: 'VPN IP MPLS', category: 'Konektivitas Enterprise', base_price: 620000, description: 'Virtual Private Network berbasis IP MPLS untuk keamanan dan QoS terjamin.' },
  { id: 'p-03', product_name: 'Astinet (Dedicated Internet)', category: 'Internet Enterprise', base_price: 820000, description: 'Akses internet dedicated dengan bandwidth terjamin untuk korporasi besar.' },
  { id: 'p-04', product_name: 'IndiHome Bisnis', category: 'Internet SME', base_price: 350000, description: 'Paket internet bisnis untuk UKM dengan harga kompetitif.' },
  { id: 'p-05', product_name: 'Dedicated Internet Access (DIA)', category: 'Internet Enterprise', base_price: 900000, description: 'Akses internet eksklusif dengan SLA premium untuk operasional kritis.' },
  { id: 'p-06', product_name: 'VSAT Prima', category: 'Satelit', base_price: 1250000, description: 'Layanan komunikasi satelit untuk daerah terpencil atau remote site.' },
  { id: 'p-07', product_name: 'CloudX - Cloud Managed Service', category: 'Cloud & Data Center', base_price: 780000, description: 'Layanan cloud managed service terintegrasi dari Telkom Indonesia.' },
  { id: 'p-08', product_name: 'DRC (Disaster Recovery Center)', category: 'Cloud & Data Center', base_price: 1550000, description: 'Pusat pemulihan bencana untuk menjamin kelangsungan bisnis.' },
  { id: 'p-09', product_name: 'CDN (Content Delivery Network)', category: 'Media & Konten', base_price: 420000, description: 'Jaringan distribusi konten untuk performa web/app yang optimal.' },
  { id: 'p-10', product_name: 'WiFi Managed Service', category: 'Wireless', base_price: 320000, description: 'Solusi WiFi terkelola untuk gedung perkantoran dan kampus.' },
  { id: 'p-11', product_name: 'Colocation Service', category: 'Cloud & Data Center', base_price: 2100000, description: 'Penyewaan ruang server di data center Telkom bereputasi tinggi.' },
  { id: 'p-12', product_name: 'L2 Access (Layer 2)', category: 'Konektivitas Enterprise', base_price: 390000, description: 'Koneksi Layer 2 untuk inter-office connectivity.' },
  { id: 'p-13', product_name: 'L3 Access (Layer 3)', category: 'Konektivitas Enterprise', base_price: 435000, description: 'Koneksi Layer 3 dengan routing untuk multi-site enterprise.' },
  { id: 'p-14', product_name: 'SIP Trunk', category: 'Komunikasi Suara', base_price: 510000, description: 'Layanan SIP Trunk untuk integrasi telekomunikasi suara enterprise.' },
  { id: 'p-15', product_name: 'OTT Partnership', category: 'Platform Digital', base_price: 660000, description: 'Platform OTT (Over-The-Top) untuk layanan digital enterprise.' },
  { id: 'p-16', product_name: 'IoT Telkom Platform', category: 'IoT & Smart Solution', base_price: 570000, description: 'Platform IoT terintegrasi untuk smart city dan industrial IoT.' },
  { id: 'p-17', product_name: 'SD-WAN (Software-Defined WAN)', category: 'Konektivitas Enterprise', base_price: 720000, description: 'WAN berbasis software untuk manajemen jaringan terpusat dan fleksibel.' },
  { id: 'p-18', product_name: 'IP Transit', category: 'Internet Enterprise', base_price: 870000, description: 'Layanan IP Transit internasional untuk ISP dan enterprise besar.' },
  { id: 'p-19', product_name: 'Smart Office Solution', category: 'IoT & Smart Solution', base_price: 490000, description: 'Solusi kantor pintar terintegrasi (WiFi, VoIP, CCTV, akses kontrol).' },
  { id: 'p-20', product_name: 'Hybrid Cloud', category: 'Cloud & Data Center', base_price: 1120000, description: 'Solusi cloud hibrida menggabungkan infrastruktur on-premise dan cloud.' },
  { id: 'p-21', product_name: 'Virtual Server (VPS Enterprise)', category: 'Cloud & Data Center', base_price: 930000, description: 'Server virtual untuk kebutuhan aplikasi enterprise skala menengah.' },
  { id: 'p-22', product_name: 'Video Conferencing Platform', category: 'Kolaborasi Digital', base_price: 615000, description: 'Platform konferensi video HD untuk rapat virtual tim enterprise.' },
];

// ============================================================
// INITIAL SIMULATIONS
// ============================================================

const sp1: ServiceParameter[] = [
  {
    id: 'sp-001',
    product_id: 'p-01',
    bandwidth: 100,
    sla: 99,
    durasi_kontrak: 24,
    komponen_layanan_lain: 'CPE, Instalasi, Maintenance',
    tarif_total: calculateTariff(450000, 100, 24, 99),
  }
];
const rev1 = calculateRevenueSplitting(sp1.reduce((s, p) => s + (p.tarif_total || 0), 0));

const sp2: ServiceParameter[] = [
  {
    id: 'sp-002',
    product_id: 'p-02',
    bandwidth: 50,
    sla: 97,
    durasi_kontrak: 36,
    komponen_layanan_lain: 'CPE, Konfigurasi VPN, Support 24/7',
    tarif_total: calculateTariff(620000, 50, 36, 97),
  },
  {
    id: 'sp-003',
    product_id: 'p-03',
    bandwidth: 20,
    sla: 97,
    durasi_kontrak: 36,
    komponen_layanan_lain: 'Modem, Monitoring',
    tarif_total: calculateTariff(820000, 20, 36, 97),
  }
];
const rev2 = calculateRevenueSplitting(sp2.reduce((s, p) => s + (p.tarif_total || 0), 0));

const sp3: ServiceParameter[] = [
  {
    id: 'sp-004',
    product_id: 'p-05',
    bandwidth: 30,
    sla: 95,
    durasi_kontrak: 12,
    komponen_layanan_lain: 'Router, Instalasi',
    tarif_total: calculateTariff(900000, 30, 12, 95),
  }
];
const rev3 = calculateRevenueSplitting(sp3.reduce((s, p) => s + (p.tarif_total || 0), 0));

export const INITIAL_SIMULATIONS: Simulation[] = [
  {
    id: 'sim-001',
    sim_code: 'SIM-001',
    sales_id: 'user-001',
    sales_name: 'Ahmad Fauzan',
    status: 'Final',
    created_at: '2026-01-15T08:30:00',
    updated_at: '2026-02-10T14:20:00',
    revision_count: 0,
    legal_unread: false,
    budget_input: {
      pagu_anggaran: 2000000000,
      tanggal_pengajuan: '2026-01-15',
      nama_pelanggan: 'PT Semen Tonasa',
      sektor: 'Manufaktur',
      lokasi: 'Pangkep, Sulawesi Selatan',
      keterangan: 'Pengadaan layanan konektivitas enterprise untuk operasional pabrik semen',
      nomor_pengajuan: 'TN/PRE-SALES/2026/001',
    },
    service_parameters: sp1,
    revenue_splitting: rev1,
    legal_review: {
      reviewer_id: 'user-002',
      reviewer_name: 'Siti Rahmawati',
      notes: 'Dokumen lengkap dan sesuai ketentuan. Semua parameter layanan telah memenuhi standar teknis Telkom. Disetujui untuk dilanjutkan.',
      status: 'disetujui',
      reviewed_at: '2026-02-08T10:45:00',
      revision_history: [],
    }
  },
  {
    id: 'sim-002',
    sim_code: 'SIM-002',
    sales_id: 'user-001',
    sales_name: 'Ahmad Fauzan',
    status: 'Menunggu Legal',
    created_at: '2026-02-20T09:00:00',
    updated_at: '2026-03-01T11:15:00',
    revision_count: 0,
    legal_unread: true,
    budget_input: {
      pagu_anggaran: 5000000000,
      tanggal_pengajuan: '2026-02-20',
      nama_pelanggan: 'Pemerintah Provinsi Sulawesi Selatan',
      sektor: 'Pemerintahan',
      lokasi: 'Makassar, Sulawesi Selatan',
      keterangan: 'Pengadaan infrastruktur jaringan terpadu untuk sistem e-Government Pemprov Sulsel',
      nomor_pengajuan: 'TN/PRE-SALES/2026/002',
    },
    service_parameters: sp2,
    revenue_splitting: rev2,
    legal_review: {
      reviewer_id: '',
      reviewer_name: '',
      notes: '',
      status: 'pending',
      reviewed_at: '',
      revision_history: [],
    }
  },
  {
    id: 'sim-003',
    sim_code: 'SIM-003',
    sales_id: 'user-001',
    sales_name: 'Ahmad Fauzan',
    status: 'Revisi',
    created_at: '2026-03-05T13:00:00',
    updated_at: '2026-03-18T16:30:00',
    revision_count: 1,
    legal_unread: false,
    budget_input: {
      pagu_anggaran: 1500000000,
      tanggal_pengajuan: '2026-03-05',
      nama_pelanggan: 'PT Bank Sulselbar',
      sektor: 'Perbankan & Keuangan',
      lokasi: 'Makassar, Sulawesi Selatan',
      keterangan: 'Layanan dedicated internet untuk operasional perbankan digital',
      nomor_pengajuan: 'TN/PRE-SALES/2026/003',
    },
    service_parameters: sp3,
    revenue_splitting: rev3,
    legal_review: {
      reviewer_id: 'user-002',
      reviewer_name: 'Siti Rahmawati',
      notes: 'Perlu revisi pada bagian SLA dan bandwidth. SLA 95% tidak sesuai untuk layanan perbankan — minimal SLA 99%. Mohon disesuaikan dan resubmit.',
      status: 'ditolak',
      reviewed_at: '2026-03-17T09:20:00',
      revision_history: [
        {
          date: '2026-03-17T09:20:00',
          status: 'ditolak',
          notes: 'SLA 95% tidak sesuai untuk layanan perbankan — minimal SLA 99%. Mohon disesuaikan.'
        }
      ],
    }
  },
];