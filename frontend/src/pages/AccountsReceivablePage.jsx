import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, AlertCircle } from 'lucide-react';
import { invoicesApi } from '../services/api';

const fmt = (n) => parseFloat(n).toLocaleString('es-DO', { minimumFractionDigits: 2 });
const STATUS_COLORS = {
  PENDIENTE: 'bg-amber-100 text-amber-700',
  VENCIDA: 'bg-red-100 text-red-700',
};
const STATUS_LABELS = { PENDIENTE: 'Pendiente', VENCIDA: 'Vencida' };

export default function AccountsReceivablePage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    invoicesApi.getAll({ type: 'CREDITO' })
      .then(({ data }) => setInvoices(data.filter((i) => i.status === 'PENDIENTE' || i.status === 'VENCIDA')))
      .finally(() => setLoading(false));
  }, []);

  const totalPendiente = invoices.reduce((s, i) => s + parseFloat(i.total), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cuentas por Cobrar</h1>
          <p className="text-sm text-gray-500 mt-0.5">Total pendiente cobro: <span className="font-semibold text-amber-600">RD$ {fmt(totalPendiente)}</span></p>
        </div>
      </div>

      <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-lg flex items-start gap-2 text-sm text-blue-700">
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
        <span>Estas son las facturas a crédito pendientes de cobro. Para registrar un pago, haz clic en Ver Detalle.</span>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Cargando...</div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No hay cuentas por cobrar pendientes</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Nº Factura</th>
                <th className="px-4 py-3 text-left">Cliente</th>
                <th className="px-4 py-3 text-left">NCF</th>
                <th className="px-4 py-3 text-left">Fecha</th>
                <th className="px-4 py-3 text-left">Vence</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {invoices.map((inv) => {
                const isOverdue = inv.dueDate && new Date(inv.dueDate) < new Date() && inv.status === 'PENDIENTE';
                return (
                  <tr key={inv.id} className={`hover:bg-gray-50 ${isOverdue ? 'bg-red-50' : ''}`}>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{inv.customer?.name}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{inv.ncf ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{new Date(inv.date).toLocaleDateString('es-DO')}</td>
                    <td className={`px-4 py-3 ${isOverdue ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                      {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('es-DO') : '—'}
                      {isOverdue && ' (VENCIDA)'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">RD$ {fmt(inv.total)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[inv.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {STATUS_LABELS[inv.status] ?? inv.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => navigate(`/facturas/${inv.id}`)} title="Ver detalle y registrar pago" className="text-gray-400 hover:text-blue-600">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
