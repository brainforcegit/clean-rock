"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ExternalLink, Newspaper, Building, ShoppingCart, CheckCircle, Rocket } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function LinksPage() {
  const searchParams = useSearchParams();
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  
  useEffect(() => {
    if (searchParams.get('purchase') === 'success') {
      setShowSuccessMessage(true);
      // Remove the query parameter after showing the message
      const url = new URL(window.location.href);
      url.searchParams.delete('purchase');
      window.history.replaceState({}, '', url.toString());
    }
  }, [searchParams]);
  
  const linkPackages = [
    {
      title: "Press Release",
      description: "Boost your online visibility with professional press release distribution",
      icon: Newspaper,
      color: "bg-green-50 text-green-600",
      borderColor: "border-green-200",
      features: [
        "Distribution to major news outlets",
        "Increased brand visibility",
        "SEO-optimized content",
        "Professional writing included",
        "Permanent online presence",
        "Industry-specific targeting"
      ],
      purchaseUrl: "https://localrank.spp.io/order/pr",
      buttonText: "Order Press Release",
      badge: "Popular"
    },
    {
      title: "Google Stack",
      description: "Leverage Google's ecosystem to dominate local search results",
      icon: Building,
      color: "bg-orange-50 text-orange-600",
      borderColor: "border-orange-200",
      features: [
        "Google My Business optimization",
        "Google Sites creation",
        "YouTube channel setup",
        "Google Drive properties",
        "Maps listing enhancement",
        "Complete Google integration"
      ],
      purchaseUrl: "https://localrank.spp.io/order/stacks",
      buttonText: "Order Google Stack",
      badge: "Recommended"
    }
  ];

  return (
    <div className="h-full flex flex-col">
      {showSuccessMessage && (
        <Alert className="m-4 border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Purchase successful! Your link building package is now active.
          </AlertDescription>
        </Alert>
      )}
      
      <div className="px-6 py-4 border-b">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">LocalLinks</h1>
          <p className="text-lg text-gray-600">All-in-one link building to boost your local rankings</p>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {linkPackages.map((pkg, index) => {
            const IconComponent = pkg.icon;
            
            return (
              <Card key={index} className={`border-2 ${pkg.borderColor} hover:shadow-xl transition-all duration-300 h-full`}>
                <CardHeader>
                  <div className="flex items-start justify-between mb-4">
                    <div className={`h-12 w-12 rounded-lg ${pkg.color} flex items-center justify-center`}>
                      <IconComponent className="h-6 w-6" />
                    </div>
                    {pkg.badge && (
                      <Badge variant="secondary" className="text-xs">
                        {pkg.badge}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-xl mb-2">{pkg.title}</CardTitle>
                  <CardDescription className="text-sm">
                    {pkg.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col justify-between h-[calc(100%-180px)]">
                  <div className="space-y-2 mb-6">
                    {pkg.features.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex items-start gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>
                  <Button 
                    asChild 
                    size="lg"
                    className="w-full"
                  >
                    <a 
                      href={pkg.purchaseUrl}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center"
                    >
                      <Rocket className="h-5 w-5 mr-2" />
                      {pkg.buttonText}
                    </a>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
        
        <div className="mt-12 text-center max-w-2xl mx-auto">
          <p className="text-sm text-gray-600">
            Transform your local search presence with our proven link-building strategies. 
            Press releases deliver instant credibility and media coverage, while Google Stacks build unshakeable 
            authority through Google's own ecosystem—giving you the competitive edge you need to dominate local search.
          </p>
        </div>
      </div>
    </div>
  );
}