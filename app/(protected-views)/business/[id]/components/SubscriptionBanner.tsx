interface SubscriptionBannerProps {
  isSubscribed: boolean;
}

export function SubscriptionBanner({ isSubscribed }: SubscriptionBannerProps) {
  if (isSubscribed) return null;

  return (
    <div className="w-full bg-blue-500 text-white px-4 py-3 sm:py-2">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
        <div className="flex items-center gap-2 text-center sm:text-left">
          <span className="text-sm font-medium">
            Upgrade to Pro - Unlock unlimited scans, advanced analytics & priority support
          </span>
        </div>
        <a 
          href="/upgrade?tab=growth" 
          className="px-6 py-1.5 bg-white text-blue-600 hover:bg-blue-50 hover:text-blue-700 border border-white hover:border-blue-100 transition-colors rounded-full text-sm font-medium inline-block"
        >
          Upgrade
        </a>
      </div>
    </div>
  );
} 