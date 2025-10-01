'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    CharlaWidget?: {
      open?: () => void;
      close?: () => void;
      toggle?: () => void;
    };
  }
}

export default function CrispChat() {
  useEffect(() => {
    const handleLoad = () => {
      // Create charla-widget element
      const widgetElement = document.createElement('charla-widget');
      widgetElement.setAttribute('p', '32c43d9b-8963-4de7-83be-b3734ee7e999');
      document.body.appendChild(widgetElement);

      // Load Charla script
      const widgetCode = document.createElement('script');
      widgetCode.src = 'https://app.getcharla.com/widget/widget.js';
      document.body.appendChild(widgetCode);
    };

    if (document.readyState === 'complete') {
      handleLoad();
    } else {
      window.addEventListener('load', handleLoad);
    }

    return () => {
      window.removeEventListener('load', handleLoad);
      // Cleanup Charla elements
      const widgetElement = document.querySelector('charla-widget');
      if (widgetElement) {
        widgetElement.remove();
      }
      const widgetScript = document.querySelector('script[src="https://app.getcharla.com/widget/widget.js"]');
      if (widgetScript) {
        widgetScript.remove();
      }
    };
  }, []);

  return null;
}