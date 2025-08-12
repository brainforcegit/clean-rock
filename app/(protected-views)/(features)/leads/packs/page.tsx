"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { ArrowRight, CheckCircle, MessageSquare, Clock, Users, Target, Home, Wrench, Zap, Droplets, Car, Hammer, Bug, TreePine, Waves, Shield, Scale, DollarSign, UserCheck, Heart, Stethoscope, Eye, Smile, Building, MapPin, Search, TrendingUp, Monitor, Video, FileText, Trash2, Sparkles, Scissors, Truck, Sun, Users2, Church, Dumbbell, Receipt } from "lucide-react";
import { LeadsService } from "@/lib/api/generated";
import type { LeadCredit } from "@/lib/api/generated";
import { cf } from "@/lib/cf"

const getDealSize = (serviceName: string): string => {
  const dealSizes: { [key: string]: string } = {
    // Home Services
    "Roofing Companies": "$8,000 - $25,000",
    "Concrete Contractors": "$5,000 - $20,000",
    "HVAC Companies": "$3,000 - $15,000",
    "Plumbing Companies": "$500 - $5,000",
    "Electricians": "$500 - $8,000",
    "Garage Door Repair": "$500 - $3,000",
    "Pest Control": "$300 - $2,000",
    "Landscaping / Tree Removal": "$1,000 - $10,000",
    "Pool Installation / Maintenance": "$10,000 - $50,000",
    "Water Damage Restoration": "$2,000 - $15,000",
    
    // Legal & Financial
    "Personal Injury / Accident Lawyers": "$5,000 - $50,000",
    "DUI / Criminal Defense Lawyers": "$3,000 - $15,000",
    "Immigration Lawyers": "$2,000 - $10,000",
    "Family / Divorce Lawyers": "$3,000 - $20,000",
    "Bankruptcy Lawyers": "$1,500 - $5,000",
    "Estate Planning Lawyers": "$2,000 - $10,000",
    "Accountants / Tax Consultants": "$500 - $5,000",
    
    // Medical & Wellness
    "Dentists": "$500 - $5,000",
    "Chiropractors": "$1,000 - $5,000",
    "Physical Therapists": "$1,000 - $3,000",
    "Med Spas / Botox / Laser Clinics": "$2,000 - $10,000",
    "Dermatologists": "$500 - $3,000",
    "Orthodontists": "$3,000 - $8,000",
    "Podiatrists": "$500 - $2,000",
    
    // Real Estate & Property
    "Property Management Companies": "$1,000 - $5,000/mo",
    "Realtors": "$10,000 - $500,000",
    "Home Inspectors": "$300 - $600",
    "Real Estate Investors": "$50,000 - $500,000",
    
    // Specialty & B2B Services
    "Commercial Cleaning Companies": "$500 - $5,000/mo",
    "IT Services / MSPs": "$1,000 - $10,000/mo",
    "Security Companies": "$2,000 - $20,000",
    "Sign Companies": "$500 - $10,000",
    "Junk Removal": "$200 - $2,000",
    "Car Detailing": "$100 - $500",
    
    // Auto Services
    "Auto Body / Collision Repair": "$1,000 - $10,000",
    "Transmission Shops": "$2,000 - $5,000",
    "Towing Companies": "$100 - $500",
    "Windshield / Auto Glass Repair": "$200 - $800",
    
    // Premium Niches
    "Senior Home Care Services": "$2,000 - $5,000/mo",
    "Solar Panel Installers": "$15,000 - $40,000",
    "Custom Home Builders": "$200,000 - $1,000,000",
    "Wedding Venues": "$5,000 - $20,000",
    "Funeral Homes": "$5,000 - $15,000",
    "Martial Arts / Niche Gyms": "$100 - $300/mo"
  };
  
  return dealSizes[serviceName] || "$1,000 - $10,000";
};

const getServiceIcon = (serviceName: string) => {
  const iconMap: { [key: string]: any } = {
    "Roofing Companies": Home,
    "Concrete Contractors": Hammer,
    "HVAC Companies": Wrench,
    "Plumbing Companies": Droplets,
    "Electricians": Zap,
    "Garage Door Repair": Car,
    "Pest Control": Bug,
    "Landscaping / Tree Removal": TreePine,
    "Pool Installation / Maintenance": Waves,
    "Water Damage Restoration": Shield,
    "Personal Injury / Accident Lawyers": Scale,
    "DUI / Criminal Defense Lawyers": Shield,
    "Immigration Lawyers": Users,
    "Family / Divorce Lawyers": Heart,
    "Bankruptcy Lawyers": DollarSign,
    "Estate Planning Lawyers": FileText,
    "Accountants / Tax Consultants": DollarSign,
    "Dentists": Smile,
    "Chiropractors": UserCheck,
    "Physical Therapists": Heart,
    "Med Spas / Botox / Laser Clinics": Sparkles,
    "Dermatologists": Eye,
    "Orthodontists": Smile,
    "Podiatrists": Stethoscope,
    "Property Management Companies": Building,
    "Realtors": MapPin,
    "Home Inspectors": Search,
    "Real Estate Investors": TrendingUp,
    "Commercial Cleaning Companies": Sparkles,
    "IT Services / MSPs": Monitor,
    "Security Companies": Video,
    "Sign Companies": FileText,
    "Junk Removal": Trash2,
    "Car Detailing": Car,
    "Auto Body / Collision Repair": Wrench,
    "Transmission Shops": Wrench,
    "Towing Companies": Truck,
    "Windshield / Auto Glass Repair": Car,
    "Senior Home Care Services": Users2,
    "Solar Panel Installers": Sun,
    "Custom Home Builders": Home,
    "Wedding Venues": Church,
    "Funeral Homes": Church,
    "Martial Arts / Niche Gyms": Dumbbell
  };

  return iconMap[serviceName] || Building;
};

const businessCategories = [
  {
    category: "Home Services",
    services: [
      { name: "Roofing Companies", description: "Professional roofing contractors for residential and commercial projects" },
      { name: "Concrete Contractors", description: "Concrete installation, repair, and decorative concrete specialists" },
      { name: "HVAC Companies", description: "Heating, cooling, repair and installation professionals" },
      { name: "Plumbing Companies", description: "Licensed plumbers for residential and commercial plumbing services" },
      { name: "Electricians", description: "Certified electrical contractors for all electrical needs" },
      { name: "Garage Door Repair", description: "Garage door installation, repair, and maintenance specialists" },
      { name: "Pest Control", description: "Professional pest control and extermination services" },
      { name: "Landscaping / Tree Removal", description: "Landscaping design, maintenance, and tree removal services" },
      { name: "Pool Installation / Maintenance", description: "Swimming pool installation, cleaning, and maintenance" },
      { name: "Water Damage Restoration", description: "Emergency water damage cleanup and restoration services" }
    ]
  },
  {
    category: "Legal & Financial",
    services: [
      { name: "Personal Injury / Accident Lawyers", description: "Legal representation for personal injury and accident cases" },
      { name: "DUI / Criminal Defense Lawyers", description: "Criminal defense attorneys specializing in DUI and criminal law" },
      { name: "Immigration Lawyers", description: "Immigration attorneys for visa, citizenship, and immigration matters" },
      { name: "Family / Divorce Lawyers", description: "Family law attorneys for divorce, custody, and family legal issues" },
      { name: "Bankruptcy Lawyers", description: "Bankruptcy attorneys for debt relief and financial restructuring" },
      { name: "Estate Planning Lawyers", description: "Estate planning attorneys for wills, trusts, and estate matters" },
      { name: "Accountants / Tax Consultants", description: "Professional accounting and tax preparation services" }
    ]
  },
  {
    category: "Medical & Wellness",
    services: [
      { name: "Dentists", description: "General dentistry, cosmetic dentistry, and dental implant specialists" },
      { name: "Chiropractors", description: "Chiropractic care for back pain, neck pain, and spinal health" },
      { name: "Physical Therapists", description: "Physical therapy and rehabilitation services" },
      { name: "Med Spas / Botox / Laser Clinics", description: "Medical spas offering Botox, laser treatments, and aesthetic services" },
      { name: "Dermatologists", description: "Skin care specialists and dermatological treatments" },
      { name: "Orthodontists", description: "Orthodontic treatment including braces and Invisalign" },
      { name: "Podiatrists", description: "Foot and ankle specialists for podiatric care" }
    ]
  },
  {
    category: "Real Estate & Property",
    services: [
      { name: "Property Management Companies", description: "Professional property management for rental properties" },
      { name: "Realtors", description: "Real estate agents with hyperlocal market expertise" },
      { name: "Home Inspectors", description: "Professional home inspection services for buyers and sellers" },
      { name: "Real Estate Investors", description: "We buy houses - cash home buyers and real estate investors" }
    ]
  },
  {
    category: "Specialty & B2B Services",
    services: [
      { name: "Commercial Cleaning Companies", description: "Professional commercial and office cleaning services" },
      { name: "IT Services / MSPs", description: "Managed Service Providers and IT support companies" },
      { name: "Security Companies", description: "CCTV installation, alarm systems, and security services" },
      { name: "Sign Companies", description: "Custom signage design, manufacturing, and installation" },
      { name: "Junk Removal", description: "Professional junk removal and hauling services" },
      { name: "Car Detailing", description: "Mobile and shop-based auto detailing services" }
    ]
  },
  {
    category: "Auto Services",
    services: [
      { name: "Auto Body / Collision Repair", description: "Collision repair and auto body restoration services" },
      { name: "Transmission Shops", description: "Transmission repair and replacement specialists" },
      { name: "Towing Companies", description: "24/7 towing and roadside assistance services" },
      { name: "Windshield / Auto Glass Repair", description: "Auto glass repair and windshield replacement" }
    ]
  },
  {
    category: "Premium Niches",
    services: [
      { name: "Senior Home Care Services", description: "In-home care services for seniors and elderly" },
      { name: "Solar Panel Installers", description: "Solar panel installation and renewable energy solutions" },
      { name: "Custom Home Builders", description: "Custom home construction and luxury home builders" },
      { name: "Wedding Venues", description: "Wedding venues and event space rental businesses" },
      { name: "Funeral Homes", description: "Funeral services and memorial service providers" },
      { name: "Martial Arts / Niche Gyms", description: "Specialized fitness centers and martial arts studios" }
    ]
  }
];

export default function LeadsPacksPage() {
  const [creditBalance, setCreditBalance] = useState<LeadCredit | null>(null);
  const [loadingCredits, setLoadingCredits] = useState(true);

  useEffect(() => {
    const loadCreditBalance = async () => {
      setLoadingCredits(true);
      try {
        const balance = await LeadsService.getUserLeadCreditBalance();
        setCreditBalance(balance);
      } catch (error: any) {
        console.error('Error loading credit balance:', error);
      } finally {
        setLoadingCredits(false);
      }
    };
    loadCreditBalance();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header Section */}
      <div className="p-4 md:p-6 bg-white border-b">
        <div className="max-w-7xl mx-auto">
          {/* Title and Actions Row */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Lead Packs</h1>
              <p className="text-gray-600 mt-1">Verified local business lead lists for discerning professionals</p>
            </div>
            
            <div className="flex items-center gap-3">
              <Link href="/leads/search">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  New Search
                </Button>
              </Link>
              
              <Link href="/leads/orders">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Receipt className="h-4 w-4" />
                  Your Orders
                </Button>
              </Link>
              
              <div className="flex items-center px-2.5 py-1.5 bg-white border rounded-md shadow-sm gap-2">
                <span className="flex items-center justify-center w-6 h-6 bg-yellow-400 text-yellow-800 rounded-full text-xs font-bold">
                  $
                </span>
                <span className="font-medium text-sm">
                  {loadingCredits ? 'Loading...' : `${creditBalance?.balance || 0} credits`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-white">
        <div className="absolute inset-0 bg-slate-50/30"></div>
        <div className="relative max-w-7xl mx-auto px-8 pt-8 pb-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-3">
              Curated Lead Collections
            </h2>
            <p className="text-base text-slate-600 max-w-2xl mx-auto font-light leading-relaxed">
              Each collection contains meticulously sourced leads with complete contact information.
            </p>
            <p className="text-sm text-slate-500 mt-2">
              Need something more specific? <Link href="/leads/custom" className="text-blue-600 font-medium underline">Custom scraping available</Link>
            </p>

            {/* <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-12">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Higher Reply Rates</h3>
                <p className="text-sm text-slate-600 font-light leading-relaxed">
                  Triple-verified local leads reach real business owners and drive meaningful conversations.
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Faster Outreach</h3>
                <p className="text-sm text-slate-600 font-light leading-relaxed">
                  LocalLeads handles the prospecting and verification, so you can focus on closing deals.
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Perfect for Small Teams</h3>
                <p className="text-sm text-slate-600 font-light leading-relaxed">
                  Simple, fast platform that delivers results without complex setup or learning curves.
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">More Local Connections</h3>
                <p className="text-sm text-slate-600 font-light leading-relaxed">
                  Every lead is locally-sourced and verified, so your outreach lands with the right people.
                </p>
              </div>
            </div> */}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-8 py-16">

        {/* Lead Collections */}
        {businessCategories.map((category) => (
          <div key={category.category} className="mb-20">
            {/* Category Header */}
            <div className="mb-12">
              <h2 className="text-3xl font-bold text-slate-900 mb-3">
                {category.category}
              </h2>
              <div className="w-24 h-1 bg-blue-600"></div>
            </div>

            {/* Services Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {category.services.map((service) => {
                const IconComponent = getServiceIcon(service.name);
                return (
                  <Link key={service.name} href={`/leads/packs/${service.name.toLowerCase().replace(/\s+/g, '-').replace(/\//g, '-')}`}>
                    <Card className="card-lift overflow-hidden border-0 shadow-lg bg-white h-full flex flex-col">
                      <CardContent className="p-5 flex flex-col h-full">
                        <div className="flex flex-col h-full">
                          <div className="flex items-start gap-4 flex-1">
                            <div className="flex-shrink-0">
                              <div className=" bg-blue-600 rounded-xl flex items-center justify-center p-5">
                                {service.name === "Commercial Cleaning Companies" ? (
                                  <img
                                    src={cf("/images/leads/clean.png")}
                                    alt="Cleaning"
                                    className="h-5 w-5 object-cover"
                                  />
                                ) : (
                                  <IconComponent className="h-5 w-5 text-white flex-shrink-0" />
                                )}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2">
                                {service.name}
                              </h3>
                              <p className="text-slate-600 text-sm leading-relaxed font-light line-clamp-3 mb-3">
                                {service.description}
                              </p>
                              <div className="flex items-center gap-2 mb-4">
                                <div className="w-4 h-4 bg-blue-400/70 rounded-full flex items-center justify-center flex-shrink-0">
                                  <DollarSign className="h-2.5 w-2.5 text-white" />
                                </div>
                                <p className="text-xs text-slate-600">
                                  <span className="font-bold">Avg. deal size:</span> {getDealSize(service.name)}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="mt-auto pt-2 w-full flex justify-center items-center">
                            <span className="text-xs font-semibold hover:bg-blue-600 hover:text-white transition-all duration-100 bg-blue-600/5 text-blue-600 border border-blue-600 flex flex-row justify-center items-center px-4 py-1 rounded-md shadow-md  gap-1">
                              Get Lead Pack
                              <ArrowRight className="h-4 w-4" />
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Custom Lead Options Section - Moved to Bottom */}
        <div className="mt-24">
          <Card className="overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 shadow-2xl shadow-blue-600/60 text-white">
            <CardContent className="p-0">
              <div className="flex h-80">
                {/* Image Section - Left */}
                <div className="w-2/5 relative overflow-hidden bg-white">
                  <img
                    src={cf("/images/assets/customleads.png")}
                    alt="Custom Lead Options"
                    className="w-full h-full object-contain object-top"
                  />
                </div>

                {/* Content Section - Right */}
                <div className="w-3/5 p-12 flex flex-col justify-center">
                  <h3 className="text-3xl font-bold mb-2 tracking-tight">
                    Want something specific?
                  </h3>
                  <p className="text-blue-100 mb-8 text-lg font-normal leading-normal">
                    Our team will filter a <b className="underline underline-offset-4 px-1">hyper-specific lead list</b> tailored to your exact criteria.
                    Target by location, company size, revenue, and more. Get higher quality
                    leads that convert better.
                  </p>
                  <Button asChild variant="outline" size="lg" className="self-start bg-transparent border-white text-white hover:bg-white hover:text-blue-900 px-8 py-3 font-medium">
                    <Link href="/leads/custom" className="flex items-center gap-2">
                      Get Your Custom Lead List
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
