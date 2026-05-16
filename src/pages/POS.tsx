import { useState, useEffect, useRef } from 'react';
import { getProducts, saveProducts, getSales, saveSales } from '../lib/storage';
import { Product, CartItem, Sale } from '../types';
import { Search, Plus, Minus, Trash2, Receipt } from 'lucide-react';
import PrintInvoice from '../components/PrintInvoice';

export default function POS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [latestSale, setLatestSale] = useState<Sale | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProducts(getProducts());
    searchInputRef.current?.focus();
  }, []);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert('الكمية نافذة من المخزون!');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          alert('لا يوجد رصيد كافي في المخزون!');
          return prev;
        }
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQ = item.quantity + delta;
        if (newQ > item.stock) {
          alert('هذه هي كل الكمية المتاحة!');
          return item;
        }
        return newQ > 0 ? { ...item, quantity: newQ } : item;
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const total = subtotal - discount;

  const handleCheckout = () => {
    if (cart.length === 0) return;

    // Create Sale
    const sale: Sale = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      items: [...cart],
      subtotal,
      discount,
      total,
      paymentMethod: 'cash'
    };

    // Update Sales History
    const sales = getSales();
    sales.push(sale);
    saveSales(sales);

    // Update Inventory
    const newProducts = products.map(p => {
      const cartItem = cart.find(c => c.id === p.id);
      if (cartItem) {
        return { ...p, stock: p.stock - cartItem.quantity };
      }
      return p;
    });
    setProducts(newProducts);
    saveProducts(newProducts);

    // Prepare Print
    setLatestSale(sale);
    setCart([]);
    setDiscount(0);
    
    // Slight delay to allow DOM to render printable invoice before triggering print dialog
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim() !== '') {
      const exactMatch = products.find(p => p.barcode === searchTerm.trim());
      if (exactMatch) {
        addToCart(exactMatch);
        setSearchTerm(''); // مسح خانة البحث استعداداً للباركود التالي
      }
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.includes(searchTerm) || p.barcode.includes(searchTerm);
    const matchesCategory = selectedCategory === 'الكل' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['الكل', ...Array.from(new Set(products.map(p => p.category)))];

  return (
    <>
      <div className="h-full flex gap-6 p-6 print:hidden">
        
        {/* Products Section */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="mb-4 relative">
            <input 
              ref={searchInputRef}
              autoFocus
              type="text" 
              placeholder="ابحث بالاسم... أو استخدم جهاز الباركود هنا"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="w-full pl-4 pr-12 py-3 bg-white border border-neutral-200 rounded-xl focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 transition-all text-lg"
            />
            <Search className="absolute right-4 top-3.5 text-neutral-400" size={24} />
          </div>

          {/* Categories Pills */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
                  selectedCategory === cat 
                  ? 'bg-black text-yellow-400' 
                  : 'bg-white text-neutral-600 hover:bg-neutral-100 border border-neutral-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map(p => (
                <button 
                  key={p.id}
                  onClick={() => addToCart(p)}
                  disabled={p.stock <= 0}
                  className={`flex flex-col text-right bg-white p-4 rounded-xl border text-sm transition-all hover:-translate-y-1 ${
                    p.stock > 0 
                    ? 'border-neutral-200 hover:border-yellow-400 hover:shadow-lg cursor-pointer' 
                    : 'border-red-200 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span className="font-bold text-neutral-900 mb-1 line-clamp-2">{p.name}</span>
                  <span className="text-xs text-neutral-500 mb-3">{p.category}</span>
                  <div className="mt-auto flex justify-between items-center w-full">
                    <span className="font-black text-green-600 text-lg">{p.price} ج.م</span>
                    <span className={`text-xs px-2 py-1 rounded ${p.stock <= 5 ? 'bg-red-100 text-red-600' : 'bg-neutral-100 text-neutral-600'}`}>
                      {p.stock > 0 ? `متبقي: ${p.stock}` : 'نافذ'}
                    </span>
                  </div>
                </button>
              ))}
              {filteredProducts.length === 0 && (
                <div className="col-span-full py-12 text-center text-neutral-400">لا توجد منتجات.. أضف منتجات من قسم المخزون.</div>
              )}
            </div>
          </div>
        </div>

        {/* Cart Section */}
        <div className="w-[400px] flex flex-col bg-white border border-neutral-200 rounded-2xl shadow-sm overflow-hidden shrink-0">
          <div className="bg-black text-white p-4 flex items-center justify-between">
            <h3 className="font-bold text-lg flex items-center gap-2"><Receipt size={20} /> سلة المشتريات</h3>
            <span className="bg-yellow-400 text-black px-2 py-0.5 rounded text-sm font-bold">{cart.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {cart.length === 0 && (
              <div className="h-full flex items-center justify-center text-neutral-400">السلة فارغة</div>
            )}
            {cart.map(item => (
              <div key={item.id} className="p-3 border-b border-neutral-100 flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="font-bold text-sm leading-tight text-neutral-900 mb-1">{item.name}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-green-600 font-bold text-sm">{item.price * item.quantity} ج.م</span>
                    
                    <div className="flex items-center gap-2 bg-neutral-100 rounded-lg p-1">
                      <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded shadow-sm text-neutral-600"><Plus size={14}/></button>
                      <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded shadow-sm text-neutral-600"><Minus size={14}/></button>
                    </div>
                  </div>
                </div>
                <button onClick={() => removeFromCart(item.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
              </div>
            ))}
          </div>

          <div className="bg-neutral-50 p-4 border-t border-neutral-200 space-y-3">
            <div className="flex justify-between text-neutral-600 text-sm">
              <span>المجموع الفرعي</span>
              <span>{subtotal} ج.م</span>
            </div>
            <div className="flex justify-between items-center text-neutral-600 text-sm">
              <span>الخصم</span>
              <input 
                type="number" 
                min="0"
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-24 p-1 text-left border rounded"
              />
            </div>
            <div className="flex justify-between text-xl font-black text-black pt-2 border-t border-neutral-200">
              <span>الإجمالي</span>
              <span>{total > 0 ? total : 0} ج.م</span>
            </div>
            
            <button 
              disabled={cart.length === 0}
              onClick={handleCheckout}
              className="w-full bg-yellow-400 hover:bg-yellow-500 disabled:bg-neutral-300 disabled:text-neutral-500 text-black font-black text-lg py-4 rounded-xl shadow-sm transition-colors mt-4 flex justify-center items-center gap-2"
            >
              إتمام البيع والطباعة
            </button>
          </div>
        </div>
      </div>
      {latestSale && <PrintInvoice sale={latestSale} />}
    </>
  );
}
