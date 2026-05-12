import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Upload, LogOut, FileSpreadsheet,
  Building2, Users, Package, FileText, CreditCard,
  ClipboardList, Banknote, Receipt, PiggyBank,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navGroups = [
  {
    label: null,
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Ventas',
    items: [
      { to: '/facturas', label: 'Facturas', icon: Receipt },
      { to: '/cuentas-cobrar', label: 'Cuentas por Cobrar', icon: CreditCard },
      { to: '/clientes', label: 'Clientes', icon: Users },
      { to: '/productos', label: 'Productos', icon: Package },
    ],
  },
  {
    label: 'Compras',
    items: [
      { to: '/cuentas-pagar', label: 'Cuentas por Pagar', icon: ClipboardList },
      { to: '/proveedores', label: 'Proveedores', icon: Building2 },
    ],
  },
  {
    label: 'Caja',
    items: [
      { to: '/caja', label: 'Cuadre de Caja', icon: Banknote },
      { to: '/caja-chica', label: 'Caja Chica', icon: PiggyBank },
    ],
  },
  {
    label: 'Importaciones',
    items: [{ to: '/uploads', label: 'Cargas Excel', icon: Upload }],
  },
];

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 bg-brand-800 flex flex-col text-white shrink-0 overflow-y-auto">
        <div className="px-6 py-5 border-b border-brand-700">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-blue-200" />
            <span className="text-lg font-bold tracking-tight">ContaDom</span>
          </div>
          <p className="text-xs text-blue-200 mt-0.5">Contabilidad ITBIS</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-4">
          {navGroups.map(({ label, items }) => (
            <div key={label ?? 'main'}>
              {label && (
                <p className="text-xs font-semibold text-blue-300 uppercase tracking-wider px-3 mb-1">{label}</p>
              )}
              <div className="space-y-0.5">
                {items.map(({ to, label: itemLabel, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      pathname.startsWith(to) && (to !== '/dashboard' || pathname === '/dashboard')
                        ? 'bg-brand-700 text-white'
                        : 'text-blue-100 hover:bg-brand-700 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{itemLabel}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-brand-700">
          <div className="text-xs text-blue-200 mb-1 truncate">{user?.name}</div>
          <div className="text-xs text-blue-300 truncate mb-3">{user?.email}</div>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-xs text-blue-200 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <div className="p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
