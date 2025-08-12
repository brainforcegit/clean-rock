"use client";

import { useAuth } from "@/contexts/auth-context";
import { BillingOverview } from "./components/billing-overview";
import { InvoiceList } from "./components/invoice-list";

export default function BillingPage() {
  const { user } = useAuth();

  return (
    <div className="container mx-auto py-8">
      <h1 className="mb-2 text-3xl font-bold">Billing & Invoices</h1>
      <p className="mb-8 text-muted-foreground">Manage your subscription and download invoices</p>
      
      <div className="space-y-8">
        <BillingOverview />
        <InvoiceList />
      </div>
    </div>
  );
}