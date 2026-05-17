export interface Product {
  id: string;
  name: string;
  barcode: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  isService?: boolean;
  colors?: string[];
  compatibility?: string[];
}

export interface CartItem extends Product {
  cartItemId: string;
  quantity: number;
  selectedColor?: string;
}

export interface Sale {
  id: string;
  date: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'card';
}

export interface HeldCart {
  id: string;
  name: string;
  items: CartItem[];
  timestamp: string;
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  address: string;
  receiptMessage: string;
  lowStockThreshold: number;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  balance: number; // إجمالي المديونية (موجب يعني علينا فلوس للمورد)
}

export interface SupplierTransaction {
  id: string;
  supplierId: string;
  date: string;
  type: 'purchase' | 'payment';
  amount: number;
  notes: string;
}

export interface OpenShift {
  startTime: string;
  startCash: number; // العهدة الافتتاحية في الدرج
}

export interface ShiftRecord {
  id: string;
  startTime: string;
  endTime: string;
  startCash: number;
  totalCashSales: number;
  expectedCash: number;
  actualCash: number;
  difference: number;
  salesCount: number;
}
