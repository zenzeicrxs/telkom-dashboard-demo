import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('Password123', 10);

  const users = [
    { username: 'sales01', email: 'sales01@telkom.local', password, role: 'SALES', name: 'Ahmad Fauzan', unit: 'Account Management Witel Sulbagsel' },
    { username: 'legal01', email: 'legal01@telkom.local', password, role: 'LEGAL', name: 'Siti Rahmawati', unit: 'Tim Legal & Compliance Witel Sulbagsel' },
    { username: 'admin01', email: 'admin01@telkom.local', password, role: 'ADMIN', name: 'Admin Telkom DSS', unit: 'Administrasi Sistem & Master Data' },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {},
      create: user,
    });
  }

  const services = [
    { code: 'METRO_ETH', name: 'Metro Ethernet', category: 'Konektivitas Enterprise', basePrice: 450000, description: 'Layanan koneksi ethernet metropolitan berkecepatan tinggi untuk enterprise.' },
    { code: 'VPN_MPLS', name: 'VPN IP MPLS', category: 'Konektivitas Enterprise', basePrice: 620000, description: 'Virtual Private Network berbasis IP MPLS untuk keamanan dan QoS terjamin.' },
    { code: 'DIA', name: 'Dedicated Internet Access', category: 'Internet Enterprise', basePrice: 900000, description: 'Akses internet eksklusif dengan SLA premium untuk operasional kritis.' },
    { code: 'ASTINET', name: 'Astinet', category: 'Internet Enterprise', basePrice: 820000, description: 'Layanan internet dedicated untuk enterprise.' },
  ];

  for (const service of services) {
    await prisma.service.upsert({
      where: { code: service.code },
      update: {},
      create: service,
    });
  }

  const rules = [
    { name: 'Revenue Split Default', witel: 40, regional: 20, dws: 25, hq: 15, description: 'Aturan pembagian pendapatan default untuk layanan enterprise' },
  ];

  for (const rule of rules) {
    await prisma.revenueSplitRule.upsert({
      where: { id: 'default-split-rule' },
      update: rule,
      create: { id: 'default-split-rule', ...rule },
    });
  }

  console.log('Database seeded successfully');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
