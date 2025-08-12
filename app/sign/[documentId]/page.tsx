'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FileText, CheckCircle, AlertCircle, Clock, ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { SignatureModal } from '../components/SignatureModal';
import { PDFViewer } from '../components/PDFViewer';
import { useDocumentStore, DocumentField } from '../store/documentStore';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// Field input component for signing
function SigningField({ 
  field, 
  value,
  onUpdate,
  onFocus,
  isFocused
}: { 
  field: DocumentField;
  value: string;
  onUpdate: (value: string) => void;
  onFocus: () => void;
  isFocused: boolean;
}) {
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  
  const handleSignatureSave = (signature: any) => {
    onUpdate(signature.data);
    setShowSignatureModal(false);
  };
  
  const renderField = () => {
    switch (field.type) {
      case 'signature':
      case 'initial':
        return (
          <>
            <div 
              className="h-full flex items-center justify-center cursor-pointer hover:bg-blue-100"
              onClick={() => setShowSignatureModal(true)}
            >
              {value ? (
                <img src={value} alt={field.type} className="max-h-full p-2" />
              ) : (
                <span className="text-sm text-gray-500">Click to {field.type}</span>
              )}
            </div>
            <SignatureModal
              open={showSignatureModal}
              onOpenChange={setShowSignatureModal}
              onSave={handleSignatureSave}
            />
          </>
        );
        
      case 'date':
        return (
          <input
            type="date"
            value={value || ''}
            onChange={(e) => onUpdate(e.target.value)}
            onFocus={onFocus}
            className="w-full h-full px-2 border-0 focus:outline-none"
          />
        );
        
      case 'text':
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onUpdate(e.target.value)}
            onFocus={onFocus}
            placeholder={field.placeholder}
            className="w-full h-full px-2 border-0 focus:outline-none"
          />
        );
        
      case 'checkbox':
        return (
          <div className="h-full flex items-center justify-center">
            <input
              type="checkbox"
              checked={value === 'true'}
              onChange={(e) => onUpdate(e.target.checked.toString())}
              onFocus={onFocus}
              className="w-5 h-5 cursor-pointer"
            />
          </div>
        );
        
      case 'dropdown':
        return (
          <select
            value={value || ''}
            onChange={(e) => onUpdate(e.target.value)}
            onFocus={onFocus}
            className="w-full h-full px-2 border-0 focus:outline-none cursor-pointer"
          >
            <option value="">Select...</option>
            {field.options?.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        );
        
      default:
        return null;
    }
  };
  
  return (
    <div
      className={cn(
        "absolute bg-white border-2 rounded transition-all",
        field.required && !value ? "border-red-400" : "border-blue-400",
        isFocused && "ring-2 ring-blue-500 ring-offset-2 z-10"
      )}
      style={{
        left: field.x,
        top: field.y,
        width: field.width,
        height: field.height
      }}
    >
      {renderField()}
    </div>
  );
}

export default function SigningPage() {
  const params = useParams();
  const router = useRouter();
  const documentId = params.documentId as string;
  const [currentPage, setCurrentPage] = useState(1);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [currentFieldIndex, setCurrentFieldIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { documents, updateDocument } = useDocumentStore();
  const document = documents.find(d => d.id === documentId);
  
  // Mock recipient - in real app, this would be determined by the signing link
  const currentRecipient = document?.recipients[0];
  const recipientFields = document?.fields.filter(f => f.recipientId === currentRecipient?.id) || [];
  const requiredFields = recipientFields.filter(f => f.required);
  const completedRequiredFields = requiredFields.filter(f => fieldValues[f.id]);
  const progress = requiredFields.length > 0 ? (completedRequiredFields.length / requiredFields.length) * 100 : 0;
  
  useEffect(() => {
    if (!document) {
      router.push('/sign');
    }
  }, [document, router]);
  
  if (!document || !currentRecipient) {
    return null;
  }
  
  const handleFieldUpdate = (fieldId: string, value: string) => {
    setFieldValues(prev => ({ ...prev, [fieldId]: value }));
  };
  
  const handleNextField = () => {
    if (currentFieldIndex < recipientFields.length - 1) {
      setCurrentFieldIndex(currentFieldIndex + 1);
      // Scroll to field if needed
      const nextField = recipientFields[currentFieldIndex + 1];
      if (nextField.page !== currentPage) {
        setCurrentPage(nextField.page);
      }
    }
  };
  
  const handlePreviousField = () => {
    if (currentFieldIndex > 0) {
      setCurrentFieldIndex(currentFieldIndex - 1);
      const prevField = recipientFields[currentFieldIndex - 1];
      if (prevField.page !== currentPage) {
        setCurrentPage(prevField.page);
      }
    }
  };
  
  const handleSubmit = async () => {
    // Check if all required fields are filled
    const missingRequired = requiredFields.filter(f => !fieldValues[f.id]);
    if (missingRequired.length > 0) {
      alert('Please fill all required fields');
      return;
    }
    
    setIsSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Update document status
    updateDocument(documentId, {
      status: 'completed',
      recipients: document.recipients.map(r => 
        r.id === currentRecipient.id 
          ? { ...r, status: 'signed', signedAt: new Date() }
          : r
      )
    });
    
    router.push(`/sign/${documentId}/complete`);
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-20">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <FileText className="h-6 w-6 text-gray-600" />
              <div>
                <h1 className="text-lg font-semibold text-gray-900">{document.title}</h1>
                <p className="text-sm text-gray-500">Signing as {currentRecipient.name}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-600">
                {completedRequiredFields.length} of {requiredFields.length} required fields completed
              </div>
              <Progress value={progress} className="w-32" />
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Document Viewer */}
          <div className="lg:col-span-2">
            <Card className="overflow-hidden">
              <PDFViewer
                fileUrl={document.fileUrl}
                currentPage={currentPage}
                totalPages={3}
                onPageChange={setCurrentPage}
                className="h-[800px]"
              >
                {recipientFields
                  .filter(field => field.page === currentPage)
                  .map((field, index) => (
                    <SigningField
                      key={field.id}
                      field={field}
                      value={fieldValues[field.id] || ''}
                      onUpdate={(value) => handleFieldUpdate(field.id, value)}
                      onFocus={() => setCurrentFieldIndex(recipientFields.findIndex(f => f.id === field.id))}
                      isFocused={recipientFields[currentFieldIndex]?.id === field.id}
                    />
                  ))}
              </PDFViewer>
            </Card>
            
            {/* Navigation */}
            <div className="flex items-center justify-between mt-4">
              <Button
                variant="outline"
                onClick={handlePreviousField}
                disabled={currentFieldIndex === 0}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous Field
              </Button>
              
              <span className="text-sm text-gray-600">
                Field {currentFieldIndex + 1} of {recipientFields.length}
              </span>
              
              <Button
                variant="outline"
                onClick={handleNextField}
                disabled={currentFieldIndex === recipientFields.length - 1}
              >
                Next Field
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Instructions */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Instructions</h2>
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Please review and complete all required fields marked in red. 
                  Click on each field to fill in your information.
                </AlertDescription>
              </Alert>
            </Card>
            
            {/* Field Summary */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Fields to Complete</h2>
              <div className="space-y-2">
                {recipientFields.map((field, index) => (
                  <div
                    key={field.id}
                    className={cn(
                      "flex items-center justify-between p-2 rounded cursor-pointer",
                      currentFieldIndex === index && "bg-blue-50",
                      fieldValues[field.id] && "text-green-600"
                    )}
                    onClick={() => {
                      setCurrentFieldIndex(index);
                      if (field.page !== currentPage) {
                        setCurrentPage(field.page);
                      }
                    }}
                  >
                    <div className="flex items-center gap-2">
                      {fieldValues[field.id] ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Clock className="h-4 w-4 text-gray-400" />
                      )}
                      <span className="text-sm capitalize">{field.type}</span>
                      {field.required && (
                        <span className="text-xs text-red-500">*</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500">Page {field.page}</span>
                  </div>
                ))}
              </div>
            </Card>
            
            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || progress < 100}
              className="w-full bg-blue-600 hover:bg-blue-700"
              size="lg"
            >
              {isSubmitting ? 'Submitting...' : 'Complete & Sign'}
            </Button>
            
            {/* Legal Notice */}
            <p className="text-xs text-gray-500 text-center">
              By clicking "Complete & Sign", I agree that my electronic signature 
              is the legal equivalent of my manual signature on this document.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}