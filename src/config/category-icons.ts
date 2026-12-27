import {
  CarIcon,
  CircleDashedIcon,
  HouseIcon,
  PackageIcon,
  PartyPopperIcon,
  PlaneIcon,
  PlugIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react";
import type { CategoryId } from "./constants";

const ICONS: Record<CategoryId, LucideIcon> = {
  food: UtensilsIcon,
  groceries: ShoppingCartIcon,
  housing: HouseIcon,
  bills: PlugIcon,
  transport: CarIcon,
  travel: PlaneIcon,
  fun: PartyPopperIcon,
  shopping: ShoppingBagIcon,
  other: PackageIcon,
};

export const getCategoryIcon = (id: CategoryId | null) =>
  id ? ICONS[id] : CircleDashedIcon;
