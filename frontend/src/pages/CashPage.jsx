import { useState, useEffect } from 'react';
import { Plus, Lock, Banknote, ArrowUpCircle, ArrowDownCircle, History, AlertTriangle, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { cashApi } from '../services/api';
import Modal from '../components/Modal';

const fmt = (n) => parseFloat(n ?? 0).toLocaleString('es-DO', { minimumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

const METHOD_LABELS = { EFECTIVO: 'Efectivo', TRANSFERENCIA: 'Transferencia', TARJETA: 'Tarjeta', CHEQUE: 'Cheque' };

const ORIGIN_BADGE = {
  VENTA_CONTADO: { label: 'Venta', cls: 'bg-emerald-100 text-emerald-700' },
  COBRO_CREDITO: { label: 'Cobro', cls: 'bg-blue-100 text-blue-700' },
  MANUAL: { label: 'Manual', cls: 'bg-gray-100 text-gray-500' },
};

export default function CashPage() {
  const [session, setSession] = useState(undefined);
  const [sessions, setSessions] = useState([]);
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState('active');

  const [openForm, setOpenForm] = useState({ date: today(), openingBalance: '', notes: '' });
  const [closeForm, setCloseForm] = useState({ closingBalance: '', notes: '' });
  const [movForm, setMovForm] = useState({ type: 'ENTRADA', amount: '', method: 'TRANSFERENCIA', description: '', reference: '' });

  useEffect(() => { loadActive(); loadHistory(); }, []);

  async function loadActive() {
    try {
      const { data } = await cashApi.getActive();
      setSession(data);
    } catch { setSession(null); }
  }

  async function loadHistory() {
    try {
      const { data } = await cashApi.getSessions();
      setSessions(data);
    } catch {}
  }

  async function openSession(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await cashApi.open({ ...openForm, openingBalance: parseFloat(openForm.openingBalance) });
      setSession(data);
      toast.success('Caja abierta');
      setModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al abrir caja');
    } finally { setSaving(false); }
  }

  async function closeSession(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await cashApi.close(session.id, { ...closeForm, closingBalance: parseFloat(closeForm.closingBalance) });
      toast.success('Caja cerrada');
      setSession(null);
      setModal(null);
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al cerrar caja');
    } finally { setSaving(false); }
  }

  async function addMovement(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: mov } = await cashApi.addMovement(session.id, { ...movForm, amount: parseFloat(movForm.amount) });
      setSession((s) => ({ ...s, movements: [...(s.movements ?? []), mov] }));
      toast.success('Movimiento registrado');
      setModal(null);
      setMovForm({ type: 'ENTRADA', amount: '', method: 'TRANSFERENCIA', description: '', reference: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al registrar movimiento');
    } finally { setSaving(false); }
  }

  const movements = session?.movements ?? [];
  const totalEntradas = movements.filter((m) => m.type === 'ENTRADA').reduce((s, m) => s + parseFloat(m.amount), 0);
  const totalSalidas = movements.filter((m) => m.type === 'SALIDA').reduce((s, m) => s + parseFloat(m.amount), 0);
  const balanceActual = parseFloat(session?.openingBalance ?? 0) + totalEntradas - totalSalidas;

  const byMethod = movements.reduce((acc, m) => {
    if (!acc[m.method]) acc[m.method] = { in: 0, out: 0 };
    if (m.type === 'ENTRADA') acc[m.method].in += parseFloat(m.amount);
    else acc[m.method].out += parseFloat(m.amount);
    return acc;
  }, {});

  const isManualCashEntrada = movForm.type === 'ENTRADA' && movForm.method === 'EFECTIVO';

  if (session === undefined) return <div className="text-center py-16 text-gray-400">Cargando...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Cuadre de Caja</h1>
        <div className="flex gap-2">
          <button onClick={() => setView('active')} className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${view === 'active' ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Caja Activa</button>
          <button onClick={() => setView('history')} className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${view === 'history' ? 'bg-blue-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}><History className="w-4 h-4 inline mr-1" />Historial</button>
        </div>
      </div>

      {view === 'active' && (
        <>
          {!session ? (
            <div className="text-center py-20">
              <Banknote className="w-16 h-16 mx-auto mb-4 text-gray-200" />
              <p className="text-gray-500 mb-6">No hay una sesión de caja activa</p>
              <button onClick={() => setModal('open')} className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-lg text-sm font-medium mx-auto">
                <Plus className="w-4 h-4" /> Abrir Caja
              </button>
            </div>
          ) : (
            <>
              {/* Resumen */}
              <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Balance Apertura', value: session.openingBalance, color: 'text-gray-800' },
                  { label: 'Total Entradas', value: totalEntradas, color: 'text-green-700' },
                  { label: 'Total Salidas', value: totalSalidas, color: 'text-red-600' },
                  { label: 'Balance Actual', value: balanceActual, color: 'text-blue-700 font-bold text-xl' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                    <p className="text-xs text-gray-500 mb-1">{label}</p>
                    <p className={`text-lg ${color}`}>RD$ {fmt(value)}</p>
                  </div>
                ))}
              </div>

              {/* Por método */}
              {Object.keys(byMethod).length > 0 && (
                <div className="grid grid-cols-4 gap-3 mb-6">
                  {Object.entries(byMethod).map(([method, vals]) => (
                    <div key={method} className="bg-white rounded-lg border border-gray-100 p-3 text-xs">
                      <p className="font-medium text-gray-700 mb-1">{METHOD_LABELS[method]}</p>
                      <p className="text-green-600">↑ RD$ {fmt(vals.in)}</p>
                      <p className="text-red-500">↓ RD$ {fmt(vals.out)}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Aviso automático */}
              <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 mb-4 text-xs text-blue-700">
                <Zap className="w-4 h-4 mt-0.5 shrink-0 text-blue-500" />
                <span>Las ventas al contado y los cobros de facturas a crédito se registran <strong>automáticamente</strong> en caja. Solo registra aquí depósitos, transferencias, cheques o ajustes manuales.</span>
              </div>

              {/* Acciones */}
              <div className="flex gap-3 mb-5">
                <button
                  onClick={() => { setMovForm({ type: 'ENTRADA', amount: '', method: 'TRANSFERENCIA', description: '', reference: '' }); setModal('mov'); }}
                  className="flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
                >
                  <ArrowUpCircle className="w-4 h-4" /> Entrada / Ajuste
                </button>
                <button
                  onClick={() => { setMovForm({ type: 'SALIDA', amount: '', method: 'EFECTIVO', description: '', reference: '' }); setModal('mov'); }}
                  className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                >
                  <ArrowDownCircle className="w-4 h-4" /> Salida / Gasto
                </button>
                <button
                  onClick={() => { setCloseForm({ closingBalance: balanceActual.toFixed(2), notes: '' }); setModal('close'); }}
                  className="flex items-center gap-2 bg-gray-700 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium ml-auto"
                >
                  <Lock className="w-4 h-4" /> Cerrar Caja
                </button>
              </div>

              {/* Movimientos */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-50">
                  <h2 className="text-sm font-semibold text-gray-700">Movimientos de la sesión — {new Date(session.date).toLocaleDateString('es-DO')}</h2>
                </div>
                {movements.length === 0 ? (
                  <p className="text-center py-10 text-gray-400 text-sm">Sin movimientos registrados</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3 text-left">Hora</th>
                        <th className="px-4 py-3 text-left">Origen</th>
                        <th className="px-4 py-3 text-left">Descripción</th>
                        <th className="px-4 py-3 text-left">Método</th>
                        <th className="px-4 py-3 text-left">Referencia</th>
                        <th className="px-4 py-3 text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {movements.map((m) => {
                        const badge = ORIGIN_BADGE[m.origin] ?? ORIGIN_BADGE.MANUAL;
                        return (
                          <tr key={m.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-gray-400 text-xs">{new Date(m.createdAt).toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })}</td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.cls}`}>{badge.label}</span>
                            </td>
                            <td className="px-4 py-3 text-gray-700">{m.description}</td>
                            <td className="px-4 py-3 text-gray-500">{METHOD_LABELS[m.method]}</td>
                            <td className="px-4 py-3 text-gray-400 text-xs">{m.reference ?? '—'}</td>
                            <td className={`px-4 py-3 text-right font-semibold ${m.type === 'ENTRADA' ? 'text-green-700' : 'text-red-600'}`}>
                              {m.type === 'ENTRADA' ? '+' : '-'} RD$ {fmt(m.amount)}
                            </td>
                          </tr>
                        );
                      })}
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
                <th className="px-4 py-3 text-left">Fecha</th>
                <th className="px-4 py-3 text-right">Apertura</th>
                <th className="px-4 py-3 text-right">Cierre</th>
                <th className="px-4 py-3 text-center">Movimientos</th>
                <th className="px-4 py-3 text-left">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sessions.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-gray-400">Sin historial</td></tr>
              )}
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700">{new Date(s.date).toLocaleDateString('es-DO')}</td>
                  <td className="px-4 py-3 text-right text-gray-600">RD$ {fmt(s.openingBalance)}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-800">RD$ {fmt(s.closingBalance)}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{s._count?.movements ?? 0}</td>
                  <td className="px-4 py-3 text-gray-400">{s.notes ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Abrir caja */}
      {modal === 'open' && (
        <Modal title="Abrir Caja" onClose={() => setModal(null)}>
          <form onSubmit={openSession} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Fecha *</label>
              <input required type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={openForm.date} onChange={(e) => setOpenForm((p) => ({ ...p, date: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto de Apertura (RD$) *</label>
              <input required type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={openForm.openingBalance} onChange={(e) => setOpenForm((p) => ({ ...p, openingBalance: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Notas</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={openForm.notes} onChange={(e) => setOpenForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Abriendo...' : 'Abrir Caja'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Cerrar caja */}
      {modal === 'close' && (
        <Modal title="Cerrar Caja" onClose={() => setModal(null)}>
          <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm">
            <p className="text-gray-600">Balance calculado: <strong className="text-blue-700">RD$ {fmt(balanceActual)}</strong></p>
          </div>
          <form onSubmit={closeSession} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto de Cierre (RD$) *</label>
              <input required type="number" min="0" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={closeForm.closingBalance} onChange={(e) => setCloseForm((p) => ({ ...p, closingBalance: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Notas</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={closeForm.notes} onChange={(e) => setCloseForm((p) => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg text-sm font-medium disabled:opacity-50">
                {saving ? 'Cerrando...' : 'Cerrar Caja'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Movimiento manual */}
      {modal === 'mov' && (
        <Modal title={`Registrar ${movForm.type === 'ENTRADA' ? 'Entrada / Ajuste' : 'Salida / Gasto'}`} onClose={() => setModal(null)}>
          <form onSubmit={addMovement} className="space-y-4">
            <div className="flex gap-3">
              {['ENTRADA', 'SALIDA'].map((t) => (
                <button key={t} type="button"
                  onClick={() => setMovForm((p) => ({ ...p, type: t, method: t === 'ENTRADA' ? 'TRANSFERENCIA' : 'EFECTIVO' }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${movForm.type === t ? (t === 'ENTRADA' ? 'bg-green-700 text-white border-green-700' : 'bg-red-600 text-white border-red-600') : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                  {t === 'ENTRADA' ? '↑ Entrada' : '↓ Salida'}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Método *</label>
              <select required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={movForm.method} onChange={(e) => setMovForm((p) => ({ ...p, method: e.target.value }))}>
                {movForm.type === 'ENTRADA' ? (
                  <>
                    <option value="TRANSFERENCIA">Transferencia</option>
                    <option value="TARJETA">Tarjeta</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="EFECTIVO">Efectivo (ajuste manual)</option>
                  </>
                ) : (
                  <>
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TRANSFERENCIA">Transferencia</option>
                    <option value="TARJETA">Tarjeta</option>
                    <option value="CHEQUE">Cheque</option>
                  </>
                )}
              </select>
            </div>

            {isManualCashEntrada && (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Las ventas y cobros en efectivo se registran automáticamente. Usa esta opción solo para ajustes de caja (diferencias de apertura, correcciones).</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Monto (RD$) *</label>
              <input required type="number" min="0.01" step="0.01" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={movForm.amount} onChange={(e) => setMovForm((p) => ({ ...p, amount: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Descripción *</label>
              <input required className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={movForm.description} onChange={(e) => setMovForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Referencia</label>
              <input className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Nº cheque, transferencia, etc." value={movForm.reference} onChange={(e) => setMovForm((p) => ({ ...p, reference: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button type="submit" disabled={saving} className={`px-5 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-50 ${movForm.type === 'ENTRADA' ? 'bg-green-700 hover:bg-green-800' : 'bg-orange-600 hover:bg-orange-700'}`}>
                {saving ? 'Guardando...' : 'Registrar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
