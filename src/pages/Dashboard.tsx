import { useEffect, useState } from 'react';
import { getProducts, getSales, getSettings } from '../lib/storage';
import { Product } from '../types';
import { CircleDollarSign, PackageSearch, AlertTriangle, TrendingUp, DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalSales: 0,
    profit: 0,
    salesCount: 0,
    totalProducts: 0,
  });
  
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [threshold, setThreshold] = useState(5);

  useEffect(() => {
    const products = getProducts();
    const sales = getSales();
    const settings = getSettings();
    setThreshold(settings.lowStockThreshold);
    
    const todaySales = sales.filter(s => {
      const saleDate = new Date(s.date);
      const today = new Date();
      return saleDate.toDateString() === today.toDateString();
    });

    const totalToday = todaySales.reduce((sum, s) => sum + s.total, 0);
    
    // Calculate cost for each sold item today
    const totalCostOfTodaySales = todaySales.reduce((costSum, s) => {
      return costSum + s.items.reduce((itemCostSum, item) => itemCostSum + ((item.cost || 0) * item.quantity), 0);
    }, 0);

    const profitToday = totalToday - totalCostOfTodaySales;
    
    const lowStock = products.filter(p => p.stock <= settings.lowStockThreshold);

    setStats({
      totalSales: totalToday,
      profit: profitToday,
      salesCount: todaySales.length,
      totalProducts: products.length,
    });
    
    setLowStockProducts(lowStock);
  }, []);

  const statCards = [
    { title: 'مبيعات اليوم', value: `${stats.totalSales} ج.م`, icon: CircleDollarSign, color: 'text-green-500' },
    { title: 'صافي الربح (اليوم)', value: `${stats.profit} ج.م`, icon: DollarSign, color: 'text-emerald-500' },
    { title: 'عدد فواتير اليوم', value: stats.salesCount.toString(), icon: TrendingUp, color: 'text-blue-500' },
    { title: 'إجمالي المنتجات', value: stats.totalProducts.toString(), icon: PackageSearch, color: 'text-neutral-500' },
  ];

  return (
    <div className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-black">نظرة عامة وإحصائيات المحل</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="bg-white p-6 rounded-xl shadow-sm border border-neutral-200 flex items-center justify-between">
              <div>
                <p className="text-neutral-500 text-sm mb-1">{stat.title}</p>
                <p className="text-2xl font-bold text-black">{stat.value}</p>
              </div>
              <div className={`p-4 bg-neutral-100 rounded-full ${stat.color}`}>
                <Icon size={24} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Low stock alerts */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-neutral-200 flex justify-between items-center bg-red-50">
            <h3 className="font-bold flex items-center gap-2 text-red-600">
              <AlertTriangle size={20} />
              تنبيهات نواقص المخزون ({lowStockProducts.length}) - الحد: {threshold}
            </h3>
            <Link to="/inventory" className="text-sm font-bold bg-white text-black px-3 py-1 rounded shadow-sm border border-neutral-200">الذهاب للمخزون</Link>
          </div>
          <div className="overflow-y-auto max-h-80">
            {lowStockProducts.length === 0 ? (
              <div className="p-8 text-center text-neutral-500">لا توجد نواقص في المخزون! وضعك ممتاز.</div>
            ) : (
              <table className="w-full text-right text-sm">
                <thead className="bg-neutral-50 text-neutral-500 border-b">
                  <tr>
                    <th className="p-3">اسم المنتج</th>
                    <th className="p-3">القسم</th>
                    <th className="p-3">الرصيد المتبقي</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lowStockProducts.map(p => (
                    <tr key={p.id} className="hover:bg-red-50/50">
                      <td className="p-3 font-medium">{p.name}</td>
                      <td className="p-3 text-neutral-500">{p.category}</td>
                      <td className="p-3">
                        <span className={`font-bold px-2 py-0.5 rounded ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                          {p.stock === 0 ? 'نافذ تماماً' : `${p.stock} فقط`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="bg-black text-white p-6 rounded-xl flex flex-col justify-center">
          <h3 className="text-2xl font-black text-yellow-400 mb-4">VOLTE Pro</h3>
          <ul className="space-y-4 text-sm text-neutral-300">
            <li className="flex gap-2">
              <span className="text-yellow-400">✓</span> 
              حساب فوري للأرباح (سعر البيع - التكلفة)
            </li>
            <li className="flex gap-2">
              <span className="text-yellow-400">✓</span> 
              دعم جهاز الباركود السريع في شاشة الكاشير
            </li>
            <li className="flex gap-2">
              <span className="text-yellow-400">✓</span> 
              طباعة إيصالات احترافية تدعم A4 وماكينات الكاشير
            </li>
            <li className="flex gap-2">
              <span className="text-yellow-400">✓</span> 
              نسخ احتياطي واستعادة كاملة للبيانات
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
