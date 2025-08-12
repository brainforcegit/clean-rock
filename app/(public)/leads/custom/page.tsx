"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { ArrowRight, Target, Filter, MapPin, Building } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

export default function LeadsCustomPage() {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-white">
        <div className="absolute inset-0 bg-slate-50/30"></div>
        <div className="relative max-w-7xl mx-auto px-8 pt-24 pb-16">
          <div className="text-center">
            <h1 className="text-5xl font-bold tracking-tight text-slate-900 mb-6">
              Custom Lead Scraping
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto font-light leading-relaxed">
              Get precisely targeted leads with our custom scraping service. 
              Perfect for specific niches, locations, or unique business requirements.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-8 py-16">
        <Card className="overflow-hidden border-0 shadow-xl bg-white">
          <CardContent className="p-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-8">
              Custom Lead Scraping Service
            </h2>
            
            <div className="grid md:grid-cols-2 gap-12 mb-8">
              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-6">What You Get:</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-slate-900 mt-0.5 flex-shrink-0" />
                    <p className="text-slate-600 leading-relaxed">
                      Target specific geographic areas down to the neighborhood level
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Filter className="w-5 h-5 text-slate-900 mt-0.5 flex-shrink-0" />
                    <p className="text-slate-600 leading-relaxed">
                      Filter by business size, years in operation, or revenue
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Target className="w-5 h-5 text-slate-900 mt-0.5 flex-shrink-0" />
                    <p className="text-slate-600 leading-relaxed">
                      Focus on specific roofing specialties (residential, commercial, repairs)
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Building className="w-5 h-5 text-slate-900 mt-0.5 flex-shrink-0" />
                    <p className="text-slate-600 leading-relaxed">
                      Include additional contact details and business information
                    </p>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-6">How It Works:</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-slate-900 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">1</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Purchase custom lead scraping service
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-slate-900 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">2</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Fill out detailed requirements form after checkout
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-slate-900 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">3</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Receive your custom lead list within 3-5 business days
                    </p>
                  </div>
                </div>
                
                <div className="bg-slate-50 rounded-xl p-6 mt-6">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    After checkout, you'll fill out a detailed form with your specific search criteria and requirements.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="border-t border-slate-200 pt-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <div className="text-slate-900 mb-2">
                    <span className="text-4xl font-bold">$1,997</span>
                    <span className="text-slate-500 ml-3 text-lg">one-time</span>
                  </div>
                  <p className="text-sm text-slate-500">
                    Specify your exact requirements after checkout
                  </p>
                </div>
                
                <Button asChild size="lg" className="bg-slate-900 text-white px-8 py-3 font-medium">
                  <a 
                    href={`https://buy.stripe.com/14A4gyes3gWQbD8eNv8Zq03?prefilled_email=${user?.email || ''}&metadata[service]=custom-leads`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Get Custom Leads
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Back to Packs */}
        <div className="bg-white rounded-xl p-8 text-center mt-12">
          <h3 className="text-2xl font-bold text-slate-900 mb-3">
            Looking for Standard Lead Packs?
          </h3>
          <p className="text-slate-600 mb-6">
            Browse our pre-built lead packs for major regions and get instant access to roofer contacts.
          </p>
          <Button asChild variant="outline" size="lg" className="border-slate-300 text-slate-900">
            <Link href="/leads/packs">
              View Lead Packs
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}