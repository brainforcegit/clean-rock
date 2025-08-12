import { useState, useCallback, useEffect } from 'react';
import { useDocumentStore, DocumentStatus, FieldType, Document } from '../store/documentStore';
import { useRouter } from 'next/navigation';

export const useDocumentUI = () => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'status'>('date');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  
  const {
    documents,
    selectedDocument,
    setSelectedDocument,
    addDocument,
    updateDocument,
    deleteDocument,
    isPreviewMode,
    setPreviewMode,
    isDragging,
    setDragging,
    draggedFieldType,
    setDraggedFieldType,
    addField,
    selectedField,
    setSelectedField
  } = useDocumentStore();
  
  // Filter and sort documents
  const filteredDocuments = documents
    .filter(doc => {
      const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return b.updatedAt.getTime() - a.updatedAt.getTime();
        case 'title':
          return a.title.localeCompare(b.title);
        case 'status':
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });
  
  // Handle document upload
  const handleUpload = useCallback((files: File[]) => {
    files.forEach(file => {
      const newDocument: Document = {
        id: Date.now().toString(),
        title: file.name.replace(/\.[^/.]+$/, ''),
        status: 'draft',
        createdAt: new Date(),
        updatedAt: new Date(),
        recipients: [],
        fields: []
      };
      addDocument(newDocument);
    });
    setShowUploadModal(false);
  }, [addDocument]);
  
  // Handle document actions
  const handleDocumentAction = useCallback((action: 'prepare' | 'send' | 'delete' | 'void', documentId: string) => {
    switch (action) {
      case 'prepare':
        router.push(`/sign/prepare?id=${documentId}`);
        break;
      case 'send':
        updateDocument(documentId, { status: 'sent' });
        break;
      case 'delete':
        deleteDocument(documentId);
        break;
      case 'void':
        updateDocument(documentId, { status: 'voided' });
        break;
    }
  }, [router, updateDocument, deleteDocument]);
  
  // Handle field drag and drop
  const handleFieldDragStart = useCallback((fieldType: FieldType) => {
    setDraggedFieldType(fieldType);
    setDragging(true);
  }, [setDraggedFieldType, setDragging]);
  
  const handleFieldDragEnd = useCallback(() => {
    setDraggedFieldType(null);
    setDragging(false);
  }, [setDraggedFieldType, setDragging]);
  
  const handleFieldDrop = useCallback((e: React.DragEvent, pageNumber: number) => {
    e.preventDefault();
    if (!draggedFieldType || !selectedDocument) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newField = {
      id: Date.now().toString(),
      type: draggedFieldType,
      x,
      y,
      width: draggedFieldType === 'signature' ? 200 : 150,
      height: draggedFieldType === 'signature' ? 80 : 40,
      page: pageNumber,
      recipientId: selectedDocument.recipients[0]?.id || '',
      required: true
    };
    
    addField(selectedDocument.id, newField);
    handleFieldDragEnd();
  }, [draggedFieldType, selectedDocument, addField, handleFieldDragEnd]);
  
  // Stats calculation
  const documentStats = {
    total: documents.length,
    draft: documents.filter(d => d.status === 'draft').length,
    sent: documents.filter(d => d.status === 'sent').length,
    completed: documents.filter(d => d.status === 'completed').length,
    pending: documents.filter(d => d.status === 'pending').length
  };
  
  return {
    // Documents
    documents: filteredDocuments,
    selectedDocument,
    setSelectedDocument,
    documentStats,
    
    // UI State
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    showUploadModal,
    setShowUploadModal,
    showSignatureModal,
    setShowSignatureModal,
    isPreviewMode,
    setPreviewMode,
    
    // Drag and Drop
    isDragging,
    draggedFieldType,
    handleFieldDragStart,
    handleFieldDragEnd,
    handleFieldDrop,
    
    // Actions
    handleUpload,
    handleDocumentAction,
    
    // Field Management
    selectedField,
    setSelectedField
  };
};