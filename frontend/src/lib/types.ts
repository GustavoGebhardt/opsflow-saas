export type Role = "OWNER" | "ADMIN" | "OPERATOR" | "VIEWER";

export type Me = {
  id: string;
  name: string;
  email: string;
  role: Role;
  tenantId: string;
  companyName: string;
  companySlug: string;
  planCode: string;
};

export type Page<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  description?: string;
  unit: string;
  priceCents: number;
  costCents: number;
  stockQuantity: number;
  lowStockThreshold: number;
  lowStock: boolean;
  imageKey?: string;
  active: boolean;
  updatedAt: string;
};

export type Customer = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  document?: string;
  city?: string;
  state?: string;
  notes?: string;
  active: boolean;
  updatedAt: string;
};

export type OrderItem = {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type Order = {
  id: string;
  number: string;
  status: string;
  customerId: string;
  customerName: string;
  notes?: string;
  totalCents: number;
  createdAt: string;
  confirmedAt?: string;
  items: OrderItem[];
};

export type Dashboard = {
  revenue30dCents: number;
  revenue7dCents: number;
  orders30d: number;
  lowStockCount: number;
  customerCount: number;
  trend: { date: string; revenueCents: number; orders: number }[];
  lowStock: Product[];
  recentOrders: { id: string; number: string; status: string; totalCents: number; createdAt: string }[];
};

export type Plan = {
  code: string;
  name: string;
  priceCents: number;
  maxProducts: number;
  maxCustomers: number;
  maxOrdersPerMonth: number;
  maxUsers: number;
  summary: string;
};

export type BillingUsage = {
  products: number;
  maxProducts: number;
  customers: number;
  maxCustomers: number;
  ordersThisMonth: number;
  maxOrdersPerMonth: number;
  users: number;
  maxUsers: number;
};

export type BillingHistoryItem = {
  id: string;
  planCode: string;
  method: string;
  status: string;
  amountCents: number;
  provider: string;
  createdAt: string;
  completedAt?: string;
};

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
};
