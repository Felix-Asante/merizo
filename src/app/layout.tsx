import type { Metadata } from "next";
import { Familjen_Grotesk, Geist } from "next/font/google";
import "./globals.css";
import { AppConfig } from "../config/app-config";
import { getAppUrl } from "../config/env";
import { Toaster } from "@/ui/base/sonner";
import { Providers } from "@/ui/shared/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin", "latin-ext"],
});

const appUrl = getAppUrl();

export const metadata: Metadata = {
  // Chat apps need the full address of the link preview image
  metadataBase: appUrl ? new URL(appUrl) : undefined,
  title: AppConfig.title,
  description: AppConfig.description,
  // iPhones ignore the manifest's colors: this makes the status bar dark
  appleWebApp: { title: AppConfig.name, statusBarStyle: "black" },
  // Link previews use each page's own title and description. A page that sets
  // openGraph itself loses the image next to this file
  openGraph: {
    siteName: AppConfig.name,
    locale: AppConfig.locale,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${familjen.variable} antialiased`}
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
