import type { CurrencyOption } from "@/types";
import type { GroupTypeOption } from "@/types/groups";

export const CURRENCIES: CurrencyOption[] = [
  { code: "MAD", symbol: "MAD", name: "Moroccan Dirham" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", decimals: 0 },
  { code: "CAD", symbol: "CA$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "MXN", symbol: "MX$", name: "Mexican Peso" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real" },
];

export const GROUP_TYPES: GroupTypeOption[] = [
  { value: "home", label: "Home" },
  { value: "trip", label: "Trip" },
  { value: "couple", label: "Couple" },
  { value: "friends", label: "Friends" },
  { value: "other", label: "Other" },
];

export const CATEGORIES = [
  { value: "food", label: "Food & drink" },
  { value: "groceries", label: "Groceries" },
  { value: "housing", label: "Housing" },
  { value: "bills", label: "Bills" },
  { value: "transport", label: "Transport" },
  { value: "travel", label: "Travel" },
  { value: "fun", label: "Fun" },
  { value: "shopping", label: "Shopping" },
  { value: "other", label: "Other" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["value"];

export const getCategoryLabel = (id: string | null) =>
  CATEGORIES.find((c) => c.value === id)?.label ?? "No category";
