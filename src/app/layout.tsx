import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { WorkloadProvider } from "@/context/WorkloadContext";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CloudWise — Cloud Cost & Architecture Decision Platform",
  description:
    "Analyze workloads, compare cloud deployment and pricing models, simulate 24-hour elasticity, and save scenarios.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[#f4f7fb] text-slate-900">
        <WorkloadProvider>{children}</WorkloadProvider>
      </body>
    </html>
  );
}
