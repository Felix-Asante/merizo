import { LandingPage } from "@/ui/sections/landing";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Merizo - Split bills and get paid back",
  description:
    "Add what you paid on trips, dinners, gifts or rent. Merizo works out who owes whom, so you can settle up. Free.",
  // What signed-out visitors see at "/", see next.config.ts
  alternates: { canonical: "/" },
};

export default function WelcomePage() {
  return <LandingPage />;
}
