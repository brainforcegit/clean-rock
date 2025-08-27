import type { Metadata } from "next";
import "./globals.css";
import { ConvexClientProvider } from "./providers/ConvexClientProvider";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ThemeProvider } from "./components/theme-provider";
import CrispChat from "./components/CrispChat";

export const metadata: Metadata = {
  title: "trackings.ai",
  description: "AI Search Engine ranking tracker for SEO agencies",
  // icons: {
  //   icon: '/favicon.ico',
  // },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased font-mozilla bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
            <ConvexClientProvider>
              {children}
            </ConvexClientProvider>
          </GoogleOAuthProvider>
        </ThemeProvider>
        <CrispChat />
      </body>
    </html>
  );
}
