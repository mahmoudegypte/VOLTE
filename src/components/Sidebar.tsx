import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, ReceiptText, Settings as SettingsIcon, Clock, UserPlus } from 'lucide-react';

export default function Sidebar() {
  const menuItems = [
    { name: 'لوحة القيادة', icon: LayoutDashboard, path: '/' },
    { name: 'الورديات (تقفيل)', icon: Clock, path: '/shifts' },
    { name: 'نقطة البيع (POS)', icon: ShoppingCart, path: '/pos' },
    { name: 'المخزون', icon: Package, path: '/inventory' },
    { name: 'حسابات الموردين', icon: UserPlus, path: '/suppliers' },
    { name: 'سجل المبيعات', icon: ReceiptText, path: '/sales' },
    { name: 'الإعدادات والنسخ', icon: SettingsIcon, path: '/settings' },
  ];

  return (
    <div className="w-64 bg-black text-white h-screen flex flex-col items-end pt-5 print:hidden">
      <div className="px-6 mb-10 w-full text-right">
        <h1 className="text-4xl font-black text-yellow-400 tracking-wider">VOLTE</h1>
        <p className="text-xs text-neutral-400 mt-1">اكسسوارات الموبايل</p>
      </div>

      <nav className="flex-1 w-full px-4 space-y-2 text-right">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-end gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-yellow-400 text-black font-bold'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-yellow-400'
                }`
              }
            >
              <span>{item.name}</span>
              <Icon size={20} />
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 w-full">
        <div className="bg-neutral-900 rounded-lg p-4 text-center">
          <p className="text-xs text-neutral-500">يعمل بدون إنترنت</p>
          <p className="text-xs text-yellow-500 font-semibold mt-1">وضع الأوفلاين نشط</p>
        </div>
      </div>
    </div>
  );
}
