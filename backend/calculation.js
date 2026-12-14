export function validateRule(rule) {
  const values = ['witel', 'regional', 'dws', 'hq'].map(key => rule?.[key]);
  if (values.some(value => typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)
    || Math.abs(values.reduce((a, b) => a + b, 0) - 100) > 0.000001) {
    throw new Error('Persentase pembagian harus valid dan berjumlah 100%');
  }
}

export function calculateServer(parameters, products, rule, budget) {
  validateRule(rule);
  if (typeof budget !== 'number' || !Number.isFinite(budget) || budget <= 0) throw new Error('Pagu harus berupa angka positif');
  if (!Array.isArray(parameters) || !parameters.length) throw new Error('Parameter layanan wajib diisi');
  const items = parameters.map(item => {
    const product = products.find(p => p.id === item.product_id && p.isActive);
    if (!product) throw new Error('Produk tidak ditemukan atau tidak aktif');
    if (!Number.isInteger(item.bandwidth) || item.bandwidth < 1 || item.bandwidth > 100000
      || !Number.isInteger(item.durasi_kontrak) || item.durasi_kontrak < 1
      || ![95, 97, 99].includes(item.sla)) throw new Error('Bandwidth, durasi, atau SLA tidak valid');
    const price = item.custom_price === undefined ? Number(product.basePrice) : item.custom_price;
    const discount = item.discount_percent === undefined ? 0 : item.discount_percent;
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0
      || typeof discount !== 'number' || !Number.isFinite(discount) || discount < 0 || discount > 100) throw new Error('Harga atau diskon tidak valid');
    const total = price * (1 - discount / 100) * item.bandwidth * item.durasi_kontrak * ({95: 1, 97: 1.1, 99: 1.2}[item.sla]);
    if (!Number.isFinite(total) || total > Number.MAX_SAFE_INTEGER / 100) throw new Error('Nilai kontrak terlalu besar');
    return { ...item, tarif_total: Math.round(total * 100) / 100 };
  });
  const total = items.reduce((sum, item) => sum + item.tarif_total, 0);
  if (total > Number.MAX_SAFE_INTEGER / 100) throw new Error('Total kontrak terlalu besar');
  const split = { total_contract: total };
  let allocated = 0;
  for (const unit of ['witel', 'regional', 'dws', 'hq']) {
    split['percentage_' + unit] = rule[unit];
    const nominal = unit === 'hq' ? Math.round((total - allocated) * 100) / 100 : Math.round(total * rule[unit]) / 100;
    split['nominal_' + unit] = nominal;
    allocated += nominal;
  }
  return { items, split };
}
