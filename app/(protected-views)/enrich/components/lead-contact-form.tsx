"use client";

import React, { useState } from 'react';
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Send, ArrowRight, Sparkles, Mail, MessageSquare, Phone, Zap, Clock, Target, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LeadContactFormProps {
  lead: {
    id: string;
    name: string;
    email: string;
    company?: string;
    abandonedStep?: string;
  };
}

export function LeadContactForm({ lead }: LeadContactFormProps) {
  const [emailSubject, setEmailSubject] = useState(`Follow up regarding your ${lead.company || 'account'}`);
  const [emailBody, setEmailBody] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [callNotes, setCallNotes] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState("email");
  
  const handleSendEmail = () => {
    if (!emailSubject.trim() || !emailBody.trim()) {
      toast({
        title: "Missing Information",
        description: "Please complete the email subject and body before sending.",
        variant: "destructive"
      });
      return;
    }
    
    setIsSending(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsSending(false);
      toast({
        title: "Email Sent",
        description: `Your message has been sent to ${lead.name}.`,
      });
    }, 1500);
  };
  
  const generateEmailTemplate = () => {
    setIsGenerating(true);
    
    // Simulate API call for AI-generated content
    setTimeout(() => {
      const templates = {
        "account": `Hi ${lead.name},\n\nI noticed you recently started creating an account with us but didn't complete the process. We're here to help if you encountered any issues or have questions.\n\nIs there anything specific that prevented you from completing your account setup? We'd be happy to assist.\n\nBest regards,\n[Your Name]`,
        
        "payment": `Hi ${lead.name},\n\nI noticed you were in the process of completing a purchase with us but stepped away during the payment information step.\n\nI wanted to reach out personally to see if you encountered any issues with our checkout process or if you had any concerns about payment security that I could address.\n\nWe also have several payment options available if the original method wasn't convenient for you.\n\nBest regards,\n[Your Name]`,
        
        "plan": `Hi ${lead.name},\n\nI noticed you were exploring our plans but didn't complete your selection. I understand that choosing the right plan is an important decision.\n\nI'd be happy to provide more details about our different options and help you find the plan that best fits your needs at ${lead.company || 'your company'}.\n\nWould you have 15 minutes this week for a quick call to discuss what you're looking for?\n\nBest regards,\n[Your Name]`
      };
      
      let template = templates.account;
      
      if (lead.abandonedStep?.toLowerCase().includes('payment')) {
        template = templates.payment;
      } else if (lead.abandonedStep?.toLowerCase().includes('plan')) {
        template = templates.plan;
      }
      
      setEmailBody(template);
      setIsGenerating(false);
      
      toast({
        title: "Email Generated",
        description: "A personalized template has been created based on the lead's abandoned step.",
      });
    }, 1500);
  };

  const getTabConfig = (tabName: string) => {
    const configs = {
      email: {
        gradient: "from-blue-500 to-indigo-600",
        bgGradient: "from-blue-50 via-indigo-50 to-purple-50",
        icon: Mail,
        title: "Email Outreach",
        description: "Send personalized email to recover this lead"
      },
      sms: {
        gradient: "from-green-500 to-emerald-600", 
        bgGradient: "from-green-50 via-emerald-50 to-teal-50",
        icon: MessageSquare,
        title: "SMS Campaign",
        description: "Quick text message for immediate response"
      },
      call: {
        gradient: "from-purple-500 to-violet-600",
        bgGradient: "from-purple-50 via-violet-50 to-fuchsia-50",
        icon: Phone,
        title: "Call Strategy",
        description: "Prepare for direct phone conversation"
      }
    };
    return configs[tabName as keyof typeof configs];
  };
  
  return (
    <div className="relative overflow-hidden">
      {/* Dynamic background based on active tab */}
      <div className={`absolute inset-0 bg-gradient-to-br ${getTabConfig(activeTab).bgGradient} opacity-30`}></div>
      
      <div className="relative p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="relative mx-auto w-16 h-16 mb-4">
            <div className={`absolute inset-0 bg-gradient-to-r ${getTabConfig(activeTab).gradient} rounded-2xl`}></div>
            <div className="absolute inset-2 bg-white rounded-xl flex items-center justify-center">
              {React.createElement(getTabConfig(activeTab).icon, { className: "h-6 w-6 text-gray-700" })}
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">{getTabConfig(activeTab).title}</h3>
          <p className="text-gray-600 max-w-md mx-auto">{getTabConfig(activeTab).description}</p>
        </div>

        {/* Enhanced Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="grid grid-cols-3 bg-white/80 backdrop-blur-sm border border-gray-200 shadow-sm p-1 rounded-2xl">
              <TabsTrigger 
                value="email" 
                className="flex items-center space-x-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-indigo-600 data-[state=active]:text-white rounded-xl transition-all duration-200"
              >
                <Mail className="h-4 w-4" />
                <span className="font-medium">Email</span>
              </TabsTrigger>
              <TabsTrigger 
                value="sms" 
                className="flex items-center space-x-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-emerald-600 data-[state=active]:text-white rounded-xl transition-all duration-200"
              >
                <MessageSquare className="h-4 w-4" />
                <span className="font-medium">SMS</span>
              </TabsTrigger>
              <TabsTrigger 
                value="call" 
                className="flex items-center space-x-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-violet-600 data-[state=active]:text-white rounded-xl transition-all duration-200"
              >
                <Phone className="h-4 w-4" />
                <span className="font-medium">Call</span>
              </TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="email" className="space-y-6">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg p-6">
              {/* Email AI Assistant */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">AI Email Assistant</h4>
                    <p className="text-sm text-gray-500">Generate personalized content</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  onClick={generateEmailTemplate}
                  disabled={isGenerating}
                  size="sm"
                  className="border-purple-200 text-purple-700 hover:bg-purple-50"
                >
                  {isGenerating ? (
                    <>
                      <Zap className="mr-2 h-4 w-4 animate-pulse" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate
                    </>
                  )}
                </Button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <Label htmlFor="emailSubject" className="text-sm font-semibold text-gray-800 mb-2 block">
                    Subject Line
                  </Label>
                  <Input
                    id="emailSubject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Enter compelling subject line"
                    className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-xl h-12 text-lg"
                  />
                </div>
                
                <div>
                  <Label htmlFor="emailBody" className="text-sm font-semibold text-gray-800 mb-2 block">
                    Email Content
                  </Label>
                  <Textarea
                    id="emailBody"
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Write your personalized message here..."
                    className="min-h-[240px] border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-xl text-base leading-relaxed"
                  />
                  <div className="flex justify-between mt-2">
                    <p className="text-xs text-gray-500">{emailBody.length} characters</p>
                    <div className="flex space-x-2">
                      <Badge variant="outline" className="text-xs">
                        <Target className="w-3 h-3 mr-1" />
                        High Intent
                      </Badge>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                  <Button variant="outline" className="rounded-xl">
                    Save Draft
                  </Button>
                  <Button 
                    onClick={handleSendEmail}
                    disabled={isSending}
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl shadow-lg"
                  >
                    {isSending ? (
                      <>
                        <Clock className="mr-2 h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Send Email
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="sms" className="space-y-6">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg p-6">
              <div className="space-y-6">
                <div>
                  <Label htmlFor="smsContent" className="text-sm font-semibold text-gray-800 mb-2 block">
                    SMS Message
                  </Label>
                  <Textarea
                    id="smsContent"
                    value={smsBody}
                    onChange={(e) => setSmsBody(e.target.value)}
                    placeholder="Write your SMS message here..."
                    className="min-h-[160px] border-gray-300 focus:border-green-500 focus:ring-green-500 rounded-xl text-base"
                    maxLength={160}
                  />
                  <div className="flex justify-between mt-2">
                    <p className={`text-sm font-medium ${160 - smsBody.length < 20 ? 'text-red-600' : 'text-gray-500'}`}>
                      {160 - smsBody.length} characters remaining
                    </p>
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          smsBody.length > 140 ? 'bg-red-500' : smsBody.length > 120 ? 'bg-amber-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${(smsBody.length / 160) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-5">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="h-4 w-4 text-amber-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-amber-800 mb-2">SMS Best Practices</h4>
                      <ul className="text-sm text-amber-700 space-y-1">
                        <li>• Keep messages concise and action-oriented</li>
                        <li>• Include your name and company for trust</li>
                        <li>• Provide a clear next step or call-to-action</li>
                        <li>• Always respect opt-out requests immediately</li>
                      </ul>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                  <Button variant="outline" className="rounded-xl">
                    Save Draft
                  </Button>
                  <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-xl shadow-lg">
                    <Send className="mr-2 h-4 w-4" />
                    Send SMS
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="call" className="space-y-6">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg p-6">
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-purple-50 to-violet-50 border border-purple-200 rounded-xl p-6">
                  <h4 className="font-semibold text-purple-800 mb-4 flex items-center">
                    <Target className="w-5 h-5 mr-2" />
                    Call Strategy Framework
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { step: "1. Opening", desc: "Introduce yourself and build rapport" },
                      { step: "2. Discovery", desc: "Ask about their experience and needs" },
                      { step: "3. Address", desc: "Handle concerns and objections" },
                      { step: "4. Solution", desc: "Present tailored value proposition" },
                      { step: "5. Close", desc: "Secure commitment and next steps" },
                      { step: "6. Follow-up", desc: "Schedule follow-up communication" }
                    ].map((item, index) => (
                      <div key={index} className="flex items-start space-x-3 p-3 bg-white/70 rounded-lg">
                        <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-purple-600">{index + 1}</span>
                        </div>
                        <div>
                          <h5 className="font-medium text-gray-900 text-sm">{item.step.split('. ')[1]}</h5>
                          <p className="text-xs text-gray-600">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="callNotes" className="text-sm font-semibold text-gray-800 mb-2 block">
                    Call Script & Preparation Notes
                  </Label>
                  <Textarea
                    id="callNotes"
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Write your call script, key talking points, and preparation notes here..."
                    className="min-h-[200px] border-gray-300 focus:border-purple-500 focus:ring-purple-500 rounded-xl text-base leading-relaxed"
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                  <Button variant="outline" className="rounded-xl">
                    Save Notes
                  </Button>
                  <Button className="bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-white rounded-xl shadow-lg">
                    <Phone className="mr-2 h-4 w-4" />
                    Schedule Call
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
} 