"use client";

import { Sidebar } from "./components/Sidebar";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { UserVerification } from "@/components/UserVerification";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <UserVerification>
        <div className="flex h-screen bg-background">
          <Sidebar />
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </UserVerification>
    </ProtectedRoute>
  );
}