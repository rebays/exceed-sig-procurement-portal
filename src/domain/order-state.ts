import { defineMachine } from "./state-machine";

export const ORDER_STATUSES = [
  "SUBMITTED",
  "PROCESSING",
  "ORDERED_FROM_SUPPLIER",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderAction = "START_PROCESSING" | "PLACE_WITH_SUPPLIER" | "SHIP" | "DELIVER" | "CANCEL";

/**
 * Order fulfilment lifecycle (advanced by Exceed admins):
 *   SUBMITTED → PROCESSING → ORDERED_FROM_SUPPLIER → SHIPPED → DELIVERED
 *   Any state before SHIPPED can be CANCELLED (a note is required).
 */
export const orderMachine = defineMachine<OrderStatus, OrderAction>({
  SUBMITTED: { START_PROCESSING: "PROCESSING", CANCEL: "CANCELLED" },
  PROCESSING: { PLACE_WITH_SUPPLIER: "ORDERED_FROM_SUPPLIER", CANCEL: "CANCELLED" },
  ORDERED_FROM_SUPPLIER: { SHIP: "SHIPPED", CANCEL: "CANCELLED" },
  SHIPPED: { DELIVER: "DELIVERED" },
  DELIVERED: {},
  CANCELLED: {},
});

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  SUBMITTED: "Submitted",
  PROCESSING: "Processing",
  ORDERED_FROM_SUPPLIER: "Ordered from Harvey Norman",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const ORDER_ACTION_LABEL: Record<OrderAction, string> = {
  START_PROCESSING: "Start processing",
  PLACE_WITH_SUPPLIER: "Mark ordered from supplier",
  SHIP: "Mark shipped",
  DELIVER: "Mark delivered",
  CANCEL: "Cancel order",
};

/** The happy-path progression, used to draw the tracking stepper. */
export const ORDER_PROGRESS: OrderStatus[] = [
  "SUBMITTED",
  "PROCESSING",
  "ORDERED_FROM_SUPPLIER",
  "SHIPPED",
  "DELIVERED",
];
