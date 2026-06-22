export interface Client {
  id: number;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  address?: string | null;
  isActive: boolean;
  createdAt?: string;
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
  createdAt?: string;
  updatedAt?: string;
}

export interface PurchaseOrderListItem {
  id: number;
  orderNumber: string;
  clientId: number;
  clientName: string;
  orderDate: string;
  deliveryDate?: string | null;
  status: string;
  totalAmount: number;
  itemCount: number;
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
  client?: Client;
  clientId?: number;
  clientName?: string;
  purchaseOrderId?: number | null;
  purchaseOrderNumber?: string | null;
  issueDate: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string | null;
  items?: ReceiptItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ReceiptListItem {
  id: number;
  receiptNumber: string;
  clientId: number;
  clientName: string;
  purchaseOrderId: number | null;
  purchaseOrderNumber: string | null;
  issueDate: string;
  totalAmount: number;
  itemCount: number;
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
  clientId?: number | null;
  clientName?: string | null;
  client?: Client | null;
  receiptId?: number | null;
  receiptNumber?: string | null;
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
  netProfit?: number;
}

export interface ExpenseCategoryTotal {
  category: string;
  total: number;
}

export interface ProfitReport {
  dateRange: { from: string | null; to: string | null };
  totalRevenue: number;
  totalRawMaterialCost: number;
  grossProfit: number;
  totalOperatingExpenses: number;
  netProfit: number;
  expenseBreakdown: ExpenseCategoryTotal[];
}
