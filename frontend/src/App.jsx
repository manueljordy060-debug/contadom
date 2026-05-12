import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import UploadsPage from './pages/UploadsPage';
import UploadDetailPage from './pages/UploadDetailPage';
import SuppliersPage from './pages/SuppliersPage';
import CustomersPage from './pages/CustomersPage';
import ProductsPage from './pages/ProductsPage';
import AccountsPayablePage from './pages/AccountsPayablePage';
import InvoicesPage from './pages/InvoicesPage';
import NewInvoicePage from './pages/NewInvoicePage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import AccountsReceivablePage from './pages/AccountsReceivablePage';
import CashPage from './pages/CashPage';
import PettyCashPage from './pages/PettyCashPage';
import Layout from './components/Layout';

function PrivateRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen text-gray-400">Cargando...</div>;
  return token ? children : <Navigate to="/login" />;
}

function PublicRoute({ children }) {
  const { token } = useAuth();
  return token ? <Navigate to="/dashboard" /> : children;
}

function Private({ children }) {
  return <PrivateRoute><Layout>{children}</Layout></PrivateRoute>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        <Route path="/dashboard" element={<Private><DashboardPage /></Private>} />
        <Route path="/uploads" element={<Private><UploadsPage /></Private>} />
        <Route path="/uploads/:id" element={<Private><UploadDetailPage /></Private>} />

        <Route path="/proveedores" element={<Private><SuppliersPage /></Private>} />
        <Route path="/clientes" element={<Private><CustomersPage /></Private>} />
        <Route path="/productos" element={<Private><ProductsPage /></Private>} />
        <Route path="/cuentas-pagar" element={<Private><AccountsPayablePage /></Private>} />

        <Route path="/facturas" element={<Private><InvoicesPage /></Private>} />
        <Route path="/facturas/nueva" element={<Private><NewInvoicePage /></Private>} />
        <Route path="/facturas/:id" element={<Private><InvoiceDetailPage /></Private>} />

        <Route path="/cuentas-cobrar" element={<Private><AccountsReceivablePage /></Private>} />
        <Route path="/caja" element={<Private><CashPage /></Private>} />
        <Route path="/caja-chica" element={<Private><PettyCashPage /></Private>} />
      </Routes>
    </AuthProvider>
  );
}
