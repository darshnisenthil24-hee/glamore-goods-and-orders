export const ORDER_STATUSES = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type SalesOrderItem = {
  product_name: string;
  category: string;
  quantity: number;
  unit_price: number;
};

export type SalesOrder = {
  created_at: string;
  total: number;
  status: string;
  order_items: SalesOrderItem[];
};

export type Period = "day" | "week" | "month";

export type ProductSales = { name: string; category: string; quantity: number; revenue: number };

export type SalesReport = {
  start: Date;
  end: Date;
  revenue: number;
  orderCount: number;
  previousRevenue: number;
  previousOrderCount: number;
  /** Percent change in revenue against the previous period; null when the previous period had no sales. */
  revenueChangePct: number | null;
  bestProduct: ProductSales | null;
  topCategory: { category: string; quantity: number; revenue: number } | null;
  chart: { label: string; revenue: number; orders: number }[];
  productSales: ProductSales[];
};

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** Current and previous period boundaries. Weeks start on Monday. End dates are exclusive. */
export function periodRange(period: Period, now: Date) {
  const today = startOfDay(now);
  if (period === "day") {
    return { start: today, end: addDays(today, 1), prevStart: addDays(today, -1), prevEnd: today };
  }
  if (period === "week") {
    const offset = (today.getDay() + 6) % 7;
    const start = addDays(today, -offset);
    return { start, end: addDays(start, 7), prevStart: addDays(start, -7), prevEnd: start };
  }
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  return {
    start,
    end: new Date(today.getFullYear(), today.getMonth() + 1, 1),
    prevStart: new Date(today.getFullYear(), today.getMonth() - 1, 1),
    prevEnd: start,
  };
}

function inRange(order: SalesOrder, start: Date, end: Date): boolean {
  const t = new Date(order.created_at).getTime();
  return t >= start.getTime() && t < end.getTime();
}

function sum(orders: SalesOrder[]): number {
  return Math.round(orders.reduce((s, o) => s + o.total, 0) * 100) / 100;
}

/** Product-wise sales, best seller (by units, then revenue) first. */
export function productSales(orders: SalesOrder[]): ProductSales[] {
  const map = new Map<string, ProductSales>();
  for (const order of orders) {
    for (const item of order.order_items) {
      const row = map.get(item.product_name) ?? {
        name: item.product_name,
        category: item.category,
        quantity: 0,
        revenue: 0,
      };
      row.quantity += item.quantity;
      row.revenue += item.quantity * item.unit_price;
      map.set(item.product_name, row);
    }
  }
  return [...map.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);
}

export function topProducts(orders: SalesOrder[], count = 5): ProductSales[] {
  return productSales(orders).slice(0, count);
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function buildReport(orders: SalesOrder[], period: Period, now: Date): SalesReport {
  const { start, end, prevStart, prevEnd } = periodRange(period, now);
  const current = orders.filter((o) => inRange(o, start, end));
  const previous = orders.filter((o) => inRange(o, prevStart, prevEnd));
  const revenue = sum(current);
  const previousRevenue = sum(previous);

  const chart: SalesReport["chart"] = [];
  if (period === "day") {
    for (let h = 0; h < 24; h += 3) {
      chart.push({ label: `${String(h).padStart(2, "0")}:00`, revenue: 0, orders: 0 });
    }
  } else if (period === "week") {
    for (const d of WEEKDAYS) chart.push({ label: d, revenue: 0, orders: 0 });
  } else {
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    for (let d = 1; d <= days; d++) chart.push({ label: String(d), revenue: 0, orders: 0 });
  }
  for (const order of current) {
    const date = new Date(order.created_at);
    const index =
      period === "day"
        ? Math.floor(date.getHours() / 3)
        : period === "week"
          ? (date.getDay() + 6) % 7
          : date.getDate() - 1;
    const bucket = chart[index];
    if (bucket) {
      bucket.revenue += order.total;
      bucket.orders += 1;
    }
  }

  const sales = productSales(current);
  const categories = new Map<string, { category: string; quantity: number; revenue: number }>();
  for (const row of sales) {
    const c = categories.get(row.category) ?? { category: row.category, quantity: 0, revenue: 0 };
    c.quantity += row.quantity;
    c.revenue += row.revenue;
    categories.set(row.category, c);
  }
  const topCategory =
    [...categories.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)[0] ?? null;

  return {
    start,
    end,
    revenue,
    orderCount: current.length,
    previousRevenue,
    previousOrderCount: previous.length,
    revenueChangePct:
      previousRevenue === 0 ? null : Math.round(((revenue - previousRevenue) / previousRevenue) * 1000) / 10,
    bestProduct: sales[0] ?? null,
    topCategory,
    chart,
    productSales: sales,
  };
}

export function orderSummary(orders: SalesOrder[]) {
  return {
    totalRevenue: sum(orders),
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status === "Pending").length,
    completedOrders: orders.filter((o) => o.status === "Delivered").length,
  };
}
