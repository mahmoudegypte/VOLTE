import { useState, useEffect } from 'react';
import { getOpenShift, saveOpenShift, getShifts, saveShifts, getSales } from '../lib/storage';
import { OpenShift, ShiftRecord, Sale } from '../types';
import { Play, Square, Clock, DollarSign, Wallet, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function Shifts() {
  const [openShift, setOpenShift] = useState<OpenShift | null>(null);
  const [shiftsHistory, setShiftsHistory] = useState<ShiftRecord[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);

  const [startCashInput, setStartCashInput] = useState('');
  const [actualCashInput, setActualCashInput] = useState('');

  useEffect(() => {
    setOpenShift(getOpenShift());
    setShiftsHistory(getShifts());
    setSales(getSales());
  }, []);

  const handleStartShift = (e: React.FormEvent) => {
    e.preventDefault();
    const shift: OpenShift = {
      startTime: new Date().toISOString(),
      startCash: Number(startCashInput) || 0
    };
    setOpenShift(shift);
    saveOpenShift(shift);
    setStartCashInput('');
    setIsStartModalOpen(false);
  };

  const currentShiftSales = openShift ? sales.filter(s => new Date(s.date) >= new Date(openShift.startTime)) : [];
  const currentCashSales = currentShiftSales.filter(s => s.paymentMethod === 'cash').reduce((sum, s) => sum + s.total, 0);
  const currentCardSales = currentShiftSales.filter(s => s.paymentMethod === 'card').reduce((sum, s) => sum + s.total, 0);
  const expectedCash = openShift ? openShift.startCash + currentCashSales : 0;

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!openShift) return;

    const actualCash = Number(actualCashInput) || 0;
    const difference = actualCash - expectedCash;

    const newShiftRecord: ShiftRecord = {
      id: crypto.randomUUID(),
      startTime: openShift.startTime,
      endTime: new Date().toISOString(),
      startCash: openShift.startCash,
      totalCashSales: currentCashSales,
      expectedCash: expectedCash,
      actualCash: actualCash,
      difference: difference,
      salesCount: currentShiftSales.length
    };

    const updatedHistory = [newShiftRecord, ...shiftsHistory];
    setShiftsHistory(updatedHistory);
    saveShifts(updatedHistory);

    setOpenShift(null);
    saveOpenShift(null);

    setActualCashInput('');
    setIsCloseModalOpen(false);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-black flex items-center gap-2">
          <Clock size={28} />
          إدارة الورديات (الكاشير)
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current State */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6">
            {!openShift ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4 text-neutral-400">
                  <Square size={32} />
                </div>
                <h3 className="font-bold text-xl mb-2 text-neutral-500">لا توجد وردية مفتوحة</h3>
                <p className="text-sm text-neutral-400 mb-6">ابدأ وردية جديدة لتسجيل المبيعات بدقة</p>
                <button
                  onClick={() => setIsStartModalOpen(true)}
                  className="bg-black text-white px-6 py-3 rounded-xl font-bold hover:bg-neutral-800 transition-colors shadow-sm w-full flex justify-center items-center gap-2"
                >
                  <Play size={20} fill="currentColor" />
                  بدء وردية جديدة
                </button>
              </div>
            ) : (
              <div>
                <div className="flex justify-between items-start mb-6 border-b border-neutral-100 pb-4">
                  <div>
                    <h3 className="font-bold text-xl text-black flex items-center gap-2">
                      <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
                      الوردية الحالية
                    </h3>
                    <p className="text-sm text-neutral-500 mt-1">
                      بدأت من: {format(new Date(openShift.startTime), 'hh:mm a', { locale: ar })}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 font-bold">العهدة الافتتاحية:</span>
                    <span className="font-bold text-black">{openShift.startCash} ج.م</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 font-bold">مبيعات الكاش (اليوم):</span>
                    <span className="font-bold text-green-600">+{currentCashSales} ج.م</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-500 font-bold">مبيعات البطاقات (فيزا):</span>
                    <span className="font-bold text-blue-600">{currentCardSales} ج.م</span>
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-dashed border-neutral-200">
                    <span className="text-neutral-900 font-bold">الكاش المتوقع بالدرج:</span>
                    <span className="font-black text-2xl text-black px-3 py-1 bg-yellow-100 rounded-lg">{expectedCash} ج.م</span>
                  </div>
                </div>

                <button
                  onClick={() => setIsCloseModalOpen(true)}
                  className="bg-red-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-600 transition-colors shadow-sm w-full flex justify-center items-center gap-2"
                >
                  <Square size={20} fill="currentColor" />
                  تقفيل الوردية الحالية
                </button>
              </div>
            )}
          </div>
        </div>

        {/* History */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden flex flex-col h-[calc(100vh-140px)]">
            <div className="p-4 border-b border-neutral-200 bg-neutral-50 flex items-center gap-2">
              <FileText size={20} className="text-neutral-500" />
              <h3 className="font-bold text-lg">سجل الورديات السابقة</h3>
            </div>
            <div className="flex-1 overflow-y-auto w-full">
              <table className="w-full text-right">
                <thead className="bg-white sticky top-0 border-b border-neutral-200 shadow-sm z-10">
                  <tr>
                    <th className="p-4 font-bold text-neutral-600 text-sm">تاريخ الوردية</th>
                    <th className="p-4 font-bold text-neutral-600 text-sm">العهدة البدئية</th>
                    <th className="p-4 font-bold text-neutral-600 text-sm">مبيعات الكاش</th>
                    <th className="p-4 font-bold text-neutral-600 text-sm">الكاش المستلم</th>
                    <th className="p-4 font-bold text-neutral-600 text-sm">العجز / الزيادة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {shiftsHistory.map(shift => (
                    <tr key={shift.id} className="hover:bg-neutral-50">
                      <td className="p-4 text-sm font-mono whitespace-nowrap">
                        <div className="font-bold text-black mb-1">{format(new Date(shift.startTime), 'dd MMM yyyy', { locale: ar })}</div>
                        <div className="text-xs text-neutral-500">
                          {format(new Date(shift.startTime), 'hh:mm a', { locale: ar })} → {format(new Date(shift.endTime), 'hh:mm a', { locale: ar })}
                        </div>
                      </td>
                      <td className="p-4 text-neutral-600">{shift.startCash} ج.م</td>
                      <td className="p-4 text-green-600 font-bold">+{shift.totalCashSales} ج.م</td>
                      <td className="p-4 text-black font-bold border-r border-neutral-100 bg-neutral-50/50">{shift.actualCash} ج.م</td>
                      <td className="p-4">
                        {shift.difference === 0 ? (
                          <span className="text-neutral-500 font-bold bg-neutral-100 px-2 py-1 rounded text-xs">مضبوط</span>
                        ) : shift.difference > 0 ? (
                          <span className="text-green-600 font-bold bg-green-50 px-2 py-1 rounded text-xs">زيادة {shift.difference} ج.م</span>
                        ) : (
                          <span className="text-red-600 font-bold bg-red-50 px-2 py-1 rounded text-xs">عجز {Math.abs(shift.difference)} ج.م</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {shiftsHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-neutral-500">لا يوجد سجل تقفيل ورديات حتى الآن</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Start Shift Modal */}
      {isStartModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-neutral-200 flex justify-between items-center bg-neutral-50">
              <h3 className="font-bold text-xl text-black">بدء وردية جديدة</h3>
              <button onClick={() => setIsStartModalOpen(false)} className="text-neutral-500 hover:text-black">✕</button>
            </div>
            <form onSubmit={handleStartShift} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-2">استلام الكاشير (العهدة بالدرج حالياً)</label>
                <div className="relative">
                  <input 
                    required 
                    type="number" 
                    min="0"
                    value={startCashInput}
                    onChange={e => setStartCashInput(e.target.value)}
                    className="w-full p-4 border rounded-xl focus:outline-none focus:border-yellow-400 font-black text-2xl" 
                    placeholder="0"
                  />
                  <span className="absolute left-4 top-4 text-neutral-400 font-bold">ج.م</span>
                </div>
                <p className="text-xs text-neutral-500 mt-2">قيمة الفكة أو المبلغ المتروك في الدرج للبدء.</p>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsStartModalOpen(false)} className="flex-1 py-3 text-neutral-600 font-bold hover:bg-neutral-100 rounded-xl transition-colors border border-transparent">
                  إلغاء
                </button>
                <button type="submit" className="flex-1 py-3 bg-black text-white font-bold rounded-xl hover:bg-neutral-800 transition-colors shadow-sm flex items-center justify-center gap-2">
                  <Play size={18} fill="currentColor" />
                  بدء الآن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close Shift Modal */}
      {isCloseModalOpen && openShift && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-neutral-200 flex justify-between items-center bg-red-50 text-red-700">
              <h3 className="font-bold text-xl flex items-center gap-2">
                <Square size={20} fill="currentColor"/>
                تقفيل الوردية
              </h3>
              <button onClick={() => setIsCloseModalOpen(false)} className="text-red-400 hover:text-red-700">✕</button>
            </div>
            <form onSubmit={handleCloseShift} className="p-6 space-y-4">
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 mb-4 text-center">
                <p className="text-sm font-bold text-neutral-600 mb-1">يرجى جرد الدرج وإدخال المبلغ الفعلي</p>
                <p className="text-xs text-neutral-500">سيقوم النظام بمقارنة المبلغ مع المبيعات المسجلة كودياً لكشف العجز أو الزيادة</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-2">المبلغ الفعلي في الدرج الآن</label>
                <div className="relative">
                  <input 
                    required 
                    type="number" 
                    min="0"
                    value={actualCashInput}
                    onChange={e => setActualCashInput(e.target.value)}
                    className="w-full p-4 border border-neutral-300 rounded-xl focus:outline-none focus:border-red-400 font-black text-2xl pr-4 pl-12" 
                    placeholder="قم بعد الفلوس واكتب المبلغ"
                  />
                  <span className="absolute left-4 top-5 text-neutral-400 font-bold">ج.م</span>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsCloseModalOpen(false)} className="flex-1 py-3 text-neutral-600 font-bold hover:bg-neutral-100 rounded-xl transition-colors border border-transparent">
                  تراجع
                </button>
                <button type="submit" className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors shadow-sm">
                  تأكيد وإغلاق الوردية
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
