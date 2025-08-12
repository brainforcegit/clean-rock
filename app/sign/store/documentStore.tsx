import { create } from 'zustand';

export type DocumentStatus = 'draft' | 'sent' | 'completed' | 'voided' | 'pending';
export type FieldType = 'signature' | 'initial' | 'date' | 'text' | 'checkbox' | 'dropdown';

export interface Recipient {
  id: string;
  email: string;
  name: string;
  status: 'pending' | 'signed' | 'declined';
  signedAt?: Date;
  order: number;
}

export interface DocumentField {
  id: string;
  type: FieldType;
  x: number;
  y: number;
  width: number;
  height: number;
  page: number;
  recipientId: string;
  required: boolean;
  value?: string;
  placeholder?: string;
  options?: string[]; // for dropdown
}

export interface Document {
  id: string;
  title: string;
  status: DocumentStatus;
  createdAt: Date;
  updatedAt: Date;
  fileUrl?: string;
  recipients: Recipient[];
  fields: DocumentField[];
  templateId?: string;
}

export interface SignatureData {
  type: 'draw' | 'type' | 'upload';
  data: string; // base64 or text
  color: string;
}

interface DocumentStore {
  // Documents
  documents: Document[];
  selectedDocument: Document | null;
  setSelectedDocument: (document: Document | null) => void;
  addDocument: (document: Document) => void;
  updateDocument: (id: string, updates: Partial<Document>) => void;
  deleteDocument: (id: string) => void;
  
  // Fields
  selectedField: DocumentField | null;
  setSelectedField: (field: DocumentField | null) => void;
  addField: (documentId: string, field: DocumentField) => void;
  updateField: (documentId: string, fieldId: string, updates: Partial<DocumentField>) => void;
  deleteField: (documentId: string, fieldId: string) => void;
  
  // Recipients
  addRecipient: (documentId: string, recipient: Recipient) => void;
  updateRecipient: (documentId: string, recipientId: string, updates: Partial<Recipient>) => void;
  deleteRecipient: (documentId: string, recipientId: string) => void;
  
  // Signatures
  savedSignatures: SignatureData[];
  addSignature: (signature: SignatureData) => void;
  
  // UI State
  isPreviewMode: boolean;
  setPreviewMode: (preview: boolean) => void;
  isDragging: boolean;
  setDragging: (dragging: boolean) => void;
  draggedFieldType: FieldType | null;
  setDraggedFieldType: (type: FieldType | null) => void;
}

export const useDocumentStore = create<DocumentStore>((set) => ({
  // Documents
  documents: [
    {
      id: '1',
      title: 'Service Agreement',
      status: 'pending',
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
      recipients: [
        { id: '1', email: 'john@example.com', name: 'John Doe', status: 'signed', order: 1, signedAt: new Date('2024-01-16') },
        { id: '2', email: 'jane@example.com', name: 'Jane Smith', status: 'pending', order: 2 }
      ],
      fields: []
    },
    {
      id: '2',
      title: 'NDA Template',
      status: 'draft',
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-10'),
      recipients: [],
      fields: []
    },
    {
      id: '3',
      title: 'Employment Contract',
      status: 'completed',
      createdAt: new Date('2024-01-05'),
      updatedAt: new Date('2024-01-08'),
      recipients: [
        { id: '3', email: 'employee@example.com', name: 'New Employee', status: 'signed', order: 1, signedAt: new Date('2024-01-08') }
      ],
      fields: []
    }
  ],
  selectedDocument: null,
  setSelectedDocument: (document) => set({ selectedDocument: document }),
  addDocument: (document) => set((state) => ({ documents: [...state.documents, document] })),
  updateDocument: (id, updates) => set((state) => ({
    documents: state.documents.map(doc => doc.id === id ? { ...doc, ...updates } : doc),
    selectedDocument: state.selectedDocument?.id === id ? { ...state.selectedDocument, ...updates } : state.selectedDocument
  })),
  deleteDocument: (id) => set((state) => ({
    documents: state.documents.filter(doc => doc.id !== id),
    selectedDocument: state.selectedDocument?.id === id ? null : state.selectedDocument
  })),
  
  // Fields
  selectedField: null,
  setSelectedField: (field) => set({ selectedField: field }),
  addField: (documentId, field) => set((state) => {
    const updatedDocuments = state.documents.map(doc => 
      doc.id === documentId 
        ? { ...doc, fields: [...doc.fields, field] }
        : doc
    );
    return {
      documents: updatedDocuments,
      selectedDocument: state.selectedDocument?.id === documentId
        ? updatedDocuments.find(doc => doc.id === documentId) || null
        : state.selectedDocument
    };
  }),
  updateField: (documentId, fieldId, updates) => set((state) => {
    const updatedDocuments = state.documents.map(doc => 
      doc.id === documentId 
        ? { 
            ...doc, 
            fields: doc.fields.map(field => 
              field.id === fieldId ? { ...field, ...updates } : field
            ) 
          }
        : doc
    );
    return {
      documents: updatedDocuments,
      selectedDocument: state.selectedDocument?.id === documentId
        ? updatedDocuments.find(doc => doc.id === documentId) || null
        : state.selectedDocument,
      selectedField: state.selectedField?.id === fieldId 
        ? { ...state.selectedField, ...updates }
        : state.selectedField
    };
  }),
  deleteField: (documentId, fieldId) => set((state) => {
    const updatedDocuments = state.documents.map(doc => 
      doc.id === documentId 
        ? { ...doc, fields: doc.fields.filter(field => field.id !== fieldId) }
        : doc
    );
    return {
      documents: updatedDocuments,
      selectedDocument: state.selectedDocument?.id === documentId
        ? updatedDocuments.find(doc => doc.id === documentId) || null
        : state.selectedDocument,
      selectedField: state.selectedField?.id === fieldId ? null : state.selectedField
    };
  }),
  
  // Recipients
  addRecipient: (documentId, recipient) => set((state) => {
    const updatedDocuments = state.documents.map(doc => 
      doc.id === documentId 
        ? { ...doc, recipients: [...doc.recipients, recipient] }
        : doc
    );
    return {
      documents: updatedDocuments,
      selectedDocument: state.selectedDocument?.id === documentId
        ? updatedDocuments.find(doc => doc.id === documentId) || null
        : state.selectedDocument
    };
  }),
  updateRecipient: (documentId, recipientId, updates) => set((state) => {
    const updatedDocuments = state.documents.map(doc => 
      doc.id === documentId 
        ? { 
            ...doc, 
            recipients: doc.recipients.map(recipient => 
              recipient.id === recipientId ? { ...recipient, ...updates } : recipient
            ) 
          }
        : doc
    );
    return {
      documents: updatedDocuments,
      selectedDocument: state.selectedDocument?.id === documentId
        ? updatedDocuments.find(doc => doc.id === documentId) || null
        : state.selectedDocument
    };
  }),
  deleteRecipient: (documentId, recipientId) => set((state) => {
    const updatedDocuments = state.documents.map(doc => 
      doc.id === documentId 
        ? { ...doc, recipients: doc.recipients.filter(recipient => recipient.id !== recipientId) }
        : doc
    );
    return {
      documents: updatedDocuments,
      selectedDocument: state.selectedDocument?.id === documentId
        ? updatedDocuments.find(doc => doc.id === documentId) || null
        : state.selectedDocument
    };
  }),
  
  // Signatures
  savedSignatures: [],
  addSignature: (signature) => set((state) => ({ 
    savedSignatures: [...state.savedSignatures, signature] 
  })),
  
  // UI State
  isPreviewMode: false,
  setPreviewMode: (preview) => set({ isPreviewMode: preview }),
  isDragging: false,
  setDragging: (dragging) => set({ isDragging: dragging }),
  draggedFieldType: null,
  setDraggedFieldType: (type) => set({ draggedFieldType: type })
}));