export interface Client {
  id: number;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  address?: string | null;
  isActive: boolean;
}

export interface InventoryItem {
  id: number;
  name: string;
  category: string;
  unit: string;
  totalQuantity: number;
  availableQuantity: number;
  consumedQuantity: number;
  purchasePricePerUnit: number;
  status: string;
  notes?: string | null;
}

export interface Worker {
  id: number;
  name: string;
  cnic?: string | null;
  phone?: string | null;
  role?: string | null;
  monthlySalary: number;
  weeklySalary: number;
  pendingAdvance: number;
  joiningDate: string;
  isActive: boolean;
}

export interface PurchaseOrderItem {
  id?: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
}

export interface PurchaseOrder {
  id: number;
  orderNumber: string;
  client: Client;
  orderDate: string;
  deliveryDate?: string | null;
  status: string;
  totalAmount: number;
  notes?: string | null;
  items?: PurchaseOrderItem[];
}

export interface ReceiptItem {
  id?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
}

export interface Receipt {
  id: number;
  receiptNumber: string;
  client: Client;
  purchaseOrder?: PurchaseOrder | null;
  issueDate: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string | null;
  items?: ReceiptItem[];
}

export interface AuditLog {
  id: number;
  batchNumber: string;
  productProduced: string;
  quantityProduced: number;
  productionDate: string;
  linkedOrder?: PurchaseOrder | null;
  notes?: string | null;
  items?: Array<{ id: number; inventoryItem: InventoryItem; quantityConsumed: number }>;
}

export interface RevenueEntry {
  id: number;
  client?: Client | null;
  receipt?: Receipt | null;
  amount: number;
  description: string;
  revenueDate: string;
}

export interface Expense {
  id: number;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  notes?: string | null;
}

export interface DashboardSummary {
  revenueThisMonth: number;
  expensesThisMonth: number;
  netProfitThisMonth: number;
  activeWorkers: number;
  totalSalaryDueThisSaturday: number;
  inventoryItemsLowStock: number;
  inventoryItemsOutOfStock: number;
  pendingOrders: number;
}

export interface MonthlySeriesPoint {
  month: string;
  revenue: number;
  expenses: number;
}
