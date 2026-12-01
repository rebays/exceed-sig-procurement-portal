import {
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  FolderTree,
  LayoutDashboard,
  Package,
  ScrollText,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { NavIcon } from "./nav-config";

export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  catalogue: Store,
  cart: ShoppingCart,
  quotes: FileText,
  approvals: ClipboardCheck,
  orders: Truck,
  products: Package,
  categories: FolderTree,
  import: FileSpreadsheet,
  users: Users,
  settings: Settings,
  audit: ScrollText,
};
