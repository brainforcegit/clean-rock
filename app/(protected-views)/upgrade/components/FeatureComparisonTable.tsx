'use client'

import React from 'react'
import { Check, X } from 'lucide-react'
import Link from 'next/link'
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
interface FeatureComparisonTableProps {
  className?: string
}

interface FeatureCategory {
  name: string
  features: Feature[]
}

interface Feature {
  name: string
  starter: string | boolean
  professional: string | boolean
  enterprise: string | boolean
}

const featureCategories: FeatureCategory[] = [
  {
    name: "Growth",
    features: [
      {
        name: "One-click launch 350+ citations (rank higher on Google Maps)",
        starter: "1 Location",
        professional: "Unlimited",
        enterprise: "Unlimited"
      },
      {
        name: "Directory Citations",
        starter: "350+ citations",
        professional: "350+ citations",
        enterprise: "350+ citations"
      },
      {
        name: "One-click Submissions",
        starter: true,
        professional: true,
        enterprise: true
      },
      {
        name: "Citation Dashboard",
        starter: true,
        professional: true,
        enterprise: true
      },
      {
        name: "Bulk Edit/Delete",
        starter: true,
        professional: true,
        enterprise: true
      },
      {
        name: "Local Boosts",
        starter: false,
        professional: "$50 (50% off)",
        enterprise: "Unlimited Businesses (100% off)"
      }
    ]
  },
  {
    name: "Google Business Profile",
    features: [
      {
        name: "GBP AI Autopilot",
        starter: false,
        professional: true,
        enterprise: true
      },
      {
        name: "Review Management",
        starter: false,
        professional: true,
        enterprise: true
      },
      {
        name: "Post Automation",
        starter: false,
        professional: true,
        enterprise: true
      }
    ]
  },
  {
    name: "Lead Generation",
    features: [
      {
        name: "LocalLeads Access",
        starter: false,
        professional: true,
        enterprise: true
      },
      {
        name: "Lead Search & Filtering",
        starter: false,
        professional: "Basic",
        enterprise: "Advanced"
      },
      {
        name: "CSV Export",
        starter: false,
        professional: true,
        enterprise: true
      },
      {
        name: "Lead Enrichment",
        starter: false,
        professional: false,
        enterprise: true
      }
    ]
  },
  {
    name: "Advanced Features",
    features: [
      {
        name: "Organic CTR Campaigns",
        starter: false,
        professional: "Limited (Coming Soon)",
        enterprise: "Unlimited (Coming Soon)"
      },
      {
        name: "LocalAgent AI Email",
        starter: false,
        professional: "Coming Soon",
        enterprise: "Coming Soon"
      },
      {
        name: "Review Booster - Farm 5 star reviews on autopilot",
        starter: false,
        professional: "New",
        enterprise: "New"
      },
      {
        name: "API Access",
        starter: false,
        professional: false,
        enterprise: true
      },
      {
        name: "Custom Integrations",
        starter: false,
        professional: false,
        enterprise: true
      },
      {
        name: "Dedicated Account Manager",
        starter: false,
        professional: true,
        enterprise: true
      }
    ]
  }
]

const renderFeatureValue = (value: string | boolean) => {
  if (value === true) {
    return <Check className="h-4 w-4 text-green-600 mx-auto" />
  }
  if (value === false) {
    return <X className="h-4 w-4 text-gray-400 mx-auto" />
  }
  if (typeof value === 'string') {
    if (value.includes('Coming Soon')) {
      return (
        <div className="text-center">
          <span className="text-sm text-gray-900">{value.replace(' (Coming Soon)', '')}</span>
          <div className="text-xs text-gray-500 mt-1">Coming Soon</div>
        </div>
      )
    }
    if (value === 'New') {
      return (
        <div className="text-center">
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gradient-to-r from-yellow-600 to-amber-500 text-white">NEW</span>
        </div>
      )
    }
    return <span className="text-sm text-center block text-gray-900">{value}</span>
  }
  return null
}

export default function FeatureComparisonTable({ className }: FeatureComparisonTableProps) {

  return (
    <div className={`w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>
      
      <div className="bg-white rounded-lg overflow-hidden border border-gray-100 shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-100 bg-gray-50 sticky top-0">
                <TableHead className="text-gray-900 font-semibold min-w-[200px] sm:w-1/3"></TableHead>
                <TableHead className="text-center text-gray-900 font-semibold min-w-[120px]">Starter</TableHead>
                <TableHead className="text-center text-gray-900 font-semibold min-w-[120px]">Professional</TableHead>
                <TableHead className="text-center text-gray-900 font-semibold min-w-[120px]">Enterprise</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {featureCategories.map((category, categoryIndex) => (
                <React.Fragment key={categoryIndex}>
                  <TableRow className="border-gray-100 bg-gray-50/40">
                    <TableCell colSpan={4} className="py-2 sm:py-3">
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900">{category.name}</h3>
                    </TableCell>
                  </TableRow>
                  
                  {category.features.map((feature, featureIndex) => (
                    <TableRow key={featureIndex} className="border-gray-100 hover:bg-gray-50 transition-colors">
                      <TableCell className="text-gray-900 font-medium py-2 sm:py-3 text-sm sm:text-base">
                        {feature.name}
                      </TableCell>
                      <TableCell className="text-center py-2 sm:py-3">
                        {renderFeatureValue(feature.starter)}
                      </TableCell>
                      <TableCell className="text-center py-2 sm:py-3">
                        {renderFeatureValue(feature.professional)}
                      </TableCell>
                      <TableCell className="text-center py-2 sm:py-3">
                        {renderFeatureValue(feature.enterprise)}
                      </TableCell>
                    </TableRow>
                  ))}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
