"use server";

import { advanceOrderSchema, submitOrderSchema } from "@/domain/schemas";
import { ORDER_STATUS_LABEL } from "@/domain/order-state";
import { orderService } from "@/server/services/order.service";
import { createFormAction } from "./kit";

export const submitOrderAction = createFormAction(
  submitOrderSchema,
  (actor, input) => orderService.submitFromQuote(actor, input),
  { permission: "order:submit", redirectTo: (o) => `/orders/${o.id}?created=1` },
);

export const advanceOrderAction = createFormAction(
  advanceOrderSchema,
  (actor, input) => orderService.advance(actor, input),
  { permission: "order:fulfil", success: (o) => `Order ${o.reference} is now “${ORDER_STATUS_LABEL[o.status]}”.` },
);
