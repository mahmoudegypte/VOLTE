import { useState, useEffect } from 'react';
import { Sale, StoreSettings } from '../types';
import { getSettings } from '../lib/storage';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Props {
  sale: Sale;
}

export default function PrintInvoice({ sale }: Props) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  useEffect(() => {
    setSettings(getSettings());
  }, []);

  if (!sale || !settings) return null;

  return (
    <div id="printable-invoice" className="hidden print:block bg-white text-black p-8 font-sans w-full max-w-2xl mx-auto" dir="rtl">
      <div className="text-center mb-8 border-b-2 border-black pb-6">
        <h1 className="text-4xl font-black mb-2">{settings.storeName}</h1>
        {settings.address && <p className="text-sm font-bold text-neutral-700">{settings.address}</p>}
        {settings.phone && <p className="text-sm font-bold text-neutral-700">{settings.phone}</p>}
      </div>

      <div className="flex justify-between items-center mb-6">
        <div>
          <p className="text-sm font-bold">رقم الفاتورة:</p>
          <p className="font-mono text-sm">{sale.id.slice(0, 8)}</p>
        </div>
        <div className="text-left">
          <p className="text-sm font-bold">التاريخ والوقت:</p>
          <p className="text-sm">{format(new Date(sale.date), 'dd MMMM yyyy - hh:mm a', { locale: ar })}</p>
        </div>
      </div>

      <table className="w-full text-right mb-6 border-collapse">
        <thead>
          <tr className="border-b-2 border-black text-sm">
            <th className="pb-2 w-1/2">الصنف</th>
            <th className="pb-2">السعر</th>
            <th className="pb-2 text-center">الكمية</th>
            <th className="pb-2 text-left">الإجمالي</th>
          </tr>
        </thead>
        <tbody className="text-sm">
          {sale.items.map((item, idx) => (
            <tr key={idx} className="border-b border-neutral-200">
              <td className="py-3">{item.name}</td>
              <td className="py-3">{item.price}</td>
              <td className="py-3 text-center">{item.quantity}</td>
              <td className="py-3 text-left font-bold">{item.price * item.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="w-1/2 ml-auto">
        <div className="flex justify-between py-1 text-sm">
          <span>المجموع الفرعي:</span>
          <span>{sale.subtotal} ج.م</span>
        </div>
        {sale.discount > 0 && (
          <div className="flex justify-between py-1 text-sm text-red-600">
            <span>الخصم:</span>
            <span>-{sale.discount} ج.م</span>
          </div>
        )}
        <div className="flex justify-between py-2 mt-2 border-t-2 border-black font-bold text-xl">
          <span>الإجمالي:</span>
          <span>{sale.total} ج.م</span>
        </div>
      </div>

      <div className="text-center mt-12 pt-6 border-t border-dashed border-neutral-400">
        <p className="font-bold text-lg mb-1">{settings.receiptMessage || 'شكراً لزيارتكم'}</p>
        <p className="text-xs text-neutral-500 mt-2 font-mono">Powered by AI Studio</p>
      </div>
    </div>
  );
}
