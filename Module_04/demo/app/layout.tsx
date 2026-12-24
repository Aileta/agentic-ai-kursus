import type { Metadata } from "next";
import "./globals.css";
import { TopNav } from "@/components/top-nav";
import { DbProvider } from "@/lib/db-context";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Ученики и этапы",
  description: "Демо учебного приложения: воронка учеников (вымышленные данные)",
};

// светлая тема днём, тёмная ночью — по настройке устройства
const themeScript = `(function(){var m=matchMedia('(prefers-color-scheme: dark)');var f=function(){document.documentElement.classList.toggle('dark',m.matches)};f();m.addEventListener('change',f)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <DbProvider>
          <TopNav />
          <main className="mx-auto max-w-5xl p-4 md:p-6">{children}</main>
        </DbProvider>
        <Toaster />
      </body>
    </html>
  );
}
