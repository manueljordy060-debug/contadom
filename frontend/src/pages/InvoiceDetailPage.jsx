import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { invoicesApi } from '../services/api';
import Modal from '../components/Modal';

const fmt = (n) => parseFloat(n).toLocaleString('es-DO', { minimumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

const STATUS_COLORS = {
  PENDIENTE: 'bg-amber-100 text-amber-700',
  PAGADA: 'bg-green-100 text-green-700',
  VENCIDA: 'bg-red-100 text-red-700',
  CANCELADA: 'bg-gray-100 text-gray-500',
};
const STATUS_LABELS = { PENDIENTE: 'Pendiente', PAGADA: 'Pagada', VENCIDA: 'Vencida', CANCELADA: 'Cancelada' };
const METHOD_LABELS = { EFECTIVO: 'Efectivo', TRANSFERENCIA: 'Transferencia', TARJETA: 'Tarjeta', CHEQUE: 'Cheque' };

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [payForm, setPayForm] = useState({ date: today(), amount: '', method: 'EFECTIVO', notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, [id]);

  async function load() {
    try {
      const { data } = await invoicesApi.getOne(id);
      setInvoice(data);
    } catch { toast.error('Factura no encontrada'); navigate('/facturas'); }
    finally { setLoading(false); }
  }

  const totalPaid = invoice?.payments?.reduce((s, p) => s + parseFloat(p.amount), 0) ?? 0;
  const balance = invoice ? parseFloat(invoice.total) - totalPaid : 0;

  function openPay() {
    setPayForm({ date: today(), amount: String(balance.toFixed(2)), method: 'EFECTIVO', notes: '' });
    setModal(true);
  }

  async function addPayment(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await invoicesApi.addPayment(id, { ...payForm, amount: parseFloat(payForm.amount) });
      setInvoice(data);
      toast.success('Pago registrado');
      setModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al registrar pago');
    } finally { setSaving(false); }
  }

  async function cancel() {
    if (!confirm('¿Cancelar esta factura?')) return;
    try {
      await invoicesApi.cancel(id);
      setInvoice((p) => ({ ...p, status: 'CANCELADA' }));
      toast.success('Factura cancelada');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">Cargando...</div>;
  if (!invoice) return null;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/facturas')} className="text-gray-400 hover:text-gray-700"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-xl font-bold text-gray-800 font-mono">{invoice.invoiceNumber}</h1>
            <p className="text-sm text-gray-500">{new Date(invoice.date).toLocaleDateString('es-DO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm px-3 py-1 rounded-full font-medium ${STATUS_COLORS[invoice.status]}`}>{STATUS_LABELS[invoice.status]}</span>
          {invoice.status === 'PENDIENTE' && (
            <>
              <button onClick={openPay} className="flex items-center gap-1.5 bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-medium">
                <CreditCard className="w-4 h-4" /> Registrar Pago
              </button>
              <button onClick={cancel} className="text-gray-400 hover:text-red-600" title="Cancelar factura"><XCircle className="w-5 h-5" /></button>
            </>
          )}
        </div>
      </div>

      {/* Cliente */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-4">
        <h2 className="text-xs font-semibold text-gray-500 uppercase mb-3">Cliente</h2>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><span className="text-gray-500">Nombre:</span> <span className="font-medium text-gray-800">{invoice.customer?.name}</span></div>
          <div><span className="text-gray-500">RNC/Cédula:</span> <span className="text-gray-700">{invoice.customer?.rnc ?? '—'}</span></div>
          <div><span className="text-gray-500">NCF:</span> <span className="font-mono text-gray-700">{invoice.ncf ?? '—'}</span></div>
          <div><span className="text-gray-500">Tipo:</span> <span className="text-gray-700">{invoice.type === 'CONTADO' ? 'Contado' : 'Crédito'}</span></div>
          {invoice.dueDate && <div><span className="text-gray-500">Vence:</span> <span className="text-gray-700">{new Date(invoice.dueDate).toLocaleDateString('es-DO')}</span></div>}
          {invoice.notes && <div className="col-span-2"><span className="text-gray-500">Notas:</span> <span className="text-gray-700">{invoice.notes}</span></div>}
        </div>
      </div>

      {/* Ítems */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-4">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
            <tr>
              <th className="px-4 py-3 text-left">Descripción</th>
              <th className="px-4 py-3 text-right">Cant.</th>
              <th className="px-4 py-3 text-right">Precio Unit.</th>
              <th className="px-4 py-3 text-center">ITBIS</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 text-gray-800">{item.description}</td>
                <td className="px-4 py-3 text-right text-gray-600">{parseFloat(item.quantity)}</td>
                <td className="px-4 py-3 text-right text-gray-600">RD$ {fmt(item.unitPrice)}</td>
                <td className="px-4 py-3 text-center text-gray-500">{item.itbisRate === 0 ? 'Exento' : `${item.itbisRate}%`}</td>
                <td className="px-4 py-3 text-right font-medium">RD$ {fmt(item.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-gray-100 bg-gray-50 text-sm">
            <tr>
              <td colSpan={4} className="px-4 py-2 text-right text-gray-600">Subtotal:</td>
              <td className="px-4 py-2 text-right">RD$ {fmt(invoice.subtotal)}</td>
            </tr>
            <tr>
              <td colSpan={4} className="px-4 py-2 text-right text-orange-600">ITBIS:</td>
              <td className="px-4 py-2 text-right text-orange-600">RD$ {fmt(invoice.itbis)}</td>
            </tr>
            <tr className="font-bold text-base">
              <td colSpan={4} className="px-4 py-3 text-right text-gray-800">TOTAL:</td>
              <td className="px-4 py-3 text-right text-gray-900">RD$ {fmt(invoice.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Pagos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-gray-500 uppercase">Pagos Recibidos</h2>
          {invoice.status === 'PENDIENTE' && (
            <span className="text-sm text-gray-600">Balance pendiente: <strong className="text-red-600">RD$ {fmt(balance)}</strong></span>
          )}
        </div>
        {invoice.payments.length === 0 ? (
          <p className="text-sm text-gray-400">Sin pagos registrados</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-500 uppercase border-b border-gray-100">
              <tr>
                <th className="pb-2 text-left">Fecha</th>
                <th className="pb-2 text-left">Método</th>
                <th className="pb-2 text-right">Monto</th>
                <th className="pb-2 text-left pl-4">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {invoice.payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 text-gray-600">{new Date(p.date).toLocaleDateString('es-DO')}</td>
                  <td className="py-2 text-gray-600">{METHOD_LABELS[p.method]}</td>
                  <td className="py-2 text-right font-medium text-green-700">RD$ {fmt(p.amount)}</td>
                  <td className="py-2 text-gray-400 pl-4">{p.notes ?? '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-gray-100">
              <tr>
                <td colSpan={2} className="pt-2 text-right text-gray-600 text-xs font-semibold uppercase">Total pagado:</td>
                <td className="pt-2 text-right font-bold text-green-700">RD$ {fmt(totalPaid)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {modal && (
        <Modal title="Registrar Pago" onClose={() => setModal(false)}>
          <form onSubmit={addPayment} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Fecha *</label>
              <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.date} onChange={(e) => setPayForm((p) => ({ ...p, date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto (RD$) *</label>
              <input required type="number" min="0.01" step="0.01" max={balance} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.amount} onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))} />
              <p className="text-xs text-gray-400 mt-1">Balance pendiente: RD$ {fmt(balance)}</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Método de Pago *</label>
              <select required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.method} onChange={(e) => setPayForm((p) => ({ ...p, method: e.target.value }))}>
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="TARJETA">Tarjeta</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Notas</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.notes} onChange={(e) => setPayForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Registrando...' : 'Confirmar Pago'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
