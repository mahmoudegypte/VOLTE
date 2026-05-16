import { useState, useEffect } from 'react';
import { getSales } from '../lib/storage';
import { Sale } from '../types';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import PrintInvoice from '../components/PrintInvoice';

export default function Sales() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    // Sort descending by date
    setSales(getSales().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  }, []);

  const handlePrint = (sale: Sale) => {
    setSelectedSale(sale);
    setTimeout(() => {
      window.print();
      setSelectedSale(null); // Clear after printing
    }, 100);
  };

  const filteredSales = sales.filter((sale) => {
    if (!startDate && !endDate) return true;
    
    const saleDate = new Date(sale.date);

    let passesStart = true;
    let passesEnd = true;

    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      passesStart = saleDate >= start;
    }
    
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      passesEnd = saleDate <= end;
    }

    return passesStart && passesEnd;
  });

  const totalFilteredSales = filteredSales.reduce((sum, sale) => sum + sale.total, 0);

  return (
    <>
      <div className="p-8 print:hidden">
        <div className="flex justify-between items-end mb-6">
          <h2 className="text-2xl font-bold text-black">سجل المبيعات</h2>
          <div className="bg-white px-6 py-3 rounded-xl shadow-sm border border-neutral-200">
            <span className="text-neutral-500 font-bold ml-3">إجمالي فترة التصفية:</span>
            <span className="text-2xl font-black text-green-600">{totalFilteredSales} ج.م</span>
          </div>
        </div>

        {/* Date Filter */}
        <div className="flex flex-wrap gap-4 mb-6 bg-white p-4 rounded-xl shadow-sm border border-neutral-200 items-end">
          <div className="flex flex-col">
            <label className="text-sm font-bold text-neutral-700 mb-1">من تاريخ</label>
            <input 
              type="date" 
              value={startDate} 
              onChange={e => setStartDate(e.target.value)}
              className="p-2 border rounded-lg focus:outline-none focus:border-yellow-400"
            />
          </div>
          <div className="flex flex-col">
            <label className="text-sm font-bold text-neutral-700 mb-1">إلى تاريخ</label>
            <input 
              type="date" 
              value={endDate} 
              onChange={e => setEndDate(e.target.value)}
              className="p-2 border rounded-lg focus:outline-none focus:border-yellow-400"
            />
          </div>
          {(startDate || endDate) && (
            <button 
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 font-bold rounded-lg transition-colors border border-transparent"
            >
              مسح التصفية
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="p-4 font-semibold">رقم الفاتورة</th>
                  <th className="p-4 font-semibold">التاريخ</th>
                  <th className="p-4 font-semibold">عدد الأصناف</th>
                  <th className="p-4 font-semibold">الإجمالي</th>
                  <th className="p-4 font-semibold text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-neutral-50">
                    <td className="p-4 font-mono text-sm">{sale.id.slice(0, 8)}</td>
                    <td className="p-4">{format(new Date(sale.date), 'dd MMM yyyy - hh:mm a', { locale: ar })}</td>
                    <td className="p-4"><span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-sm font-bold">{sale.items.reduce((acc, i) => acc + i.quantity, 0)}</span></td>
                    <td className="p-4 text-green-600 font-bold">{sale.total} ج.م</td>
                    <td className="p-4 flex items-center justify-center gap-2">
                      <button 
                        onClick={() => handlePrint(sale)}
                        className="px-3 py-1 bg-black text-white rounded text-sm hover:bg-neutral-800 transition"
                      >
                        طباعة
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredSales.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-neutral-500">لا توجد مبيعات في هذه الفترة.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* Hidden print payload wrapper */}
      {selectedSale && <PrintInvoice sale={selectedSale} />}
    </>
  );
}
