"use client";

import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

// Define the interface for a place in the rankings
interface Place {
  position: number;
  title: string;
  address: string;
  website: string;
  phone: string;
  rating: number;
  reviewCount: number;
  categories: string[];
  distance: string;
  hours: {
    open: boolean;
    text: string;
  };
}

interface PinRankingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPin: {
    latitude: number;
    longitude: number;
    rank?: number;
    keyword?: string;
    businessRankings?: any[];
  } | null;
}



export function PinRankingsSheet({ isOpen, onClose, selectedPin }: PinRankingsSheetProps) {
  if (!isOpen || !selectedPin) return null;
  
  const overlayStyle = {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 50
  } as React.CSSProperties;
  
  const sheetStyle = {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    width: '400px',
    backgroundColor: 'white',
    boxShadow: '-4px 0 10px rgba(0, 0, 0, 0.1)',
    zIndex: 51,
    overflowY: 'auto',
    padding: '24px'
  } as React.CSSProperties;
  
  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px'
  } as React.CSSProperties;
  
  const titleStyle = {
    fontSize: '18px',
    fontWeight: 600
  } as React.CSSProperties;
  
  const closeButtonStyle = {
    borderRadius: '9999px',
    padding: '8px',
    cursor: 'pointer'
  } as React.CSSProperties;
  
  const infoSectionStyle = {
    paddingTop: '8px',
    paddingBottom: '16px'
  } as React.CSSProperties;
  
  const locationInfoStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '16px'
  } as React.CSSProperties;
  
  const locationTextStyle = {
    fontSize: '14px',
    color: '#6b7280'
  } as React.CSSProperties;
  
  const mapLinkStyle = {
    fontSize: '14px',
    color: '#2563eb',
    textDecoration: 'none'
  } as React.CSSProperties;
  
  const rankingsListStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  } as React.CSSProperties;
  
  const notRankedCardStyle = {
    padding: '16px',
    backgroundColor: 'white',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    textAlign: 'center'
  } as React.CSSProperties;
  
  const notRankedTitleStyle = {
    fontSize: '16px',
    fontWeight: 500,
    marginBottom: '8px'
  } as React.CSSProperties;
  
  const notRankedTextStyle = {
    fontSize: '14px',
    color: '#6b7280'
  } as React.CSSProperties;
  
  return (
    <div>
      <div style={overlayStyle} onClick={onClose}></div>
      <div style={sheetStyle}>
        <div style={headerStyle}>
          <h2 style={titleStyle}>Top 20 Rankings</h2>
          <button style={closeButtonStyle} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        
        <div style={infoSectionStyle}>
          <div style={locationInfoStyle}>
            <p style={locationTextStyle}>
              Rankings for "{selectedPin.keyword || 'Unknown'}" at location: {
                selectedPin.latitude != null ? selectedPin.latitude.toFixed(6) : 'N/A'
              },{
                selectedPin.longitude != null ? selectedPin.longitude.toFixed(6) : 'N/A'
              },11z
            </p>
            <a 
              href={`https://www.google.com/maps/search/${encodeURIComponent(selectedPin.keyword || '')}/@${selectedPin.latitude},${selectedPin.longitude},15z`} 
              target="_blank" 
              rel="noopener noreferrer"
              style={mapLinkStyle}
            >
              View results on Google Maps
            </a>
          </div>
          
          <div style={rankingsListStyle}>
            {selectedPin.businessRankings && selectedPin.businessRankings.length > 0 ? (
              selectedPin.businessRankings.map((business, index) => {
                const businessLink = business.website || 
                  (business.placeId ? `https://www.google.com/maps/place/?q=place_id:${business.placeId}` : 
                  `https://www.google.com/maps/search/${encodeURIComponent(business.title || business.name || '')}/@${business.latitude || 0},${business.longitude || 0},15z`);
                
                return (
                  <a 
                    key={index} 
                    href={businessLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-lg hover:border-blue-300 transition-all duration-200 mb-4 cursor-pointer"
                  >
                    <div className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`flex-shrink-0 w-10 h-10 text-white rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${
                        index === 0 ? 'bg-gradient-to-r from-yellow-500 to-yellow-600' : // Gold for #1
                        'bg-gradient-to-r from-blue-600 to-blue-700' // Blue for #2-20
                      }`}>
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="text-lg font-bold text-gray-900 leading-tight flex-1 pr-2">
                            {business.title || business.name || 'Business Name'}
                          </h3>
                          {business.ratings && (
                            <div className="flex items-center gap-1 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white px-2 py-1 rounded-full text-xs font-bold shadow-sm">
                              <span>★</span>
                              <span>{business.ratings}</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="space-y-2 mb-3">
                          {(business.address || business.vicinity) && (
                            <div className="flex items-start gap-2 text-sm">
                              <span className="text-gray-400 mt-0.5">📍</span>
                              <span className="text-gray-700 leading-relaxed">
                                {business.address || business.vicinity}
                              </span>
                            </div>
                          )}
                          
                          {(business.latitude && business.longitude) && (
                            <div className="flex items-center gap-2 text-sm">
                              <span className="text-gray-400">🗺️</span>
                              <span className="text-gray-600 font-mono text-xs">
                                {business.latitude.toFixed(6)}, {business.longitude.toFixed(6)}
                              </span>
                            </div>
                          )}
                          
                          {business.phone && (
                            <div className="flex items-center gap-2 text-sm">
                              <span className="text-gray-400">📞</span>
                              <a href={`tel:${business.phone}`} className="text-blue-600 hover:text-blue-800 font-medium">
                                {business.phone}
                              </a>
                            </div>
                          )}
                          
                          {business.website && (
                            <div className="flex items-center gap-2 text-sm">
                              <span className="text-gray-400">🌐</span>
                              <a href={business.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 font-medium truncate">
                                {business.website.replace(/^https?:\/\//, '')}
                              </a>
                            </div>
                          )}
                          
                          {business.placeId && (
                            <div className="flex items-center gap-2 text-sm">
                              <span className="text-gray-400">🏷️</span>
                              <span className="text-gray-600 font-mono text-xs truncate">
                                {business.placeId}
                              </span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between mb-3">
                          {business.reviews && (
                            <span className="text-xs text-gray-500 font-medium bg-gray-50 px-2 py-1 rounded-full">
                              {business.reviews.toLocaleString()} reviews
                            </span>
                          )}
                          
                          <div className="flex items-center gap-2">
                            {business.opening_hours && (
                              <div className="flex items-center gap-1.5">
                                <div className={`w-2 h-2 rounded-full ${business.opening_hours.open_now ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                <span className={`text-xs font-semibold ${business.opening_hours.open_now ? 'text-green-700' : 'text-red-700'}`}>
                                  {business.opening_hours.open_now ? 'Open' : 'Closed'}
                                </span>
                              </div>
                            )}
                            
                            {business.price_level && (
                              <div className="flex items-center gap-1 bg-green-50 px-2 py-1 rounded-full">
                                <span className="text-green-700 font-bold text-xs">
                                  {'$'.repeat(business.price_level)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {business.categories && business.categories.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {business.categories.slice(0, 4).map((category: string, categoryIndex: number) => (
                              <span key={categoryIndex} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                {category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </span>
                            ))}
                            {business.categories.length > 4 && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-50 text-gray-600">
                                +{business.categories.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                        
                        {(business.hours || business.opening_hours?.weekday_text) && (
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <div className="text-xs font-semibold text-gray-700 mb-1">Hours</div>
                            <div className="text-xs text-gray-600 space-y-0.5">
                              {business.opening_hours?.weekday_text ? (
                                business.opening_hours.weekday_text.slice(0, 3).map((day: string, dayIndex: number) => (
                                  <div key={dayIndex} className="flex justify-between">
                                    <span className="font-medium">{day.split(': ')[0]}</span>
                                    <span>{day.split(': ')[1] || 'Closed'}</span>
                                  </div>
                                ))
                              ) : business.hours ? (
                                <span>{business.hours}</span>
                              ) : null}
                            </div>
                          </div>
                        )}
                        
                        {(business.dataId || business.position) && (
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <div className="text-xs font-semibold text-gray-700 mb-1">Additional Info</div>
                            <div className="text-xs text-gray-600 space-y-1">
                              {business.position && (
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-400">#</span>
                                  <span>Search Position: {business.position}</span>
                                </div>
                              )}
                              {business.dataId && (
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-400">🔗</span>
                                  <span className="font-mono truncate">Data ID: {business.dataId}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  </a>
                );
              })
            ) : (
              <div style={notRankedCardStyle}>
                <h3 style={notRankedTitleStyle}>No business rankings found</h3>
                <p style={notRankedTextStyle}>
                  No business ranking data is available for this location and keyword.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
