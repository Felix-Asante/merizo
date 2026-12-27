import {
  HeartIcon,
  HouseIcon,
  PackageIcon,
  PlaneIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  home: HouseIcon,
  trip: PlaneIcon,
  couple: HeartIcon,
  friends: UsersIcon,
  other: PackageIcon,
};

export const getGroupTypeIcon = (type?: string | null) =>
  ICONS[type ?? ""] ?? UsersIcon;
