'use client';

import { Pen, Calendar, Type, CheckSquare, ChevronDown, FileSignature } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FieldType } from '../store/documentStore';

interface FieldPaletteProps {
  onDragStart: (fieldType: FieldType) => void;
  onDragEnd: () => void;
}

const fieldTypes = [
  { type: 'signature' as FieldType, label: 'Signature', icon: Pen, color: 'text-blue-600' },
  { type: 'initial' as FieldType, label: 'Initial', icon: FileSignature, color: 'text-blue-600' },
  { type: 'date' as FieldType, label: 'Date', icon: Calendar, color: 'text-green-600' },
  { type: 'text' as FieldType, label: 'Text', icon: Type, color: 'text-gray-600' },
  { type: 'checkbox' as FieldType, label: 'Checkbox', icon: CheckSquare, color: 'text-purple-600' },
  { type: 'dropdown' as FieldType, label: 'Dropdown', icon: ChevronDown, color: 'text-orange-600' }
];

export function FieldPalette({ onDragStart, onDragEnd }: FieldPaletteProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border p-4">
      <h3 className="text-sm font-medium text-gray-900 mb-3">Fields</h3>
      <div className="space-y-2">
        {fieldTypes.map(({ type, label, icon: Icon, color }) => (
          <div
            key={type}
            draggable
            onDragStart={() => onDragStart(type)}
            onDragEnd={onDragEnd}
            className={cn(
              "flex items-center gap-3 p-3 rounded-lg border-2 border-dashed",
              "cursor-move hover:border-gray-400 hover:bg-gray-50",
              "transition-colors select-none"
            )}
          >
            <Icon className={cn("h-5 w-5", color)} />
            <span className="text-sm font-medium text-gray-700">{label}</span>
          </div>
        ))}
      </div>
      
      <div className="mt-4 pt-4 border-t">
        <p className="text-xs text-gray-500">
          Drag and drop fields onto the document
        </p>
      </div>
    </div>
  );
}