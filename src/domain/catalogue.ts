export const AVAILABILITY = ["IN_STOCK", "LOW_STOCK", "ON_ORDER", "OUT_OF_STOCK"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  IN_STOCK: "In stock",
  LOW_STOCK: "Low stock",
  ON_ORDER: "Available on order",
  OUT_OF_STOCK: "Out of stock",
};

export const SUPPLIER_NAME = "Harvey Norman";
