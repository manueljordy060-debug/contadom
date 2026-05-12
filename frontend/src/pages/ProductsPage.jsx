import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { productsApi } from '../services/api';
import Modal from '../components/Modal';

const EMPTY = { name: '', description: '', type: 'SERVICE', price: '', itbisRate: 18 };
const fmt = (n) => parseFloat(n).toLocaleString('es-DO', { minimumFractionDigits: 2 });

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const { data } = await productsApi.getAll();
      setProducts(data);
    } finally { setLoading(false); }
  }

  function openCreate() { setForm(EMPTY); setEditing(null); setModal(true); }
  function openEdit(p) { setForm({ name: p.name, description: p.description ?? '', type: p.type, price: String(p.price), itbisRate: p.itbisRate }); setEditing(p); setModal(true); }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price), itbisRate: Number(form.itbisRate) };
      if (editing) {
        const { data } = await productsApi.update(editing.id, payload);
        setProducts((p) => p.map((x) => (x.id === editing.id ? { ...x, ...data } : x)));
        toast.success('Producto actualizado');
      } else {
        const { data } = await productsApi.create(payload);
        setProducts((p) => [...p, data]);
        toast.success('Producto creado');
      }
      setModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  }

  async function remove(p) {
    if (!confirm(`¿Eliminar "${p.name}"?`)) return;
    try {
      await productsApi.remove(p.id);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
      toast.success('Producto eliminado');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al eliminar');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Productos y Servicios</h1>
          <p className="text-sm text-gray-500 mt-0.5">{products.length} productos registrados</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Nuevo Producto
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Cargando...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No hay productos registrados</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Nombre</th>
                <th className="px-4 py-3 text-left">Tipo</th>
                <th className="px-4 py-3 text-left">Descripción</th>
                <th className="px-4 py-3 text-right">Precio</th>
                <th className="px-4 py-3 text-center">ITBIS</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{p.name}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.type === 'SERVICE' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                      {p.type === 'SERVICE' ? 'Servicio' : 'Producto'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{p.description ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-medium">RD$ {fmt(p.price)}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{p.itbisRate === 0 ? 'Exento' : `${p.itbisRate}%`}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(p)} className="text-gray-400 hover:text-blue-600 mr-3"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(p)} className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Modal title={editing ? 'Editar Producto' : 'Nuevo Producto'} onClose={() => setModal(false)}>
          <form onSubmit={save} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nombre *</label>
              <input required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>
                  <option value="SERVICE">Servicio</option>
                  <option value="PRODUCT">Producto</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tasa ITBIS</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.itbisRate} onChange={(e) => setForm((p) => ({ ...p, itbisRate: Number(e.target.value) }))}>
                  <option value={18}>18%</option>
                  <option value={16}>16%</option>
                  <option value={0}>Exento</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Precio (RD$) *</label>
              <input required type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Descripción</label>
              <textarea rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
