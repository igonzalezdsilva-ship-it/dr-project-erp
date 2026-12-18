import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";
import { AppShell } from "@/components/layout/AppShell";
import { APP_BASE_PATH, getPublicAppUrl } from "@/lib/app-url";

const publicAppUrl = getPublicAppUrl();

export const viewport: Viewport = {
  themeColor: "#2563EB",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://doctorpyme.co"),
  applicationName: "Dr. Project",
  title: {
    default: "Dr. Project — Control Operativo y Financiero",
    template: "%s · Dr. Project",
  },
  description:
    "Sistema de gestión de órdenes de trabajo, bloqueos documentales, cronograma Gantt y control financiero.",
  manifest: `${APP_BASE_PATH}/manifest.webmanifest`,
  icons: {
    icon: [
      { url: `${APP_BASE_PATH}/icon.svg`, type: "image/svg+xml" },
      {
        url: `${APP_BASE_PATH}/favicon-32x32.png`,
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: `${APP_BASE_PATH}/favicon-16x16.png`,
        sizes: "16x16",
        type: "image/png",
      },
      { url: `${APP_BASE_PATH}/favicon.ico`, sizes: "any" },
    ],
    shortcut: [{ url: `${APP_BASE_PATH}/favicon.ico` }],
    apple: [
      {
        url: `${APP_BASE_PATH}/apple-touch-icon.png`,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Dr. Project",
  },
  openGraph: {
    type: "website",
    locale: "es_CO",
    url: publicAppUrl,
    siteName: "Dr. Project",
    title: "Dr. Project — Control Operativo y Financiero",
    description:
      "Sistema de gestión de órdenes de trabajo, bloqueos documentales, cronograma Gantt y control financiero.",
    images: [
      {
        url: `${publicAppUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Dr. Project — Control Operativo y Financiero",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dr. Project — Control Operativo y Financiero",
    description:
      "Sistema de gestión de órdenes de trabajo, bloqueos documentales, cronograma Gantt y control financiero.",
    images: [`${publicAppUrl}/og-image.png`],
  },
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
