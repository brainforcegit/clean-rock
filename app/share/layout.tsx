"use client";

import { useEffect } from "react";

export default function ShareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    // Hide Charla widget on share pages
    const hideWidget = () => {
      const widget = document.querySelector('charla-widget');
      if (widget) {
        (widget as HTMLElement).style.display = 'none';
      }
    };

    // Try immediately
    hideWidget();

    // Also try after a delay to catch dynamically loaded widget
    const timeoutId = setTimeout(hideWidget, 1000);

    // Try again when widget loads
    const observer = new MutationObserver(() => {
      hideWidget();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, []);

  return <>{children}</>;
}
