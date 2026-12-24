import type { Metadata } from "next";
import "./globals.css";
import { AppNav } from "@/components/app-nav";
import { RobotBg } from "@/components/robot-bg";
import { DbProvider } from "@/lib/db-context";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Ученики и этапы",
  description: "Демо учебного приложения: воронка учеников (вымышленные данные)",
};

// светлая тема днём, тёмная ночью — по настройке устройства
const themeScript = `(function(){var m=matchMedia('(prefers-color-scheme: dark)');var f=function(){var t='auto';try{t=localStorage.getItem('theme')||'auto'}catch(e){}document.documentElement.classList.toggle('dark',t==='dark'||(t==='auto'&&m.matches))};f();m.addEventListener('change',f)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <DbProvider>
          <RobotBg />
          <div className="relative z-10 flex min-h-screen flex-col md:flex-row">
            <AppNav />
            <main className="relative min-w-0 flex-1 p-4 md:p-8 md:pt-16">{children}</main>
          </div>
        </DbProvider>
        <Toaster />
      </body>
    </html>
  );
}
