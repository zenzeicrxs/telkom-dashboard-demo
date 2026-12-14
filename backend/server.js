import { calculateServer, validateRule } from './calculation.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'telkom-pre-sales-demo-secret';

app.use(cors());
app.use(express.json());

const sanitizeUser = (user) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  name: user.name,
  role: user.role,
  unit: user.unit,
});

const normalizeService = (item) => ({
  id: item.id,
  product_name: item.name,
  category: item.category,
  base_price: Number(item.basePrice),
  description: item.description || '',
});

const hasSavedBudget = (simulation) => simulation.budget !== null
  && simulation.budget !== undefined
  && Number(simulation.budget) > 0;

const getRevisionCount = (legalReview) => normalizeRevisionHistory(legalReview?.revisionHistory)
  .filter((entry) => ['rejected', 'ditolak'].includes(String(entry.status).toLowerCase())).length;

const normalizeRevisionHistory = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [];
    }
  }
  return [value];
};

const normalizeSimulation = (simulation) => ({
  id: simulation.id,
  sim_code: simulation.simCode,
  sales_id: simulation.salesId,
  sales_name: simulation.sales?.name || simulation.salesId,
  selected_scenario: simulation.selectedScenario,
  status: simulation.status,
  created_at: simulation.createdAt,
  updated_at: simulation.updatedAt,
  budget_input: hasSavedBudget(simulation) ? {
    pagu_anggaran: Number(simulation.budget),
    tanggal_pengajuan: new Date(simulation.createdAt).toISOString().slice(0, 10),
    nama_pelanggan: simulation.customerName || '',
    sektor: 'Umum',
    lokasi: simulation.location || '',
    keterangan: simulation.notes || '',
    nomor_pengajuan: simulation.simCode,
  } : undefined,
  service_parameters: (simulation.items || []).map((item) => ({
    id: item.id,
    product_id: item.serviceCode,
    bandwidth: item.bandwidth,
    sla: item.sla,
    durasi_kontrak: item.durationMonths,
    komponen_layanan_lain: item.notes || '',
    tarif_total: item.tariffTotal ? Number(item.tariffTotal) : 0,    custom_price: item.customPrice != null ? Number(item.customPrice) : undefined,    discount_percent: item.discountPercent != null ? Number(item.discountPercent) : undefined,
  })),
  revenue_splitting: simulation.revenueSplit ? {
    total_contract: Number(simulation.revenueSplit.totalContract),
    percentage_witel: simulation.revenueSplit.percentageWitel,
    percentage_regional: simulation.revenueSplit.percentageRegional,
    percentage_dws: simulation.revenueSplit.percentageDws,
    percentage_hq: simulation.revenueSplit.percentageHq,
    nominal_witel: Number(simulation.revenueSplit.nominalWitel),
    nominal_regional: Number(simulation.revenueSplit.nominalRegional),
    nominal_dws: Number(simulation.revenueSplit.nominalDws),
    nominal_hq: Number(simulation.revenueSplit.nominalHq),
  } : undefined,
  legal_review: simulation.legalReview ? {
    reviewer_id: simulation.legalReview.reviewerId || '',
    reviewer_name: simulation.legalReview.reviewerId || '',
    notes: simulation.legalReview.notes || '',
    status: simulation.legalReview.status,
    reviewed_at: simulation.legalReview.reviewedAt ? simulation.legalReview.reviewedAt.toISOString() : '',
    revision_history: Array.isArray(simulation.legalReview.revisionHistory) ? simulation.legalReview.revisionHistory : (simulation.legalReview.revisionHistory ? [simulation.legalReview.revisionHistory] : []),
  } : undefined,
  revision_count: getRevisionCount(simulation.legalReview),
  legal_unread: ['SUBMITTED', 'MENUNGGU_LEGAL', 'UNDER_REVIEW'].includes(simulation.status),
});

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token tidak ditemukan' });
  }

  try {
    const token = authHeader.replace('Bearer ', '');
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      return res.status(401).json({ message: 'User tidak valid' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token tidak valid' });
  }
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Telkom Pre-Sales Backend' });
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ message: 'Username dan password wajib diisi' });
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    return res.status(401).json({ message: 'Username atau password salah' });
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    return res.status(401).json({ message: 'Username atau password salah' });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: 'login',
      entityType: 'user',
      entityId: user.id,
      details: `${user.name} berhasil login ke sistem`,
    },
  });

  res.json({
    token,
    user: sanitizeUser(user),
  });
});

app.get('/api/users', authMiddleware, async (req, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(users.map(sanitizeUser));
});

app.get('/api/products', authMiddleware, async (req, res) => {
  const products = await prisma.service.findMany({ orderBy: { name: 'asc' } });
  res.json(products.map(normalizeService));
});

app.get('/api/master/services', authMiddleware, async (req, res) => {
  const services = await prisma.service.findMany({ orderBy: { name: 'asc' } });
  res.json(services.map(normalizeService));
});

app.post('/api/master/services', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Hanya admin yang berwenang' });
  const { product_name, category, base_price, description } = req.body || {};
  if (!product_name || !category || !base_price) {
    return res.status(400).json({ message: 'Nama produk, kategori, dan harga wajib diisi' });
  }

  const item = await prisma.service.create({
    data: {
      code: `SERVICE-${Date.now()}`,
      name: product_name,
      category,
      basePrice: base_price,
      description: description || '',
    },
  });

  res.status(201).json(normalizeService(item));
});

app.put('/api/master/services/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Hanya admin yang berwenang' });
  const { product_name, category, base_price, description } = req.body || {};
  const item = await prisma.service.update({
    where: { id: req.params.id },
    data: {
      name: product_name || undefined,
      category: category || undefined,
      basePrice: base_price !== undefined ? base_price : undefined,
      description: description !== undefined ? description : undefined,
    },
  });
  res.json(normalizeService(item));
});

app.delete('/api/master/services/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Hanya admin yang berwenang' });
  await prisma.service.delete({ where: { id: req.params.id } });
  res.json({ message: 'Produk berhasil dihapus' });
});

app.get('/api/revenue-rules', authMiddleware, async (req, res) => {
  const rules = await prisma.revenueSplitRule.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(rules.map((rule) => ({
    id: rule.id,
    name: rule.name,
    status: rule.status,
    witel: rule.witel,
    regional: rule.regional,
    dws: rule.dws,
    hq: rule.hq,
    description: rule.description,
  })));
});

app.post('/api/revenue-rules', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Hanya admin dapat mengubah aturan' });
  try { validateRule(req.body); } catch (error) { return res.status(400).json({ message: error.message }); }
  const { name, witel, regional, dws, hq, description } = req.body || {};
  if (!name || witel === undefined || regional === undefined || dws === undefined || hq === undefined) {
    return res.status(400).json({ message: 'Nama dan semua persentase wajib diisi' });
  }

  const rule = await prisma.revenueSplitRule.create({
    data: {
      name,
      witel: Number(witel),
      regional: Number(regional),
      dws: Number(dws),
      hq: Number(hq),
      description: description || '',
    },
  });

  res.status(201).json({
    id: rule.id,
    name: rule.name,
    status: rule.status,
    witel: rule.witel,
    regional: rule.regional,
    dws: rule.dws,
    hq: rule.hq,
    description: rule.description,
  });
});

app.put('/api/revenue-rules/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Hanya admin dapat mengubah aturan' });
  const existing = await prisma.revenueSplitRule.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ message: 'Aturan tidak ditemukan' });
  try { validateRule({ ...existing, ...req.body }); } catch (error) { return res.status(400).json({ message: error.message }); }
  const { name, witel, regional, dws, hq, description, status } = req.body || {};
  const rule = await prisma.revenueSplitRule.update({
    where: { id: req.params.id },
    data: {
      name: name || undefined,
      status: status || undefined,
      witel: witel !== undefined ? Number(witel) : undefined,
      regional: regional !== undefined ? Number(regional) : undefined,
      dws: dws !== undefined ? Number(dws) : undefined,
      hq: hq !== undefined ? Number(hq) : undefined,
      description: description !== undefined ? description : undefined,
    },
  });

  res.json({
    id: rule.id,
    name: rule.name,
    status: rule.status,
    witel: rule.witel,
    regional: rule.regional,
    dws: rule.dws,
    hq: rule.hq,
    description: rule.description,
  });
});

app.delete('/api/revenue-rules/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Hanya admin yang berwenang' });
  await prisma.revenueSplitRule.delete({ where: { id: req.params.id } });
  res.json({ message: 'Rule revenue split berhasil dihapus' });
});

app.get('/api/simulations', authMiddleware, async (req, res) => {
  const sims = await prisma.simulation.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      sales: true,
      items: true,
      revenueSplit: true,
      legalReview: { include: { reviewer: true } },
    },
  });

  res.json(sims.map((sim) => ({
    id: sim.id,
    sim_code: sim.simCode,
    sales_id: sim.salesId,
    sales_name: sim.sales?.name || sim.salesId,
    selected_scenario: sim.selectedScenario,
    status: sim.status,
    created_at: sim.createdAt,
    updated_at: sim.updatedAt,
    budget_input: hasSavedBudget(sim) ? {
      pagu_anggaran: Number(sim.budget),
      tanggal_pengajuan: new Date(sim.createdAt).toISOString().slice(0, 10),
      nama_pelanggan: sim.customerName || '',
      sektor: 'Umum',
      lokasi: sim.location || '',
      keterangan: sim.notes || '',
      nomor_pengajuan: sim.simCode,
    } : undefined,
    service_parameters: sim.items.map((item) => ({
      id: item.id,
      product_id: item.serviceCode,
      bandwidth: item.bandwidth,
      sla: item.sla,
      durasi_kontrak: item.durationMonths,
      komponen_layanan_lain: item.notes || '',
      tarif_total: item.tariffTotal ? Number(item.tariffTotal) : 0,      custom_price: item.customPrice != null ? Number(item.customPrice) : undefined,      discount_percent: item.discountPercent != null ? Number(item.discountPercent) : undefined,
    })),
    revenue_splitting: sim.revenueSplit ? {
      total_contract: Number(sim.revenueSplit.totalContract),
      percentage_witel: sim.revenueSplit.percentageWitel,
      percentage_regional: sim.revenueSplit.percentageRegional,
      percentage_dws: sim.revenueSplit.percentageDws,
      percentage_hq: sim.revenueSplit.percentageHq,
      nominal_witel: Number(sim.revenueSplit.nominalWitel),
      nominal_regional: Number(sim.revenueSplit.nominalRegional),
      nominal_dws: Number(sim.revenueSplit.nominalDws),
      nominal_hq: Number(sim.revenueSplit.nominalHq),
    } : undefined,
    legal_review: sim.legalReview ? {
      reviewer_id: sim.legalReview.reviewerId || '',
      reviewer_name: sim.legalReview.reviewerId || '',
      notes: sim.legalReview.notes || '',
      status: sim.legalReview.status,
      reviewed_at: sim.legalReview.reviewedAt ? sim.legalReview.reviewedAt.toISOString() : '',
      revision_history: normalizeRevisionHistory(sim.legalReview.revisionHistory),
    } : undefined,
    revision_count: getRevisionCount(sim.legalReview),
    legal_unread: ['SUBMITTED', 'MENUNGGU_LEGAL', 'UNDER_REVIEW'].includes(sim.status),
  })));
});

app.post('/api/simulations', authMiddleware, async (req, res) => {
  if (req.user.role !== 'SALES') {
    return res.status(403).json({ message: 'Hanya sales yang dapat membuat simulasi' });
  }

  const { customerName, location, notes, budget } = req.body || {};
  const simCode = `SIM-${Date.now().toString().slice(-6)}`;

  const simulation = await prisma.simulation.create({
    data: {
      simCode,
      salesId: req.user.id,
      customerName: customerName || 'Customer Baru',
      location: location || '',
      budget: budget ? budget : 0,
      notes: notes || '',
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: req.user.id,
      simulationId: simulation.id,
      action: 'create_simulation',
      entityType: 'simulation',
      entityId: simulation.id,
      details: `Simulasi ${simCode} dibuat oleh ${req.user.name}`,
    },
  });

  res.status(201).json({ id: simulation.id, sim_code: simulation.simCode });
});

app.put('/api/simulations/:id/draft', authMiddleware, async (req, res) => {
  const { budget_input } = req.body || {};
  const simulation = await prisma.simulation.findUnique({ where: { id: req.params.id } });

  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }
  if (req.user.role !== 'SALES' || simulation.salesId !== req.user.id) {
    return res.status(403).json({ message: 'Hanya sales pemilik simulasi yang dapat menyimpan draft' });
  }
  if (!['DRAFT', 'SIMULATED', 'REVISION_REQUIRED', 'REVISI'].includes(simulation.status)) {
    return res.status(400).json({ message: 'Status simulasi tidak dapat disimpan sebagai draft' });
  }

  const saved = await prisma.simulation.update({
    where: { id: simulation.id },
    data: {
      customerName: budget_input?.nama_pelanggan || '',
      location: budget_input?.lokasi || '',
      notes: budget_input?.keterangan || '',
      budget: budget_input?.pagu_anggaran ? Number(budget_input.pagu_anggaran) : 0,
    },
  });

  res.json({ message: 'Draft berhasil disimpan', id: saved.id, sim_code: saved.simCode });
});

app.delete('/api/simulations/:id/draft', authMiddleware, async (req, res) => {
  const simulation = await prisma.simulation.findUnique({ where: { id: req.params.id } });

  if (!simulation) {
    return res.status(404).json({ message: 'Draft tidak ditemukan' });
  }
  if (req.user.role !== 'SALES' || simulation.salesId !== req.user.id) {
    return res.status(403).json({ message: 'Hanya sales pemilik draft yang dapat menghapusnya' });
  }
  if (!['DRAFT', 'SIMULATED', 'REVISI', 'REVISION_REQUIRED'].includes(simulation.status)) {
    return res.status(400).json({ message: 'Hanya simulasi yang belum disetujui Legal yang dapat dihapus' });
  }

  await prisma.simulation.delete({ where: { id: simulation.id } });
  res.json({ message: 'Draft berhasil dihapus', id: simulation.id });
});

app.get('/api/simulations/:id', authMiddleware, async (req, res) => {
  const simulation = await prisma.simulation.findUnique({
    where: { id: req.params.id },
    include: {
      sales: true,
      items: true,
      revenueSplit: true,
      legalReview: { include: { reviewer: true } },
    },
  });

  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }

  res.json({
    id: simulation.id,
    sim_code: simulation.simCode,
    sales_id: simulation.salesId,
    sales_name: simulation.sales?.name || simulation.salesId,
    selected_scenario: simulation.selectedScenario,
    status: simulation.status,
    created_at: simulation.createdAt,
    updated_at: simulation.updatedAt,
    budget_input: hasSavedBudget(simulation) ? {
      pagu_anggaran: Number(simulation.budget),
      tanggal_pengajuan: new Date(simulation.createdAt).toISOString().slice(0, 10),
      nama_pelanggan: simulation.customerName || '',
      sektor: 'Umum',
      lokasi: simulation.location || '',
      keterangan: simulation.notes || '',
      nomor_pengajuan: simulation.simCode,
    } : undefined,
    service_parameters: simulation.items.map((item) => ({
      id: item.id,
      product_id: item.serviceCode,
      bandwidth: item.bandwidth,
      sla: item.sla,
      durasi_kontrak: item.durationMonths,
      komponen_layanan_lain: item.notes || '',
      tarif_total: item.tariffTotal ? Number(item.tariffTotal) : 0,      custom_price: item.customPrice != null ? Number(item.customPrice) : undefined,      discount_percent: item.discountPercent != null ? Number(item.discountPercent) : undefined,
    })),
    revenue_splitting: simulation.revenueSplit ? {
      total_contract: Number(simulation.revenueSplit.totalContract),
      percentage_witel: simulation.revenueSplit.percentageWitel,
      percentage_regional: simulation.revenueSplit.percentageRegional,
      percentage_dws: simulation.revenueSplit.percentageDws,
      percentage_hq: simulation.revenueSplit.percentageHq,
      nominal_witel: Number(simulation.revenueSplit.nominalWitel),
      nominal_regional: Number(simulation.revenueSplit.nominalRegional),
      nominal_dws: Number(simulation.revenueSplit.nominalDws),
      nominal_hq: Number(simulation.revenueSplit.nominalHq),
    } : undefined,
    legal_review: simulation.legalReview ? {
      reviewer_id: simulation.legalReview.reviewerId || '',
      reviewer_name: simulation.legalReview.reviewer?.name || '',
      notes: simulation.legalReview.notes || '',
      status: simulation.legalReview.status,
      reviewed_at: simulation.legalReview.reviewedAt ? simulation.legalReview.reviewedAt.toISOString() : '',
      revision_history: normalizeRevisionHistory(simulation.legalReview.revisionHistory),
    } : undefined,
    revision_count: getRevisionCount(simulation.legalReview),
    legal_unread: ['SUBMITTED', 'MENUNGGU_LEGAL', 'UNDER_REVIEW'].includes(simulation.status),
  });
});

app.put('/api/simulations/:id', authMiddleware, async (req, res) => {
  const { budget_input } = req.body || {};
  const selectedScenario = req.body?.selected_scenario;
  if (selectedScenario != null && !['standard', 'efficient', 'premium', 'negotiated'].includes(selectedScenario)) {
    return res.status(400).json({ message: 'Skenario tidak dikenal' });
  }
  let { service_parameters = [] } = req.body || {};
  let revenue_splitting;
  const simulation = await prisma.simulation.findUnique({ where: { id: req.params.id } });

  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }

  if (req.user.role !== 'SALES' || simulation.salesId !== req.user.id) {
    return res.status(403).json({ message: 'Hanya sales pemilik simulasi yang dapat menyimpan data' });
  }

  if (!budget_input || !Array.isArray(service_parameters) || service_parameters.length === 0) {
    return res.status(400).json({ message: 'Pagu, parameter layanan, dan hasil simulasi wajib lengkap' });
  }

  if (!['DRAFT', 'SIMULATED', 'REVISI', 'REVISION_REQUIRED'].includes(simulation.status)) {
    return res.status(409).json({ message: 'Simulasi yang sudah diajukan tidak dapat diubah' });
  }
  try {
    const [products, rule] = await Promise.all([
      prisma.service.findMany(),
      prisma.revenueSplitRule.findFirst({ where: { status: 'ACTIVE' }, orderBy: { createdAt: 'desc' } }),
    ]);
    const calculated = calculateServer(service_parameters, products, rule, budget_input.pagu_anggaran);
    service_parameters = calculated.items;
    revenue_splitting = calculated.split;
  } catch (error) { return res.status(400).json({ message: error.message }); }

  await prisma.$transaction(async (transaction) => {
    await transaction.simulation.update({
      where: { id: simulation.id },
      data: {
        customerName: budget_input.nama_pelanggan || '',
        location: budget_input.lokasi || '',
        notes: budget_input.keterangan || '',
        budget: Number(budget_input.pagu_anggaran),
        selectedScenario,
        items: {
          deleteMany: {},
          create: service_parameters.map((item) => ({
            serviceCode: item.product_id,
            bandwidth: Number(item.bandwidth),
            sla: Number(item.sla),
            durationMonths: Number(item.durasi_kontrak),
            notes: item.komponen_layanan_lain || '',
            tariffTotal: item.tarif_total !== undefined ? Number(item.tarif_total) : null,
            customPrice: item.custom_price !== undefined ? Number(item.custom_price) : null,
            discountPercent: item.discount_percent !== undefined ? Number(item.discount_percent) : null,
          })),
        },
      },
    });

    await transaction.revenueSplit.upsert({
      where: { simulationId: simulation.id },
      update: {
        totalContract: Number(revenue_splitting.total_contract),
        percentageWitel: Number(revenue_splitting.percentage_witel),
        percentageRegional: Number(revenue_splitting.percentage_regional),
        percentageDws: Number(revenue_splitting.percentage_dws),
        percentageHq: Number(revenue_splitting.percentage_hq),
        nominalWitel: Number(revenue_splitting.nominal_witel),
        nominalRegional: Number(revenue_splitting.nominal_regional),
        nominalDws: Number(revenue_splitting.nominal_dws),
        nominalHq: Number(revenue_splitting.nominal_hq),
      },
      create: {
        simulationId: simulation.id,
        totalContract: Number(revenue_splitting.total_contract),
        percentageWitel: Number(revenue_splitting.percentage_witel),
        percentageRegional: Number(revenue_splitting.percentage_regional),
        percentageDws: Number(revenue_splitting.percentage_dws),
        percentageHq: Number(revenue_splitting.percentage_hq),
        nominalWitel: Number(revenue_splitting.nominal_witel),
        nominalRegional: Number(revenue_splitting.nominal_regional),
        nominalDws: Number(revenue_splitting.nominal_dws),
        nominalHq: Number(revenue_splitting.nominal_hq),
      },
    });
  });

  res.json({ message: 'Data simulasi berhasil disimpan', id: simulation.id, service_parameters, revenue_splitting });
});

app.post('/api/simulations/:id/submit', authMiddleware, async (req, res) => {
  const simulation = await prisma.simulation.findUnique({
    where: { id: req.params.id },
    include: { items: true, revenueSplit: true },
  });

  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }
  if (req.user.role !== 'SALES' || simulation.salesId !== req.user.id) {
    return res.status(403).json({ message: 'Hanya sales pemilik simulasi yang dapat mengirim ke Legal' });
  }
  if (!hasSavedBudget(simulation) || simulation.items.length === 0 || !simulation.revenueSplit) {
    return res.status(400).json({ message: 'Pagu, parameter layanan, dan hasil simulasi wajib lengkap' });
  }
  if (!['DRAFT', 'SIMULATED', 'REVISION_REQUIRED', 'REVISI'].includes(simulation.status)) {
    return res.status(400).json({ message: 'Status simulasi tidak dapat dikirim ulang' });
  }

  if (Number(simulation.revenueSplit.totalContract) > Number(simulation.budget)) return res.status(400).json({ message: 'Nilai kontrak melebihi pagu' });

  const submittedSimulation = await prisma.simulation.update({
    where: { id: simulation.id },
    data: { status: 'SUBMITTED' },
  });

  await prisma.auditLog.create({
    data: {
      actorId: req.user.id,
      simulationId: submittedSimulation.id,
      action: 'submit_for_review',
      entityType: 'simulation',
      entityId: submittedSimulation.id,
      details: `Simulasi ${submittedSimulation.simCode} dikirim ke Legal`,
    },
  });

  res.json({ message: 'Simulasi dikirim ke Legal', id: submittedSimulation.id });
});

app.get('/api/audit-logs', authMiddleware, async (req, res) => {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { actor: true },
  });

  res.json(logs.map((item) => ({
    id: item.id,
    action: item.action,
    details: item.details,
    created_at: item.createdAt,
    actor_name: item.actor?.name || 'System',
    actor_role: item.actor?.role || 'SYSTEM',
  })));
});

app.get('/api/admin/summary', authMiddleware, async (req, res) => {
  const [simulations, products, logs, rules] = await Promise.all([
    prisma.simulation.findMany(),
    prisma.service.findMany(),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { actor: true } }),
    prisma.revenueSplitRule.findMany(),
  ]);

  res.json({
    totalSimulations: simulations.length,
    totalProducts: products.length,
    pendingReview: simulations.filter((sim) => ['SUBMITTED', 'MENUNGGU_LEGAL', 'UNDER_REVIEW'].includes(sim.status)).length,
    auditLogs: logs.map((item) => ({
      id: item.id,
      action: item.action,
      details: item.details,
      created_at: item.createdAt,
      actor_name: item.actor?.name || 'System',
      actor_role: item.actor?.role || 'SYSTEM',
    })),
    revenueRules: rules.length,
  });
});

app.post('/api/simulations/:id/review', authMiddleware, async (req, res) => {
  if (req.user.role !== 'LEGAL') {
    return res.status(403).json({ message: 'Hanya tim Legal yang dapat melakukan review' });
  }

  const { notes, decision } = req.body || {};
  if (!decision || !['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ message: 'Decision harus approve atau reject' });
  }

  const simulation = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }
  if (!['SUBMITTED', 'MENUNGGU_LEGAL', 'UNDER_REVIEW'].includes(simulation.status)) {
    return res.status(400).json({ message: 'Simulasi belum berada di antrian Legal' });
  }

  const existingReview = await prisma.legalReview.findUnique({ where: { simulationId: simulation.id } });
  const revisionEntry = {
    date: new Date().toISOString(),
    status: decision === 'approve' ? 'approved' : 'rejected',
    notes: notes || '',
  };
  const revisionHistory = [...normalizeRevisionHistory(existingReview?.revisionHistory), revisionEntry];

  const review = await prisma.legalReview.upsert({
    where: { simulationId: simulation.id },
    update: {
      reviewerId: req.user.id,
      notes: notes || '',
      status: decision === 'approve' ? 'approved' : 'rejected',
      reviewedAt: new Date(),
      revisionHistory,
    },
    create: {
      simulationId: simulation.id,
      reviewerId: req.user.id,
      notes: notes || '',
      status: decision === 'approve' ? 'approved' : 'rejected',
      reviewedAt: new Date(),
      revisionHistory,
    },
  });

  await prisma.simulation.update({
    where: { id: simulation.id },
    data: {
      status: decision === 'approve' ? 'APPROVED' : 'REVISION_REQUIRED',
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: req.user.id,
      simulationId: simulation.id,
      action: decision === 'approve' ? 'approve_simulation' : 'reject_simulation',
      entityType: 'simulation',
      entityId: simulation.id,
      details: `Legal ${req.user.name} ${decision === 'approve' ? 'menyetujui' : 'menolak'} simulasi ${simulation.simCode}`,
    },
  });

  res.json({
    message: decision === 'approve' ? 'Simulasi disetujui' : 'Simulasi ditolak dan perlu revisi',
    review,
  });
});

app.post('/api/simulations/:id/finalize', authMiddleware, async (req, res) => {
  if (req.user.role !== 'SALES') {
    return res.status(403).json({ message: 'Hanya sales yang dapat melakukan finalisasi' });
  }

  const simulation = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }
  if (simulation.salesId !== req.user.id || !['APPROVED', 'DISETUJUI'].includes(simulation.status)) {
    return res.status(400).json({ message: 'Simulasi belum disetujui atau bukan milik sales ini' });
  }

  const finalizedSimulation = await prisma.simulation.update({
    where: { id: simulation.id },
    data: { status: 'FINAL' },
  });

  await prisma.auditLog.create({
    data: {
      actorId: req.user.id,
      simulationId: finalizedSimulation.id,
      action: 'finalize_simulation',
      entityType: 'simulation',
      entityId: finalizedSimulation.id,
      details: `Simulasi ${finalizedSimulation.simCode} difinalisasi`,
    },
  });

  res.json({ message: 'Simulasi difinalisasi', id: finalizedSimulation.id });
});

app.post('/api/documents/generate', authMiddleware, async (req, res) => {
  const { simulationId, docType = 'proposal', title } = req.body || {};
  if (!simulationId) {
    return res.status(400).json({ message: 'simulationId wajib diisi' });
  }

  const simulation = await prisma.simulation.findUnique({ where: { id: simulationId } });
  if (!simulation) {
    return res.status(404).json({ message: 'Simulasi tidak ditemukan' });
  }

  const document = await prisma.document.create({
    data: {
      simulationId,
      docType,
      title: title || `${docType === 'proposal' ? 'Proposal' : 'BA Split'} ${simulation.simCode}`,
      fileName: `${simulation.simCode}-${docType}.pdf`,
      filePath: `/documents/${simulation.simCode}-${docType}.pdf`,
      status: 'generated',
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: req.user.id,
      simulationId: simulation.id,
      action: 'generate_document',
      entityType: 'document',
      entityId: document.id,
      details: `Dokumen ${document.docType} berhasil dibuat untuk ${simulation.simCode}`,
    },
  });

  res.status(201).json(document);
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
