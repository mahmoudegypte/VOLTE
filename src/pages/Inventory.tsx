import React, { useState, useEffect } from 'react';
import { getProducts, saveProducts, getSettings } from '../lib/storage';
import { Product } from '../types';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [threshold, setThreshold] = useState(5);
  
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    category: 'إكسسوارات',
    price: 0,
    cost: 0,
    stock: 0,
    isService: false,
    colors: '',
    compatibility: '',
  });

  useEffect(() => {
    setProducts(getProducts());
    setThreshold(getSettings().lowStockThreshold);
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    const finalProduct: Product = {
      ...formData,
      id: editingId || crypto.randomUUID(),
      cost: formData.isService ? 0 : formData.cost,
      stock: formData.isService ? 999999 : formData.stock,
      colors: formData.colors.split(/[,،]/).map(c => c.trim()).filter(c => c),
      compatibility: formData.compatibility.split(/[,،]/).map(c => c.trim()).filter(c => c),
    };

    let newProducts = [...products];
    if (editingId) {
      newProducts = products.map(p => p.id === editingId ? finalProduct : p);
    } else {
      newProducts.push(finalProduct);
    }
    
    setProducts(newProducts);
    saveProducts(newProducts);
    closeModal();
  };

  const handleDelete = (p: Product) => {
    setProductToDelete(p);
  };

  const executeDelete = () => {
    if (productToDelete) {
      const newProducts = products.filter(p => p.id !== productToDelete.id);
      setProducts(newProducts);
      saveProducts(newProducts);
      setProductToDelete(null);
    }
  };

  const openModalForEdit = (p: Product) => {
    setFormData({ 
      name: p.name, 
      barcode: p.barcode, 
      category: p.category, 
      price: p.price, 
      cost: p.cost, 
      stock: p.stock,
      isService: p.isService || false,
      colors: p.colors ? p.colors.join('، ') : '',
      compatibility: p.compatibility ? p.compatibility.join('، ') : '',
    });
    setEditingId(p.id);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ name: '', barcode: '', category: 'إكسسوارات', price: 0, cost: 0, stock: 0, isService: false, colors: '', compatibility: '' });
  };

  const filteredProducts = products.filter(p => {
    const searchLower = searchTerm.toLowerCase();
    return p.name.toLowerCase().includes(searchLower) || 
      p.barcode.includes(searchLower) ||
      (p.compatibility && p.compatibility.some(c => c.toLowerCase().includes(searchLower)));
  });

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-black">إدارة المخزون</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-yellow-400 hover:bg-yellow-500 text-black font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus size={20} />
          إضافة منتج جديد
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
        <div className="p-4 border-b border-neutral-200 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <input 
              type="text"
              placeholder="ابحث بالاسم أو الباركود..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-4 pr-10 py-2 border rounded-lg focus:outline-none focus:border-yellow-400"
            />
            <Search className="absolute right-3 top-2.5 text-neutral-400" size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
              <tr>
                <th className="p-4 font-semibold">الباركود</th>
                <th className="p-4 font-semibold">اسم المنتج</th>
                <th className="p-4 font-semibold">القسم</th>
                <th className="p-4 font-semibold">سعر البيع</th>
                <th className="p-4 font-semibold">التكلفة</th>
                <th className="p-4 font-semibold">الكمية</th>
                <th className="p-4 font-semibold text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50">
                  <td className="p-4 font-mono text-sm">{p.barcode}</td>
                  <td className="p-4 font-medium">
                    {p.name}
                    {p.isService && <span className="mr-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">خدمة</span>}
                  </td>
                  <td className="p-4"><span className="bg-neutral-100 px-2 py-1 rounded text-sm text-neutral-600">{p.category}</span></td>
                  <td className="p-4 text-green-600 font-semibold">{p.price} ج.م</td>
                  <td className="p-4 text-neutral-500">{p.isService ? '-' : `${p.cost} ج.م`}</td>
                  <td className="p-4">
                    {p.isService ? (
                      <span className="text-neutral-400 font-bold">-</span>
                    ) : (
                      <span className={`font-bold ${p.stock <= threshold ? 'text-red-500' : 'text-neutral-900'}`}>{p.stock}</span>
                    )}
                  </td>
                  <td className="p-4 flex items-center justify-center gap-2">
                    <button onClick={() => openModalForEdit(p)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(p)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-neutral-500">لا توجد منتجات..</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-neutral-200 bg-neutral-50">
              <h3 className="text-lg font-bold">{editingId ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">اسم المنتج</label>
                <input required type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-neutral-700 cursor-pointer bg-neutral-100 p-3 rounded-lg border border-neutral-200">
                  <input type="checkbox" checked={formData.isService} onChange={(e) => setFormData({...formData, isService: e.target.checked, category: e.target.checked ? 'خدمات' : formData.category})} className="w-4 h-4" />
                  هذا المنتج عبارة عن خدمة (مثل تركيب سكرينة، صيانة، إلخ) ولا يتطلب تتبع كمية
                </label>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">الباركود</label>
                  <input type="text" value={formData.barcode} onChange={(e) => setFormData({...formData, barcode: e.target.value})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">القسم</label>
                  <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400">
                    <option>إكسسوارات</option>
                    <option>كابلات</option>
                    <option>شواحن</option>
                    <option>سماعات</option>
                    <option>سكرينات</option>
                    <option>جرابات</option>
                    <option>خدمات</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">سعر البيع</label>
                  <input required type="number" min="0" value={formData.price} onChange={(e) => setFormData({...formData, price: Number(e.target.value)})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
                </div>
              {!formData.isService && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">التكلفة (ج.م)</label>
                    <input required={!formData.isService} type="number" min="0" value={formData.cost} onChange={(e) => setFormData({...formData, cost: Number(e.target.value)})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">الكمية المتاحة</label>
                    <input required={!formData.isService} type="number" min="0" value={formData.stock} onChange={(e) => setFormData({...formData, stock: Number(e.target.value)})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
                  </div>
                </div>
              )}
              {!formData.isService && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">الألوان (اختياري - مفصول بفاصلة)</label>
                    <input type="text" placeholder="أسود، أبيض، أحمر" value={formData.colors} onChange={(e) => setFormData({...formData, colors: e.target.value})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1">الأجهزة المتوافقة (اختياري - مفصول بفاصلة)</label>
                    <input type="text" placeholder="iPhone 13, iPhone 14" value={formData.compatibility} onChange={(e) => setFormData({...formData, compatibility: e.target.value})} className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" />
                  </div>
                </div>
              )}
              </div>
              <div className="flex gap-3 justify-end mt-6 pt-4 border-t">
                <button type="button" onClick={closeModal} className="px-4 py-2 text-neutral-600 hover:bg-neutral-100 rounded-lg">إلغاء</button>
                <button type="submit" className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-black font-bold rounded-lg">حفظ المنتج</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {productToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
              <Trash2 size={32} />
            </div>
            <h3 className="text-xl font-bold mb-2">تأكيد الحذف</h3>
            <p className="text-neutral-600 mb-6">
              هل أنت متأكد من حذف المنتج 
              <br/>
              <span className="font-bold text-black text-lg">"{productToDelete.name}"</span>؟
              <br/>
              هذا الإجراء لا يمكن التراجع عنه.
            </p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setProductToDelete(null)} 
                className="px-6 py-2 text-neutral-600 hover:bg-neutral-100 rounded-lg font-bold"
              >
                إلغاء
              </button>
              <button 
                onClick={executeDelete} 
                className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg"
              >
                حذف نهائي
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
