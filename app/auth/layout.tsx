"use client";

import { RedirectIfAuthenticated } from "@/components/RedirectIfAuthenticated";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RedirectIfAuthenticated>
      {children}
    </RedirectIfAuthenticated>
  );
}