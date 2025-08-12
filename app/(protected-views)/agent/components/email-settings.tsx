"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { 
  Settings, 
  Mail, 
  Bell, 
  Shield, 
  Brain, 
  Clock, 
  MailOpen, 
  Languages,
  Sparkles,
  UserCog,
  ChevronRight,
  Zap,
  Briefcase,
  Users,
  Target,
  Send,
  MessageSquare,
  CheckCircle,
  Loader2,
  AlertCircle,
  Trash2,
  Link
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { EmailAgentService, ProviderEnum, EmailAccount } from "@/lib/api";
import { useToast } from "@/components/hooks/use-toast";

export function EmailSettings() {
  // Sample settings state
  const [settings, setSettings] = useState({
    monitoring: {
      enabled: true,
      checkInterval: 5, // minutes
      inboxOnly: true,
      includeSpamFolder: false,
      notificationsEnabled: true
    },
    ai: {
      responseTone: "professional",
      responseLength: "medium",
      includeSalutation: true,
      includeSignature: true,
      signatureText: "Best regards,\n[Your Name]\n[Your Title]\n[Your Company]",
      learnFromSentEmails: true
    },
    autoReply: {
      enabled: false,
      outOfOffice: false,
      customAutoReply: "I've received your email and will get back to you as soon as possible.",
      autoReplyDelay: 30 // minutes
    },
    security: {
      confirmBeforeSending: true,
      limitAccessToEmails: true,
      anonymizeData: false
    },
    campaign: {
      defaultObjective: "obj-1",
      requireApproval: true,
      trackConversions: true,
      sendReports: true,
      reportFrequency: "weekly"
    },
    integrations: {
      instantlyApiKey: ""
    }
  });
  
  // API key state
  const [isSavingApiKey, setIsSavingApiKey] = useState(false);
  const [apiKeySaved, setApiKeySaved] = useState(false);
  
  // Connected accounts state
  const [connectedAccounts, setConnectedAccounts] = useState<EmailAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  
  // Toast hook
  const { toast } = useToast();
  
  // Function to fetch connected accounts
  const fetchConnectedAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const response = await EmailAgentService.emailAgentAccountsList();
      setConnectedAccounts(response.results || []);
    } catch (error) {
      console.error('Failed to fetch connected accounts:', error);
      toast({
        title: "Error",
        description: "Failed to load connected accounts. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingAccounts(false);
    }
  };
  
  // Function to disconnect an account
  const disconnectAccount = async (accountId: number) => {
    try {
      await EmailAgentService.emailAgentAccountsDestroy(accountId);
      // Refresh the accounts list
      fetchConnectedAccounts();
      toast({
        title: "Account Disconnected",
        description: "Email account has been successfully disconnected."
      });
    } catch (error) {
      console.error('Failed to disconnect account:', error);
      toast({
        title: "Error",
        description: "Failed to disconnect account. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  // Fetch connected accounts on component mount
  useEffect(() => {
    fetchConnectedAccounts();
  }, []);

  // Function to get provider display name and icon
  const getProviderInfo = (provider: ProviderEnum) => {
    switch (provider) {
      case ProviderEnum.INSTANTLY:
        return { name: 'Instantly', icon: <Zap className="h-4 w-4 text-amber-600" /> };
      case ProviderEnum.GMAIL:
        return { name: 'Gmail', icon: <Mail className="h-4 w-4 text-red-600" /> };
      case ProviderEnum.OUTLOOK:
        return { name: 'Outlook', icon: <Mail className="h-4 w-4 text-blue-600" /> };
      case ProviderEnum.OTHER:
        return { name: 'Other', icon: <Mail className="h-4 w-4 text-gray-600" /> };
      default:
        return { name: 'Unknown', icon: <Mail className="h-4 w-4 text-gray-600" /> };
    }
  };

  // Function to save API key
  const saveApiKey = async () => {
    if (!settings.integrations.instantlyApiKey) return;
    
    setIsSavingApiKey(true);

    try {
      var resp = await EmailAgentService.emailAgentAccountsConnectCreate({
        provider: ProviderEnum.INSTANTLY,
      });
      
      console.log(resp);
      setApiKeySaved(true);
      
      // Refresh connected accounts to show the new connection
      fetchConnectedAccounts();
      
      toast({
        title: "API Key Saved",
        description: "Instantly API key has been successfully connected."
      });
      
      // Reset the saved state after 3 seconds
      setTimeout(() => setApiKeySaved(false), 3000);
    } catch (error) {
      console.error('Failed to save API key:', error);
      toast({
        title: "Error",
        description: "Failed to save API key. Please check your key and try again.",
        variant: "destructive"
      });
    } finally {
      setIsSavingApiKey(false);
    }
  };

  // Function to handle toggle changes
  const handleToggleChange = (section: string, setting: string) => {
    setSettings({
      ...settings,
      [section]: {
        ...settings[section as keyof typeof settings],
        [setting]: !(settings[section as keyof typeof settings] as any)[setting]
      }
    });
  };
  
  // Handle text input changes
  const handleTextChange = (section: string, setting: string, value: string) => {
    setSettings({
      ...settings,
      [section]: {
        ...settings[section as keyof typeof settings],
        [setting]: value
      }
    });
  };
  
  // Handle number input changes
  const handleNumberChange = (section: string, setting: string, value: string) => {
    setSettings({
      ...settings,
      [section]: {
        ...settings[section as keyof typeof settings],
        [setting]: parseInt(value) || 0
      }
    });
  };
  
  const SettingRow = ({ 
    title, 
    description, 
    children 
  }: { 
    title: string, 
    description: string, 
    children: React.ReactNode 
  }) => (
    <div className="py-4 border-b last:border-0">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h4 className="text-sm font-medium leading-none">{title}</h4>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );

  const SettingCard = ({ 
    icon, 
    title,
    children 
  }: { 
    icon: React.ReactNode, 
    title: string, 
    children: React.ReactNode 
  }) => (
    <Card className="mb-4">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center gap-2">
          {icon}
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-4 px-4">
        {children}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="grid gap-6">
        {/* Instantly API Key Integration - Moved to top */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center gap-2 mb-6">
            <Zap className="h-6 w-6 text-amber-600" />
            <h3 className="text-xl font-semibold">Instantly Integration</h3>
          </div>
          
          {!settings.integrations.instantlyApiKey && connectedAccounts.length === 0 && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md flex items-center gap-2 text-amber-700">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <p className="text-sm">Please enter your Instantly API key to enable email campaign functionality</p>
            </div>
          )}
          
          <div className="flex flex-col space-y-4">
            <div>
              <Label htmlFor="instantly-api-key" className="text-base font-medium mb-2 block">API Key</Label>
              <p className="text-sm text-gray-500 mb-3">Connect your Instantly account for email campaigns</p>
              <div className="flex gap-3">
                <Input
                  id="instantly-api-key"
                  type="password"
                  placeholder="Enter your API key"
                  className="font-mono flex-1"
                  value={settings.integrations.instantlyApiKey}
                  onChange={(e) => handleTextChange('integrations', 'instantlyApiKey', e.target.value)}
                />
                <Button 
                  className="bg-amber-600 hover:bg-amber-700" 
                  onClick={saveApiKey}
                  disabled={isSavingApiKey || !settings.integrations.instantlyApiKey}
                >
                  {isSavingApiKey ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : apiKeySaved ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Saved!
                    </>
                  ) : (
                    'Save API Key'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Connected Accounts Section */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Link className="h-6 w-6 text-green-600" />
              <h3 className="text-xl font-semibold">Connected Accounts</h3>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchConnectedAccounts}
              disabled={loadingAccounts}
            >
              {loadingAccounts ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Refresh'
              )}
            </Button>
          </div>

          {loadingAccounts ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-500">Loading connected accounts...</span>
            </div>
          ) : connectedAccounts.length === 0 ? (
            <div className="text-center py-8">
              <Mail className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg font-medium mb-2">No connected accounts</p>
              <p className="text-gray-400 text-sm">Connect your email accounts to get started with email automation</p>
            </div>
          ) : (
            <div className="space-y-3">
              {connectedAccounts.map((account) => {
                const providerInfo = getProviderInfo(account.provider);
                return (
                  <div key={account.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3">
                      {providerInfo.icon}
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-gray-900">{providerInfo.name}</h4>
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                            Connected
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          Connected on {new Date(account.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => disconnectAccount(account.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Disconnect
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Notification Settings - Commented out as not being utilized
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b flex items-center gap-2">
            <Bell className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-medium">Notification Settings</h3>
          </div>
          
          <div className="divide-y">
            <div className="py-5 px-6 flex items-center justify-between">
              <div>
                <h4 className="font-medium">Enable Email Monitoring</h4>
                <p className="text-sm text-gray-500">Automatically check for new emails</p>
              </div>
              <Switch 
                checked={settings.monitoring.enabled}
                onCheckedChange={() => handleToggleChange('monitoring', 'enabled')}
              />
            </div>

            {settings.monitoring.enabled && (
              <>
                <div className="py-5 px-6 flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Check Interval</h4>
                    <p className="text-sm text-gray-500">How frequently to check for new emails</p>
                  </div>
                  <div className="w-36">
                    <Select 
                      value={settings.monitoring.checkInterval.toString()} 
                      onValueChange={(value) => handleNumberChange('monitoring', 'checkInterval', value)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 min</SelectItem>
                        <SelectItem value="5">5 min</SelectItem>
                        <SelectItem value="15">15 min</SelectItem>
                        <SelectItem value="30">30 min</SelectItem>
                        <SelectItem value="60">1 hour</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="py-5 px-6 flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Monitor Inbox Only</h4>
                    <p className="text-sm text-gray-500">Only check the main inbox folder</p>
                  </div>
                  <Switch 
                    checked={settings.monitoring.inboxOnly}
                    onCheckedChange={() => handleToggleChange('monitoring', 'inboxOnly')}
                  />
                </div>
                
                <div className="py-5 px-6 flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Include Spam Folder</h4>
                    <p className="text-sm text-gray-500">Also monitor the spam/junk folder</p>
                  </div>
                  <Switch 
                    checked={settings.monitoring.includeSpamFolder}
                    onCheckedChange={() => handleToggleChange('monitoring', 'includeSpamFolder')}
                  />
                </div>
                
                <div className="py-5 px-6 flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Enable Notifications</h4>
                    <p className="text-sm text-gray-500">Receive notifications for new emails</p>
                  </div>
                  <Switch 
                    checked={settings.monitoring.notificationsEnabled}
                    onCheckedChange={() => handleToggleChange('monitoring', 'notificationsEnabled')}
                  />
                </div>
              </>
            )}
          </div>
        </div>
        */}

        {/* AI Behavior Settings - Commented out as not being utilized
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="p-4 border-b flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            <h3 className="text-lg font-medium">AI Behavior</h3>
          </div>
          
          <div className="divide-y">
            <div className="py-5 px-6 flex items-center justify-between">
              <div>
                <h4 className="font-medium">Response Tone</h4>
                <p className="text-sm text-gray-500">How the AI should sound in responses</p>
              </div>
              <div className="w-36">
                <Select 
                  value={settings.ai.responseTone} 
                  onValueChange={(value) => handleTextChange('ai', 'responseTone', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select tone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="friendly">Friendly</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="formal">Formal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="py-5 px-6 flex items-center justify-between">
              <div>
                <h4 className="font-medium">Response Length</h4>
                <p className="text-sm text-gray-500">Preferred length for AI responses</p>
              </div>
              <div className="w-36">
                <Select 
                  value={settings.ai.responseLength} 
                  onValueChange={(value) => handleTextChange('ai', 'responseLength', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select length" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="concise">Concise</SelectItem>
                    <SelectItem value="short">Short</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="detailed">Detailed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="py-5 px-6 flex items-center justify-between">
              <div>
                <h4 className="font-medium">Include Salutation</h4>
                <p className="text-sm text-gray-500">Add greeting at the beginning of emails</p>
              </div>
              <Switch 
                checked={settings.ai.includeSalutation}
                onCheckedChange={() => handleToggleChange('ai', 'includeSalutation')}
              />
            </div>
            
            <div className="py-5 px-6 flex items-center justify-between">
              <div>
                <h4 className="font-medium">Include Signature</h4>
                <p className="text-sm text-gray-500">Add your signature at the end of emails</p>
              </div>
              <Switch 
                checked={settings.ai.includeSignature}
                onCheckedChange={() => handleToggleChange('ai', 'includeSignature')}
              />
            </div>
            
            {settings.ai.includeSignature && (
              <div className="py-5 px-6">
                <div>
                  <h4 className="font-medium">Signature Text</h4>
                  <p className="text-sm text-gray-500 mb-3">Your email signature</p>
                </div>
                <Textarea 
                  value={settings.ai.signatureText} 
                  onChange={(e) => handleTextChange('ai', 'signatureText', e.target.value)}
                  className="min-h-[80px] w-full"
                />
              </div>
            )}
            
            <div className="py-5 px-6 flex items-center justify-between">
              <div>
                <h4 className="font-medium">Learn From Sent Emails</h4>
                <p className="text-sm text-gray-500">Improve AI responses based on your sent emails</p>
              </div>
              <Switch 
                checked={settings.ai.learnFromSentEmails}
                onCheckedChange={() => handleToggleChange('ai', 'learnFromSentEmails')}
              />
            </div>
          </div>
        </div>
        */}
      </div>
    </div>
  );
}        