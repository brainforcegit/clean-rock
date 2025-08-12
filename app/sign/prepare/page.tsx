'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Send, Eye, EyeOff, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PDFViewer } from '../components/PDFViewer';
import { FieldPalette } from '../components/FieldPalette';
import { RecipientPanel } from '../components/RecipientPanel';
import { FieldProperties } from '../components/FieldProperties';
import { useDocumentStore } from '../store/documentStore';
import { useDocumentUI } from '../logic/useDocumentUI';
import { cn } from '@/lib/utils';

// Field component to render on the document
function DocumentField({ 
  field, 
  isSelected, 
  recipientColor,
  onClick 
}: { 
  field: any; 
  isSelected: boolean;
  recipientColor: string;
  onClick: () => void;
}) {
  const fieldStyles = {
    signature: 'border-blue-400 bg-blue-50',
    initial: 'border-blue-400 bg-blue-50',
    date: 'border-green-400 bg-green-50',
    text: 'border-gray-400 bg-gray-50',
    checkbox: 'border-purple-400 bg-purple-50',
    dropdown: 'border-orange-400 bg-orange-50'
  };
  
  return (
    <div
      className={cn(
        "absolute border-2 rounded cursor-move transition-all",
        fieldStyles[field.type as keyof typeof fieldStyles],
        isSelected && "ring-2 ring-blue-500 ring-offset-2"
      )}
      style={{
        left: field.x,
        top: field.y,
        width: field.width,
        height: field.height
      }}
      onClick={onClick}
    >
      <div className="p-2 h-full flex items-center justify-between">
        <span className="text-xs font-medium capitalize">{field.type}</span>
        <div className={cn("w-4 h-4 rounded-full", recipientColor)} />
      </div>
    </div>
  );
}

export default function PreparePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const documentId = searchParams.get('id');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('');
  
  const {
    selectedDocument,
    setSelectedDocument,
    addRecipient,
    updateRecipient,
    deleteRecipient,
    selectedField,
    setSelectedField,
    updateField,
    deleteField,
    isPreviewMode,
    setPreviewMode
  } = useDocumentStore();
  
  const {
    handleFieldDragStart,
    handleFieldDragEnd,
    handleFieldDrop
  } = useDocumentUI();
  
  useEffect(() => {
    if (documentId) {
      const doc = useDocumentStore.getState().documents.find(d => d.id === documentId);
      if (doc) {
        setSelectedDocument(doc);
        if (doc.recipients.length > 0) {
          setSelectedRecipientId(doc.recipients[0].id);
        }
      }
    }
  }, [documentId, setSelectedDocument]);
  
  if (!selectedDocument) {
    return null;
  }
  
  const recipientColors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-purple-500',
    'bg-orange-500',
    'bg-pink-500'
  ];
  
  const getRecipientColor = (recipientId: string) => {
    const index = selectedDocument.recipients.findIndex(r => r.id === recipientId);
    return recipientColors[index % recipientColors.length];
  };
  
  const handleSend = () => {
    // In real implementation, this would send the document
    alert('Document sent successfully!');
    router.push('/sign');
  };
  
  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/sign')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">{selectedDocument.title}</h1>
              <p className="text-sm text-gray-500">Prepare document for signing</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setPreviewMode(!isPreviewMode)}
            >
              {isPreviewMode ? (
                <>
                  <EyeOff className="h-4 w-4 mr-2" />
                  Edit Mode
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </>
              )}
            </Button>
            <Button variant="outline">
              <Save className="h-4 w-4 mr-2" />
              Save as Template
            </Button>
            <Button 
              onClick={handleSend}
              disabled={selectedDocument.recipients.length === 0}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Send className="h-4 w-4 mr-2" />
              Send
            </Button>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        {!isPreviewMode && (
          <div className="w-64 bg-white border-r p-4 space-y-4 overflow-y-auto">
            <FieldPalette
              onDragStart={handleFieldDragStart}
              onDragEnd={handleFieldDragEnd}
            />
            <RecipientPanel
              recipients={selectedDocument.recipients}
              onAddRecipient={(recipient) => addRecipient(selectedDocument.id, {
                ...recipient,
                id: Date.now().toString()
              })}
              onUpdateRecipient={(id, updates) => updateRecipient(selectedDocument.id, id, updates)}
              onRemoveRecipient={(id) => deleteRecipient(selectedDocument.id, id)}
              selectedRecipientId={selectedRecipientId}
              onSelectRecipient={setSelectedRecipientId}
            />
          </div>
        )}
        
        {/* Document Viewer */}
        <div className="flex-1">
          <PDFViewer
            fileUrl={selectedDocument.fileUrl}
            currentPage={currentPage}
            totalPages={3} // Mock total pages
            onPageChange={setCurrentPage}
            onDrop={!isPreviewMode ? handleFieldDrop : undefined}
            onDragOver={!isPreviewMode ? (e) => e.preventDefault() : undefined}
          >
            {/* Render fields */}
            {selectedDocument.fields
              .filter(field => field.page === currentPage)
              .map((field) => (
                <DocumentField
                  key={field.id}
                  field={field}
                  isSelected={selectedField?.id === field.id}
                  recipientColor={getRecipientColor(field.recipientId)}
                  onClick={() => !isPreviewMode && setSelectedField(field)}
                />
              ))}
          </PDFViewer>
        </div>
        
        {/* Right Sidebar */}
        {!isPreviewMode && (
          <div className="w-80 bg-white border-l p-4">
            <FieldProperties
              field={selectedField}
              recipients={selectedDocument.recipients}
              onUpdateField={(updates) => {
                if (selectedField) {
                  updateField(selectedDocument.id, selectedField.id, updates);
                }
              }}
              onDeleteField={() => {
                if (selectedField) {
                  deleteField(selectedDocument.id, selectedField.id);
                  setSelectedField(null);
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}