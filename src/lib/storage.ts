import { Product, Sale, StoreSettings } from '../types';

const PRODUCTS_KEY = 'volte_products';
const SALES_KEY = 'volte_sales';
const SETTINGS_KEY = 'volte_settings';

export const getProducts = (): Product[] => {
  const data = localStorage.getItem(PRODUCTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveProducts = (products: Product[]) => {
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
};

export const getSales = (): Sale[] => {
  const data = localStorage.getItem(SALES_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSales = (sales: Sale[]) => {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
};

export const getSettings = (): StoreSettings => {
  const defaultSettings: StoreSettings = {
    storeName: 'VOLTE',
    phone: '',
    address: '',
    receiptMessage: 'نتمنى لكم يوماً سعيداً'
  };
  const data = localStorage.getItem(SETTINGS_KEY);
  return data ? { ...defaultSettings, ...JSON.parse(data) } : defaultSettings;
};

export const saveSettings = (settings: StoreSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const exportData = () => {
  const data = {
    products: getProducts(),
    sales: getSales(),
    settings: getSettings()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `volte_backup_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
};

export const importData = (jsonData: string): boolean => {
  try {
    const data = JSON.parse(jsonData);
    if (data.products) saveProducts(data.products);
    if (data.sales) saveSales(data.sales);
    if (data.settings) saveSettings(data.settings);
    return true;
  } catch (e) {
    console.error('Failed to import data', e);
    return false;
  }
};
