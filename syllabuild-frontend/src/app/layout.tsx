// app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { ReduxProvider } from "@/providers/ReduxProvider";
import  {SidebarProvider}  from "@/app/context/SidebarContext";

export const metadata: Metadata = {
  title: "Syllabuild AI",
  description: "AI-powered course syllabus and content builder",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>

      <ReduxProvider>  
        <SidebarProvider>
      {children}
      </SidebarProvider>

      </ReduxProvider>
      </body>
    </html>
  );
}
