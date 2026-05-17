import { useState, useEffect, useRef } from 'react';
import { getSettings, saveSettings, exportData, importData } from '../lib/storage';
import { StoreSettings } from '../types';
import { Save, Download, Upload, Database } from 'lucide-react';

export default function Settings() {
  const [settings, setStoreSettings] = useState<StoreSettings>({
    storeName: 'VOLTE',
    phone: '',
    address: '',
    receiptMessage: 'نتمنى لكم يوماً سعيداً',
    lowStockThreshold: 5
  });
  
  const [saveMessage, setSaveMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setStoreSettings(getSettings());
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings(settings);
    setSaveMessage('تم حفظ الإعدادات بنجاح!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = importData(content);
        if (success) {
          alert('تم استعادة النسخة الاحتياطية بنجاح. سيتم إعادة تحميل الصفحة للتطبيق.');
          window.location.reload();
        } else {
          alert('الملف غير صالح أو حدث خطأ أثناء الاستعادة.');
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-8 pb-24 max-w-4xl mx-auto w-full">
      <h2 className="text-2xl font-bold text-black mb-6">الإعدادات والنسخ الاحتياطي</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Settings Form */}
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6">
          <h3 className="text-lg font-bold border-b pb-4 mb-4">إعدادات المتجر والفاتورة</h3>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">اسم المحل</label>
              <input 
                type="text" 
                value={settings.storeName}
                onChange={e => setStoreSettings({...settings, storeName: e.target.value})}
                className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">رقم الهاتف (للفاتورة)</label>
              <input 
                type="text" 
                value={settings.phone}
                onChange={e => setStoreSettings({...settings, phone: e.target.value})}
                className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">العنوان</label>
              <input 
                type="text" 
                value={settings.address}
                onChange={e => setStoreSettings({...settings, address: e.target.value})}
                className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">رسالة ترحيبية / تذييل الفاتورة</label>
              <input 
                type="text" 
                value={settings.receiptMessage}
                onChange={e => setStoreSettings({...settings, receiptMessage: e.target.value})}
                className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" 
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">تنبيه نواقص المخزون (الكمية الأقل من أو تساوي)</label>
              <input 
                type="number" 
                min="0"
                value={settings.lowStockThreshold}
                onChange={e => setStoreSettings({...settings, lowStockThreshold: Number(e.target.value)})}
                className="w-full p-2 border rounded-lg focus:outline-none focus:border-yellow-400" 
              />
            </div>

            <div className="pt-4 flex items-center justify-between">
              <span className="text-green-600 font-bold text-sm">{saveMessage}</span>
              <button 
                type="submit"
                className="bg-yellow-400 hover:bg-yellow-500 text-black font-bold py-2 px-6 rounded-lg flex items-center gap-2 transition-colors"
              >
                <Save size={18} />
                حفظ الإعدادات
              </button>
            </div>
          </form>
        </div>

        {/* Database & Backup */}
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-6 flex flex-col">
          <div className="mb-6 flex items-center gap-2 border-b pb-4">
            <Database className="text-neutral-500" />
            <h3 className="text-lg font-bold">قاعدة البيانات (أوفلاين)</h3>
          </div>
          
          <p className="text-sm text-neutral-600 mb-6 leading-relaxed">
            يتم حفظ جميع بياناتك (المنتجات، المبيعات) محلياً داخل المتصفح. 
            لضمان عدم ضياع البيانات عند تنظيف المتصفح أو لتسجيلها ونقلها لجهاز آخر، 
            قم بتحميل نسخة احتياطية بشكل دوري.
          </p>

          <div className="space-y-4 mt-auto">
            <button 
              onClick={exportData}
              className="w-full bg-black hover:bg-neutral-800 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Download size={20} />
              تحميل نسخة احتياطية (Export)
            </button>

            <div className="relative">
              <input 
                type="file" 
                accept=".json"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full bg-white border-2 border-dashed border-neutral-300 hover:border-black hover:bg-neutral-50 text-neutral-700 font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Upload size={20} />
                استعادة نسخة احتياطية (Import)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
