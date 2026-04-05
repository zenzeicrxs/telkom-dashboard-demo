import React, { useState } from 'react';
import { Package, Search, Plus, Edit3, Trash2, X, Save, AlertTriangle, Check } from 'lucide-react';
import { Product } from '../data/mockData';
import { useApp } from '../context/AppContext';

const CATEGORY_COLORS: Record<string, string> = {
  'Konektivitas Enterprise': 'bg-blue-50 text-blue-700 border-blue-100',
  'Internet Enterprise': 'bg-red-50 text-red-700 border-red-100',
  'Internet SME': 'bg-orange-50 text-orange-700 border-orange-100',
  'Satelit': 'bg-purple-50 text-purple-700 border-purple-100',
  'Cloud & Data Center': 'bg-indigo-50 text-indigo-700 border-indigo-100',
  'Media & Konten': 'bg-pink-50 text-pink-700 border-pink-100',
  'Wireless': 'bg-cyan-50 text-cyan-700 border-cyan-100',
  'Komunikasi Suara': 'bg-teal-50 text-teal-700 border-teal-100',
  'Platform Digital': 'bg-violet-50 text-violet-700 border-violet-100',
  'IoT & Smart Solution': 'bg-green-50 text-green-700 border-green-100',
  'Kolaborasi Digital': 'bg-amber-50 text-amber-700 border-amber-100',
};

const CATEGORY_OPTIONS = Object.keys(CATEGORY_COLORS);

const formatRupiahDisplay = (val: number) =>
  val ? new Intl.NumberFormat('id-ID').format(val) : '';

const parseRupiah = (str: string): number => {
  const raw = str.replace(/\./g, '').replace(/[^0-9]/g, '');
  return raw ? parseInt(raw, 10) : 0;
};

const EMPTY_FORM = {
  product_name: '',
  category: '',
  base_price: 0,
  description: '',
};

interface ProductFormModalProps {
  mode: 'add' | 'edit';
  initial?: Product;
  existingCategories: string[];
  onSave: (data: Omit<Product, 'id'>) => void;
  onClose: () => void;
}

const ProductFormModal: React.FC<ProductFormModalProps> = ({ mode, initial, existingCategories, onSave, onClose }) => {
  const [form, setForm] = useState({
    product_name: initial?.product_name ?? '',
    category: initial?.category ?? '',
    base_price: initial?.base_price ?? 0,
    description: initial?.description ?? '',
  });
  const [rupiahStr, setRupiahStr] = useState(() => formatRupiahDisplay(initial?.base_price ?? 0));
  const [customCategory, setCustomCategory] = useState('');
  const [useCustomCat, setUseCustomCat] = useState(
    !!initial?.category && !CATEGORY_OPTIONS.includes(initial.category)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const allCategories = [...new Set([...CATEGORY_OPTIONS, ...existingCategories])];

  const handleRupiahChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\./g, '').replace(/[^0-9]/g, '');
    const num = raw ? parseInt(raw, 10) : 0;
    setRupiahStr(formatRupiahDisplay(num));
    setForm(f => ({ ...f, base_price: num }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.product_name.trim()) errs.product_name = 'Nama produk wajib diisi';
    const finalCat = useCustomCat ? customCategory.trim() : form.category;
    if (!finalCat) errs.category = 'Kategori wajib dipilih';
    if (!form.base_price || form.base_price <= 0) errs.base_price = 'Harga dasar wajib diisi';
    if (!form.description.trim()) errs.description = 'Deskripsi wajib diisi';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const finalCategory = useCustomCat ? customCategory.trim() : form.category;
    onSave({ ...form, category: finalCategory });
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl my-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <Package size={16} style={{ color: '#CC0000' }} />
            </div>
            <h2 className="text-base font-bold text-slate-800">
              {mode === 'add' ? 'Tambah Produk Baru' : 'Edit Produk'}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-4">
          {/* Nama Produk */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Nama Produk <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.product_name}
              onChange={e => setForm(f => ({ ...f, product_name: e.target.value }))}
              placeholder="Contoh: Metro Ethernet Premium"
              className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 ${errors.product_name ? 'border-red-300' : 'border-slate-200'}`}
            />
            {errors.product_name && <p className="text-xs text-red-500 mt-1">{errors.product_name}</p>}
          </div>

          {/* Kategori */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-600">
                Kategori <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => { setUseCustomCat(v => !v); setErrors(e => ({ ...e, category: '' })); }}
                className="text-xs text-red-600 hover:underline"
              >
                {useCustomCat ? 'Pilih dari daftar' : '+ Kategori baru'}
              </button>
            </div>
            {useCustomCat ? (
              <input
                type="text"
                value={customCategory}
                onChange={e => setCustomCategory(e.target.value)}
                placeholder="Masukkan nama kategori baru"
                className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 ${errors.category ? 'border-red-300' : 'border-slate-200'}`}
              />
            ) : (
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 bg-white ${errors.category ? 'border-red-300' : 'border-slate-200'}`}
              >
                <option value="">-- Pilih kategori --</option>
                {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            {errors.category && <p className="text-xs text-red-500 mt-1">{errors.category}</p>}
          </div>

          {/* Base Price */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Harga Dasar (per Mbps per bulan) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-semibold select-none">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={rupiahStr}
                onChange={handleRupiahChange}
                placeholder="0"
                className={`w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 font-semibold ${errors.base_price ? 'border-red-300' : 'border-slate-200'}`}
              />
            </div>
            {errors.base_price && <p className="text-xs text-red-500 mt-1">{errors.base_price}</p>}
          </div>

          {/* Deskripsi */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Deskripsi <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              placeholder="Deskripsi singkat produk layanan"
              className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none ${errors.description ? 'border-red-300' : 'border-slate-200'}`}
            />
            {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={handleSubmit}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90"
            style={{ background: '#CC0000' }}
          >
            <Save size={14} />
            {mode === 'add' ? 'Tambah Produk' : 'Simpan Perubahan'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteConfirmProps {
  product: Product;
  inUse: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const DeleteConfirmModal: React.FC<DeleteConfirmProps> = ({ product, inUse, onConfirm, onClose }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6">
      <div className="flex items-start gap-4 mb-5">
        <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shrink-0">
          <AlertTriangle size={22} className="text-red-600" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-800 mb-1">Hapus Produk?</h3>
          <p className="text-sm text-slate-500 mb-2">
            Anda akan menghapus produk <strong>{product.product_name}</strong>.
          </p>
          {inUse && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
              ⚠ Produk ini sedang digunakan dalam beberapa simulasi. Menghapus produk tidak akan menghapus parameter di simulasi yang sudah ada, namun nama produk tidak akan ditampilkan lagi.
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onConfirm}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700"
        >
          <Trash2 size={14} /> Ya, Hapus
        </button>
        <button
          onClick={onClose}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50"
        >
          <X size={14} /> Batal
        </button>
      </div>
    </div>
  </div>
);

export const ProductsPage: React.FC = () => {
  const { products, simulations, addProduct, updateProduct, deleteProduct, currentUser } = useApp();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const categories = ['Semua', ...Array.from(new Set(products.map(p => p.category)))];

  const filtered = products.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = p.product_name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    const matchCat = activeCategory === 'Semua' || p.category === activeCategory;
    return matchSearch && matchCat;
  });

  const isProductInUse = (productId: string) =>
    simulations.some(s => s.service_parameters.some(sp => sp.product_id === productId));

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleAdd = (data: Omit<Product, 'id'>) => {
    addProduct(data);
    setShowAddModal(false);
    showSuccess('Produk berhasil ditambahkan!');
  };

  const handleEdit = (data: Omit<Product, 'id'>) => {
    if (!editProduct) return;
    updateProduct({ ...data, id: editProduct.id });
    setEditProduct(null);
    showSuccess('Produk berhasil diperbarui!');
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
    showSuccess('Produk berhasil dihapus.');
  };

  const canManage = currentUser?.role === 'sales';

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Katalog Produk Telkom</h1>
          <p className="text-slate-500 text-sm mt-0.5">{products.length} produk enterprise tersedia</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 text-white rounded-xl text-sm font-semibold hover:opacity-90"
            style={{ background: '#CC0000' }}
          >
            <Plus size={16} /> Tambah Produk
          </button>
        )}
      </div>

      {/* Success message */}
      {successMsg && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl mb-4">
          <Check size={16} /> {successMsg}
        </div>
      )}

      {/* Search */}
      <div className="relative mb-4">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Cari produk, kategori..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-400 bg-white"
        />
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2 mb-5">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeCategory === cat
                ? 'text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
            style={activeCategory === cat ? { background: '#CC0000' } : {}}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Products grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(p => (
          <div key={p.id} className="bg-white rounded-xl border border-slate-100 p-4 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <Package size={18} style={{ color: '#CC0000' }} />
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${
                CATEGORY_COLORS[p.category] ?? 'bg-slate-100 text-slate-600 border-slate-100'
              }`}>
                {p.category}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1">{p.product_name}</h3>
            <p className="text-xs text-slate-500 mb-3 line-clamp-2">{p.description}</p>
            <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
              <div>
                <div className="text-xs text-slate-400">Base Price</div>
                <div className="text-sm font-bold" style={{ color: '#CC0000' }}>
                  Rp {new Intl.NumberFormat('id-ID').format(p.base_price)}
                </div>
                <div className="text-[10px] text-slate-400">per Mbps per bulan</div>
              </div>
              {canManage && (
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => setEditProduct(p)}
                    title="Edit produk"
                    className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(p)}
                    title="Hapus produk"
                    className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Add new product card */}
        {canManage && (
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-4 hover:border-red-300 hover:bg-red-50/30 transition-all flex flex-col items-center justify-center gap-2 min-h-[160px] group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-50 group-hover:bg-red-50 flex items-center justify-center transition-colors">
              <Plus size={20} className="text-slate-400 group-hover:text-red-500 transition-colors" />
            </div>
            <span className="text-xs text-slate-400 group-hover:text-red-500 font-medium transition-colors">Tambah Produk Baru</span>
          </button>
        )}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          <Package size={32} className="mx-auto mb-2 text-slate-200" />
          <p className="text-sm">Tidak ada produk yang sesuai.</p>
        </div>
      )}

      {/* Modals */}
      {showAddModal && (
        <ProductFormModal
          mode="add"
          existingCategories={Array.from(new Set(products.map(p => p.category)))}
          onSave={handleAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}
      {editProduct && (
        <ProductFormModal
          mode="edit"
          initial={editProduct}
          existingCategories={Array.from(new Set(products.map(p => p.category)))}
          onSave={handleEdit}
          onClose={() => setEditProduct(null)}
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          product={deleteTarget}
          inUse={isProductInUse(deleteTarget.id)}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};
