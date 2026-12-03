import { describe, expect, it } from "vitest";

import { buildReport, orderSummary, topProducts, type SalesOrder } from "@/lib/analytics";

// Wednesday 2 Dec 2026, local time. This week runs Mon 30 Nov to Sun 6 Dec.
const NOW = new Date(2026, 11, 2, 15, 0);

function order(date: Date, status: string, items: [string, string, number, number][]): SalesOrder {
  return {
    created_at: date.toISOString(),
    status,
    total: items.reduce((s, [, , q, p]) => s + q * p, 0),
    order_items: items.map(([product_name, category, quantity, unit_price]) => ({
      product_name,
      category,
      quantity,
      unit_price,
    })),
  };
}

const ORDERS: SalesOrder[] = [
  order(new Date(2026, 11, 2, 10), "Pending", [["Hoops", "earrings", 2, 599]]),
  order(new Date(2026, 10, 30, 9), "Delivered", [
    ["Hoops", "earrings", 1, 599],
    ["Mini Bag", "handbags", 1, 1899],
  ]),
  order(new Date(2026, 10, 25, 9), "Delivered", [["Scrunchies", "hair", 4, 249]]),
  order(new Date(2026, 9, 10, 9), "Shipped", [["Mini Bag", "handbags", 1, 1899]]),
];

describe("weekly sales report", () => {
  const report = buildReport(ORDERS, "week", NOW);

  it("totals sales and counts orders for the current week only", () => {
    expect(report.revenue).toBe(2 * 599 + 599 + 1899);
    expect(report.orderCount).toBe(2);
  });

  it("names the best-selling product and most popular category of the week", () => {
    expect(report.bestProduct?.name).toBe("Hoops");
    expect(report.bestProduct?.quantity).toBe(3);
    expect(report.topCategory?.category).toBe("earrings");
  });

  it("compares with the previous week", () => {
    expect(report.previousRevenue).toBe(996);
    expect(report.previousOrderCount).toBe(1);
    expect(report.revenueChangePct).toBeCloseTo(271.1, 1);
  });

  it("charts revenue by weekday, Monday first", () => {
    expect(report.chart.map((c) => c.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(report.chart[0]?.revenue).toBe(2498);
    expect(report.chart[2]?.revenue).toBe(1198);
  });
});

describe("daily and monthly reports", () => {
  it("reports today against yesterday", () => {
    const report = buildReport(ORDERS, "day", NOW);
    expect(report.revenue).toBe(1198);
    expect(report.previousRevenue).toBe(0);
    expect(report.revenueChangePct).toBeNull();
  });

  it("reports this month against last month", () => {
    const report = buildReport(ORDERS, "month", NOW);
    expect(report.revenue).toBe(1198);
    expect(report.previousRevenue).toBe(2498 + 996);
    expect(report.chart).toHaveLength(31);
  });
});

describe("dashboard figures", () => {
  it("shows no figures when there are no orders", () => {
    const report = buildReport([], "week", NOW);
    expect(report.revenue).toBe(0);
    expect(report.bestProduct).toBeNull();
    expect(orderSummary([])).toEqual({ totalRevenue: 0, totalOrders: 0, pendingOrders: 0, completedOrders: 0 });
  });

  it("summarises revenue, pending and completed orders", () => {
    expect(orderSummary(ORDERS)).toEqual({
      totalRevenue: 1198 + 2498 + 996 + 1899,
      totalOrders: 4,
      pendingOrders: 1,
      completedOrders: 2,
    });
  });

  it("lists at most the top 5 best-selling products by units sold", () => {
    const many = [
      order(NOW, "Pending", [
        ["A", "hair", 1, 10],
        ["B", "hair", 6, 10],
        ["C", "hair", 3, 10],
        ["D", "hair", 5, 10],
        ["E", "hair", 2, 10],
        ["F", "hair", 4, 10],
      ]),
    ];
    expect(topProducts(many, 5).map((p) => p.name)).toEqual(["B", "D", "F", "C", "E"]);
  });
});
