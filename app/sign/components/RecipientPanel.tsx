'use client';

import { useState } from 'react';
import { Plus, X, User, Mail, Check, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Recipient } from '../store/documentStore';
import { cn } from '@/lib/utils';

interface RecipientPanelProps {
  recipients: Recipient[];
  onAddRecipient: (recipient: Omit<Recipient, 'id'>) => void;
  onUpdateRecipient: (id: string, updates: Partial<Recipient>) => void;
  onRemoveRecipient: (id: string) => void;
  selectedRecipientId?: string;
  onSelectRecipient: (id: string) => void;
}

const recipientColors = [
  { id: '1', color: 'bg-blue-500' },
  { id: '2', color: 'bg-green-500' },
  { id: '3', color: 'bg-purple-500' },
  { id: '4', color: 'bg-orange-500' },
  { id: '5', color: 'bg-pink-500' }
];

export function RecipientPanel({
  recipients,
  onAddRecipient,
  onUpdateRecipient,
  onRemoveRecipient,
  selectedRecipientId,
  onSelectRecipient
}: RecipientPanelProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRecipient, setNewRecipient] = useState({ name: '', email: '' });
  
  const handleAddRecipient = () => {
    if (newRecipient.name && newRecipient.email) {
      onAddRecipient({
        name: newRecipient.name,
        email: newRecipient.email,
        status: 'pending',
        order: recipients.length + 1
      });
      setNewRecipient({ name: '', email: '' });
      setShowAddForm(false);
    }
  };
  
  const getRecipientColor = (index: number) => {
    return recipientColors[index % recipientColors.length].color;
  };
  
  return (
    <div className="bg-white rounded-lg shadow-sm border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-900">Recipients</h3>
        {!showAddForm && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>
      
      <div className="space-y-3">
        {recipients.map((recipient, index) => (
          <Card
            key={recipient.id}
            className={cn(
              "p-3 cursor-pointer transition-all",
              selectedRecipientId === recipient.id && "ring-2 ring-blue-500"
            )}
            onClick={() => onSelectRecipient(recipient.id)}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium", getRecipientColor(index))}>
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{recipient.name}</p>
                  <p className="text-xs text-gray-500">{recipient.email}</p>
                  <div className="mt-1">
                    {recipient.status === 'signed' ? (
                      <Badge variant="outline" className="text-green-600 gap-1">
                        <Check className="h-3 w-3" />
                        Signed
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-yellow-600 gap-1">
                        <Clock className="h-3 w-3" />
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveRecipient(recipient.id);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="mt-3">
              <Label className="text-xs">Signing Order</Label>
              <Select
                value={recipient.order.toString()}
                onValueChange={(value) => onUpdateRecipient(recipient.id, { order: parseInt(value) })}
              >
                <SelectTrigger className="h-8 mt-1" onClick={(e) => e.stopPropagation()}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: recipients.length }, (_, i) => (
                    <SelectItem key={i + 1} value={(i + 1).toString()}>
                      {i + 1}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Card>
        ))}
        
        {showAddForm && (
          <Card className="p-3 space-y-3">
            <div>
              <Label htmlFor="recipient-name" className="text-xs">Name</Label>
              <Input
                id="recipient-name"
                value={newRecipient.name}
                onChange={(e) => setNewRecipient({ ...newRecipient, name: e.target.value })}
                placeholder="John Doe"
                className="h-8 mt-1"
              />
            </div>
            <div>
              <Label htmlFor="recipient-email" className="text-xs">Email</Label>
              <Input
                id="recipient-email"
                type="email"
                value={newRecipient.email}
                onChange={(e) => setNewRecipient({ ...newRecipient, email: e.target.value })}
                placeholder="john@example.com"
                className="h-8 mt-1"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleAddRecipient}
                disabled={!newRecipient.name || !newRecipient.email}
                className="flex-1"
              >
                Add
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowAddForm(false);
                  setNewRecipient({ name: '', email: '' });
                }}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </Card>
        )}
      </div>
      
      {recipients.length === 0 && !showAddForm && (
        <p className="text-sm text-gray-500 text-center py-4">
          No recipients added yet
        </p>
      )}
    </div>
  );
}