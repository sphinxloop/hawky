import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SampleDataBanner } from "@/components/layout/SampleDataBanner";
import { Sidebar } from "@/components/layout/Sidebar";
import { TourProvider } from "@/components/tour/TourProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { flow, overview } from "@/lib/data";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hawky Returns Loop",
  description: "Find which returns are caused by what ads promise, and fix them before the pickup.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <TooltipProvider>
          <TourProvider
            stats={{
              returnRate: flow.today.returnRate,
              rto: flow.today.rtoRate,
              targetRate: flow.target.returnRate,
              targetLine: overview.kpis.returnTarget,
            }}
          />
          <div className="flex min-h-screen flex-col md:flex-row">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <SampleDataBanner />
              <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
            </div>
          </div>
        </TooltipProvider>
      </body>
    </html>
  );
}
