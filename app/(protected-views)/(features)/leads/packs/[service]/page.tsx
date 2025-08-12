"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { Home, Wrench, Zap, Droplets, Car, Hammer, Bug, TreePine, Waves, Shield, Scale, DollarSign, UserCheck, Heart, Stethoscope, Eye, Smile, Building, MapPin, Search, TrendingUp, Monitor, Video, FileText, Trash2, Sparkles, Scissors, Truck, Sun, Users2, Church, Dumbbell, Users, ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { serviceSlugMap } from "@/lib/data/services-map";
import { cf } from "@/lib/cf"

//we should mention in the page that they get every commercial cleaning company in our database in US, UK, CA, AUS, and NZ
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

const serviceDetails: { [key: string]: { description: string; benefits: string[]; additionalInfo: string } } = {
  "Roofing Companies": {
    description: "Professional roofing contractors for residential and commercial projects",
    benefits: [
      "Access every roofing company in our database across US, UK, CA, AUS, and NZ",
      "Target contractors with proven track records in your area",
      "Include contact info for decision makers and business owners",
      "Filter by residential vs commercial specialization",
      "Get verified phone numbers and email addresses"
    ],
    additionalInfo: "Perfect for suppliers, insurance companies, and complementary service providers looking to connect with established roofing professionals."
  },
  "Concrete Contractors": {
    description: "Concrete installation, repair, and decorative concrete specialists",
    benefits: [
      "Access every concrete contractor in our database across US, UK, CA, AUS, and NZ",
      "Connect with contractors handling residential and commercial projects",
      "Target specialists in decorative concrete, driveways, and foundations",
      "Access verified contact information for business owners",
      "Filter by project size and specialization"
    ],
    additionalInfo: "Ideal for material suppliers, equipment rental companies, and related construction services."
  },
  "HVAC Companies": {
    description: "Heating, cooling, repair and installation professionals",
    benefits: [
      "Access every HVAC company in our database across US, UK, CA, AUS, and NZ",
      "Reach HVAC contractors serving residential and commercial markets",
      "Target installation specialists vs repair-focused businesses",
      "Access verified phone numbers and email addresses",
      "Filter by service area and company size"
    ],
    additionalInfo: "Perfect for equipment distributors, parts suppliers, and complementary home service providers."
  },
  "Plumbing Companies": {
    description: "Licensed plumbers for residential and commercial plumbing services",
    benefits: [
      "Access every plumbing company in our database across US, UK, CA, AUS, and NZ",
      "Connect with licensed plumbing contractors in your target areas",
      "Access emergency and scheduled service providers",
      "Get verified contact info for business owners and decision makers",
      "Filter by residential vs commercial focus"
    ],
    additionalInfo: "Ideal for plumbing supply companies, equipment manufacturers, and related home service businesses."
  },
  "Electricians": {
    description: "Certified electrical contractors for all electrical needs",
    benefits: [
      "Access every electrical contractor in our database across US, UK, CA, AUS, and NZ",
      "Target licensed electrical contractors and master electricians",
      "Connect with residential and commercial service providers",
      "Access verified phone numbers and business contact information",
      "Filter by specialization and service offerings"
    ],
    additionalInfo: "Perfect for electrical supply companies, equipment distributors, and complementary service providers."
  },
  "Commercial Cleaning Companies": {
    description: "Professional commercial and office cleaning services",
    benefits: [
      "Access every commercial cleaning company in our database across US, UK, CA, AUS, and NZ",
      "Target established commercial cleaning contractors",
      "Connect with office, medical, and industrial cleaning specialists",
      "Access verified contact information for business owners",
      "Filter by service type and client focus"
    ],
    additionalInfo: "Ideal for cleaning supply distributors, equipment companies, and facility management services."
  },
  "Garage Door Repair": {
    description: "Garage door installation, repair, and maintenance specialists",
    benefits: [
      "Access every garage door company in our database across US, UK, CA, AUS, and NZ",
      "Connect with installation and repair specialists",
      "Target residential and commercial service providers",
      "Access verified contact information for business owners",
      "Filter by service type and geographic area"
    ],
    additionalInfo: "Perfect for garage door manufacturers, parts suppliers, and related home service businesses."
  },
  "Pest Control": {
    description: "Professional pest control and extermination services",
    benefits: [
      "Access every pest control company in our database across US, UK, CA, AUS, and NZ",
      "Connect with residential and commercial extermination services",
      "Target specialists in termite, rodent, and general pest control",
      "Access verified phone numbers and business contact information",
      "Filter by service specialization and coverage area"
    ],
    additionalInfo: "Ideal for pest control product suppliers, equipment manufacturers, and chemical distributors."
  },
  "Landscaping / Tree Removal": {
    description: "Landscaping design, maintenance, and tree removal services",
    benefits: [
      "Access every landscaping company in our database across US, UK, CA, AUS, and NZ",
      "Connect with landscape design and maintenance professionals",
      "Target tree removal and arborist specialists",
      "Access verified contact information for business owners",
      "Filter by residential vs commercial focus"
    ],
    additionalInfo: "Perfect for equipment suppliers, nurseries, and outdoor service providers."
  },
  "Personal Injury / Accident Lawyers": {
    description: "Legal representation for personal injury and accident cases",
    benefits: [
      "Access every personal injury law firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with established personal injury attorneys",
      "Target specialists in auto accidents, slip and fall, and medical malpractice",
      "Access verified phone numbers and email addresses",
      "Filter by practice area and case types"
    ],
    additionalInfo: "Ideal for legal service providers, medical professionals, and case management companies."
  },
  "Dentists": {
    description: "General dentistry, cosmetic dentistry, and dental implant specialists",
    benefits: [
      "Access every dental practice in our database across US, UK, CA, AUS, and NZ",
      "Connect with general dentists and specialty practitioners",
      "Target cosmetic dentistry and implant specialists",
      "Access verified contact information for practice owners",
      "Filter by practice type and specialization"
    ],
    additionalInfo: "Perfect for dental supply companies, equipment manufacturers, and healthcare service providers."
  },
  "Realtors": {
    description: "Real estate agents with hyperlocal market expertise",
    benefits: [
      "Access every real estate agent in our database across US, UK, CA, AUS, and NZ",
      "Connect with top-performing agents in specific markets",
      "Target residential and commercial real estate specialists",
      "Access verified phone numbers and email addresses",
      "Filter by market area and property specialization"
    ],
    additionalInfo: "Ideal for mortgage lenders, home service providers, and real estate technology companies."
  },
  "Pool Installation / Maintenance": {
    description: "Swimming pool installation, cleaning, and maintenance",
    benefits: [
      "Access every pool service company in our database across US, UK, CA, AUS, and NZ",
      "Connect with installation and maintenance specialists",
      "Target residential and commercial pool service providers",
      "Access verified contact information for business owners",
      "Filter by service type and geographic area"
    ],
    additionalInfo: "Perfect for pool equipment suppliers, chemical distributors, and related outdoor service businesses."
  },
  "Water Damage Restoration": {
    description: "Emergency water damage cleanup and restoration services",
    benefits: [
      "Access every water damage restoration company in our database across US, UK, CA, AUS, and NZ",
      "Connect with 24/7 emergency response teams",
      "Target certified restoration specialists",
      "Access verified phone numbers and emergency contact information",
      "Filter by service area and response time"
    ],
    additionalInfo: "Ideal for insurance companies, property management firms, and emergency service networks."
  },
  "DUI / Criminal Defense Lawyers": {
    description: "Criminal defense attorneys specializing in DUI and criminal law",
    benefits: [
      "Access every criminal defense law firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with DUI and criminal defense specialists",
      "Target attorneys with proven track records",
      "Access verified phone numbers and email addresses",
      "Filter by practice area and case types"
    ],
    additionalInfo: "Perfect for legal service providers, bail bond companies, and court reporting services."
  },
  "Immigration Lawyers": {
    description: "Immigration attorneys for visa, citizenship, and immigration matters",
    benefits: [
      "Access every immigration law firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with visa and citizenship specialists",
      "Target attorneys experienced in complex immigration cases",
      "Access verified contact information for attorneys",
      "Filter by language capabilities and specialization"
    ],
    additionalInfo: "Ideal for translation services, international business consultants, and relocation services."
  },
  "Family / Divorce Lawyers": {
    description: "Family law attorneys for divorce, custody, and family legal issues",
    benefits: [
      "Access every family law firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with divorce and custody specialists",
      "Target attorneys with mediation experience",
      "Access verified phone numbers and email addresses",
      "Filter by practice focus and case types"
    ],
    additionalInfo: "Perfect for mediation services, counseling providers, and financial planning services."
  },
  "Bankruptcy Lawyers": {
    description: "Bankruptcy attorneys for debt relief and financial restructuring",
    benefits: [
      "Access every bankruptcy law firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with Chapter 7 and Chapter 13 specialists",
      "Target attorneys experienced in business and personal bankruptcy",
      "Access verified contact information for attorneys",
      "Filter by bankruptcy type and client focus"
    ],
    additionalInfo: "Ideal for credit counseling services, financial advisors, and debt management companies."
  },
  "Estate Planning Lawyers": {
    description: "Estate planning attorneys for wills, trusts, and estate matters",
    benefits: [
      "Access every estate planning law firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with trust and estate specialists",
      "Target attorneys experienced in complex estate planning",
      "Access verified phone numbers and email addresses",
      "Filter by specialization and client demographics"
    ],
    additionalInfo: "Perfect for financial planners, wealth management firms, and tax professionals."
  },
  "Accountants / Tax Consultants": {
    description: "Professional accounting and tax preparation services",
    benefits: [
      "Access every accounting firm in our database across US, UK, CA, AUS, and NZ",
      "Connect with CPAs and tax specialists",
      "Target firms serving small businesses and individuals",
      "Access verified contact information for partners",
      "Filter by service offerings and industry focus"
    ],
    additionalInfo: "Ideal for bookkeeping software companies, financial service providers, and business consultants."
  },
  "Chiropractors": {
    description: "Chiropractic care for back pain, neck pain, and spinal health",
    benefits: [
      "Access every chiropractic clinic in our database across US, UK, CA, AUS, and NZ",
      "Connect with licensed chiropractors",
      "Target practices with specializations",
      "Access verified phone numbers and email addresses",
      "Filter by treatment methods and patient focus"
    ],
    additionalInfo: "Perfect for medical equipment suppliers, practice management software, and health insurance providers."
  },
  "Physical Therapists": {
    description: "Physical therapy and rehabilitation services",
    benefits: [
      "Access every physical therapy clinic in our database across US, UK, CA, AUS, and NZ",
      "Connect with licensed physical therapists",
      "Target sports medicine and rehabilitation specialists",
      "Access verified contact information for clinic owners",
      "Filter by specialization and treatment focus"
    ],
    additionalInfo: "Ideal for rehabilitation equipment suppliers, medical device companies, and healthcare networks."
  },
  "Med Spas / Botox / Laser Clinics": {
    description: "Medical spas offering Botox, laser treatments, and aesthetic services",
    benefits: [
      "Access every med spa in our database across US, UK, CA, AUS, and NZ",
      "Connect with aesthetic medicine providers",
      "Target clinics offering specific treatments",
      "Access verified phone numbers and email addresses",
      "Filter by services offered and price points"
    ],
    additionalInfo: "Perfect for aesthetic equipment suppliers, pharmaceutical companies, and training providers."
  },
  "Dermatologists": {
    description: "Skin care specialists and dermatological treatments",
    benefits: [
      "Access every dermatology practice in our database across US, UK, CA, AUS, and NZ",
      "Connect with board-certified dermatologists",
      "Target cosmetic and medical dermatology practices",
      "Access verified contact information for physicians",
      "Filter by specialization and procedures offered"
    ],
    additionalInfo: "Ideal for pharmaceutical companies, skincare product manufacturers, and medical equipment suppliers."
  },
  "Orthodontists": {
    description: "Orthodontic treatment including braces and Invisalign",
    benefits: [
      "Access every orthodontic practice in our database across US, UK, CA, AUS, and NZ",
      "Connect with certified orthodontists",
      "Target practices offering specific treatment options",
      "Access verified phone numbers and email addresses",
      "Filter by technology used and patient demographics"
    ],
    additionalInfo: "Perfect for orthodontic suppliers, dental labs, and practice management software companies."
  },
  "Podiatrists": {
    description: "Foot and ankle specialists for podiatric care",
    benefits: [
      "Access every podiatry practice in our database across US, UK, CA, AUS, and NZ",
      "Connect with licensed podiatrists",
      "Target sports medicine and diabetic care specialists",
      "Access verified contact information for practitioners",
      "Filter by specialization and treatment focus"
    ],
    additionalInfo: "Ideal for orthotic manufacturers, medical supply companies, and diabetic care providers."
  },
  "Property Management Companies": {
    description: "Professional property management for rental properties",
    benefits: [
      "Access every property management company in our database across US, UK, CA, AUS, and NZ",
      "Connect with residential and commercial property managers",
      "Target companies managing specific property types",
      "Access verified phone numbers and email addresses",
      "Filter by portfolio size and geographic coverage"
    ],
    additionalInfo: "Perfect for maintenance service providers, property software companies, and real estate investors."
  },
  "Home Inspectors": {
    description: "Professional home inspection services for buyers and sellers",
    benefits: [
      "Access every home inspection company in our database across US, UK, CA, AUS, and NZ",
      "Connect with certified home inspectors",
      "Target inspectors with specific certifications",
      "Access verified contact information for inspectors",
      "Filter by service area and inspection types"
    ],
    additionalInfo: "Ideal for real estate agencies, home warranty companies, and contractor referral services."
  },
  "Real Estate Investors": {
    description: "We buy houses - cash home buyers and real estate investors",
    benefits: [
      "Access every real estate investment company in our database across US, UK, CA, AUS, and NZ",
      "Connect with cash home buyers and fix-and-flip investors",
      "Target investors focusing on specific property types",
      "Access verified phone numbers and email addresses",
      "Filter by investment strategy and market focus"
    ],
    additionalInfo: "Perfect for wholesalers, hard money lenders, and property data providers."
  },
  "IT Services / MSPs": {
    description: "Managed Service Providers and IT support companies",
    benefits: [
      "Access every MSP in our database across US, UK, CA, AUS, and NZ",
      "Connect with managed IT service providers",
      "Target companies serving specific industries",
      "Access verified contact information for decision makers",
      "Filter by service offerings and company size"
    ],
    additionalInfo: "Ideal for software vendors, hardware suppliers, and cybersecurity companies."
  },
  "Security Companies": {
    description: "CCTV installation, alarm systems, and security services",
    benefits: [
      "Access every security company in our database across US, UK, CA, AUS, and NZ",
      "Connect with commercial and residential security providers",
      "Target companies offering specific security solutions",
      "Access verified phone numbers and email addresses",
      "Filter by service type and coverage area"
    ],
    additionalInfo: "Perfect for security equipment manufacturers, monitoring services, and insurance companies."
  },
  "Sign Companies": {
    description: "Custom signage design, manufacturing, and installation",
    benefits: [
      "Access every sign company in our database across US, UK, CA, AUS, and NZ",
      "Connect with custom sign manufacturers",
      "Target companies specializing in specific sign types",
      "Access verified contact information for owners",
      "Filter by capabilities and market focus"
    ],
    additionalInfo: "Ideal for material suppliers, LED manufacturers, and graphic design services."
  },
  "Junk Removal": {
    description: "Professional junk removal and hauling services",
    benefits: [
      "Access every junk removal company in our database across US, UK, CA, AUS, and NZ",
      "Connect with residential and commercial hauling services",
      "Target eco-friendly and donation-focused companies",
      "Access verified phone numbers and email addresses",
      "Filter by service area and disposal methods"
    ],
    additionalInfo: "Perfect for waste management companies, recycling facilities, and property management firms."
  },
  "Car Detailing": {
    description: "Mobile and shop-based auto detailing services",
    benefits: [
      "Access every car detailing business in our database across US, UK, CA, AUS, and NZ",
      "Connect with mobile and fixed-location detailers",
      "Target high-end and fleet detailing services",
      "Access verified contact information for owners",
      "Filter by service type and price point"
    ],
    additionalInfo: "Ideal for detailing product suppliers, equipment manufacturers, and auto dealerships."
  },
  "Auto Body / Collision Repair": {
    description: "Collision repair and auto body restoration services",
    benefits: [
      "Access every auto body shop in our database across US, UK, CA, AUS, and NZ",
      "Connect with certified collision repair centers",
      "Target shops with specific manufacturer certifications",
      "Access verified phone numbers and email addresses",
      "Filter by certifications and insurance partnerships"
    ],
    additionalInfo: "Perfect for auto parts suppliers, paint manufacturers, and insurance companies."
  },
  "Transmission Shops": {
    description: "Transmission repair and replacement specialists",
    benefits: [
      "Access every transmission shop in our database across US, UK, CA, AUS, and NZ",
      "Connect with transmission repair specialists",
      "Target shops with specific expertise",
      "Access verified contact information for shop owners",
      "Filter by services offered and vehicle specialization"
    ],
    additionalInfo: "Ideal for transmission parts suppliers, fluid manufacturers, and automotive tool companies."
  },
  "Towing Companies": {
    description: "24/7 towing and roadside assistance services",
    benefits: [
      "Access every towing company in our database across US, UK, CA, AUS, and NZ",
      "Connect with emergency towing providers",
      "Target companies with specific equipment capabilities",
      "Access verified phone numbers and dispatch contacts",
      "Filter by service area and response capabilities"
    ],
    additionalInfo: "Perfect for auto clubs, insurance companies, and fleet management services."
  },
  "Windshield / Auto Glass Repair": {
    description: "Auto glass repair and windshield replacement",
    benefits: [
      "Access every auto glass shop in our database across US, UK, CA, AUS, and NZ",
      "Connect with mobile and shop-based glass repair services",
      "Target certified installation specialists",
      "Access verified contact information for owners",
      "Filter by mobile service availability and insurance partnerships"
    ],
    additionalInfo: "Ideal for glass manufacturers, adhesive suppliers, and insurance companies."
  },
  "Senior Home Care Services": {
    description: "In-home care services for seniors and elderly",
    benefits: [
      "Access every senior care agency in our database across US, UK, CA, AUS, and NZ",
      "Connect with licensed home care providers",
      "Target agencies with specific care specializations",
      "Access verified phone numbers and email addresses",
      "Filter by services offered and care levels"
    ],
    additionalInfo: "Perfect for medical equipment suppliers, healthcare software companies, and senior living communities."
  },
  "Solar Panel Installers": {
    description: "Solar panel installation and renewable energy solutions",
    benefits: [
      "Access every solar installation company in our database across US, UK, CA, AUS, and NZ",
      "Connect with residential and commercial solar installers",
      "Target certified installation professionals",
      "Access verified contact information for decision makers",
      "Filter by project size and geographic coverage"
    ],
    additionalInfo: "Ideal for solar panel manufacturers, financing companies, and energy consultants."
  },
  "Custom Home Builders": {
    description: "Custom home construction and luxury home builders",
    benefits: [
      "Access every custom home builder in our database across US, UK, CA, AUS, and NZ",
      "Connect with luxury and custom home specialists",
      "Target builders in specific price ranges",
      "Access verified phone numbers and email addresses",
      "Filter by project size and architectural style"
    ],
    additionalInfo: "Perfect for building material suppliers, architects, and interior designers."
  },
  "Wedding Venues": {
    description: "Wedding venues and event space rental businesses",
    benefits: [
      "Access every wedding venue in our database across US, UK, CA, AUS, and NZ",
      "Connect with venue owners and event coordinators",
      "Target venues with specific capacities and amenities",
      "Access verified contact information for booking managers",
      "Filter by venue type and price range"
    ],
    additionalInfo: "Ideal for wedding vendors, catering companies, and event planning services."
  },
  "Funeral Homes": {
    description: "Funeral services and memorial service providers",
    benefits: [
      "Access every funeral home in our database across US, UK, CA, AUS, and NZ",
      "Connect with funeral directors and owners",
      "Target independent and chain funeral homes",
      "Access verified phone numbers and email addresses",
      "Filter by services offered and facility features"
    ],
    additionalInfo: "Perfect for casket manufacturers, memorial product suppliers, and pre-need insurance providers."
  },
  "Martial Arts / Niche Gyms": {
    description: "Specialized fitness centers and martial arts studios",
    benefits: [
      "Access every martial arts studio and niche gym in our database across US, UK, CA, AUS, and NZ",
      "Connect with studio owners and head instructors",
      "Target specific martial arts disciplines and fitness niches",
      "Access verified contact information for decision makers",
      "Filter by discipline type and membership size"
    ],
    additionalInfo: "Ideal for fitness equipment suppliers, martial arts gear manufacturers, and membership software companies."
  }
};

export default function ServicePage() {
  const { user } = useAuth();
  const params = useParams();
  const slug = params.service as string;
  
  const serviceName = serviceSlugMap[slug];
  
  if (!serviceName) {
    notFound();
  }
  
  const serviceInfo = serviceDetails[serviceName];
  
  if (!serviceInfo) {
    notFound();
  }
  
  const IconComponent = getServiceIcon(serviceName);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-8 py-16 pt-10">
        {/* Header */}
        <div className="mb-12">
          <Link href="/leads/packs" className="text-slate-600 font-semibold text-sm hover:text-slate-900 mb-10 flex flex-row justify-start items-center">
             <ArrowLeft className="h-4 w-4"/>
             Back to Lead Packs
          </Link>
          
          <div className="flex items-start gap-4 mb-6">
            <div className="flex-shrink-0">
              <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center">
                {serviceName === "Commercial Cleaning Companies" ? (
                  <img 
                    src={cf("/images/leads/clean.png")} 
                    alt="Cleaning" 
                    className="h-8 w-8"
                  />
                ) : (
                  <IconComponent className="h-8 w-8 text-white" />
                )}
              </div>
            </div>
            <div>
              <h1 className="text-4xl font-bold text-slate-900 mb-3">
                {serviceName} Leads
              </h1>
              <p className="text-xl text-slate-600 font-light leading-relaxed">
                {serviceInfo.description}
              </p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mb-12">
          <div className="p-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-8">
              Premium Lead Database Access
            </h2>
            
            <div className="grid md:grid-cols-2 gap-12 mb-8">
              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-6">What You Get:</h3>
                <div className="space-y-4">
                  {serviceInfo.benefits.map((benefit, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-slate-900 rounded-full mt-2 flex-shrink-0"></div>
                      <p className="text-slate-600 leading-relaxed">{benefit}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-6">Perfect For:</h3>
                <p className="text-slate-600 leading-relaxed mb-6">
                  {serviceInfo.additionalInfo}
                </p>
                
                <div className="bg-slate-50 rounded-xl p-6">
                  <h4 className="font-bold text-slate-900 mb-3">Database Coverage:</h4>
                  <ul className="text-sm text-slate-600 space-y-2">
                    <li>• <strong>Complete database access</strong> - Every {serviceName.toLowerCase()} in our system</li>
                    <li>• <strong>Global coverage:</strong> United States, United Kingdom, Canada, Australia, and New Zealand</li>
                    <li>• Triple-verified contact information</li>
                    <li>• Business owner and decision maker details</li>
                    <li>• Complete company profiles with location targeting</li>
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="border-t border-slate-200 pt-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <div className="text-slate-900 mb-2">
                    <span className="text-4xl font-bold">$997</span>
                    <span className="text-slate-500 ml-3 text-lg">one-time access</span>
                  </div>
                  <p className="text-sm text-slate-500">
                    Configure your target location after checkout
                  </p>
                </div>
                
                <Button asChild size="lg" className="bg-slate-900 text-white px-8 py-3 font-medium">
                  <a 
                    href={`https://buy.stripe.com/00wfZgbfR4a4bD834N8Zq02?prefilled_email=${user?.email || ''}&metadata[service]=${encodeURIComponent(serviceName)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Access {serviceName} Leads
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Back to Packs */}
        <div className="bg-white rounded-xl p-8 text-center">
          <h3 className="text-2xl font-bold text-slate-900 mb-3">
            Looking for Other Industries?
          </h3>
          <p className="text-slate-600 mb-6">
            Browse our complete collection of verified lead databases across all major business categories.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild variant="outline" size="lg" className="border-slate-300 text-slate-900">
              <Link href="/leads/packs">
                View All Lead Packs
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-blue-300 text-blue-900">
              <Link href="/leads/orders">
                View Your Orders
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
