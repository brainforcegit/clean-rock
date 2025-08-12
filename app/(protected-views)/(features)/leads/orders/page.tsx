"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Search, Users, ChevronDown, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import LeadPackHistory from "../components/LeadPackHistory";
import { LeadsService } from "@/lib/api/generated";
import type { LeadCredit } from "@/lib/api/generated";

export default function LeadPackOrdersPage() {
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
    <div className="p-4 md:p-6">
      {/* Header */}
      <div className="space-y-4 mb-6">
        {/* Title and Actions Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Your Orders</h1>
            <p className="text-gray-600 mt-1">View your lead pack purchase history and delivery status</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Link href="/leads/search">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                New Search
              </Button>
            </Link>
            
            <Link href="/packs">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Lead Packs
              </Button>
            </Link>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center px-2.5 py-1.5 bg-white border rounded-md shadow-sm gap-2 cursor-pointer">
                  <span className="flex items-center justify-center w-6 h-6 bg-yellow-400 text-yellow-800 rounded-full text-xs font-bold">
                    $
                  </span>
                  <span className="font-medium text-sm">
                    {loadingCredits ? 'Loading...' : `${creditBalance?.balance || 0} credits`}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Link href="/upgrade?tab=leads" className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    <span>Buy More Credits</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/leads/earn" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Earn More Credits</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Lead Pack History Component */}
      <LeadPackHistory />
    </div>
  );
}
