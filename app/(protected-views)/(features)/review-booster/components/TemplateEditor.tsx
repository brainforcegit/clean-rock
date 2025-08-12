"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Mail, Eye, Copy, RotateCcw } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TemplateEditorProps {
  campaignType: 'sms' | 'email' | 'both';
}

const defaultSMSTemplate = "Hi {customer_name}, thanks for choosing {business_name}! We'd love to hear about your experience. Please leave us a review: {review_link}";

const defaultEmailTemplate = `Subject: Thank you for choosing {business_name}!

Hi {customer_name},

Thank you for choosing {business_name} for your recent service. We hope you had a great experience!

If you're happy with our service, would you mind taking a moment to leave us a review? Your feedback helps us improve and helps other customers find us.

{review_link}

Thanks again for your business!

Best regards,
The {business_name} Team`;

const availableVariables = [
  { name: 'customer_name', description: 'Customer\'s first name' },
  { name: 'business_name', description: 'Your business name' },
  { name: 'review_link', description: 'Link to leave a review' },
  { name: 'service_date', description: 'Date of service' },
  { name: 'service_type', description: 'Type of service provided' }
];

export default function TemplateEditor({ campaignType }: TemplateEditorProps) {
  const [smsTemplate, setSmsTemplate] = useState(defaultSMSTemplate);
  const [emailSubject, setEmailSubject] = useState('Thank you for choosing {business_name}!');
  const [emailTemplate, setEmailTemplate] = useState(defaultEmailTemplate);
  const [showPreview, setShowPreview] = useState(false);

  const insertVariable = (variable: string, isEmail = false) => {
    const placeholder = `{${variable}}`;
    if (isEmail) {
      setEmailTemplate(prev => prev + placeholder);
    } else {
      setSmsTemplate(prev => prev + placeholder);
    }
  };

  const resetToDefault = (type: 'sms' | 'email') => {
    if (type === 'sms') {
      setSmsTemplate(defaultSMSTemplate);
    } else {
      setEmailSubject('Thank you for choosing {business_name}!');
      setEmailTemplate(defaultEmailTemplate);
    }
  };

  const previewTemplate = (template: string, isSubject = false) => {
    return template
      .replace(/{customer_name}/g, 'John Smith')
      .replace(/{business_name}/g, 'Acme Services')
      .replace(/{review_link}/g, 'https://g.page/acme-services/review')
      .replace(/{service_date}/g, new Date().toLocaleDateString())
      .replace(/{service_type}/g, 'Premium Service');
  };

  const getSMSCharacterCount = () => {
    return previewTemplate(smsTemplate).length;
  };

  const getSMSSegmentCount = () => {
    const count = getSMSCharacterCount();
    return Math.ceil(count / 160);
  };

  return (
    <div className="space-y-6">
      {(campaignType === 'sms' || campaignType === 'both') && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                <CardTitle className="text-slate-900">SMS Template</CardTitle>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="border-slate-200 text-slate-600">
                  {getSMSCharacterCount()}/160 chars
                </Badge>
                <Badge variant="outline" className="border-slate-200 text-slate-600">
                  {getSMSSegmentCount()} SMS{getSMSSegmentCount() > 1 ? 's' : ''}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="sms-template">Message Content</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => resetToDefault('sms')}
                  className="border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset to Default
                </Button>
              </div>
              <Textarea
                id="sms-template"
                value={smsTemplate}
                onChange={(e) => setSmsTemplate(e.target.value)}
                className="border-slate-200 min-h-[100px]"
                placeholder="Enter your SMS message..."
              />
              {getSMSCharacterCount() > 160 && (
                <p className="text-sm text-blue-600">
                  Message will be sent as {getSMSSegmentCount()} SMS segments
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Available Variables</Label>
              <div className="flex flex-wrap gap-2">
                {availableVariables.map((variable) => (
                  <Button
                    key={variable.name}
                    variant="outline"
                    size="sm"
                    onClick={() => insertVariable(variable.name, false)}
                    className="border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    {variable.name}
                  </Button>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <Eye className="w-4 h-4 text-slate-600" />
                <Label className="text-slate-900">Preview</Label>
              </div>
              <p className="text-slate-700 text-sm">
                {previewTemplate(smsTemplate)}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {(campaignType === 'email' || campaignType === 'both') && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-blue-600" />
                <CardTitle className="text-slate-900">Email Template</CardTitle>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => resetToDefault('email')}
                className="border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset to Default
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-subject">Subject Line</Label>
              <Input
                id="email-subject"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="border-slate-200"
                placeholder="Enter email subject..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email-template">Email Content</Label>
              <Textarea
                id="email-template"
                value={emailTemplate}
                onChange={(e) => setEmailTemplate(e.target.value)}
                className="border-slate-200 min-h-[200px]"
                placeholder="Enter your email message..."
              />
            </div>

            <div className="space-y-2">
              <Label>Available Variables</Label>
              <div className="flex flex-wrap gap-2">
                {availableVariables.map((variable) => (
                  <Button
                    key={variable.name}
                    variant="outline"
                    size="sm"
                    onClick={() => insertVariable(variable.name, true)}
                    className="border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <Copy className="w-3 h-3 mr-1" />
                    {variable.name}
                  </Button>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-3">
                <Eye className="w-4 h-4 text-slate-600" />
                <Label className="text-slate-900">Preview</Label>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium text-slate-700">Subject:</Label>
                  <p className="text-slate-700 text-sm">
                    {previewTemplate(emailSubject)}
                  </p>
                </div>
                
                <div>
                  <Label className="text-sm font-medium text-slate-700">Body:</Label>
                  <div className="text-slate-700 text-sm whitespace-pre-line">
                    {previewTemplate(emailTemplate)}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-slate-900">Variable Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableVariables.map((variable) => (
              <div
                key={variable.name}
                className="p-3 border border-slate-200 rounded-lg"
              >
                <div className="flex items-center space-x-2 mb-1">
                  <code className="bg-slate-100 px-2 py-1 rounded text-sm font-mono text-slate-800">
                    {`{${variable.name}}`}
                  </code>
                </div>
                <p className="text-sm text-slate-600">{variable.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 