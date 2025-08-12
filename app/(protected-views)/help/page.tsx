"use client";

import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Mail, MessageSquare } from "lucide-react";

export default function HelpPage() {
  const { user } = useAuth();
  
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">Help & Support</h1>
        <p className="text-gray-600">Get help with LocalRank</p>
      </div>
      
      <div className="mb-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input 
            placeholder="Search for help articles..." 
            className="pl-10"
          />
        </div>
      </div>
      
      <Tabs defaultValue="faq" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="guides">Guides</TabsTrigger>
          <TabsTrigger value="contact">Contact Support</TabsTrigger>
        </TabsList>
        
        <TabsContent value="faq">
          <Card>
            <CardHeader>
              <CardTitle>Frequently Asked Questions</CardTitle>
              <CardDescription>
                Find answers to common questions about LocalRank
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-1">
                  <AccordionTrigger>How does LocalRank work?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-600">
                      LocalRank uses Google Maps API to check your business ranking for specific keywords across a geographic area. It creates a grid of pins around your business location and checks your ranking at each pin, giving you a heat map of your local SEO performance.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="item-2">
                  <AccordionTrigger>How many credits do I need for a scan?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-600">
                      Credit usage depends on the number of pins and keywords in your scan. Each pin-keyword combination uses 1 credit. For example, a scan with 13 pins and 3 keywords would use 39 credits.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="item-3">
                  <AccordionTrigger>How often should I run scans?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-600">
                      For most businesses, running scans bi-weekly or monthly is sufficient to track ranking changes. However, if you're actively working on improving your local SEO, you might want to run scans more frequently to see the impact of your changes.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="item-4">
                  <AccordionTrigger>Can I export my scan results?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-600">
                      Yes, you can export your scan results as CSV, PDF, or image files. You can also share a link to your scan results with others, with the option to hide your keywords if needed.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="item-5">
                  <AccordionTrigger>How accurate are the scan results?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-600">
                      LocalRank uses the same data that Google Maps displays to users. However, rankings can vary based on user history, device, and other factors. Our scans provide a good approximation of how your business appears to most users in a specific location.
                    </p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="item-6">
                  <AccordionTrigger>Can I scan multiple businesses?</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-gray-600">
                      Yes, you can add multiple businesses to your account and run scans for each one. This is useful for agencies managing multiple clients or businesses with multiple locations.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="guides">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Getting Started</CardTitle>
                <CardDescription>
                  Learn the basics of LocalRank
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li className="text-blue-600 hover:underline cursor-pointer">Introduction to LocalRank</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Setting up your first scan</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Understanding scan results</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Interpreting the heat map</li>
                </ul>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Advanced Features</CardTitle>
                <CardDescription>
                  Get more from LocalRank
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li className="text-blue-600 hover:underline cursor-pointer">Setting up recurring scans</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Analyzing ranking trends</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Comparing with competitors</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Exporting and sharing results</li>
                </ul>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Local SEO Tips</CardTitle>
                <CardDescription>
                  Improve your local rankings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  <li className="text-blue-600 hover:underline cursor-pointer">Optimizing your Google Business Profile</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Building local citations</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Getting more reviews</li>
                  <li className="text-blue-600 hover:underline cursor-pointer">Local link building strategies</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="contact">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Mail className="h-5 w-5 mr-2" />
                  Email Support
                </CardTitle>
                <CardDescription>
                  Get help via email
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Send us an email and we'll get back to you within 24 hours.
                </p>
                <Button className="w-full">
                  Email Support
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MessageSquare className="h-5 w-5 mr-2" />
                  Live Chat
                </CardTitle>
                <CardDescription>
                  Chat with our support team
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Available Monday to Friday, 9am to 5pm EST.
                </p>
                <Button className="w-full" variant="outline">
                  Start Chat
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Help Center</CardTitle>
                <CardDescription>
                  Browse our knowledge base
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Find answers to common questions in our help center.
                </p>
                <Button className="w-full" variant="outline">
                  Visit Help Center
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}  