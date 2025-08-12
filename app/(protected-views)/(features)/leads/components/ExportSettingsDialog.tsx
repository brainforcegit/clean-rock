import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { X, Download, Mail, Plus, ChevronDown, AlertCircle } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { LeadsService } from '@/lib/api/generated';

interface ExportSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: (options: { filterGenericEmails: boolean; excludeEmails: string[] }) => void;
  loading?: boolean;
  searchId?: string;
}

export const ExportSettingsDialog: React.FC<ExportSettingsDialogProps> = ({
  open,
  onOpenChange,
  onExport,
  loading = false,
  searchId
}) => {
  const [filterGenericEmails, setFilterGenericEmails] = useState(true);
  const [customEmails, setCustomEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [previewEmails, setPreviewEmails] = useState<string[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [showAllPatterns, setShowAllPatterns] = useState(false);
  
  const genericPatterns = [
    'info@', 'contact@', 'support@', 'admin@', 'sales@', 'hello@', 'help@',
    'service@', 'customer@', 'office@', 'general@', 'enquiry@', 'inquiry@',
    'reception@', 'orders@', 'booking@', 'reservations@', 'delivery@',
    'notifications@', 'noreply@', 'no-reply@', 'donotreply@', 'webmaster@',
    'marketing@', 'newsletter@', 'subscribe@', 'unsubscribe@', 'feedback@',
    'careers@', 'jobs@', 'hr@', 'billing@', 'accounts@', 'finance@', 'legal@',
    'privacy@', 'security@', 'abuse@', 'team@'
  ];

  // Function to check if email matches generic patterns
  const isGenericEmail = (email: string): boolean => {
    if (!email) return false;
    const lowerEmail = email.toLowerCase().trim();
    return genericPatterns.some(pattern => lowerEmail.startsWith(pattern));
  };

  // Fetch preview of emails that will be excluded
  useEffect(() => {
    const fetchPreview = async () => {
      if (!searchId || !open) return;
      
      setLoadingPreview(true);
      try {
        const results = await LeadsService.getSearchResults(searchId, 1, 100);
        const emails = results.results
          .map(lead => lead.email)
          .filter((email): email is string => !!email);
        setPreviewEmails(emails);
      } catch (error) {
        console.error('Failed to load email preview:', error);
      } finally {
        setLoadingPreview(false);
      }
    };

    fetchPreview();
  }, [searchId, open]);

  // Calculate which emails will be excluded
  const excludedEmails = useMemo(() => {
    const excluded: string[] = [];
    
    previewEmails.forEach(email => {
      const lowerEmail = email.toLowerCase();
      
      // Check if it's in custom exclusions
      if (customEmails.some(custom => lowerEmail === custom.toLowerCase())) {
        excluded.push(email);
      }
      // Check if it matches generic patterns
      else if (filterGenericEmails && isGenericEmail(email)) {
        excluded.push(email);
      }
    });
    
    return excluded;
  }, [previewEmails, customEmails, filterGenericEmails]);

  const handleAddEmail = () => {
    const trimmedEmail = emailInput.trim().toLowerCase();
    if (trimmedEmail && !customEmails.includes(trimmedEmail)) {
      setCustomEmails([...customEmails, trimmedEmail]);
      setEmailInput('');
    }
  };

  const handleRemoveEmail = (email: string) => {
    setCustomEmails(customEmails.filter(e => e !== email));
  };

  const handleExport = () => {
    onExport({
      filterGenericEmails,
      excludeEmails: customEmails
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Settings
          </DialogTitle>
          <DialogDescription>
            Exclude unwanted emails from export
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Filter Generic Emails Toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="filter-generic" className="text-base font-medium">
                  Filter Generic Emails
                </Label>
                <p className="text-sm text-muted-foreground">
                  Remove generic emails automatically
                </p>
              </div>
              <Switch
                id="filter-generic"
                checked={filterGenericEmails}
                onCheckedChange={setFilterGenericEmails}
              />
            </div>
            
            {(filterGenericEmails || customEmails.length > 0) && excludedEmails.length > 0 && (
              <Collapsible
                open={showAllPatterns}
                onOpenChange={setShowAllPatterns}
                className="mt-3"
              >
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between p-2 h-auto"
                  >
                    <span className="text-xs text-muted-foreground">
                      {loadingPreview ? 'Loading preview...' : `View emails to be excluded (${excludedEmails.length})`}
                    </span>
                    <ChevronDown className={`h-4 w-4 transition-transform ${showAllPatterns ? 'rotate-180' : ''}`} />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                  <div className="rounded-md bg-muted/50 p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="h-3 w-3 text-muted-foreground" />
                      <p className="text-xs font-medium">These emails will be excluded from export:</p>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      <div className="flex flex-wrap gap-1.5">
                        {excludedEmails.map((email, index) => (
                          <Badge key={index} variant="secondary" className="text-xs py-0.5">
                            <Mail className="h-3 w-3 mr-1" />
                            {email}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    {previewEmails.length >= 100 && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Showing preview from first 100 results
                      </p>
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}
          </div>

          {/* Custom Email Exclusions */}
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Exclude specific email addresses or patterns (e.g., sales@company.com)
            </p>
            
            <div className="flex gap-2">
              <Input
                id="custom-emails"
                type="email"
                placeholder="e.g., sales@company.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddEmail();
                  }
                }}
              />
              <Button
                type="button"
                size="sm"
                onClick={handleAddEmail}
                disabled={!emailInput.trim()}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            {customEmails.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {customEmails.map((email) => (
                  <Badge key={email} variant="outline" className="text-xs pr-1">
                    <Mail className="h-3 w-3 mr-1" />
                    {email}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                      onClick={() => handleRemoveEmail(email)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={loading}>
            {loading ? (
              <>
                <Download className="h-4 w-4 mr-2 animate-pulse" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};