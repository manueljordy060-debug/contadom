import { useState, useEffect } from 'react';
import { Plus, Lock, Wallet, History, Trash2, PiggyBank } from 'lucide-react';
import toast from 'react-hot-toast';
import { pettyCashApi } from '../services/api';
import Modal from '../components/Modal';

const fmt = (n) => parseFloat(n ?? 0).toLocaleString('es-DO', { minimumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

const CATEGORIES = [
  'Materiales de oficina',
  'Limpieza',
  'Transporte / Combustible',
  'Alimentación',
  'Servicios menores',
  'Mantenimiento',
  'Otros',
];

export default function PettyCashPage() {
  const [fund, setFund] = useState(undefined);
  const [funds, setFunds] = useState([]);
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState('active');

  const [openForm, setOpenForm] = useState({ name: '', responsible: '', openingBalance: '', notes: '' });
  const [expenseForm, setExpenseForm] = useState({ date: today(), description: '', category: '', amount: '', voucher: '' });

  useEffect(() => { loadActive(); loadHistory(); }, []);

  async function loadActive() {
    try {
      const { data } = await pettyCashApi.getActive();
      setFund(data);
    } catch { setFund(null); }
  }

  async function loadHistory() {
    try {
      const { data } = await pettyCashApi.getFunds();
      setFunds(data);
    } catch {}
  }

  async function openFund(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await pettyCashApi.open({
        ...openForm,
        openingBalance: parseFloat(openForm.openingBalance),
      });
      setFund(data);
      toast.success('Caja chica abierta');
      setModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al abrir caja chica');
    } finally { setSaving(false); }
  }

  async function closeFund() {
    setSaving(true);
    try {
      await pettyCashApi.close(fund.id, {});
      toast.success('Caja chica cerrada');
      setFund(null);
      setModal(null);
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al cerrar caja chica');
    } finally { setSaving(false); }
  }

  async function addExpense(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: expense } = await pettyCashApi.addExpense(fund.id, {
        ...expenseForm,
        amount: parseFloat(expenseForm.amount),
      });
      setFund((f) => ({
        ...f,
        currentBalance: parseFloat(f.currentBalance) - parseFloat(expense.amount),
        expenses: [...(f.expenses ?? []), expense],
      }));
      toast.success('Gasto registrado');
      setModal(null);
      setExpenseForm({ date: today(), description: '', category: '', amount: '', voucher: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al registrar gasto');
    } finally { setSaving(false); }
  }

  async function deleteExpense(expenseId) {
    try {
      await pettyCashApi.deleteExpense(fund.id, expenseId);
      const deleted = fund.expenses.find((e) => e.id === expenseId);
      setFund((f) => ({
        ...f,
        currentBalance: parseFloat(f.currentBalance) + parseFloat(deleted.amount),
        expenses: f.expenses.filter((e) => e.id !== expenseId),
      }));
      toast.success('Gasto eliminado');
    } catch {
      toast.error('Error al eliminar gasto');
    }
  }

  const expenses = fund?.expenses ?? [];
  const totalGastado = expenses.reduce((s, e) => s + parseFloat(e.amount), 0);
  const usoPct = fund ? (totalGastado / parseFloat(fund.openingBalance)) * 100 : 0;

  if (fund === undefined) return <div className="text-center py-16 text-gray-400">Cargando...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Caja Chica</h1>
        <div className="flex gap-2">
          <button onClick={() => setView('active')} className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${view === 'active' ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Fondo Activo</button>
          <button onClick={() => setView('history')} className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${view === 'history' ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}><History className="w-4 h-4 inline mr-1" />Historial</button>
        </div>
      </div>

      {view === 'active' && (
        <>
          {!fund ? (
            <div className="text-center py-20">
              <PiggyBank className="w-16 h-16 mx-auto mb-4 text-gray-200" />
              <p className="text-gray-500 mb-6">No hay un fondo de caja chica activo</p>
              <button onClick={() => setModal('open')} className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-lg text-sm font-medium mx-auto">
                <Plus className="w-4 h-4" /> Abrir Caja Chica
              </button>
            </div>
          ) : (
            <>
              {/* Cabecera del fondo */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Fondo activo</p>
                    <h2 className="text-lg font-semibold text-gray-800">{fund.name}</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Responsable: <span className="font-medium text-gray-700">{fund.responsible}</span></p>
                  </div>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Abierta</span>
                </div>

                {/* Balances */}
                <div className="grid grid-cols-3 gap-4 mt-4">
                  <div>
                    <p className="text-xs text-gray-400">Monto inicial</p>
                    <p className="text-lg font-medium text-gray-700">RD$ {fmt(fund.openingBalance)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Total gastado</p>
                    <p className="text-lg font-medium text-red-600">RD$ {fmt(totalGastado)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Saldo disponible</p>
                    <p className="text-xl font-bold text-blue-700">RD$ {fmt(fund.currentBalance)}</p>
                  </div>
                </div>

                {/* Barra de uso */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Uso del fondo</span>
                    <span>{usoPct.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${usoPct > 80 ? 'bg-red-500' : usoPct > 50 ? 'bg-amber-400' : 'bg-green-500'}`}
                      style={{ width: `${Math.min(usoPct, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Acciones */}
              <div className="flex gap-3 mb-5">
                <button
                  onClick={() => setModal('expense')}
                  className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                >
                  <Plus className="w-4 h-4" /> Registrar Gasto
                </button>
                <button
                  onClick={() => setModal('close')}
                  className="flex items-center gap-2 bg-gray-700 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium ml-auto"
                >
                  <Lock className="w-4 h-4" /> Cerrar Fondo
                </button>
              </div>

              {/* Tabla de gastos */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-50">
                  <h2 className="text-sm font-semibold text-gray-700">Gastos registrados</h2>
                </div>
                {expenses.length === 0 ? (
                  <p className="text-center py-10 text-gray-400 text-sm">Sin gastos registrados</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3 text-left">Fecha</th>
                        <th className="px-4 py-3 text-left">Descripción</th>
                        <th className="px-4 py-3 text-left">Categoría</th>
                        <th className="px-4 py-3 text-left">Comprobante</th>
                        <th className="px-4 py-3 text-right">Monto</th>
                        <th className="px-4 py-3 text-center">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {expenses.map((e) => (
                        <tr key={e.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-500 text-xs">{new Date(e.date).toLocaleDateString('es-DO')}</td>
                          <td className="px-4 py-3 text-gray-700">{e.description}</td>
                          <td className="px-4 py-3">
                            {e.category ? (
                              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{e.category}</span>
                            ) : <span className="text-gray-300">—</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-400 text-xs">{e.voucher ?? '—'}</td>
                          <td className="px-4 py-3 text-right font-semibold text-red-600">- RD$ {fmt(e.amount)}</td>
                          <td className="px-4 py-3 text-center">
                            <button onClick={() => deleteExpense(e.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </>
      )}

      {view === 'history' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Nombre</th>
                <th className="px-4 py-3 text-left">Responsable</th>
                <th className="px-4 py-3 text-right">Monto inicial</th>
                <th className="px-4 py-3 text-right">Saldo final</th>
                <th className="px-4 py-3 text-center">Gastos</th>
                <th className="px-4 py-3 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {funds.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-gray-400">Sin historial</td></tr>
              )}
              {funds.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700 font-medium">{f.name}</td>
                  <td className="px-4 py-3 text-gray-500">{f.responsible}</td>
                  <td className="px-4 py-3 text-right text-gray-600">RD$ {fmt(f.openingBalance)}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-800">RD$ {fmt(f.currentBalance)}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{f._count?.expenses ?? 0}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${f.status === 'ABIERTA' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {f.status === 'ABIERTA' ? 'Abierta' : 'Cerrada'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Abrir fondo */}
      {modal === 'open' && (
        <Modal title="Abrir Caja Chica" onClose={() => setModal(null)}>
          <form onSubmit={openFund} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nombre del fondo *</label>
              <input required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Ej: Caja Chica Operaciones" value={openForm.name} onChange={(e) => setOpenForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Responsable *</label>
              <input required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Nombre del responsable" value={openForm.responsible} onChange={(e) => setOpenForm((p) => ({ ...p, responsible: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto inicial (RD$) *</label>
              <input required type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={openForm.openingBalance} onChange={(e) => setOpenForm((p) => ({ ...p, openingBalance: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Notas</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={openForm.notes} onChange={(e) => setOpenForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Abriendo...' : 'Abrir Fondo'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Registrar gasto */}
      {modal === 'expense' && (
        <Modal title="Registrar Gasto" onClose={() => setModal(null)}>
          <form onSubmit={addExpense} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Fecha *</label>
              <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={expenseForm.date} onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Descripción *</label>
              <input required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Descripción del gasto" value={expenseForm.description} onChange={(e) => setExpenseForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Categoría</label>
              <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={expenseForm.category} onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))}>
                <option value="">Sin categoría</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto (RD$) *</label>
              <input required type="number" min="0.01" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Comprobante / Referencia</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Nº factura, recibo, etc." value={expenseForm.voucher} onChange={(e) => setExpenseForm((p) => ({ ...p, voucher: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Guardando...' : 'Registrar Gasto'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Cerrar fondo */}
      {modal === 'close' && (
        <Modal title="Cerrar Fondo de Caja Chica" onClose={() => setModal(null)}>
          <div className="mb-5 p-4 bg-gray-50 rounded-lg text-sm space-y-1">
            <p className="text-gray-600">Monto inicial: <strong>RD$ {fmt(fund.openingBalance)}</strong></p>
            <p className="text-gray-600">Total gastado: <strong className="text-red-600">RD$ {fmt(totalGastado)}</strong></p>
            <p className="text-gray-600">Saldo a devolver: <strong className="text-blue-700">RD$ {fmt(fund.currentBalance)}</strong></p>
          </div>
          <p className="text-sm text-gray-500 mb-5">Al cerrar el fondo, quedará registrado en el historial y no podrá editarse.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
            <button onClick={closeFund} disabled={saving} className="px-5 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Cerrando...' : 'Cerrar Fondo'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
