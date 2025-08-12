"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Crown, Star, Zap, Gift } from "lucide-react";
import Link from "next/link";

export default function ProPerksPage() {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <Link href="/extra">
          <Button variant="ghost" size="sm" className="hover:bg-gray-100">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Extra
          </Button>
        </Link>
      </div>

      <div className="mb-8 text-center">
        <div className="mb-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
            <Crown className="h-4 w-4 mr-1" />
            Premium Benefits
          </span>
        </div>
        <h1 className="text-3xl font-bold mb-3">PRO PERK</h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Exclusive benefits and features available to LocalRank PRO subscribers
        </p>
      </div>

      <div className="space-y-6">
        
        <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-white">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-yellow-600 text-white">PRO</Badge>
                <span className="text-sm text-gray-500">Premium Feature</span>
              </div>
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 text-yellow-500 fill-current" />
                <Star className="h-4 w-4 text-yellow-500 fill-current" />
                <Star className="h-4 w-4 text-yellow-500 fill-current" />
                <Star className="h-4 w-4 text-yellow-500 fill-current" />
                <Star className="h-4 w-4 text-yellow-500 fill-current" />
              </div>
            </div>
            <CardTitle className="text-xl">Unlimited Scans</CardTitle>
            <CardDescription>
              Run unlimited local ranking scans without restrictions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
              <li>No monthly scan limits</li>
              <li>Priority scan processing</li>
              <li>Advanced competitor analysis</li>
              <li>Historical data retention</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">PRO</Badge>
                <span className="text-sm text-gray-500">Exclusive Access</span>
              </div>
            </div>
            <CardTitle className="text-xl">Advanced Citation Management</CardTitle>
            <CardDescription>
              Enhanced citation building and management tools
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
              <li>Bulk citation submission</li>
              <li>Advanced citation tracking</li>
              <li>Custom citation sources</li>
              <li>White-label reporting</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="outline">PRO</Badge>
                <span className="text-sm text-gray-500">Premium Support</span>
              </div>
            </div>
            <CardTitle className="text-xl">Priority Customer Support</CardTitle>
            <CardDescription>
              Get priority support and dedicated account management
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
              <li>24/7 priority support</li>
              <li>Dedicated account manager</li>
              <li>Phone support access</li>
              <li>Custom training sessions</li>
            </ul>
          </CardContent>
        </Card>

      </div>

      <div className="mt-12 text-center">
        <Card className="border-yellow-200 bg-gradient-to-br from-yellow-50 to-white">
          <CardContent className="py-8">
            <Crown className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Ready to upgrade?</h3>
            <p className="text-gray-600 mb-4">
              Unlock all PRO features and take your local SEO to the next level
            </p>
            <Button asChild className="bg-yellow-600 hover:bg-yellow-700">
              <Link href="/upgrade">
                Upgrade to PRO
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
