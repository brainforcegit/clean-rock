'use client'

import { Fragment, useEffect, useState } from 'react'
import { AlertCircle, Gift } from "lucide-react"
import { StripePricingTable } from "@/components/stripe-pricing-table"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { usePricingTable } from '@/hooks/use-pricing'
import { useAuth } from '@/contexts/auth-context'
import { SafeUser } from "@/types/user"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useSearchParams } from "next/navigation"
import { cf } from "@/lib/cf"

interface Features {
  "Videos per period": string;
  "Series": string;
  "Editing & Preview": string;
  "Auto-Post": string;
  "Resolution": string;
  "Watermark": string;
}

interface Plan {
  name: string;
  features: Features;
}

const featureGroups = {
  "Video Creation": [
    "Videos per period",
    "Series",
    "Editing & Preview",
    "Auto-Post"
  ],
  "Export & Quality": [
    "Resolution",
    "Watermark"
  ]
};

const plans: Plan[] = [
  {
    name: "STARTER",
    features: {
      "Videos per period": "Create 3 videos per week",
      "Series": "1 Series",
      "Editing & Preview": "-",
      "Auto-Post": "Auto-Post to YT/TT/IG",
      "Resolution": "Standard HD",
      "Watermark": "No Watermark"
    }
  },
  {
    name: "DAILY",
    features: {
      "Videos per period": "Create 30 videos per month",
      "Series": "2 Series",
      "Editing & Preview": "Edit & Preview Videos",
      "Auto-Post": "Auto-Post to YT/TT/IG",
      "Resolution": "Ultra HD",
      "Watermark": "No Watermark"
    }
  },
  {
    name: "ENTERPRISE",
    features: {
      "Videos per period": "Create 90 videos per month",
      "Series": "3 Series",
      "Editing & Preview": "Edit & Preview Videos",
      "Auto-Post": "Auto-Post to YT/TT/IG",
      "Resolution": "Cinema 4K",
      "Watermark": "No Watermark"
    }
  }
];

const renderFeatureValue = (value: string) => {
  if (value === "✓") {
    return <span className="text-green-500"><svg className="inline-block size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg></span>;
  }
  if (value === "-") {
    return <span className="text-gray-300">-</span>;
  }
  return value;
};

export default function UpgradePage() {
  const { data: pricingConfig, isLoading, error } = usePricingTable();
  const { user } = useAuth();
  const safeUser = user as unknown as SafeUser;
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const defaultTab = tabParam === "directory" ? "addons" : "main";
  const [currentTab, setCurrentTab] = useState(defaultTab);

  const [timeLeft, setTimeLeft] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
    priceIncreaseDate: ''
  });

  // Add state for Churnkey initialization
  const [churnkeyInitialized, setChurnkeyInitialized] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const targetDay = 4; // Thursday
      let daysUntilTarget = targetDay - now.getDay();

      if (daysUntilTarget <= 0) {
        daysUntilTarget += 3;
      }

      const target = new Date(now);
      target.setDate(now.getDate() + daysUntilTarget);
      target.setHours(23, 59, 59, 999);

      const timeLeft = target.getTime() - now.getTime();

      return {
        days: String(Math.floor(timeLeft / (1000 * 60 * 60 * 24))).padStart(2, '0'),
        hours: String(Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))).padStart(2, '0'),
        minutes: String(Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0'),
        seconds: String(Math.floor((timeLeft % (1000 * 60)) / 1000)).padStart(2, '0'),
        priceIncreaseDate: target.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric'
        })
      };
    };

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Add effect for Churnkey initialization
  useEffect(() => {
    if (window.churnkey && !churnkeyInitialized && safeUser?.is_premium && pricingConfig?.churnkey_hash) {
      setChurnkeyInitialized(true);
    }
  }, [safeUser, churnkeyInitialized, pricingConfig]);


  const handleManageSubscription = () => {
    console.log(pricingConfig, safeUser);
    if (window.churnkey && pricingConfig?.churnkey_hash && pricingConfig?.stripe_customer_id) {
      console.log('init');
      window.churnkey.init('show', {
        customerId: pricingConfig.stripe_customer_id,
        authHash: pricingConfig.churnkey_hash,
        subscriptionId: safeUser?.subscription?.id,
        appId: '5t8yvh8zg',
        mode: process.env.NODE_ENV === 'production' ? 'live' : 'test',
        provider: 'stripe',
        record: true,
      });
    } else if (pricingConfig?.portal_url) {
      window.location.href = pricingConfig.portal_url;
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-gray-600">Loading pricing information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    console.error("Error loading pricing information:", error);
  }

  return (
    <Fragment>
      {/* Tolt Pricing Tables Script */}
      <script dangerouslySetInnerHTML={{
        __html: `
const updatePricingTables = () => {
var stripePricingTables = document.querySelectorAll("stripe-pricing-table");
if (window.tolt_referral !== null && stripePricingTables.length > 0) {
stripePricingTables.forEach(stripePricingTable => {
stripePricingTable.setAttribute("client-reference-id", window.tolt_referral);
})
}
}
setTimeout(updatePricingTables, 1000);
setTimeout(updatePricingTables, 2200);
setTimeout(updatePricingTables, 3200);window.addEventListener("tolt_referral_ready", () => {
if (window.tolt_referral) {
updatePricingTables()
}
})
        `
      }} />

      {/* Hero Section */}
      <div className="mb-8 text-center sm:mb-12 mt-12">
        <h1 className="mb-4 text-3xl font-extrabold text-gray-900 sm:text-4xl">
          Rank Higher Today.
        </h1>
        <p className="text-lg text-gray-600 sm:text-xl">
          Join the #1 Local SEO platform.
        </p>
      </div>

      {/* Tabbed Interface */}
      <Tabs defaultValue={defaultTab} className="w-full" onValueChange={setCurrentTab}>
        <div className="px-20 sm:px-30">
          <TabsList className="w-full mb-8">
            <TabsTrigger value="main" className="flex-1">
              <div className="flex items-center gap-2">
                <span>Rank Tracker</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-medium">
                  {safeUser?.is_premium ? "PRO" : "FREE"}
                </span>
              </div>
            </TabsTrigger>
            <TabsTrigger value="addons" className="flex-1">
              <div className="flex items-center gap-2">
                <span>1-Click Citations</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-medium">
                  {safeUser?.is_premium ? "PRO" : "FREE"}
                </span>
              </div>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Rank Tracker Tab */}
        <TabsContent value="main" className="mt-4">
          {safeUser?.is_premium ? (
            <div className="mb-12 flex flex-col items-center justify-center">
              <div className="mb-8 text-center">
                <h2 className="mb-4 text-2xl font-bold text-gray-900">
                  Welcome to LocalRank PRO!
                </h2>
                <p className="mb-8 text-lg text-gray-600">
                  You are now a LocalRank PRO member.

                  1) To upgrade your subscription, click the button below, click on Manage Subscription, then click on "Update Subscription".
                  2) To get unlimited citations, click on the "1-Click Citations" tab above.

                  If you have any questions, please reach out to us at the bottom right (chat).
                </p>
              </div>
            </div>
          ) : (
            <>
              {process.env.NODE_ENV !== 'production' ? (
                <>
                  <script async src="https://js.stripe.com/v3/pricing-table.js"></script>
                  <stripe-pricing-table
                    pricing-table-id="prctbl_1RGKyyPHbRRuRu1SrtKkZ9fC"
                    publishable-key="pk_test_51RGKfLPHbRRuRu1SHlijXbvfCv2yS2ANYcLZhP7BI6XX6o8e2nuZZvyV0Wg0Vm4aJ9q166FR1Ci1H7VuVWt2RdCa00pbgz9stm"
                    customer-email={safeUser?.email || ''}
                  >
                  </stripe-pricing-table>
                </>
              ) : (
                <>
                  <script async src="https://js.stripe.com/v3/pricing-table.js"></script>
                  <stripe-pricing-table
                    pricing-table-id="prctbl_1R01x2AOovOBZ9en2t435tIQ"
                    publishable-key="pk_live_51QvBpiAOovOBZ9enQGhfKqchb7hrbcQrLXU10YJzyIAhebdPItQg6bStmcHFARzlDH4Ljv4fQTNihP1cDMvA75Sw00UEo7o1Qw"
                    customer-email={safeUser?.email || ''}
                  >
                  </stripe-pricing-table>
                </>
              )}
            </>
          )}
        </TabsContent>

        {/* 1-Click Citations Tab */}
        <TabsContent value="addons" className="mt-4">
          {/* <Alert className="mb-6 px-6 mx-auto max-w-[60%] bg-yellow-50 border-yellow-100">
            <AlertCircle className="size-5 text-yellow-600 mr-2" />
            <AlertTitle className="text-yellow-700">
              Citation Retention Policy
            </AlertTitle>
            <AlertDescription className="text-yellow-600 mt-1">
              Your citations will be LIVE while your subscription is active. If you cancel your subscription, citations will be removed to keep our network healthy.
            </AlertDescription>
          </Alert> */}
          {process.env.NODE_ENV !== 'production' ? (
            <>
              <script async src="https://js.stripe.com/v3/pricing-table.js"></script>
              <stripe-pricing-table
                pricing-table-id="prctbl_1RGKt8PHbRRuRu1SObFMWsa9"
                publishable-key="pk_test_51RGKfLPHbRRuRu1SHlijXbvfCv2yS2ANYcLZhP7BI6XX6o8e2nuZZvyV0Wg0Vm4aJ9q166FR1Ci1H7VuVWt2RdCa00pbgz9stm"
                customer-email={safeUser?.email || ''}
              >
              </stripe-pricing-table>
            </>
          ) : (
            <>
              <script async src="https://js.stripe.com/v3/pricing-table.js"></script>
              <stripe-pricing-table
                pricing-table-id="prctbl_1R4275AOovOBZ9enmR5YZ1yK"
                publishable-key="pk_live_51QvBpiAOovOBZ9enQGhfKqchb7hrbcQrLXU10YJzyIAhebdPItQg6bStmcHFARzlDH4Ljv4fQTNihP1cDMvA75Sw00UEo7o1Qw"
                customer-email={safeUser?.email || ''}
              >
              </stripe-pricing-table>
            </>
          )}
        </TabsContent>

      </Tabs>

      {/* Plan Change Component - Below Pricing Table */}
      <div className="my-16 text-center">
        <div className="p-6 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg inline-block w-full max-w-2xl">
          <div className="flex items-center gap-8">
            <div className="shrink-0">
              <img
                src={cf("/images/jacky.jpg")}
                alt="Jackie"
                className="size-20 rounded-full object-cover border-2 border-white shadow-md"
              />
            </div>
            <div className="flex-1 flex items-center justify-between gap-4">
              <div className="text-left">
                <h3 className="text-lg font-semibold text-blue-900 mb-1">
                  {currentTab === "main" ? "Need More Credits for Scans?" : "Want Unlimited Citations?"}
                </h3>
                <p className="text-sm text-blue-700">
                  {currentTab === "main" ? "Add more credits or change your plan anytime" : "Add more citations or change your plan anytime"}
                </p>
              </div>
              <a
                href={`https://billing.stripe.com/p/login/eVa02j5reaL2c6caEE?prefilled_email=${encodeURIComponent(safeUser?.email || '')}`}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium whitespace-nowrap"
              >
                Manage Subscription
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Support/Features Section */}
      <div className="mt-8 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-white py-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-red-50 p-2 rounded-full">
              <span role="img" aria-label="heart" className="text-3xl">❤️</span>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Support the mission</h2>
          <p className="text-lg text-amber-700 mb-4">We're a small team of 2 of SEO bois, completely self-funded.</p>
          
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Help fund future features:</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-left">
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Social SEO Tools</h4>
              <p className="text-sm text-gray-600">Social media integration for local visibility</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Multi-Language</h4>
              <p className="text-sm text-gray-600">Multi-language local SEO optimization</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">AI Insights</h4>
              <p className="text-sm text-gray-600">Smart SEO recommendations</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Analytics</h4>
              <p className="text-sm text-gray-600">Deep performance insights</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Reviews</h4>
              <p className="text-sm text-gray-600">Review monitoring & management</p>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
              <h4 className="text-base font-medium text-gray-900">Reports</h4>
              <p className="text-sm text-gray-600">Custom branded reports</p>
            </div>
          </div>
          
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">Your support helps us maintain and improve the #1 Local SEO platform</p>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="my-16 border-t border-gray-200"></div>

      {/* Video Section */}
      <div className="max-w-2xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-8">Here's what people are saying:</h2>
        <div className="mb-4 flex justify-center">
          <div className="flex gap-1">
            {[...Array(5)].map((_, i) => (
              <svg key={i} className="size-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
        </div>
        <div className="aspect-video w-full max-w-lg mx-auto">
          <script src="https://fast.wistia.com/player.js" async></script>
          <script src="https://fast.wistia.com/embed/m20ppiacsi.js" async type="module"></script>
          <style>{`wistia-player[media-id='m20ppiacsi']:not(:defined) { background: center / contain no-repeat url('https://fast.wistia.com/embed/medias/m20ppiacsi/swatch'); display: block; filter: blur(5px); padding-top:56.25%; }`}</style>
          <wistia-player media-id="m20ppiacsi" aspect="1.7777777777777777"></wistia-player>
        </div>
        <p className="mt-4 text-center text-gray-600 italic select-text">
          "Local SEO is just incredibly easy to do [..] it's basically just guaranteed monthly recurring revenue[..] Now there's a <mark className='bg-blue-100 text-blue-900 rounded px-1 font-semibold'>few tools that makes this process of selling and closing clients easier</mark>. The tool that I use is one called <mark className='bg-blue-100 text-blue-900 rounded px-1 font-semibold'>LocalRank</mark>"
        </p>
      </div>

      {/* FAQ Section */}
      <div className="max-w-4xl mx-auto px-4 pb-16 mt-16">
        <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">Missing a feature you need?</h3>
            <p className="text-gray-600">
              Just let us know! Drop a message in the chat (bottom right) and we'll likely add it if it helps you rank better or make more money. We're always adding new features based on what our users ask for.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">How do I get started with rank tracking?</h3>
            <p className="text-gray-600">
              Choose a premium plan above that fits your needs - the more locations and keywords you want to track, the bigger plan you'll need. Once you subscribe, you'll get immediate access to start tracking your rankings.
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-2">How do I get started with citations?</h3>
            <p className="text-gray-600">
              Head over to the "1-Click Citations" tab above and pick a plan. This tool automatically creates and manages your business listings across the web - it's the easiest way to boost your local SEO without the headache of doing it manually.
            </p>
          </div>
        </div>
      </div>
    </Fragment>
  );
}

// Add TypeScript declarations for Churnkey and Tolt
declare global {
  interface Window {
    churnkey?: {
      created?: boolean;
      init: (
        action: string,
        config: {
          customerId: string;
          authHash: string;
          subscriptionId?: string;
          appId: string;
          mode: 'live' | 'test';
          provider: 'stripe' | 'chargebee' | 'braintree' | 'paddle';
          record: boolean;
        }
      ) => void;
    };
    tolt?: {
      signup: (identifier: string) => Promise<any>;
    };
    tolt_data?: {
      customer_id?: string;
    };
    tolt_referral?: string;
  }
}