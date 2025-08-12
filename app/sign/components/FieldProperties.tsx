'use client';

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { DocumentField, Recipient } from '../store/documentStore';

interface FieldPropertiesProps {
  field: DocumentField | null;
  recipients: Recipient[];
  onUpdateField: (updates: Partial<DocumentField>) => void;
  onDeleteField: () => void;
}

export function FieldProperties({ field, recipients, onUpdateField, onDeleteField }: FieldPropertiesProps) {
  if (!field) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Field Properties</h3>
        <p className="text-sm text-gray-500 text-center py-8">
          Select a field to view its properties
        </p>
      </div>
    );
  }
  
  return (
    <div className="bg-white rounded-lg shadow-sm border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-900">Field Properties</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDeleteField}
          className="h-8 text-red-600 hover:text-red-700"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="space-y-4">
        <div>
          <Label className="text-xs">Field Type</Label>
          <p className="text-sm font-medium text-gray-900 mt-1 capitalize">{field.type}</p>
        </div>
        
        <div>
          <Label htmlFor="field-recipient" className="text-xs">Assigned To</Label>
          <Select
            value={field.recipientId}
            onValueChange={(value) => onUpdateField({ recipientId: value })}
          >
            <SelectTrigger id="field-recipient" className="mt-1">
              <SelectValue placeholder="Select recipient" />
            </SelectTrigger>
            <SelectContent>
              {recipients.map((recipient) => (
                <SelectItem key={recipient.id} value={recipient.id}>
                  {recipient.name} ({recipient.email})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex items-center justify-between">
          <Label htmlFor="field-required" className="text-xs">Required Field</Label>
          <Switch
            id="field-required"
            checked={field.required}
            onCheckedChange={(checked) => onUpdateField({ required: checked })}
          />
        </div>
        
        {field.type === 'text' && (
          <div>
            <Label htmlFor="field-placeholder" className="text-xs">Placeholder Text</Label>
            <Input
              id="field-placeholder"
              value={field.placeholder || ''}
              onChange={(e) => onUpdateField({ placeholder: e.target.value })}
              placeholder="Enter placeholder..."
              className="mt-1"
            />
          </div>
        )}
        
        {field.type === 'dropdown' && (
          <div>
            <Label htmlFor="field-options" className="text-xs">Options (one per line)</Label>
            <Textarea
              id="field-options"
              value={field.options?.join('\n') || ''}
              onChange={(e) => onUpdateField({ options: e.target.value.split('\n').filter(o => o.trim()) })}
              placeholder="Option 1&#10;Option 2&#10;Option 3"
              className="mt-1"
              rows={4}
            />
          </div>
        )}
        
        <div className="pt-2 border-t">
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
            <div>
              <span className="font-medium">Position:</span> {Math.round(field.x)}, {Math.round(field.y)}
            </div>
            <div>
              <span className="font-medium">Size:</span> {field.width} × {field.height}
            </div>
            <div className="col-span-2">
              <span className="font-medium">Page:</span> {field.page}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}