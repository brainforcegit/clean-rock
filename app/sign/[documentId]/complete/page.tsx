'use client';

import { useParams, useRouter } from 'next/navigation';
import { CheckCircle, Download, Mail, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import confetti from 'canvas-confetti';
import { useEffect } from 'react';

export default function CompletePage() {
  const params = useParams();
  const router = useRouter();
  const documentId = params.documentId as string;
  
  useEffect(() => {
    // Trigger confetti animation
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, []);
  
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <Card className="max-w-lg w-full p-8 text-center">
        <div className="mb-6">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Document Signed Successfully!
          </h1>
          <p className="text-gray-600">
            Your signature has been applied and the document is now complete.
          </p>
        </div>
        
        <div className="space-y-3 mb-8">
          <div className="p-4 bg-gray-50 rounded-lg text-left">
            <p className="text-sm text-gray-600">Document ID</p>
            <p className="font-mono text-sm">{documentId}</p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg text-left">
            <p className="text-sm text-gray-600">Signed on</p>
            <p className="text-sm">{new Date().toLocaleString()}</p>
          </div>
        </div>
        
        <div className="space-y-3">
          <Button className="w-full" variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Download Copy
          </Button>
          <Button className="w-full" variant="outline">
            <Mail className="h-4 w-4 mr-2" />
            Email Copy
          </Button>
          <Button 
            className="w-full bg-blue-600 hover:bg-blue-700"
            onClick={() => router.push('/sign')}
          >
            <Home className="h-4 w-4 mr-2" />
            Back to Documents
          </Button>
        </div>
        
        <p className="text-xs text-gray-500 mt-6">
          A copy of this document has been sent to all parties involved.
        </p>
      </Card>
    </div>
  );
}