import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckoutUrl, CurrentSubscriptionResponse, SubscriptionPlan } from "@/lib/api";
import { CheckIcon, Sparkles } from "lucide-react";

interface PricingCardProps extends CheckoutUrl {
    isPopular?: boolean;
    isCurrentPlan?: boolean;
    features?: string[];
    credits?: string;
    additionalFeatures?: string[];
    onCheckout?: (planName: string, price: number) => void;
}

export default function PricingCard(props: PricingCardProps) {

    // Get description based on product name
    const getDescription = (productName: string) => {
        // Growth plan descriptions (v2)
        if (productName === "LocalGrowth - STARTER" || productName === "Growth - Starter") {
            return "Ideal for 0-1 client";
        } else if (productName === "LocalGrowth - PRO" || productName === "Growth - Professional") {
            return "Ideal for 1-5 clients";
        } else if (productName === "LocalGrowth - SCALE") {
            return "Ideal for 5-10 clients";
        } else if (productName === "LocalGrowth - ENTERPRISE" || productName === "Growth - Enterprise") {
            return "Ideal for 10+ clients";
        }
        // Rank Tracker descriptions
        else if (productName.includes("Starter")) {
            return "This includes:";
        } else if (productName.includes("Business")) {
            return "This includes:";
        } else if (productName.includes("Baller")) {
            return "This includes:";
        }

        // Leads descriptions
        else if (productName.includes("LocalLeads - Professional")) {
            return "This includes:";
        } else if (productName.includes("LocalLeads - Scale")) {
            return "This includes:";
        } else if (productName.includes("LocalLeads - Enterprise")) {
            return "This includes:";
        }
        return "This will be a nice looking description of the product";
    };

    // Function to render feature with potential "soon" badge
    const renderFeature = (feature: string) => {
        // Check if feature starts with 🔜 (soon indicator)
        if (feature.startsWith('🔜 ')) {
            const featureText = feature.replace('🔜 ', '');
            return (
                <div className="flex flex-row justify-start items-center gap-x-2 w-full">
                    <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
                    <div className="flex-1 flex items-center gap-2">
                        <span className="text-gray-600">{featureText}</span>
                        <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5">
                            Soon
                        </Badge>
                    </div>
                </div>
            );
        }
        
        // Check if feature is "Unlimited Local Boosts" (for Enterprise)
        if (feature.includes('Unlimited Local Boosts (literally unlimited boosts for all your businesses)')) {
            return (
                <div className="flex flex-row justify-start items-start gap-x-2 w-full">
                    <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p className="flex-1">
                        Unlimited Local Boosts (literally unlimited boosts for all your businesses)
                    </p>
                </div>
            );
        }
        
        // Regular feature
        return (
            <div className="flex flex-row justify-start items-start gap-x-2 w-full">
                <CheckIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="flex-1">{feature}</p>
            </div>
        );
    };

    return (
        <div className={`card-lift relative z-0 w-full flex flex-col justify-start items-center gap-y-2 border-2 ${props.isPopular?"border-blue-600 shadow-sm shadow-blue-600/70":"border-gray-200 shadow-sm shadow-black/70"} rounded-lg sm:min-h-[550px] mb-4 sm:mb-0`}>

            {
                props.isPopular && (
                    <div className="rounded-t-xl -mt-8 w-[95%] bg-blue-600/90 text-white tracking-normal flex justify-center items-center top-0 right-0 text-xs font-bold py-2">
                        Most Popular
                    </div>
                )
            }

            <div className="flex flex-col justify-start items-start gap-y-2 w-full p-6 flex-1">

                <div className="w-full space-y-2 min-h-[140px]">
                    <p className="font-bold text-lg sm:text-xl leading-tight">{props.product_name.replace('LocalGrowth - ', '')}</p>

                    <h1 className="text-3xl sm:text-4xl font-bold">
                        ${props.interval === "year" ? (props.amount / 100 / 12).toFixed(2) : props.amount / 100}
                        <span className="text-gray-500 text-base sm:text-lg">
                            /mo
                        </span>
                        {props.interval === "year" && (
                            <div className="text-sm text-gray-500 mt-1">
                                billed annually
                            </div>
                        )}
                    </h1>
                    <p className="text-gray-800 font-medium text-sm leading-snug">{getDescription(props.product_name)}</p>
                </div>

                <div className="mt-auto w-full">
                <Button onClick={async ()=>{
                    if (!props.isCurrentPlan && props.url) {
                        // Call tracking callback if provided
                        if (props.onCheckout) {
                            props.onCheckout(props.product_name, props.amount);
                        }
                        // Redirect to Stripe checkout
                        window.location.href = props.url;
                    }
                }}disabled={props.isCurrentPlan} variant={props.isCurrentPlan ? "outline" : props.isPopular ? "default" : "secondary"} className="w-full mt-2 py-2 sm:py-3">
                    {props.isCurrentPlan ? "Current Plan" : "Subscribe"}
                </Button>
                </div>

                {/* guarantee line removed per request */}

                <div className="flex flex-row justify-start items-start gap-x-2 mt-6 flex-1">
                    <div className="text-gray-800 font-medium text-sm leading-snug flex flex-col justify-start items-start gap-y-2 w-full">
                        {props.features?.map((feature, index) => (
                            <div key={index}>
                                {renderFeature(feature)}
                            </div>
                        ))}
                    </div>
                </div>

            </div>

        </div>
    )
}
