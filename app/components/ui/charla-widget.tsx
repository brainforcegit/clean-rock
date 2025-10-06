'use client';

import React, { useEffect } from 'react';

export function CharlaWidget() {
  useEffect(() => {
    // Check if widget already exists to avoid duplicates
    const existingWidget = document.querySelector('charla-widget');
    if (!existingWidget) {
      // Create and load Charla widget
      const widgetElement = document.createElement('charla-widget');
      widgetElement.setAttribute("p", "32c43d9b-8963-4de7-83be-b3734ee7e999");
      document.body.appendChild(widgetElement);
      
      const widgetCode = document.createElement('script');
      widgetCode.src = 'https://app.getcharla.com/widget/widget.js';
      document.body.appendChild(widgetCode);
    }

    // Add global function for testing (can be called from console)
    (window as any).showCharlaWidget = () => {
      const existingWidget = document.querySelector('charla-widget');
      if (!existingWidget) {
        const widgetElement = document.createElement('charla-widget');
        widgetElement.setAttribute("p", "32c43d9b-8963-4de7-83be-b3734ee7e999");
        document.body.appendChild(widgetElement);
        
        const widgetCode = document.createElement('script');
        widgetCode.src = 'https://app.getcharla.com/widget/widget.js';
        document.body.appendChild(widgetCode);
      }
    };

    return () => {
      delete (window as any).showCharlaWidget;
    };
  }, []);

  return null;
}
