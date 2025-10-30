import type { Metadata } from "next";
import "./globals.css";
import { ConvexClientProvider } from "./providers/ConvexClientProvider";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { ThemeProvider } from "./components/theme-provider";
import { CharlaWidget } from "./components/ui/charla-widget";
import { DiscountBanner } from "./components/DiscountBanner";
import { BlackFridayBanner } from "./components/BlackFridayBanner";
import DevCreditsOverlay from "./components/DevCreditsOverlay";

export const metadata: Metadata = {
  title: "trackings.ai",
  description: "AI Search Engine ranking tracker for SEO agencies",
  robots: {
    index: false,
    follow: false,
  },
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
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-TFPD677V');`
          }}
        />
      </head>
      <body className="antialiased font-mozilla bg-background text-foreground">
        <noscript>
          <iframe 
            src="https://www.googletagmanager.com/ns.html?id=GTM-TFPD677V"
            height="0" 
            width="0" 
            style={{display: 'none', visibility: 'hidden'}}
          />
        </noscript>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
            <ConvexClientProvider>
              {/* <DiscountBanner /> */}
              {/* <BlackFridayBanner /> */}
              {children}
              <CharlaWidget />
              <DevCreditsOverlay />
            </ConvexClientProvider>
          </GoogleOAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
