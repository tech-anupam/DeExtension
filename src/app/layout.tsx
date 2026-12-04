import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeExtension — Universal Browser Extension Source Viewer",
  description: "View, analyze & download source code from Chrome, Firefox, and Edge extensions in modern Material Design 3.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem("deext-theme")||"dark";document.documentElement.setAttribute("data-theme",t)}catch{}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
