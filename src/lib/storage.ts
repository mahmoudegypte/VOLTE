import { Product, Sale, StoreSettings, HeldCart, Supplier, SupplierTransaction, OpenShift, ShiftRecord } from '../types';

const PRODUCTS_KEY = 'volte_products';
const SALES_KEY = 'volte_sales';
const SETTINGS_KEY = 'volte_settings';
const HELD_CARTS_KEY = 'volte_held_carts';
const SUPPLIERS_KEY = 'volte_suppliers';
const SUPPLIER_TX_KEY = 'volte_supplier_transactions';
const OPEN_SHIFT_KEY = 'volte_open_shift';
const SHIFTS_KEY = 'volte_shifts';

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
    receiptMessage: 'نتمنى لكم يوماً سعيداً',
    lowStockThreshold: 5
  };
  const data = localStorage.getItem(SETTINGS_KEY);
  return data ? { ...defaultSettings, ...JSON.parse(data) } : defaultSettings;
};

export const saveSettings = (settings: StoreSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const getHeldCarts = (): HeldCart[] => {
  const data = localStorage.getItem(HELD_CARTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveHeldCarts = (carts: HeldCart[]) => {
  localStorage.setItem(HELD_CARTS_KEY, JSON.stringify(carts));
};

export const getSuppliers = (): Supplier[] => {
  const data = localStorage.getItem(SUPPLIERS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSuppliers = (suppliers: Supplier[]) => {
  localStorage.setItem(SUPPLIERS_KEY, JSON.stringify(suppliers));
};

export const getSupplierTransactions = (): SupplierTransaction[] => {
  const data = localStorage.getItem(SUPPLIER_TX_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveSupplierTransactions = (txs: SupplierTransaction[]) => {
  localStorage.setItem(SUPPLIER_TX_KEY, JSON.stringify(txs));
};

export const getOpenShift = (): OpenShift | null => {
  const data = localStorage.getItem(OPEN_SHIFT_KEY);
  return data ? JSON.parse(data) : null;
};

export const saveOpenShift = (shift: OpenShift | null) => {
  if (shift) {
    localStorage.setItem(OPEN_SHIFT_KEY, JSON.stringify(shift));
  } else {
    localStorage.removeItem(OPEN_SHIFT_KEY);
  }
};

export const getShifts = (): ShiftRecord[] => {
  const data = localStorage.getItem(SHIFTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveShifts = (shifts: ShiftRecord[]) => {
  localStorage.setItem(SHIFTS_KEY, JSON.stringify(shifts));
};

export const exportData = () => {
  const data = {
    products: getProducts(),
    sales: getSales(),
    settings: getSettings(),
    heldCarts: getHeldCarts(),
    suppliers: getSuppliers(),
    supplierTransactions: getSupplierTransactions(),
    openShift: getOpenShift(),
    shifts: getShifts()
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
    if (data.heldCarts) saveHeldCarts(data.heldCarts);
    if (data.suppliers) saveSuppliers(data.suppliers);
    if (data.supplierTransactions) saveSupplierTransactions(data.supplierTransactions);
    if (data.openShift !== undefined) saveOpenShift(data.openShift);
    if (data.shifts) saveShifts(data.shifts);
    return true;
  } catch (e) {
    console.error('Failed to import data', e);
    return false;
  }
};
