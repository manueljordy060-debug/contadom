import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, Hash } from 'lucide-react';
import toast from 'react-hot-toast';
import { invoicesApi, customersApi, productsApi, ncfApi } from '../services/api';

const today = () => new Date().toISOString().split('T')[0];
const fmt = (n) => isNaN(n) ? '0.00' : parseFloat(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const NCF_OPTIONS = [
  { value: 'B02', label: 'Consumidor Final', code: 'B02' },
  { value: 'B01', label: 'Válido para Crédito Fiscal', code: 'B01' },
  { value: 'B13', label: 'Gastos Menores', code: 'B13' },
  { value: 'B11', label: 'Proveedor Informal', code: 'B11' },
];

const newItem = () => ({ description: '', productId: '', quantity: '1', unitPrice: '', itbisRate: 18 });

function calcItem(item) {
  const qty = parseFloat(item.quantity) || 0;
  const price = parseFloat(item.unitPrice) || 0;
  const rate = Number(item.itbisRate);
  const subtotal = qty * price;
  const itbis = subtotal * (rate / 100);
  return { subtotal, itbis, total: subtotal + itbis };
}

export default function NewInvoicePage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ncfPreview, setNcfPreview] = useState('');
  const [ncfLoading, setNcfLoading] = useState(false);

  const [form, setForm] = useState({
    customerId: '',
    date: today(),
    dueDate: '',
    ncfType: '',
    type: 'CONTADO',
    paymentMethod: 'EFECTIVO',
    notes: '',
  });
  const [items, setItems] = useState([newItem()]);

  useEffect(() => {
    Promise.all([customersApi.getAll(), productsApi.getAll()])
      .then(([c, p]) => { setCustomers(c.data); setProducts(p.data); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!form.ncfType) { setNcfPreview(''); return; }
    setNcfLoading(true);
    ncfApi.preview(form.ncfType)
      .then(({ data }) => setNcfPreview(data.ncf))
      .catch(() => setNcfPreview(''))
      .finally(() => setNcfLoading(false));
  }, [form.ncfType]);

  function setItemField(idx, field, value) {
    setItems((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === 'productId' && value) {
        const prod = products.find((p) => p.id === value);
        if (prod) {
          next[idx].description = prod.name;
          next[idx].unitPrice = String(prod.price);
          next[idx].itbisRate = prod.itbisRate;
        }
      }
      return next;
    });
  }

  const totals = items.reduce(
    (acc, item) => {
      const c = calcItem(item);
      return { subtotal: acc.subtotal + c.subtotal, itbis: acc.itbis + c.itbis, total: acc.total + c.total };
    },
    { subtotal: 0, itbis: 0, total: 0 },
  );

  async function submit(e) {
    e.preventDefault();
    if (items.some((i) => !i.description || !i.unitPrice)) {
      return toast.error('Todos los ítems deben tener descripción y precio');
    }
    setSaving(true);
    try {
      const payload = {
        customerId: form.customerId,
        date: form.date,
        dueDate: form.type === 'CREDITO' && form.dueDate ? form.dueDate : undefined,
        ncfType: form.ncfType || undefined,
        type: form.type,
        paymentMethod: form.type === 'CONTADO' ? form.paymentMethod : undefined,
        notes: form.notes || undefined,
        items: items.map((item) => ({
          description: item.description,
          productId: item.productId || undefined,
          quantity: parseFloat(item.quantity),
          unitPrice: parseFloat(item.unitPrice),
          itbisRate: Number(item.itbisRate),
        })),
      };
      const { data } = await invoicesApi.create(payload);
      toast.success(`Factura ${data.invoiceNumber} creada`);
      navigate(`/facturas/${data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear la factura');
    } finally { setSaving(false); }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">Cargando...</div>;

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/facturas')} className="text-gray-400 hover:text-gray-700"><ArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-2xl font-bold text-gray-800">Nueva Factura</h1>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {/* Encabezado */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Información General</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Cliente *</label>
              <select required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}>
                <option value="">Seleccionar cliente</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tipo de Venta *</label>
              <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>
                <option value="CONTADO">Contado</option>
                <option value="CREDITO">Crédito</option>
              </select>
            </div>

            {form.type === 'CONTADO' && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Método de Pago *</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.paymentMethod} onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}>
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="TARJETA">Tarjeta</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Fecha *</label>
              <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
            </div>

            {form.type === 'CREDITO' && (
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1">Fecha de Vencimiento *</label>
                <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
              </div>
            )}

            {/* Comprobante Fiscal */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tipo de Comprobante Fiscal</label>
              <select
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.ncfType}
                onChange={(e) => setForm((p) => ({ ...p, ncfType: e.target.value }))}
              >
                <option value="">Sin comprobante</option>
                {NCF_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                NCF Generado
                {form.ncfType && <span className="ml-1 text-blue-600 font-normal">(automático)</span>}
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300" />
                <input
                  readOnly
                  value={ncfLoading ? 'Generando...' : (ncfPreview || '—')}
                  className="w-full border border-gray-200 bg-gray-50 rounded-lg pl-8 pr-3 py-2 text-sm font-mono text-gray-500 cursor-default select-none"
                />
              </div>
              {form.ncfType && (
                <p className="text-xs text-gray-400 mt-0.5">
                  {NCF_OPTIONS.find((o) => o.value === form.ncfType)?.label} — asignado al guardar
                </p>
              )}
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Notas</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Ítems */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">Ítems</h2>
            <button type="button" onClick={() => setItems((p) => [...p, newItem()])} className="text-xs text-blue-700 hover:text-blue-900 flex items-center gap-1">
              <Plus className="w-3 h-3" /> Agregar ítem
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase border-b border-gray-100">
                <tr>
                  <th className="pb-2 text-left pr-2">Producto (opcional)</th>
                  <th className="pb-2 text-left pr-2">Descripción *</th>
                  <th className="pb-2 text-right pr-2 w-20">Cant.</th>
                  <th className="pb-2 text-right pr-2 w-28">Precio Unit.</th>
                  <th className="pb-2 text-center pr-2 w-20">ITBIS</th>
                  <th className="pb-2 text-right pr-2 w-28">Subtotal</th>
                  <th className="pb-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((item, idx) => {
                  const c = calcItem(item);
                  return (
                    <tr key={idx}>
                      <td className="py-2 pr-2">
                        <select className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" value={item.productId} onChange={(e) => setItemField(idx, 'productId', e.target.value)}>
                          <option value="">— libre —</option>
                          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </td>
                      <td className="py-2 pr-2">
                        <input required className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" value={item.description} onChange={(e) => setItemField(idx, 'description', e.target.value)} />
                      </td>
                      <td className="py-2 pr-2">
                        <input required type="number" min="0.001" step="0.001" className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs text-right focus:outline-none focus:ring-1 focus:ring-blue-500" value={item.quantity} onChange={(e) => setItemField(idx, 'quantity', e.target.value)} />
                      </td>
                      <td className="py-2 pr-2">
                        <input required type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded px-2 py-1.5 text-xs text-right focus:outline-none focus:ring-1 focus:ring-blue-500" value={item.unitPrice} onChange={(e) => setItemField(idx, 'unitPrice', e.target.value)} />
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <select className="border border-gray-200 rounded px-1 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" value={item.itbisRate} onChange={(e) => setItemField(idx, 'itbisRate', Number(e.target.value))}>
                          <option value={18}>18%</option>
                          <option value={16}>16%</option>
                          <option value={0}>Exento</option>
                        </select>
                      </td>
                      <td className="py-2 pr-2 text-right text-xs font-medium text-gray-700">RD$ {fmt(c.total)}</td>
                      <td className="py-2">
                        {items.length > 1 && (
                          <button type="button" onClick={() => setItems((p) => p.filter((_, i) => i !== idx))} className="text-gray-300 hover:text-red-500">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 border-t border-gray-100 pt-4 flex justify-end">
            <div className="text-sm space-y-1 text-right">
              <div className="text-gray-500">Subtotal: <span className="font-medium text-gray-800">RD$ {fmt(totals.subtotal)}</span></div>
              <div className="text-orange-600">ITBIS: <span className="font-medium">RD$ {fmt(totals.itbis)}</span></div>
              <div className="text-lg font-bold text-gray-900">Total: RD$ {fmt(totals.total)}</div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/facturas')} className="px-5 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
          <button type="submit" disabled={saving} className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
            {saving ? 'Guardando...' : 'Crear Factura'}
          </button>
        </div>
      </form>
    </div>
  );
}
