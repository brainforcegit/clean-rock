import { Info } from "lucide-react";

import { Link, MessageSquareText, RotateCw } from "lucide-react";

export default function HowItWorksCard() {
    return (
        <div className="p-5 border border-gray-200 rounded-lg bg-white shadow-sm">
            <div className="flex items-center gap-2 mb-3">
                <Info className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">How It Works</h2>
            </div>
            <p className="text-gray-600 text-sm mb-5">A quick overview of the Google Business Profile integration</p>

            <div className="space-y-6">
                <div className="flex gap-4">
                    <div className="flex-shrink-0">
                        <Link className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="font-medium text-gray-800">1. Connect Your Platforms</h3>
                        <p className="text-sm text-gray-600">Link your Google Business Profile to sync your business information</p>
                    </div>
                </div>

                <div className="flex gap-4">
                    <div className="flex-shrink-0">
                        <RotateCw className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="font-medium text-gray-800">2. Sync Reviews</h3>
                        <p className="text-sm text-gray-600">We'll automatically pull in new reviews from your Google Business Profile</p>
                    </div>
                </div>

                <div className="flex gap-4">
                    <div className="flex-shrink-0">
                        <MessageSquareText className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="font-medium text-gray-800">3. Respond Automatically</h3>
                        <p className="text-sm text-gray-600">Use our auto-responder to reply to reviews on Google Business Profile</p>
                    </div>
                </div>
            </div>

            <div className="mt-6">
                <a
                    href="https://support.google.com/business/answer/7091?"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium inline-flex items-center"
                >
                    Learn more about Google Business Profile
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 ml-1">
                        <path fillRule="evenodd" d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z" clipRule="evenodd" />
                    </svg>
                </a>
            </div>
        </div>
    );
}