import type { Metadata } from "next";
import "./globals.css";
import { ConvexClientProvider } from "./providers/ConvexClientProvider";
import { GoogleOAuthProvider } from '@react-oauth/google';

export const metadata: Metadata = {
  title: "airank.so",
  description: "AI Search Engine ranking tracker for SEO agencies",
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
    <html lang="en">
      <body className="antialiased font-mozilla bg-background text-foreground">
        <GoogleOAuthProvider clientId="598806340363-s8rib9prqnolf34hrqo93u2s4b1pt6ba.apps.googleusercontent.com">
          <ConvexClientProvider>
            {children}
          </ConvexClientProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
