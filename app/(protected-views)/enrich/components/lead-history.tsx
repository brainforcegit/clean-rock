"use client";

import React from 'react';
import { 
  FilePlus, 
  ShoppingCart, 
  Mail, 
  Clock, 
  CheckCircle, 
  X, 
  User, 
  ArrowUpRight,
  Calendar,
  Zap,
  AlertTriangle,
  TrendingUp,
  MessageSquare,
  Eye
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface LeadHistoryProps {
  lead: {
    id: string;
    name: string;
    history?: Array<{
      date: string;
      action: string;
      description: string;
    }>;
  };
}

export function LeadHistory({ lead }: LeadHistoryProps) {
  const getActionDetails = (action: string) => {
    const actionLower = action.toLowerCase();
    
    if (actionLower.includes('created') || actionLower.includes('signup')) {
      return { 
        icon: FilePlus, 
        color: "text-blue-500", 
        bgColor: "bg-blue-100",
        borderColor: "border-blue-200",
        gradientFrom: "from-blue-50",
        gradientTo: "to-blue-100",
        badge: "New Lead",
        badgeColor: "bg-blue-100 text-blue-700 border-blue-300"
      };
    } else if (actionLower.includes('checkout') || actionLower.includes('purchase') || actionLower.includes('payment')) {
      return { 
        icon: ShoppingCart, 
        color: "text-purple-500", 
        bgColor: "bg-purple-100",
        borderColor: "border-purple-200",
        gradientFrom: "from-purple-50",
        gradientTo: "to-purple-100",
        badge: "Purchase",
        badgeColor: "bg-purple-100 text-purple-700 border-purple-300"
      };
    } else if (actionLower.includes('email') || actionLower.includes('message')) {
      return { 
        icon: Mail, 
        color: "text-green-500", 
        bgColor: "bg-green-100",
        borderColor: "border-green-200",
        gradientFrom: "from-green-50",
        gradientTo: "to-green-100",
        badge: "Email",
        badgeColor: "bg-green-100 text-green-700 border-green-300"
      };
    } else if (actionLower.includes('pending') || actionLower.includes('waiting')) {
      return { 
        icon: Clock, 
        color: "text-amber-500", 
        bgColor: "bg-amber-100",
        borderColor: "border-amber-200",
        gradientFrom: "from-amber-50",
        gradientTo: "to-amber-100",
        badge: "Pending",
        badgeColor: "bg-amber-100 text-amber-700 border-amber-300"
      };
    } else if (actionLower.includes('complete') || actionLower.includes('recovered') || actionLower.includes('success')) {
      return { 
        icon: CheckCircle, 
        color: "text-emerald-500", 
        bgColor: "bg-emerald-100",
        borderColor: "border-emerald-200",
        gradientFrom: "from-emerald-50",
        gradientTo: "to-emerald-100",
        badge: "Success",
        badgeColor: "bg-emerald-100 text-emerald-700 border-emerald-300"
      };
    } else if (actionLower.includes('failed') || actionLower.includes('abandoned') || actionLower.includes('cancelled')) {
      return { 
        icon: X, 
        color: "text-red-500", 
        bgColor: "bg-red-100",
        borderColor: "border-red-200",
        gradientFrom: "from-red-50",
        gradientTo: "to-red-100",
        badge: "Failed",
        badgeColor: "bg-red-100 text-red-700 border-red-300"
      };
    } else if (actionLower.includes('enriched') || actionLower.includes('updated')) {
      return { 
        icon: ArrowUpRight, 
        color: "text-cyan-500", 
        bgColor: "bg-cyan-100",
        borderColor: "border-cyan-200",
        gradientFrom: "from-cyan-50",
        gradientTo: "to-cyan-100",
        badge: "Enriched",
        badgeColor: "bg-cyan-100 text-cyan-700 border-cyan-300"
      };
    } else if (actionLower.includes('viewed') || actionLower.includes('visited')) {
      return { 
        icon: Eye, 
        color: "text-indigo-500", 
        bgColor: "bg-indigo-100",
        borderColor: "border-indigo-200",
        gradientFrom: "from-indigo-50",
        gradientTo: "to-indigo-100",
        badge: "Viewed",
        badgeColor: "bg-indigo-100 text-indigo-700 border-indigo-300"
      };
    } else {
      return { 
        icon: User, 
        color: "text-gray-500", 
        bgColor: "bg-gray-100",
        borderColor: "border-gray-200",
        gradientFrom: "from-gray-50",
        gradientTo: "to-gray-100",
        badge: "Activity",
        badgeColor: "bg-gray-100 text-gray-700 border-gray-300"
      };
    }
  };
  
  const formatRelativeDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    
    if (diffMinutes < 1) {
      return 'Just now';
    } else if (diffMinutes < 60) {
      return `${diffMinutes}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  };
  
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };
  
  return (
    <div className="relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-gray-50 to-zinc-50 opacity-70"></div>
      
      <div className="relative p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="relative mx-auto w-16 h-16 mb-4">
            <div className="absolute inset-0 bg-gradient-to-r from-slate-600 to-gray-700 rounded-2xl"></div>
            <div className="absolute inset-2 bg-white rounded-xl flex items-center justify-center">
              <Calendar className="h-6 w-6 text-gray-700" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Activity Timeline</h3>
          <p className="text-gray-600 max-w-md mx-auto">Complete interaction history for this lead</p>
        </div>
        
        {!lead.history || lead.history.length === 0 ? (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg p-12 text-center">
            <div className="relative mx-auto w-20 h-20 mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full opacity-20"></div>
              <div className="absolute inset-3 bg-white rounded-full shadow-sm flex items-center justify-center">
                <Calendar className="h-8 w-8 text-gray-400" />
              </div>
            </div>
            <h4 className="text-xl font-bold text-gray-900 mb-3">No Activity History</h4>
            <p className="text-gray-500 max-w-sm mx-auto leading-relaxed">
              This lead doesn't have any recorded activity yet. Actions will appear here as they interact with your platform.
            </p>
          </div>
        ) : (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-gray-200 shadow-lg p-6">
            <div className="flow-root">
              <ul className="-mb-8">
                {lead.history.map((item, index) => {
                  const actionDetails = getActionDetails(item.action);
                  const IconComponent = actionDetails.icon;
                  
                  return (
                    <li key={index}>
                      <div className="relative pb-8">
                        {index !== lead.history!.length - 1 ? (
                          <span
                            className="absolute top-6 left-6 -ml-px h-full w-0.5 bg-gradient-to-b from-gray-300 to-transparent"
                            aria-hidden="true"
                          />
                        ) : null}
                        <div className="relative flex items-start space-x-4">
                          {/* Icon with gradient background */}
                          <div className="relative group">
                            <div className={`absolute inset-0 bg-gradient-to-br ${actionDetails.gradientFrom} ${actionDetails.gradientTo} rounded-xl opacity-70 group-hover:opacity-90 transition-opacity`}></div>
                            <div className={`relative h-12 w-12 rounded-xl border-2 ${actionDetails.borderColor} bg-white shadow-sm flex items-center justify-center group-hover:shadow-md transition-shadow`}>
                              <IconComponent className={`h-5 w-5 ${actionDetails.color}`} />
                            </div>
                          </div>
                          
                          {/* Content */}
                          <div className="min-w-0 flex-1">
                            <div className="relative bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors group">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center space-x-3">
                                  <h4 className="text-base font-semibold text-gray-900">
                                    {item.action}
                                  </h4>
                                  <Badge className={`${actionDetails.badgeColor} text-xs px-2 py-1`}>
                                    {actionDetails.badge}
                                  </Badge>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm font-medium text-gray-900">
                                    {formatRelativeDate(item.date)}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {formatTime(item.date)}
                                  </div>
                                </div>
                              </div>
                              
                              <p className="text-gray-600 text-sm leading-relaxed">
                                {item.description}
                              </p>
                              
                              {/* Hover effect indicator */}
                              <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl opacity-0 group-hover:opacity-20 transition-opacity pointer-events-none"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            
            {/* Summary Stats */}
            {lead.history && lead.history.length > 3 && (
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                    <div className="text-lg font-bold text-blue-700">{lead.history.length}</div>
                    <div className="text-xs text-blue-600 font-medium">Total Events</div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-xl border border-green-200">
                    <div className="text-lg font-bold text-green-700">
                      {lead.history.filter(h => h.action.toLowerCase().includes('complete') || h.action.toLowerCase().includes('success')).length}
                    </div>
                    <div className="text-xs text-green-600 font-medium">Completed</div>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                    <div className="text-lg font-bold text-purple-700">
                      {Math.round((Date.now() - new Date(lead.history[lead.history.length - 1].date).getTime()) / (1000 * 60 * 60 * 24))}d
                    </div>
                    <div className="text-xs text-purple-600 font-medium">Since Last</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 