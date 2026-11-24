import type { Metadata } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Dr Project — Control Operativo y Financiero",
  description:
    "Sistema de gestión de órdenes de trabajo, bloqueos documentales, cronograma Gantt y control financiero.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] antialiased">
        <AppStoreProvider>
          <AppShell>{children}</AppShell>
        </AppStoreProvider>
      </body>
    </html>
  );
}
