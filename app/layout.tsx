import type { Metadata, Viewport } from "next";
import "./globals.css";
import QueryProvider from "@/src/providers/QueryProvider";
import { ThemeProvider, themeInitScript } from "@/src/theme/ThemeProvider";
import ServiceWorkerRegister from "@/components/pwa/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: "Alai Oosai Admin",
  description: "Parish Admin Portal - Alai Oosai",
  applicationName: "Alai Oosai Admin",
  // iOS ignores the manifest's icons and display mode; these are its equivalents.
  appleWebApp: {
    capable: true,
    title: "Alai Oosai",
    statusBarStyle: "default",
  },
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  // <meta> cannot read CSS variables: literal = --primary (globals.css). Allow-listed in lint:colors.
  themeColor: "#0077b6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen">
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
