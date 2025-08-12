"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LeadsRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to /leads/search
    router.replace('/leads/search');
  }, [router]);

  // Return null or a loading state while redirecting
  return null;
}  