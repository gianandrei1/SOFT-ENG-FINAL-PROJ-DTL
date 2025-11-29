import { Product, StockTransaction, Sale, Category, User } from '@/types';

const STORAGE_KEYS = {
  PRODUCTS: 'dtl_products',
  TRANSACTIONS: 'dtl_transactions',
  SALES: 'dtl_sales',
  CATEGORIES: 'dtl_categories',
  USER: 'dtl_user',
  REPORT_HISTORY: 'dtl_report_history',
  PRODUCT_HISTORY: 'dtl_product_history',
};

export interface ReportHistory {
  id: string;
  title: string;
  generatedDate: string;
  generatedBy: string;
  recordCount: number;
  status: 'Completed' | 'Failed';
  data: any[];
}

export interface ProductHistory {
  id: string;
  action: 'ADDED' | 'EDITED' | 'DELETED';
  type: 'Product' | 'Category';
  name: string;
  details: string;
  timestamp: string;
  user: string;
  previousData?: any;
  newData?: any;
}

// ✅ Default Categories
const defaultCategories: Category[] = [
  { id: '1', name: 'Rum', description: 'Rum products' },
  { id: '2', name: 'Beers', description: 'Beer products' },
  { id: '3', name: 'Spirits', description: 'Spirit Products' },
  { id: '4', name: 'Food', description: 'Food items' },
  { id: '5', name: 'Equipment', description: 'Equipment and tools' },
  { id: '6', name: 'Supplies', description: 'Bar supplies' },
];

// ✅ Default Products
const defaultProducts: Product[] = [
  {
    id: '1',
    categoryId: '1',
    categoryName: 'Rum',
    name: 'Tanduay',
    sku: 'JD-001',
    unit: 'Bottle',
    unitCost: 25.0,
    sellingPrice: 45.0,
    quantity: 50,
    reorderLevel: 15,
    location: 'Bar',
    status: 'Active',
    supplier: 'Premium Liquor Co.',
  },
  {
    id: '2',
    categoryId: '2',
    categoryName: 'Beers',
    name: 'Corona Extra',
    sku: 'CR-001',
    unit: 'Case',
    unitCost: 18.0,
    sellingPrice: 35.0,
    quantity: 8,
    reorderLevel: 10,
    location: 'Warehouse',
    status: 'Active',
    supplier: 'Beer Distributors Inc.',
  },
  {
    id: '3',
    categoryId: '3',
    categoryName: 'Food',
    name: 'Nachos Mix',
    sku: 'NC-001',
    unit: 'Pack',
    unitCost: 5.0,
    sellingPrice: 12.0,
    quantity: 30,
    reorderLevel: 20,
    expiryDate: '2025-12-31',
    location: 'Kitchen',
    status: 'Active',
    supplier: 'Food Supply Co.',
  },
];

export const StorageService = {
  // --- PRODUCT HISTORY LOGGING HELPER ---
  getProductHistory: (): ProductHistory[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.PRODUCT_HISTORY);
    return stored ? JSON.parse(stored) : [];
  },

  logProductAction: (
    action: 'ADDED' | 'EDITED' | 'DELETED', 
    type: 'Product' | 'Category', 
    name: string, 
    details: string,
    previousData?: any,
    newData?: any
  ) => {
    const history = StorageService.getProductHistory();
    const user = StorageService.getCurrentUser();
    
    const newLog: ProductHistory = {
      id: Date.now().toString(),
      action,
      type,
      name,
      details,
      timestamp: new Date().toISOString(),
      user: user?.fullName || 'Unknown User',
      previousData,
      newData
    };

    // Keep last 100 actions
    const updated = [newLog, ...history].slice(0, 100);
    localStorage.setItem(STORAGE_KEYS.PRODUCT_HISTORY, JSON.stringify(updated));
  },

  // --- REPORT HISTORY ---
  getReportHistory: (): ReportHistory[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.REPORT_HISTORY);
    return stored ? JSON.parse(stored) : [];
  },

  addReportHistory: (report: ReportHistory) => {
    const history = StorageService.getReportHistory();
    const updatedHistory = [report, ...history].slice(0, 50);
    localStorage.setItem(STORAGE_KEYS.REPORT_HISTORY, JSON.stringify(updatedHistory));
  },

  // --- CATEGORIES ---
  getCategories: (): Category[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(defaultCategories));
      return defaultCategories;
    }
    return JSON.parse(stored);
  },

  saveCategories: (categories: Category[]) => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  },

  addCategory: (category: Category) => {
    const categories = StorageService.getCategories();
    categories.push(category);
    StorageService.saveCategories(categories);
    StorageService.logProductAction('ADDED', 'Category', category.name, `New category created`, null, category);
  },

  updateCategory: (id: string, updates: Partial<Category>) => {
    const categories = StorageService.getCategories();
    const index = categories.findIndex((c) => c.id === id);
    if (index !== -1) {
      const oldCategory = { ...categories[index] };
      const newCategory = { ...categories[index], ...updates };
      categories[index] = newCategory;
      StorageService.saveCategories(categories);
      StorageService.logProductAction('EDITED', 'Category', newCategory.name, `Updated details`, oldCategory, newCategory);
    }
  },

  deleteCategory: (id: string) => {
    const categories = StorageService.getCategories();
    const cat = categories.find(c => c.id === id);
    if (cat) {
      const filtered = categories.filter((c) => c.id !== id);
      StorageService.saveCategories(filtered);
      StorageService.logProductAction('DELETED', 'Category', cat.name, `Category removed`, cat, null);
    }
  },

  // --- PRODUCTS ---
  getProducts: (): Product[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(defaultProducts));
      return defaultProducts;
    }
    return JSON.parse(stored);
  },

  saveProducts: (products: Product[]) => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },

  addProduct: (product: Product) => {
    const products = StorageService.getProducts();
    products.push(product);
    StorageService.saveProducts(products);
    StorageService.logProductAction('ADDED', 'Product', product.name, `Added with ${product.quantity} ${product.unit}`, null, product);
  },

  // ✅ MODIFIED: Added skipLog parameter
  updateProduct: (id: string, updates: Partial<Product>, skipLog: boolean = false) => {
    const products = StorageService.getProducts();
    const index = products.findIndex((p) => p.id === id);
    if (index !== -1) {
      const oldProduct = { ...products[index] };
      const newProduct = { ...products[index], ...updates };
      products[index] = newProduct;
      StorageService.saveProducts(products);
      
      // ✅ Only log if skipLog is false
      if (!skipLog) {
        StorageService.logProductAction('EDITED', 'Product', newProduct.name, `Product updated`, oldProduct, newProduct);
      }
    }
  },

  deleteProduct: (id: string) => {
    const products = StorageService.getProducts();
    const prod = products.find(p => p.id === id);
    if (prod) {
      const filtered = products.filter((p) => p.id !== id);
      StorageService.saveProducts(filtered);
      StorageService.logProductAction('DELETED', 'Product', prod.name, `SKU: ${prod.sku}`, prod, null);
    }
  },

  // --- TRANSACTIONS ---
  getTransactions: (): StockTransaction[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    return stored ? JSON.parse(stored) : [];
  },

  saveTransactions: (transactions: StockTransaction[]) => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  },

  addTransaction: (transaction: StockTransaction) => {
    const transactions = StorageService.getTransactions();
    transactions.push(transaction);
    StorageService.saveTransactions(transactions);
  },

  // --- SALES ---
  getSales: (): Sale[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.SALES);
    return stored ? JSON.parse(stored) : [];
  },

  saveSales: (sales: Sale[]) => {
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));
  },

  addSale: (sale: Sale) => {
    const sales = StorageService.getSales();
    sales.push(sale);
    StorageService.saveSales(sales);
  },

  // --- USER SESSION ---
  getCurrentUser: (): User | null => {
    const stored = localStorage.getItem(STORAGE_KEYS.USER);
    return stored ? JSON.parse(stored) : null;
  },

  setCurrentUser: (user: User | null) => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  },

  // --- AUTH ---
  login: (username: string, password: string): User | null => {
    if (username === 'admin' && password === '123') {
      const user: User = {
        id: '1',
        username: 'admin',
        email: 'admin@dtl.com',
        fullName: 'DTL Administrator',
        role: 'Admin',
        status: 'Active',
        createdAt: new Date().toISOString(),
      };
      StorageService.setCurrentUser(user);
      return user;
    }
    return null;
  },

  logout: () => {
    StorageService.setCurrentUser(null);
  },
};