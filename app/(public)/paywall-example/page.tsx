"use client";

import { WithPaywall } from "@/components/ui/with-paywall";

export default function PaywallExamplePage() {
  return (
    <WithPaywall
      title="Premium Feature Locked"
      description="This premium feature requires an upgrade. Watch this short video to learn about the benefits."
      loomEmbedUrl="https://www.loom.com/embed/YOUR_LOOM_ID_HERE"
      isActive={true}
    >
      <div className="max-w-4xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">Premium Content Page</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-3">Feature 1</h2>
            <p className="text-gray-600">
              This is premium content that would normally be accessible to paid users.
              Currently it's behind the paywall overlay.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-3">Feature 2</h2>
            <p className="text-gray-600">
              Another premium feature that's hidden behind the paywall.
              Users need to upgrade to access this content.
            </p>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-xl font-semibold mb-3">Advanced Analytics</h2>
          <div className="h-60 bg-gray-100 rounded flex items-center justify-center">
            <p className="text-gray-500">Analytics Dashboard Placeholder</p>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-3">Premium Support</h2>
          <p className="text-gray-600 mb-4">
            Get priority support with our premium plan. Our team is ready to help you 24/7.
          </p>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-transform duration-150 active:scale-[0.98]">
            Contact Support
          </button>
        </div>
      </div>
    </WithPaywall>
  );
} 