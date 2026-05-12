import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Upload, FileSpreadsheet, Trash2, Eye, Download, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadsApi, templateApi } from '../services/api';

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

export default function UploadsPage() {
  const [uploads, setUploads] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  const fetchUploads = () =>
    uploadsApi.getAll().then((r) => setUploads(r.data)).finally(() => setLoadingList(false));

  useEffect(() => { fetchUploads(); }, []);

  const onDrop = useCallback(async (accepted, rejected) => {
    if (rejected.length > 0) {
      toast.error('Solo se aceptan archivos .xlsx');
      return;
    }
    const file = accepted[0];
    setUploading(true);
    try {
      await uploadsApi.upload(file);
      toast.success('Archivo procesado correctamente');
      fetchUploads();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al procesar el archivo');
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 1,
    disabled: uploading,
  });

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta carga y sus transacciones?')) return;
    await uploadsApi.delete(id);
    setUploads((prev) => prev.filter((u) => u.id !== id));
    toast.success('Eliminado');
  };

  const handleExportExcel = async (id, name) => {
    const { data } = await uploadsApi.exportExcel(id);
    downloadBlob(data, `reporte-${name}.xlsx`);
  };

  const handleDownloadTemplate = async () => {
    const { data } = await templateApi.download();
    downloadBlob(data, 'plantilla-ventas.xlsx');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cargas de Excel</h1>
          <p className="text-gray-500 text-sm mt-0.5">Sube tus archivos de ventas para calcular el ITBIS</p>
        </div>
        <button onClick={handleDownloadTemplate} className="btn-secondary flex items-center gap-2 text-sm">
          <Download className="w-4 h-4" />
          Descargar plantilla
        </button>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors mb-8 ${
          isDragActive
            ? 'border-brand-500 bg-brand-50'
            : 'border-gray-200 hover:border-brand-400 hover:bg-blue-50/50'
        } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div className="bg-brand-50 p-4 rounded-xl">
            {uploading ? (
              <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Upload className="w-8 h-8 text-brand-700" />
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-700">
              {uploading ? 'Procesando archivo...' : isDragActive ? 'Suelta el archivo aquí' : 'Arrastra tu Excel aquí'}
            </p>
            <p className="text-sm text-gray-400 mt-1">o haz clic para seleccionarlo · Solo .xlsx · Máx 10MB</p>
          </div>
          <div className="bg-gray-50 border border-gray-100 rounded-lg px-4 py-2 text-xs text-gray-500">
            Requeridas: <span className="font-mono font-semibold">Fecha | Cliente | Monto</span>
            <span className="mx-2 text-gray-300">·</span>
            Opcional: <span className="font-mono font-semibold">Tasa</span>
            <span className="ml-1 text-gray-400">(18 = general, 16 = reducida, 0 = exento — si omites, se asume 18)</span>
          </div>
        </div>
      </div>

      {/* Upload list */}
      {loadingList ? (
        <p className="text-gray-400 text-sm">Cargando historial...</p>
      ) : uploads.length === 0 ? (
        <div className="card text-center py-12">
          <FileSpreadsheet className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">Aún no has subido ningún archivo.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-700 text-sm">Historial de cargas</h2>
          {uploads.map((u) => (
            <div key={u.id} className="card flex items-center gap-4">
              <div className="bg-green-50 p-2.5 rounded-lg shrink-0">
                <FileSpreadsheet className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800 truncate">{u.originalName}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(u.uploadedAt).toLocaleDateString('es-DO', { dateStyle: 'medium' })} ·{' '}
                  {u.recordCount} registros
                </p>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <p className="text-sm font-semibold text-gray-900">RD$ {fmt(u.total)}</p>
                <p className="text-xs text-amber-600">ITBIS: RD$ {fmt(u.totalItbis)}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleExportExcel(u.id, u.originalName)}
                  title="Exportar Excel"
                  className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>
                <Link
                  to={`/uploads/${u.id}`}
                  title="Ver detalle"
                  className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                >
                  <Eye className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => handleDelete(u.id)}
                  title="Eliminar"
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
