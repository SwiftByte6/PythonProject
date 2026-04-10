import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata = {
  title: "Life OS — Your Personal Dashboard",
  description: "Track tasks, goals, and your life in one beautiful anime-inspired dashboard.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} h-full`}>
      <body className="h-full bg-[#06071a] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
