import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, CheckCircle, Download, FileText, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import { accountsPayableApi, suppliersApi } from '../services/api';
import Modal from '../components/Modal';

const fmt = (n) => parseFloat(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

const STATUS_LABELS = { PENDIENTE: 'Pendiente', PAGADA: 'Pagada', VENCIDA: 'Vencida' };
const STATUS_COLORS = {
  PENDIENTE: 'bg-amber-100 text-amber-700',
  PAGADA: 'bg-green-100 text-green-700',
  VENCIDA: 'bg-red-100 text-red-700',
};

const EMPTY_FORM = { supplierId: '', date: today(), dueDate: today(), description: '', ncf: '', subtotal: '', subtotalExento: '', itbisRate: 18 };
const EMPTY_PAY = { paymentDate: today(), paymentMethod: 'EFECTIVO' };

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export default function AccountsPayablePage() {
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [payForm, setPayForm] = useState(EMPTY_PAY);
  const [editing, setEditing] = useState(null);
  const [paying, setPaying] = useState(null);
  const [saving, setSaving] = useState(false);
  const [periodo606, setPeriodo606] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      const [ap, sup] = await Promise.all([accountsPayableApi.getAll(), suppliersApi.getAll()]);
      setItems(ap.data);
      setSuppliers(sup.data);
    } finally { setLoading(false); }
  }

  function calcItbis() {
    const sub = parseFloat(form.subtotal) || 0;
    return sub * (Number(form.itbisRate) / 100);
  }
  function calcTotal() {
    const sub = parseFloat(form.subtotal) || 0;
    const exento = parseFloat(form.subtotalExento) || 0;
    return sub + exento + calcItbis();
  }

  function openCreate() { setForm(EMPTY_FORM); setEditing(null); setModal('form'); }
  function openEdit(item) {
    setForm({
      supplierId: item.supplierId,
      date: item.date.split('T')[0],
      dueDate: item.dueDate.split('T')[0],
      description: item.description,
      ncf: item.ncf ?? '',
      subtotal: String(item.subtotal),
      subtotalExento: String(item.subtotalExento ?? 0),
      itbisRate: item.itbisRate,
    });
    setEditing(item);
    setModal('form');
  }
  function openPay(item) { setPaying(item); setPayForm(EMPTY_PAY); setModal('pay'); }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, subtotal: parseFloat(form.subtotal), subtotalExento: parseFloat(form.subtotalExento) || 0, itbisRate: Number(form.itbisRate) };
      if (editing) {
        const { data } = await accountsPayableApi.update(editing.id, payload);
        setItems((p) => p.map((x) => (x.id === editing.id ? data : x)));
        toast.success('Cuenta actualizada');
      } else {
        const { data } = await accountsPayableApi.create(payload);
        setItems((p) => [data, ...p]);
        toast.success('Cuenta creada');
      }
      setModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally { setSaving(false); }
  }

  async function markPaid(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await accountsPayableApi.markPaid(paying.id, payForm);
      setItems((p) => p.map((x) => (x.id === paying.id ? data : x)));
      toast.success('Marcada como pagada');
      setModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally { setSaving(false); }
  }

  async function remove(item) {
    if (!confirm('¿Eliminar esta cuenta?')) return;
    try {
      await accountsPayableApi.remove(item.id);
      setItems((p) => p.filter((x) => x.id !== item.id));
      toast.success('Cuenta eliminada');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al eliminar');
    }
  }

  async function exportExcel() {
    try {
      const { data } = await accountsPayableApi.export606Excel(periodo606);
      downloadBlob(data, `606-${periodo606}.xlsx`);
    } catch { toast.error('Error al exportar Excel'); }
  }

  async function exportTxt() {
    try {
      const { data } = await accountsPayableApi.export606Txt(periodo606);
      downloadBlob(data, `606-${periodo606}.txt`);
    } catch { toast.error('Error al exportar TXT'); }
  }

  const totalPendiente = items.filter((i) => i.status === 'PENDIENTE').reduce((s, i) => s + parseFloat(i.total), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cuentas por Pagar</h1>
          <p className="text-sm text-gray-500 mt-0.5">Total pendiente: <span className="font-semibold text-red-600">RD$ {fmt(totalPendiente)}</span></p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
            <span className="text-xs text-gray-500">606 período</span>
            <input type="month" value={periodo606} onChange={(e) => setPeriodo606(e.target.value)} className="text-sm border-none outline-none" />
            <button onClick={exportExcel} title="Exportar Excel" className="text-green-600 hover:text-green-800"><Download className="w-4 h-4" /></button>
            <button onClick={exportTxt} title="Exportar TXT DGII" className="text-blue-600 hover:text-blue-800"><FileText className="w-4 h-4" /></button>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /> Nueva CxP
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Cargando...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Proveedor</th>
                <th className="px-4 py-3 text-left">Descripción</th>
                <th className="px-4 py-3 text-left">NCF</th>
                <th className="px-4 py-3 text-left">Fecha</th>
                <th className="px-4 py-3 text-left">Vence</th>
                <th className="px-4 py-3 text-right">Sub. Gravado</th>
                <th className="px-4 py-3 text-right">Sub. Exento</th>
                <th className="px-4 py-3 text-right">ITBIS</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.length === 0 && (
                <tr><td colSpan={11} className="text-center py-12 text-gray-400">No hay cuentas registradas</td></tr>
              )}
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{item.supplier?.name}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{item.description}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{item.ncf ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(item.date).toLocaleDateString('es-DO')}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(item.dueDate).toLocaleDateString('es-DO')}</td>
                  <td className="px-4 py-3 text-right">RD$ {fmt(item.subtotal)}</td>
                  <td className="px-4 py-3 text-right text-gray-500">RD$ {fmt(item.subtotalExento ?? 0)}</td>
                  <td className="px-4 py-3 text-right text-orange-600">RD$ {fmt(item.itbis)}</td>
                  <td className="px-4 py-3 text-right font-semibold">RD$ {fmt(item.total)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[item.status]}`}>
                      {STATUS_LABELS[item.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                    {item.status === 'PENDIENTE' && (
                      <button onClick={() => openPay(item)} title="Marcar pagada" className="text-gray-400 hover:text-green-600"><CheckCircle className="w-4 h-4" /></button>
                    )}
                    <button onClick={() => openEdit(item)} className="text-gray-400 hover:text-blue-600"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(item)} className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal === 'form' && (
        <Modal title={editing ? 'Editar Cuenta por Pagar' : 'Nueva Cuenta por Pagar'} onClose={() => setModal(null)} size="lg">
          <form onSubmit={save} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Proveedor *</label>
              <select required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.supplierId} onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))}>
                <option value="">Seleccionar proveedor</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Fecha Factura *</label>
                <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Fecha Vencimiento *</label>
                <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Descripción *</label>
              <input required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">NCF (Número Comprobante Fiscal)</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="B01-00000001" value={form.ncf} onChange={(e) => setForm((p) => ({ ...p, ncf: e.target.value }))} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1">Subtotal Gravado *</label>
                <input required type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0.00" value={form.subtotal} onChange={(e) => setForm((p) => ({ ...p, subtotal: e.target.value }))} />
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
              <label className="block text-xs font-medium text-gray-600 mb-1">Subtotal Exento</label>
              <input type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0.00" value={form.subtotalExento} onChange={(e) => setForm((p) => ({ ...p, subtotalExento: e.target.value }))} />
              <p className="text-xs text-gray-400 mt-0.5">Monto de ítems exentos de ITBIS en esta factura</p>
            </div>
            {(form.subtotal || form.subtotalExento) && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal Gravado</span>
                  <span>RD$ {fmt(parseFloat(form.subtotal) || 0)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal Exento</span>
                  <span>RD$ {fmt(parseFloat(form.subtotalExento) || 0)}</span>
                </div>
                <div className="flex justify-between text-orange-600">
                  <span>ITBIS ({form.itbisRate}%)</span>
                  <span>RD$ {fmt(calcItbis())}</span>
                </div>
                <div className="flex justify-between font-semibold text-gray-800 border-t border-blue-200 pt-2">
                  <span>Total</span>
                  <span>RD$ {fmt(calcTotal())}</span>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'pay' && paying && (
        <Modal title="Registrar Pago" onClose={() => setModal(null)}>
          <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm">
            <p className="font-medium text-gray-800">{paying.supplier?.name}</p>
            <p className="text-gray-500">{paying.description}</p>
            <p className="mt-1 font-semibold text-gray-800">Total: RD$ {fmt(paying.total)}</p>
          </div>
          <form onSubmit={markPaid} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Fecha de Pago *</label>
              <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.paymentDate} onChange={(e) => setPayForm((p) => ({ ...p, paymentDate: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Forma de Pago *</label>
              <select required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.paymentMethod} onChange={(e) => setPayForm((p) => ({ ...p, paymentMethod: e.target.value }))}>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                <CreditCard className="w-4 h-4 inline mr-1" />
                {saving ? 'Registrando...' : 'Confirmar Pago'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
