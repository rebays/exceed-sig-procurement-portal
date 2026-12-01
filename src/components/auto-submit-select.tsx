"use client";

import type { ComponentProps } from "react";
import { Select } from "@/components/ui";

/** A <select> inside a GET form that submits the form when changed. */
export function AutoSubmitSelect(props: ComponentProps<typeof Select>) {
  return <Select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
