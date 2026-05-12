import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Receipt, FileText, Upload, ArrowRight } from 'lucide-react';
import { dashboardApi } from '../services/api';

const fmt = (n) =>
  parseFloat(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function StatCard({ label, value, icon: Icon, prefix = 'RD$', color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    amber: 'bg-amber-50 text-amber-700',
    purple: 'bg-purple-50 text-purple-700',
  };
  return (
    <div className="card flex items-center gap-4">
      <div className={`${colors[color]} p-3 rounded-xl`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900">
          {prefix} {fmt(value)}
        </p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .getSummary()
      .then((r) => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-gray-400 text-sm">Cargando dashboard...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Resumen de tu actividad</p>
        </div>
        <Link to="/uploads" className="btn-primary flex items-center gap-2">
          <Upload className="w-4 h-4" />
          Subir Excel
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Ventas" value={data?.totalVentas} icon={TrendingUp} color="blue" />
        <StatCard label="Total ITBIS 18%" value={data?.totalItbis} icon={Receipt} color="amber" />
        <StatCard label="Subtotal" value={data?.totalSubtotal} icon={FileText} color="green" />
        <StatCard label="Registros" value={data?.totalTransactions} icon={FileText} prefix="#" color="purple" />
      </div>

      {/* Recent transactions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Transacciones recientes</h2>
          <Link to="/uploads" className="text-sm text-brand-700 flex items-center gap-1 hover:underline">
            Ver todas <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {data?.recentTransactions?.length === 0 ? (
          <p className="text-gray-400 text-sm py-6 text-center">
            Aún no tienes transacciones. <Link to="/uploads" className="text-brand-700 underline">Sube tu primer Excel.</Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Fecha</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Cliente</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-500">Monto</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-500">ITBIS</th>
                  <th className="text-right py-2 font-medium text-gray-500">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((t) => (
                  <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2.5 pr-4 text-gray-600">
                      {new Date(t.date).toLocaleDateString('es-DO')}
                    </td>
                    <td className="py-2.5 pr-4 text-gray-800 font-medium max-w-[180px] truncate">{t.client}</td>
                    <td className="py-2.5 pr-4 text-right text-gray-600">RD$ {fmt(t.amount)}</td>
                    <td className="py-2.5 pr-4 text-right text-amber-600">RD$ {fmt(t.itbis)}</td>
                    <td className="py-2.5 text-right font-semibold text-gray-900">RD$ {fmt(t.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
