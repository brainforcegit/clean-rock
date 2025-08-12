import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Footer from "./components/Footer";
import ThemeProvider from "./components/ThemeProvider";
import LoadingScreen from "./components/LoadingScreen";
import { ConvexClientProvider } from "./providers/ConvexClientProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "crude.space",
  description: "AI-powered productivity terminal suite for focus and efficiency",
  icons: {
    icon: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={geistMono.variable}>
      <body
        className={`${geistMono.className} antialiased overflow-hidden`}
        suppressHydrationWarning
        style={{ fontFamily: 'var(--font-geist-mono), monospace' }}
      >
        <ThemeProvider>
          <ConvexClientProvider>
            <LoadingScreen />
            {children}
          </ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
