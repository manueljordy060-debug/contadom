import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, XCircle, Download, FileText, Receipt } from 'lucide-react';
import toast from 'react-hot-toast';
import { invoicesApi } from '../services/api';

const fmt = (n) => parseFloat(n).toLocaleString('es-DO', { minimumFractionDigits: 2 });
const STATUS_LABELS = { PENDIENTE: 'Pendiente', PAGADA: 'Pagada', VENCIDA: 'Vencida', CANCELADA: 'Cancelada' };
const STATUS_COLORS = {
  PENDIENTE: 'bg-amber-100 text-amber-700',
  PAGADA: 'bg-green-100 text-green-700',
  VENCIDA: 'bg-red-100 text-red-700',
  CANCELADA: 'bg-gray-100 text-gray-500',
};

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [periodo607, setPeriodo607] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { load(); }, [filterType, filterStatus]);

  async function load() {
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.type = filterType;
      if (filterStatus) params.status = filterStatus;
      const { data } = await invoicesApi.getAll(params);
      setInvoices(data);
    } finally { setLoading(false); }
  }

  async function cancelInvoice(inv) {
    if (!confirm(`¿Cancelar factura ${inv.invoiceNumber}?`)) return;
    try {
      await invoicesApi.cancel(inv.id);
      setInvoices((p) => p.map((x) => x.id === inv.id ? { ...x, status: 'CANCELADA' } : x));
      toast.success('Factura cancelada');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al cancelar');
    }
  }

  async function exportExcel() {
    try {
      const { data } = await invoicesApi.export607Excel(periodo607);
      downloadBlob(data, `607-${periodo607}.xlsx`);
    } catch { toast.error('Error al exportar'); }
  }

  async function exportTxt() {
    try {
      const { data } = await invoicesApi.export607Txt(periodo607);
      downloadBlob(data, `607-${periodo607}.txt`);
    } catch { toast.error('Error al exportar'); }
  }

  const totalFacturado = invoices.filter((i) => i.status !== 'CANCELADA').reduce((s, i) => s + parseFloat(i.total), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Facturas</h1>
          <p className="text-sm text-gray-500 mt-0.5">Total facturado: <span className="font-semibold text-green-700">RD$ {fmt(totalFacturado)}</span></p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
            <span className="text-xs text-gray-500">607 período</span>
            <input type="month" value={periodo607} onChange={(e) => setPeriodo607(e.target.value)} className="text-sm border-none outline-none" />
            <button onClick={exportExcel} title="Exportar Excel 607" className="text-green-600 hover:text-green-800"><Download className="w-4 h-4" /></button>
            <button onClick={exportTxt} title="Exportar TXT DGII 607" className="text-blue-600 hover:text-blue-800"><FileText className="w-4 h-4" /></button>
          </div>
          <button onClick={() => navigate('/facturas/nueva')} className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /> Nueva Factura
          </button>
        </div>
      </div>

      <div className="flex gap-3 mb-4">
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Todos los tipos</option>
          <option value="CONTADO">Contado</option>
          <option value="CREDITO">Crédito</option>
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Todos los estados</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="PAGADA">Pagada</option>
          <option value="VENCIDA">Vencida</option>
          <option value="CANCELADA">Cancelada</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Cargando...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Nº Factura</th>
                <th className="px-4 py-3 text-left">Cliente</th>
                <th className="px-4 py-3 text-left">NCF</th>
                <th className="px-4 py-3 text-left">Fecha</th>
                <th className="px-4 py-3 text-center">Tipo</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-center">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {invoices.length === 0 && (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">
                  <Receipt className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  No hay facturas
                </td></tr>
              )}
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700 font-medium">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3 text-gray-800">{inv.customer?.name}</td>
                  <td className="px-4 py-3">
                    {inv.ncf ? (
                      <span className="font-mono text-xs text-gray-700">{inv.ncf}</span>
                    ) : (
                      <span className="text-gray-300 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(inv.date).toLocaleDateString('es-DO')}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${inv.type === 'CONTADO' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                      {inv.type === 'CONTADO' ? 'Contado' : 'Crédito'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">RD$ {fmt(inv.total)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[inv.status]}`}>
                      {STATUS_LABELS[inv.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                    <button onClick={() => navigate(`/facturas/${inv.id}`)} title="Ver detalle" className="text-gray-400 hover:text-blue-600"><Eye className="w-4 h-4" /></button>
                    {inv.status === 'PENDIENTE' && (
                      <button onClick={() => cancelInvoice(inv)} title="Cancelar" className="text-gray-400 hover:text-red-600"><XCircle className="w-4 h-4" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
