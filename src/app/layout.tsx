import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import DashboardLayout from "@/components/DashboardLayout";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "AI Study Assistant",
  description: "Intelligent university study assistant with notes analyzer, quiz generator, and flashcards.",
  keywords: ["Study Assistant", "AI Tutor", "University Exams", "GTU Study", "Syllabus Analyzer"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth select-none">
      <body className={`${inter.variable} ${poppins.variable} min-h-full font-sans antialiased bg-[#0F172A] text-[#F8FAFC]`}>
        <DashboardLayout>
          {children}
        </DashboardLayout>
      </body>
    </html>
  );
}
