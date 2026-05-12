import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, FileText } from 'lucide-react';
import { uploadsApi } from '../services/api';
import toast from 'react-hot-toast';

const fmt = (n) =>
  parseFloat(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function UploadDetailPage() {
  const { id } = useParams();
  const [upload, setUpload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    uploadsApi.getOne(id).then((r) => setUpload(r.data)).finally(() => setLoading(false));
  }, [id]);

  const handleExportExcel = async () => {
    setExporting('excel');
    try {
      const { data } = await uploadsApi.exportExcel(id);
      downloadBlob(data, `reporte-${upload.originalName}`);
    } catch { toast.error('Error al exportar'); }
    finally { setExporting(''); }
  };

  const handleExportPdf = async () => {
    setExporting('pdf');
    try {
      const { data } = await uploadsApi.exportPdf(id);
      downloadBlob(data, `reporte-${id}.pdf`);
    } catch { toast.error('Error al exportar'); }
    finally { setExporting(''); }
  };

  if (loading) return <div className="text-gray-400 text-sm">Cargando...</div>;
  if (!upload) return <div className="text-red-400">Carga no encontrada</div>;

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <Link to="/uploads" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-500" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 truncate max-w-md">{upload.originalName}</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {new Date(upload.uploadedAt).toLocaleDateString('es-DO', { dateStyle: 'long' })} ·{' '}
              {upload.recordCount} transacciones
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleExportPdf}
            disabled={!!exporting}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <FileText className="w-4 h-4 text-red-500" />
            {exporting === 'pdf' ? 'Exportando...' : 'PDF'}
          </button>
          <button
            onClick={handleExportExcel}
            disabled={!!exporting}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" />
            {exporting === 'excel' ? 'Exportando...' : 'Excel'}
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-xs text-gray-400 mb-1">Subtotal</p>
          <p className="text-xl font-bold text-gray-800">RD$ {fmt(upload.subtotal)}</p>
        </div>
        <div className="card text-center border-amber-100">
          <p className="text-xs text-amber-500 mb-1">ITBIS 18%</p>
          <p className="text-xl font-bold text-amber-600">RD$ {fmt(upload.totalItbis)}</p>
        </div>
        <div className="card text-center border-green-100">
          <p className="text-xs text-green-500 mb-1">Total</p>
          <p className="text-xl font-bold text-green-700">RD$ {fmt(upload.total)}</p>
        </div>
      </div>

      {/* Transactions table */}
      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Transacciones</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-6 py-3 font-medium text-gray-500">#</th>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Fecha</th>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Cliente</th>
                <th className="text-right px-6 py-3 font-medium text-gray-500">Subtotal</th>
                <th className="text-center px-6 py-3 font-medium text-gray-500">Tasa</th>
                <th className="text-right px-6 py-3 font-medium text-gray-500">ITBIS</th>
                <th className="text-right px-6 py-3 font-medium text-gray-500">Total</th>
              </tr>
            </thead>
            <tbody>
              {upload.transactions.map((t, i) => (
                <tr key={t.id} className="border-t border-gray-50 hover:bg-gray-50/60">
                  <td className="px-6 py-3 text-gray-400">{i + 1}</td>
                  <td className="px-6 py-3 text-gray-600">
                    {new Date(t.date).toLocaleDateString('es-DO')}
                  </td>
                  <td className="px-6 py-3 text-gray-800 font-medium max-w-[200px] truncate">{t.client}</td>
                  <td className="px-6 py-3 text-right text-gray-600">RD$ {fmt(t.amount)}</td>
                  <td className="px-6 py-3 text-center">
                    {t.itbisRate === 0 ? (
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Exento</span>
                    ) : (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.itbisRate === 16 ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                        {t.itbisRate}%
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right text-amber-600">RD$ {fmt(t.itbis)}</td>
                  <td className="px-6 py-3 text-right font-semibold text-gray-900">RD$ {fmt(t.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-brand-50 border-t-2 border-brand-100">
              <tr>
                <td colSpan={4} className="px-6 py-3 font-bold text-brand-800">TOTALES</td>
                <td className="px-6 py-3"></td>
                <td className="px-6 py-3 text-right font-bold text-amber-600">RD$ {fmt(upload.totalItbis)}</td>
                <td className="px-6 py-3 text-right font-bold text-green-700">RD$ {fmt(upload.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
