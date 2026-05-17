import { useState, useEffect, useRef } from 'react';
import { getProducts, saveProducts, getSales, saveSales, getSettings, getHeldCarts, saveHeldCarts } from '../lib/storage';
import { Product, CartItem, Sale, HeldCart } from '../types';
import { Search, Plus, Minus, Trash2, Receipt, Pause, Play } from 'lucide-react';
import PrintInvoice from '../components/PrintInvoice';

export default function POS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [latestSale, setLatestSale] = useState<Sale | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [threshold, setThreshold] = useState(5);
  
  const [heldCarts, setHeldCarts] = useState<HeldCart[]>([]);
  const [isHeldCartsModalOpen, setIsHeldCartsModalOpen] = useState(false);
  const [colorModalProduct, setColorModalProduct] = useState<Product | null>(null);
  
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProducts(getProducts());
    setThreshold(getSettings().lowStockThreshold);
    setHeldCarts(getHeldCarts());
    searchInputRef.current?.focus();
  }, []);

  const addToCart = (product: Product, selectedColor?: string) => {
    if (product.colors && product.colors.length > 0 && !selectedColor) {
      setColorModalProduct(product);
      return;
    }

    if (!product.isService && product.stock <= 0) {
      alert('الكمية نافذة من المخزون!');
      return;
    }
    
    setCart(prev => {
      const cartItemId = product.id + (selectedColor ? `-${selectedColor}` : '');
      const existing = prev.find(item => item.cartItemId === cartItemId);
      const totalInCart = prev.filter(item => item.id === product.id).reduce((sum, item) => sum + item.quantity, 0);

      if (existing) {
        if (!product.isService && totalInCart >= product.stock) {
          alert('لا يوجد رصيد كافي في المخزون!');
          return prev;
        }
        return prev.map(item => item.cartItemId === cartItemId ? { ...item, quantity: item.quantity + 1 } : item);
      }
      
      if (!product.isService && totalInCart >= product.stock) {
        alert('لا يوجد رصيد كافي في المخزون!');
        return prev;
      }
      return [...prev, { ...product, cartItemId, quantity: 1, selectedColor }];
    });
    
    setColorModalProduct(null);
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.cartItemId === cartItemId) {
        const newQ = item.quantity + delta;
        if (!item.isService) {
           const totalOther = prev.filter(i => i.id === item.id && i.cartItemId !== cartItemId).reduce((s, i) => s + i.quantity, 0);
           if (newQ + totalOther > item.stock) {
             alert('هذه هي كل الكمية المتاحة!');
             return item;
           }
        }
        return newQ > 0 ? { ...item, quantity: newQ } : item;
      }
      return item;
    }));
  };

  const updatePrice = (cartItemId: string, newPrice: number) => {
    setCart(prev => prev.map(item => {
      if (item.cartItemId === cartItemId) {
        return { ...item, price: newPrice >= 0 ? newPrice : 0 };
      }
      return item;
    }));
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => prev.filter(item => item.cartItemId !== cartItemId));
  };

  const handleHoldCart = () => {
    if (cart.length === 0) return;
    const clientName = prompt('أدخل اسم العميل لتعليق الفاتورة:', `عميل ${heldCarts.length + 1}`);
    if (!clientName) return;

    const newHeldCart: HeldCart = {
      id: crypto.randomUUID(),
      name: clientName,
      items: [...cart],
      timestamp: new Date().toISOString()
    };

    const newCarts = [...heldCarts, newHeldCart];
    setHeldCarts(newCarts);
    saveHeldCarts(newCarts);
    setCart([]);
    setDiscount(0);
  };

  const resumeCart = (heldCart: HeldCart) => {
    if (cart.length > 0) {
      if (!confirm('لديك سلة حالية. هل تريد استبدالها بالسلة المعلقة؟ (سيتم فقدان السلة الحالية)')) {
        return;
      }
    }
    setCart(heldCart.items);
    deleteHeldCart(heldCart.id);
    setIsHeldCartsModalOpen(false);
  };

  const deleteHeldCart = (id: string) => {
    const newCarts = heldCarts.filter(c => c.id !== id);
    setHeldCarts(newCarts);
    saveHeldCarts(newCarts);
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
      const totalSold = cart.filter(c => c.id === p.id).reduce((s, c) => s + c.quantity, 0);
      if (totalSold > 0 && !p.isService) {
        return { ...p, stock: Math.max(0, p.stock - totalSold) };
      }
      return p;
    });
    setProducts(newProducts);
    saveProducts(newProducts);

    // Prepare Print
    setLatestSale(sale);
    setCart([]);
    setDiscount(0);

    const lowStockAlerts = newProducts.filter(p => {
      const totalSold = cart.filter(c => c.id === p.id).reduce((s, c) => s + c.quantity, 0);
      return totalSold > 0 && !p.isService && p.stock <= threshold && (p.stock + totalSold) > threshold;
    });

    if (lowStockAlerts.length > 0) {
      const names = lowStockAlerts.map(p => p.name).join(', ');
      // small delay to show alert before print dialog but without blocking completely
      setTimeout(() => alert(`تنبيه نواقص: انخفض رصيد المنتجات التالية عن الحد الأدنى (${threshold}):\n\n${names}`), 100);
    }
    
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
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = p.name.toLowerCase().includes(searchLower) || 
      p.barcode.includes(searchLower) ||
      (p.compatibility && p.compatibility.some(c => c.toLowerCase().includes(searchLower)));
    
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
                  disabled={!p.isService && p.stock <= 0}
                  className={`flex flex-col text-right bg-white p-4 rounded-xl border text-sm transition-all hover:-translate-y-1 ${
                    p.isService || p.stock > 0 
                    ? 'border-neutral-200 hover:border-yellow-400 hover:shadow-lg cursor-pointer' 
                    : 'border-red-200 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span className="font-bold text-neutral-900 mb-1 line-clamp-2">
                    {p.name}
                    {p.isService && <span className="mr-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full inline-block mt-1">خدمة</span>}
                  </span>
                  <span className="text-xs text-neutral-500 mb-3">{p.category}</span>
                  <div className="mt-auto flex justify-between items-center w-full">
                    <span className="font-black text-green-600 text-lg">{p.price} ج.م</span>
                    {!p.isService && (
                      <span className={`text-xs px-2 py-1 rounded ${p.stock <= threshold ? 'bg-red-100 text-red-600' : 'bg-neutral-100 text-neutral-600'}`}>
                        {p.stock > 0 ? `متبقي: ${p.stock}` : 'نافذ'}
                      </span>
                    )}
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
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Receipt size={20} /> سلة المشتريات
              {heldCarts.length > 0 && (
                <button 
                  onClick={() => setIsHeldCartsModalOpen(true)}
                  className="mr-2 text-xs bg-neutral-800 hover:bg-neutral-700 px-2 py-1 rounded text-yellow-400 font-bold transition-colors"
                >
                  معلقة ({heldCarts.length})
                </button>
              )}
            </h3>
            
            <div className="flex items-center gap-2">
              <button 
                disabled={cart.length === 0}
                onClick={handleHoldCart}
                className="hover:text-yellow-400 disabled:text-neutral-600 disabled:cursor-not-allowed transition-colors"
                title="تعليق الفاتورة"
              >
                <Pause size={18} />
              </button>
              <span className="bg-yellow-400 text-black px-2 py-0.5 rounded text-sm font-bold">{cart.length}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {cart.length === 0 && (
              <div className="h-full flex items-center justify-center text-neutral-400">السلة فارغة</div>
            )}
            {cart.map(item => (
              <div key={item.cartItemId} className="p-3 border-b border-neutral-100 flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="font-bold text-sm leading-tight text-neutral-900 mb-1">
                    {item.name}
                    {item.selectedColor && <span className="mr-2 text-xs bg-neutral-100 border border-neutral-200 text-neutral-600 px-2 py-0.5 rounded-full inline-block">{item.selectedColor}</span>}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <input 
                          type="number" 
                          min="0" 
                          value={item.price} 
                          onChange={e => updatePrice(item.cartItemId, Number(e.target.value))}
                          className="w-16 p-1 text-sm border rounded font-bold text-green-600 focus:outline-none focus:border-green-400 text-center"
                          title="تعديل السعر اللحظي"
                        />
                        <span className="text-xs font-bold text-neutral-500">ج.م</span>
                      </div>
                      {item.quantity > 1 && (
                        <span className="text-xs text-green-600 font-bold">الإجمالي: {item.price * item.quantity} ج.م</span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 bg-neutral-100 rounded-lg p-1">
                      <button onClick={() => updateQuantity(item.cartItemId, 1)} className="p-1 hover:bg-white rounded shadow-sm text-neutral-600"><Plus size={14}/></button>
                      <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.cartItemId, -1)} className="p-1 hover:bg-white rounded shadow-sm text-neutral-600"><Minus size={14}/></button>
                    </div>
                  </div>
                </div>
                <button onClick={() => removeFromCart(item.cartItemId)} className="text-red-400 hover:text-red-600 p-2 mt-1"><Trash2 size={16}/></button>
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

      {/* Held Carts Modal */}
      {isHeldCartsModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-neutral-200">
              <h3 className="font-bold text-xl">الفواتير المعلقة</h3>
              <button 
                onClick={() => setIsHeldCartsModalOpen(false)}
                className="text-neutral-500 hover:text-black"
              >
                ✕
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto w-full p-4">
              {heldCarts.length === 0 ? (
                <div className="text-center text-neutral-500 py-8">لا توجد فواتير معلقة</div>
              ) : (
                <div className="space-y-4">
                  {heldCarts.map(hc => (
                    <div key={hc.id} className="bg-neutral-50 border border-neutral-200 rounded-lg p-4 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-lg text-black">{hc.name}</h4>
                        <p className="text-sm text-neutral-500 mb-2">
                          {new Date(hc.timestamp).toLocaleTimeString('ar-EG')} - {hc.items.length} منتجات
                        </p>
                        <p className="font-black text-green-600">
                          {hc.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)} ج.م
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => resumeCart(hc)}
                          className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 text-sm font-bold rounded-lg shadow-sm"
                        >
                          استكمال
                        </button>
                        <button 
                          onClick={() => deleteHeldCart(hc.id)}
                          className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                          title="حذف الفاتورة"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Color Selection Modal */}
      {colorModalProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-neutral-200 bg-neutral-50 flex justify-between items-center">
              <h3 className="font-bold text-lg">اختر اللون لـ {colorModalProduct.name}</h3>
              <button 
                onClick={() => setColorModalProduct(null)}
                className="text-neutral-500 hover:text-black"
              >✕</button>
            </div>
            <div className="p-6">
              <div className="flex flex-wrap gap-3 justify-center">
                {colorModalProduct.colors?.map(color => (
                  <button
                    key={color}
                    onClick={() => addToCart(colorModalProduct, color)}
                    className="border border-neutral-300 hover:border-yellow-400 hover:bg-yellow-50 font-bold px-6 py-3 rounded-xl transition-colors shadow-sm text-lg"
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
