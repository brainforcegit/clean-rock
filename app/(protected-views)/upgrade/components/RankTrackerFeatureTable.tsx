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
interface RankTrackerFeatureTableProps {
  className?: string
}

interface FeatureCategory {
  name: string
  features: Feature[]
}

interface Feature {
  name: string
  starter: string | boolean
  business: string | boolean
  baller: string | boolean
}

const featureCategories: FeatureCategory[] = [
  {
    name: "Rank Tracking",
    features: [
      {
        name: "Monthly Credits",
        starter: "10,000",
        business: "50,000",
        baller: "150,000"
      },
      {
        name: "Credit Rollover",
        starter: false,
        business: true,
        baller: true
      },
      {
        name: "Keyword Tracking",
        starter: "Unlimited",
        business: "Unlimited",
        baller: "Unlimited"
      },
      {
        name: "Map Scans",
        starter: false,
        business: "Unlimited",
        baller: "Unlimited"
      },
      {
        name: "Automated Scans",
        starter: false,
        business: true,
        baller: true
      },
      {
        name: "Share URLs",
        starter: false,
        business: true,
        baller: true
      },
      {
        name: "White Label Reports",
        starter: false,
        business: false,
        baller: true
      },
      {
        name: "Bulk Keyword Search",
        starter: false,
        business: false,
        baller: true
      },
      {
        name: "Service Area Business Scans",
        starter: false,
        business: false,
        baller: true
      }
    ]
  },
  {
    name: "Support & Services",
    features: [
      {
        name: "VIP Support",
        starter: false,
        business: true,
        baller: true
      },
      {
        name: "1H Private Onboarding",
        starter: false,
        business: true,
        baller: true
      },
      {
        name: "Dedicated Account Manager",
        starter: false,
        business: true,
        baller: true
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
    return <span className="text-sm text-center block text-gray-900">{value}</span>
  }
  return null
}

export default function RankTrackerFeatureTable({ className }: RankTrackerFeatureTableProps) {

  return (
    <div className={`w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>
      
      <div className="bg-white rounded-lg overflow-hidden border border-gray-100 shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-100 bg-gray-50 sticky top-0">
                <TableHead className="text-gray-900 font-semibold min-w-[200px] sm:w-1/3"></TableHead>
                <TableHead className="text-center text-gray-900 font-semibold min-w-[120px]">Starter</TableHead>
                <TableHead className="text-center text-gray-900 font-semibold min-w-[120px]">Business</TableHead>
                <TableHead className="text-center text-gray-900 font-semibold min-w-[120px]">Baller</TableHead>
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
                        {renderFeatureValue(feature.business)}
                      </TableCell>
                      <TableCell className="text-center py-2 sm:py-3">
                        {renderFeatureValue(feature.baller)}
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
