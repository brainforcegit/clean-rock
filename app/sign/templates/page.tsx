'use client';

import { useState } from 'react';
import { Plus, FileText, MoreVertical, Copy, Edit, Trash2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';

interface Template {
  id: string;
  title: string;
  description: string;
  fieldCount: number;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
}

// Mock templates data
const mockTemplates: Template[] = [
  {
    id: '1',
    title: 'Service Agreement',
    description: 'Standard service agreement template with payment terms and scope of work',
    fieldCount: 12,
    usageCount: 45,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
    tags: ['contracts', 'services']
  },
  {
    id: '2',
    title: 'Non-Disclosure Agreement',
    description: 'Mutual NDA template for protecting confidential information',
    fieldCount: 8,
    usageCount: 23,
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-10'),
    tags: ['legal', 'confidential']
  },
  {
    id: '3',
    title: 'Employment Contract',
    description: 'Full-time employment contract with benefits and compensation details',
    fieldCount: 20,
    usageCount: 15,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-12'),
    tags: ['hr', 'employment']
  },
  {
    id: '4',
    title: 'Invoice Template',
    description: 'Professional invoice template with payment details and terms',
    fieldCount: 10,
    usageCount: 78,
    createdAt: new Date('2024-01-08'),
    updatedAt: new Date('2024-01-20'),
    tags: ['billing', 'finance']
  }
];

export default function TemplatesPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [templates] = useState<Template[]>(mockTemplates);
  
  const filteredTemplates = templates.filter(template =>
    template.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    template.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  
  const handleUseTemplate = (templateId: string) => {
    // In real implementation, this would create a new document from template
    router.push(`/sign/prepare?templateId=${templateId}`);
  };
  
  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Templates</h1>
        <p className="text-gray-600">Create and manage reusable document templates</p>
      </div>
      
      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Create Template
        </Button>
      </div>
      
      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
          <p className="text-sm text-gray-500">
            {searchQuery ? 'Try adjusting your search' : 'Create your first template to get started'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTemplates.map((template) => (
            <Card key={template.id} className="p-4 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleUseTemplate(template.id)}>
                      <Copy className="h-4 w-4 mr-2" />
                      Use Template
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-red-600">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              <h3 className="font-medium text-gray-900 mb-1">{template.title}</h3>
              <p className="text-sm text-gray-500 mb-3 line-clamp-2">{template.description}</p>
              
              <div className="flex flex-wrap gap-1 mb-3">
                {template.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
              
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>{template.fieldCount} fields</span>
                <span>Used {template.usageCount} times</span>
              </div>
              
              <div className="mt-3 pt-3 border-t">
                <p className="text-xs text-gray-500">
                  Updated {formatDistanceToNow(template.updatedAt, { addSuffix: true })}
                </p>
              </div>
              
              <Button
                variant="outline"
                className="w-full mt-3"
                onClick={() => handleUseTemplate(template.id)}
              >
                Use Template
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}