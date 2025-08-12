"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Globe2, ChevronRight, Zap, AlertCircle, Activity, Search } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { motion } from "framer-motion";

// Mock data - replace with real data from your API
const generateMockBusinesses = (count: number) => {
  const names = ["Plumbing", "Dental Care", "Landscaping", "Auto Repair", "Restaurant", "Law Firm", "Real Estate"];
  const businesses = Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `${names[Math.floor(Math.random() * names.length)]} ${i + 1}`,
    domain: `domain${i + 1}.com`,
    activeLinks: Math.floor(Math.random() * 400) + 100,
    pendingLinks: Math.floor(Math.random() * 20),
    automationEnabled: Math.random() > 0.5,
    lastUpdated: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000).toISOString(),
    health: Math.floor(Math.random() * 30) + 70
  }));
  return businesses;
};

const BUSINESSES = generateMockBusinesses(50);
const ITEMS_PER_PAGE = 10;

const BusinessPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredBusinesses, setFilteredBusinesses] = useState(BUSINESSES);

  // Filter businesses based on search query
  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const filtered = BUSINESSES.filter(business => 
        business.name.toLowerCase().includes(query) ||
        business.domain.toLowerCase().includes(query)
      );
      setFilteredBusinesses(filtered);
      setCurrentPage(1);
    } else {
      setFilteredBusinesses(BUSINESSES);
    }
  }, [searchQuery]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  const getHealthColor = (health: number) => {
    if (health >= 90) return 'text-green-600 bg-green-50 ring-green-500/20';
    if (health >= 70) return 'text-yellow-600 bg-yellow-50 ring-yellow-500/20';
    return 'text-red-600 bg-red-50 ring-red-500/20';
  };

  // Calculate pagination
  const totalPages = Math.ceil(filteredBusinesses.length / ITEMS_PER_PAGE);
  const paginatedBusinesses = filteredBusinesses.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="container max-w-6xl mx-auto py-12 px-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <motion.h1 
              className="text-3xl font-bold mb-2 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              Your Network
            </motion.h1>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Badge variant="secondary" className="font-medium">
                {filteredBusinesses.length} Businesses
              </Badge>
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-4"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search businesses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-[250px]"
              />
            </div>
            <Button 
              onClick={() => router.push('/citations')}
              className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600"
            >
              <Globe2 className="mr-2 h-4 w-4" />
              Add Business
            </Button>
          </motion.div>
        </div>

        <div className="space-y-4">
          {paginatedBusinesses.map((business, index) => (
            <motion.div
              key={business.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="group hover:shadow-lg hover:border-blue-100 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-6 gap-6 items-center">
                    {/* Business Info */}
                    <div className="md:col-span-2">
                      <h3 className="font-medium text-lg mb-1 group-hover:text-blue-600 transition-colors">
                        {business.name}
                      </h3>
                      <p className="text-sm text-gray-500">{business.domain}</p>
                    </div>

                    {/* Stats */}
                    <div className="flex gap-6 md:col-span-2">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-full bg-blue-50">
                          <Activity className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-gray-900">{business.activeLinks}</p>
                          <p className="text-xs text-gray-500">Active Links</p>
                        </div>
                      </div>
                      {business.pendingLinks > 0 && (
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-amber-50">
                            <Zap className="h-4 w-4 text-amber-600" />
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-amber-600">+{business.pendingLinks}</p>
                            <p className="text-xs text-gray-500">Pending</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Health Score */}
                    <div className="text-center">
                      <Badge className={`px-3 py-1.5 ring-2 ${getHealthColor(business.health)}`}>
                        {business.health}% Health
                      </Badge>
                      <p className="text-xs text-gray-400 mt-2">
                        Updated {formatDate(business.lastUpdated)}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-4">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={business.automationEnabled}
                          onCheckedChange={() => {}}
                          className={business.automationEnabled ? "bg-blue-600" : ""}
                        />
                        <span className="text-sm text-gray-600">Auto</span>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => router.push(`/citations/business/${business.id}`)}
                        className="hover:bg-blue-50 hover:text-blue-600"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Pagination */}
        {filteredBusinesses.length > 0 && (
          <div className="flex items-center justify-between mt-8">
            <div className="text-sm text-gray-500">
              Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredBusinesses.length)} of {filteredBusinesses.length} businesses
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {filteredBusinesses.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-2 border-dashed">
              <CardContent className="py-16">
                <div className="text-center">
                  <Globe2 className="h-16 w-16 mx-auto mb-6 text-gray-400" />
                  <h3 className="text-xl font-medium mb-2">No businesses found</h3>
                  <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                    {searchQuery 
                      ? "Try adjusting your search terms"
                      : "Add your first business to start building your citation network"
                    }
                  </p>
                  {!searchQuery && (
                    <Button 
                      onClick={() => router.push('/citations')}
                      className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600"
                    >
                      Add Your First Business
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default BusinessPage;                                       