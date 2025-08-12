'use client';

import { FileText, MoreVertical, Send, Eye, Trash2, Ban, Clock, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card } from '@/components/ui/card';
import { Document, DocumentStatus } from '../store/documentStore';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface DocumentListProps {
  documents: Document[];
  viewMode: 'grid' | 'list';
  onDocumentAction: (action: 'prepare' | 'send' | 'delete' | 'void', documentId: string) => void;
  onDocumentClick: (document: Document) => void;
}

const statusConfig: Record<DocumentStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700', icon: <FileText className="h-3 w-3" /> },
  sent: { label: 'Sent', color: 'bg-blue-100 text-blue-700', icon: <Send className="h-3 w-3" /> },
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700', icon: <Clock className="h-3 w-3" /> },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-700', icon: <CheckCircle className="h-3 w-3" /> },
  voided: { label: 'Voided', color: 'bg-red-100 text-red-700', icon: <Ban className="h-3 w-3" /> }
};

export function DocumentList({ documents, viewMode, onDocumentAction, onDocumentClick }: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No documents yet</h3>
        <p className="text-sm text-gray-500">Upload a document to get started</p>
      </div>
    );
  }
  
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {documents.map((doc) => (
          <Card
            key={doc.id}
            className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => onDocumentClick(doc)}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <FileText className="h-6 w-6 text-gray-600" />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {doc.status === 'draft' && (
                      <>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          onDocumentAction('prepare', doc.id);
                        }}>
                          <Eye className="h-4 w-4 mr-2" />
                          Prepare
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          onDocumentAction('send', doc.id);
                        }}>
                          <Send className="h-4 w-4 mr-2" />
                          Send
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    {(doc.status === 'sent' || doc.status === 'pending') && (
                      <>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          onDocumentAction('void', doc.id);
                        }}>
                          <Ban className="h-4 w-4 mr-2" />
                          Void
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem 
                      onClick={(e) => {
                        e.stopPropagation();
                        onDocumentAction('delete', doc.id);
                      }}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              <div>
                <h3 className="font-medium text-gray-900 line-clamp-1">{doc.title}</h3>
                <p className="text-sm text-gray-500 mt-1">
                  {formatDistanceToNow(doc.updatedAt, { addSuffix: true })}
                </p>
              </div>
              
              <div className="flex items-center justify-between">
                <Badge className={cn("gap-1", statusConfig[doc.status].color)}>
                  {statusConfig[doc.status].icon}
                  {statusConfig[doc.status].label}
                </Badge>
                {doc.recipients.length > 0 && (
                  <span className="text-xs text-gray-500">
                    {doc.recipients.filter(r => r.status === 'signed').length}/{doc.recipients.length} signed
                  </span>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }
  
  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <Card
          key={doc.id}
          className="p-4 hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => onDocumentClick(doc)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-gray-100 rounded-lg">
                <FileText className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{doc.title}</h3>
                <p className="text-sm text-gray-500">
                  Updated {formatDistanceToNow(doc.updatedAt, { addSuffix: true })}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <Badge className={cn("gap-1", statusConfig[doc.status].color)}>
                {statusConfig[doc.status].icon}
                {statusConfig[doc.status].label}
              </Badge>
              {doc.recipients.length > 0 && (
                <span className="text-sm text-gray-500">
                  {doc.recipients.filter(r => r.status === 'signed').length}/{doc.recipients.length} signed
                </span>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {doc.status === 'draft' && (
                    <>
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        onDocumentAction('prepare', doc.id);
                      }}>
                        <Eye className="h-4 w-4 mr-2" />
                        Prepare
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        onDocumentAction('send', doc.id);
                      }}>
                        <Send className="h-4 w-4 mr-2" />
                        Send
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {(doc.status === 'sent' || doc.status === 'pending') && (
                    <>
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        onDocumentAction('void', doc.id);
                      }}>
                        <Ban className="h-4 w-4 mr-2" />
                        Void
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem 
                    onClick={(e) => {
                      e.stopPropagation();
                      onDocumentAction('delete', doc.id);
                    }}
                    className="text-red-600"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}