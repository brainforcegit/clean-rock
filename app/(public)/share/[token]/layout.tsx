import { ReactNode } from 'react';
import { Metadata } from 'next';

// Default metadata for the share page
export const metadata: Metadata = {
  title: 'Local Search Rankings | LocalRank',
  description: 'View local search rankings powered by LocalRank.',
};

export default function ShareLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
