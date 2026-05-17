import { useState, useEffect } from 'react';
import { getSuppliers, saveSuppliers, getSupplierTransactions, saveSupplierTransactions } from '../lib/storage';
import { Supplier, SupplierTransaction } from '../types';
import { Plus, UserPlus, FileText, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<SupplierTransaction[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  // Modals state
  const [isAddSupplierModalOpen, setIsAddSupplierModalOpen] = useState(false);
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState(false);

  // Forms state
  const [supplierForm, setSupplierForm] = useState({ name: '', phone: '' });
  const [txForm, setTxForm] = useState({ type: 'purchase', amount: '', notes: '' });

  useEffect(() => {
    setSuppliers(getSuppliers());
    setTransactions(getSupplierTransactions());
  }, []);

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const newSupplier: Supplier = {
      id: crypto.randomUUID(),
      name: supplierForm.name,
      phone: supplierForm.phone,
      balance: 0,
    };
    const updated = [...suppliers, newSupplier];
    setSuppliers(updated);
    saveSuppliers(updated);
    setSupplierForm({ name: '', phone: '' });
    setIsAddSupplierModalOpen(false);
  };

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;

    const amount = Number(txForm.amount);
    if (amount <= 0) return;

    const newTx: SupplierTransaction = {
      id: crypto.randomUUID(),
      supplierId: selectedSupplier.id,
      date: new Date().toISOString(),
      type: txForm.type as 'purchase' | 'payment',
      amount,
      notes: txForm.notes
    };

    // Update balance
    const balanceChange = txForm.type === 'purchase' ? amount : -amount;
    const updatedSuppliers = suppliers.map(s => 
      s.id === selectedSupplier.id ? { ...s, balance: s.balance + balanceChange } : s
    );

    const updatedTxs = [newTx, ...transactions];

    setTransactions(updatedTxs);
    saveSupplierTransactions(updatedTxs);

    setSuppliers(updatedSuppliers);
    saveSuppliers(updatedSuppliers);

    setSelectedSupplier(updatedSuppliers.find(s => s.id === selectedSupplier.id) || null);
    
    setTxForm({ type: 'purchase', amount: '', notes: '' });
    setIsAddTxModalOpen(false);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-black flex items-center gap-2">
          <UserPlus size={28} />
          حسابات الموردين
        </h2>
        <button 
          onClick={() => setIsAddSupplierModalOpen(true)}
          className="bg-black text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-neutral-800 transition-colors shadow-sm"
        >
          <Plus size={20} />
          إضافة مورد جديد
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Suppliers List */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden flex flex-col h-[calc(100vh-140px)]">
          <div className="p-4 border-b border-neutral-200 bg-neutral-50 px-6">
            <h3 className="font-bold text-lg">قائمة الموردين</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {suppliers.length === 0 ? (
              <div className="text-center text-neutral-500 py-8">لا يوجد موردين مسجلين</div>
            ) : (
              suppliers.map((supplier) => (
                <button
                  key={supplier.id}
                  onClick={() => setSelectedSupplier(supplier)}
                  className={`w-full text-right p-4 rounded-xl border transition-all ${
                    selectedSupplier?.id === supplier.id 
                      ? 'border-yellow-400 bg-yellow-50/50 shadow-sm' 
                      : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-lg text-black">{supplier.name}</h4>
                  </div>
                  <div className="flex justify-between items-end mt-4 text-sm font-bold">
                    <span className="text-neutral-500">الرصيد الحالي:</span>
                    <span className={supplier.balance > 0 ? "text-red-600" : "text-green-600"}>
                      {supplier.balance} ج.م
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Selected Supplier Details */}
        <div className="lg:col-span-2 flex flex-col h-[calc(100vh-140px)]">
          {selectedSupplier ? (
            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 flex flex-col h-full overflow-hidden">
              <div className="p-6 border-b border-neutral-200 bg-neutral-50 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="font-bold text-2xl text-black">{selectedSupplier.name}</h3>
                  <p className="text-neutral-500 font-mono mt-1 text-sm">{selectedSupplier.phone || 'بدون رقم هاتف'}</p>
                </div>
                <div className="text-left bg-white px-6 py-3 rounded-xl border border-neutral-200 shadow-sm">
                  <span className="block text-sm font-bold text-neutral-500 mb-1">إجمالي المديونية المستحقة</span>
                  <span className={`text-2xl font-black ${selectedSupplier.balance > 0 ? "text-red-500" : "text-black"}`}>
                    {selectedSupplier.balance} ج.م
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center p-4 border-b border-neutral-200 shrink-0">
                <h4 className="font-bold text-lg text-black flex items-center gap-2">
                  <FileText size={20} />
                  سجل المعاملات
                </h4>
                <button
                  onClick={() => setIsAddTxModalOpen(true)}
                  className="bg-black text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-neutral-800 transition-colors flex items-center gap-2"
                >
                  إضافة معاملة جديدة
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-0">
                <table className="w-full text-right">
                  <thead className="bg-neutral-50 sticky top-0 border-b border-neutral-200">
                    <tr>
                      <th className="p-4 font-bold text-neutral-600">التاريخ</th>
                      <th className="p-4 font-bold text-neutral-600">نوع المعاملة</th>
                      <th className="p-4 font-bold text-neutral-600">المبلغ</th>
                      <th className="p-4 font-bold text-neutral-600">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {transactions
                      .filter(t => t.supplierId === selectedSupplier.id)
                      .map(tx => (
                        <tr key={tx.id} className="hover:bg-neutral-50">
                          <td className="p-4 text-sm font-mono">
                            {format(new Date(tx.date), 'dd MMM yyyy - hh:mm a', { locale: ar })}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                              tx.type === 'purchase' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                            }`}>
                              {tx.type === 'purchase' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                              {tx.type === 'purchase' ? 'شراء آجل (مديونية)' : 'سداد دفعة'}
                            </span>
                          </td>
                          <td className="p-4 font-bold text-black">{tx.amount} ج.م</td>
                          <td className="p-4 text-neutral-600 text-sm">{tx.notes || '-'}</td>
                        </tr>
                      ))}
                    {transactions.filter(t => t.supplierId === selectedSupplier.id).length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-neutral-500">لا توجد معاملات مسجلة</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-neutral-50 border border-neutral-200 border-dashed rounded-xl flex items-center justify-center h-full text-neutral-500 flex-col">
              <UserPlus size={48} className="mb-4 opacity-50" />
              <p className="font-bold text-lg">اختر مورداً من القائمة لعرض التفاصيل</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Supplier Modal */}
      {isAddSupplierModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-neutral-200 flex justify-between items-center bg-neutral-50">
              <h3 className="font-bold text-xl">إضافة مورد جديد</h3>
              <button onClick={() => setIsAddSupplierModalOpen(false)} className="text-neutral-500 hover:text-black">✕</button>
            </div>
            <form onSubmit={handleAddSupplier} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-1">اسم المورد / الشركة</label>
                <input 
                  required 
                  type="text" 
                  value={supplierForm.name}
                  onChange={e => setSupplierForm({...supplierForm, name: e.target.value})}
                  className="w-full p-3 border rounded-lg focus:outline-none focus:border-yellow-400" 
                  placeholder="شركة الحمد للإكسسوارات"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-1">رقم الهاتف (اختياري)</label>
                <input 
                  type="tel" 
                  value={supplierForm.phone}
                  onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})}
                  className="w-full p-3 border rounded-lg focus:outline-none focus:border-yellow-400 text-right font-mono" 
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsAddSupplierModalOpen(false)} className="flex-1 py-3 text-neutral-600 font-bold hover:bg-neutral-100 rounded-xl transition-colors border border-transparent">
                  إلغاء
                </button>
                <button type="submit" className="flex-1 py-3 bg-black text-white font-bold rounded-xl hover:bg-neutral-800 transition-colors shadow-sm">
                  حفظ المورد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {isAddTxModalOpen && selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-neutral-200 flex justify-between items-center bg-neutral-50">
              <h3 className="font-bold text-xl">إضافة معاملة لـ {selectedSupplier.name}</h3>
              <button onClick={() => setIsAddTxModalOpen(false)} className="text-neutral-500 hover:text-black">✕</button>
            </div>
            <form onSubmit={handleAddTx} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-2">نوع المعاملة</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${txForm.type === 'purchase' ? 'border-red-500 bg-red-50 text-red-600 font-bold' : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'}`}>
                    <input 
                      type="radio" 
                      className="hidden" 
                      checked={txForm.type === 'purchase'}
                      onChange={() => setTxForm({...txForm, type: 'purchase'})} 
                    />
                    <ArrowUpRight size={18} />
                    شراء ஆجل (زيادة مديونية)
                  </label>
                  <label className={`flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${txForm.type === 'payment' ? 'border-green-500 bg-green-50 text-green-600 font-bold' : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'}`}>
                    <input 
                      type="radio" 
                      className="hidden" 
                      checked={txForm.type === 'payment'}
                      onChange={() => setTxForm({...txForm, type: 'payment'})} 
                    />
                    <ArrowDownRight size={18} />
                    سداد دفعة (تقليل مديونية)
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-1">المبلغ (ج.م)</label>
                <input 
                  required 
                  type="number" 
                  min="1"
                  value={txForm.amount}
                  onChange={e => setTxForm({...txForm, amount: e.target.value})}
                  className="w-full p-3 border rounded-lg focus:outline-none focus:border-yellow-400 font-black text-xl" 
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-neutral-700 mb-1">ملاحظات (رقم الفاتورة، تفاصيل...)</label>
                <input 
                  type="text" 
                  value={txForm.notes}
                  onChange={e => setTxForm({...txForm, notes: e.target.value})}
                  className="w-full p-3 border rounded-lg focus:outline-none focus:border-yellow-400" 
                  placeholder="اختياري"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsAddTxModalOpen(false)} className="flex-1 py-3 text-neutral-600 font-bold hover:bg-neutral-100 rounded-xl transition-colors border border-transparent">
                  إلغاء
                </button>
                <button type="submit" className={`flex-1 py-3 text-white font-bold rounded-xl shadow-sm transition-colors ${txForm.type === 'purchase' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'}`}>
                  تأكيد وحفظ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
