"use client";

import { useState } from "react";
import { Settings, Wand2, Copy, Download, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/hooks/use-toast";
import { serviceSlugMap } from "@/lib/data/services-map";
import Link from "next/link";

// Campaign templates data (simplified for generation)
const campaignTemplates = {
  'gmb-audit': {
    name: "GMB Audit Reveal",
    steps: [
      {
        subject: "Found 3 critical issues with {{business_name}}'s Google listing",
        body: `Hi {{owner_name}},

I was researching local {{industry}} businesses and came across {{business_name}}. I noticed some issues with your Google Business Profile that are likely costing you customers.

Would you like me to send you a free audit showing exactly what needs to be fixed?

Best regards,
{{your_name}}`
      },
      {
        subject: "Your free GMB audit is ready",
        body: `Hi {{owner_name}},

I've completed the audit of {{business_name}}'s Google Business Profile.

Here's your personalized report: {{audit_link}}

The 3 main issues I found are costing you an estimated 15-20 customers per month. The good news? They're all fixable.

Would you like me to walk you through the solutions?

Best regards,
{{your_name}}`
      },
      {
        subject: "Your competitors are pulling ahead",
        body: `Hi {{owner_name}},

I wanted to follow up on the GMB audit I sent for {{business_name}}.

Your competitors are currently outranking you for these important searches: {{rank_share_link}}

This directly impacts how many customers find you instead of them.

Are you available for a quick 10-minute call to discuss how to fix this?

Best regards,
{{your_name}}`
      }
    ]
  },
  'competitor-alert': {
    name: "Competitor Alert",
    steps: [
      {
        subject: "{{competitor_name}} just passed {{business_name}} in Google rankings",
        body: `Hi {{owner_name}},

I track local search rankings for {{industry}} businesses, and I noticed {{competitor_name}} just moved ahead of {{business_name}} for several important searches.

This means potential customers are now seeing them first instead of you.

Would you like to see exactly where you're losing ground?

Best regards,
{{your_name}}`
      },
      {
        subject: "See exactly where {{competitor_name}} is beating you",
        body: `Hi {{owner_name}},

Here's the current ranking comparison for {{business_name}} vs your top competitors:

{{rank_share_link}}

As you can see, you're missing out on prime visibility for searches that matter most to your business.

The good news? I know exactly how to help you reclaim those top spots.

Are you interested in learning more?

Best regards,
{{your_name}}`
      },
      {
        subject: "3 quick fixes to outrank {{competitor_name}}",
        body: `Hi {{owner_name}},

I've identified 3 specific changes that could help {{business_name}} outrank {{competitor_name}}:

1. Fix your Google Business Profile optimization gaps
2. Improve your local citation consistency
3. Enhance your review management strategy

These aren't huge projects - they're quick wins that can make a big difference.

Would you like me to show you exactly how to implement these?

Best regards,
{{your_name}}`
      }
    ]
  },
  'local-pack': {
    name: "Local Pack Domination",
    steps: [
      {
        subject: "{{business_name}} is missing from the Google 3-Pack",
        body: `Hi {{owner_name}},

When someone searches for "{{industry}} near me", {{business_name}} doesn't appear in the top 3 Google results (the "3-Pack").

This is costing you customers every single day.

77% of people never scroll past those first 3 results, which means they're not even seeing your business.

Would you like to know how to get into that top 3?

Best regards,
{{your_name}}`
      },
      {
        subject: "The 3-Pack is worth $10,000+ per month",
        body: `Hi {{owner_name}},

Studies show that businesses in the Google 3-Pack get 44% more calls and website visits than those below.

For a {{industry}} business like {{business_name}}, that could mean $10,000+ in additional monthly revenue.

I've created a custom roadmap showing exactly how to get {{business_name}} into the top 3: {{audit_link}}

The strategies inside have worked for dozens of local businesses just like yours.

Are you ready to dominate your local market?

Best regards,
{{your_name}}`
      },
      {
        subject: "Final chance: Your 3-Pack strategy",
        body: `Hi {{owner_name}},

I know you're busy running {{business_name}}, but I wanted to reach out one last time about your Google 3-Pack opportunity.

While you're focusing on serving customers, your competitors are claiming the top spots in local search.

The gap is only going to get wider unless you take action.

I have time for just 2 more strategy calls this week. Would you like one of those spots?

Best regards,
{{your_name}}`
      }
    ]
  },
  'mobile-first': {
    name: "Mobile-First Strategy",
    steps: [
      {
        subject: "{{business_name}}'s website is losing mobile customers",
        body: `Hi {{owner_name}},

I was checking how {{business_name}} appears on mobile devices and found some concerning issues.

68% of your potential customers are searching on mobile, but your website isn't optimized for them.

This is costing you customers every day who can't easily navigate your site on their phones.

Would you like to see a mobile analysis of your website?

Best regards,
{{your_name}}`
      },
      {
        subject: "Mobile optimization affects your Google rankings",
        body: `Hi {{owner_name}},

Google now uses mobile-first indexing, which means they primarily look at the mobile version of your website to determine rankings.

If {{business_name}}'s mobile experience isn't great, you're being penalized in all search results - not just mobile.

Here's how your site compares to mobile-optimized competitors: {{rank_share_link}}

This explains why you might be losing visibility in local search.

Would you like me to show you exactly what needs to be fixed?

Best regards,
{{your_name}}`
      },
      {
        subject: "Quick mobile fixes for {{business_name}}",
        body: `Hi {{owner_name}},

I've identified 3 quick mobile optimization fixes that could significantly improve {{business_name}}'s search rankings and customer experience:

1. Improve page loading speed on mobile
2. Fix navigation and button sizing issues
3. Optimize your Google Business Profile for mobile searches

These changes typically increase mobile conversions by 25-40%.

Are you interested in implementing these improvements?

Best regards,
{{your_name}}`
      }
    ]
  },
  'citation-cleanup': {
    name: "Citation Cleanup",
    steps: [
      {
        subject: "Found inconsistent business information for {{business_name}}",
        body: `Hi {{owner_name}},

I was doing a directory audit for local {{industry}} businesses and discovered that {{business_name}}'s information is inconsistent across different online directories.

This is confusing both customers and search engines, which hurts your local search rankings.

For example, I found 3 different phone numbers and 2 different addresses listed for your business.

Would you like me to send you a full citation audit?

Best regards,
{{your_name}}`
      },
      {
        subject: "Citation inconsistencies are hurting your rankings",
        body: `Hi {{owner_name}},

I've completed the citation audit for {{business_name}}.

Here's your detailed report: {{audit_link}}

The inconsistencies I found are directly impacting your local search visibility. Google can't confidently display your business when your information doesn't match across directories.

Businesses that clean up their citations typically see a 15-25% improvement in local search rankings.

Would you like help fixing these issues?

Best regards,
{{your_name}}`
      },
      {
        subject: "Your competitors have cleaner citations",
        body: `Hi {{owner_name}},

I wanted to follow up on the citation audit for {{business_name}}.

I also analyzed your top competitors and found that they have much more consistent business information across directories: {{rank_share_link}}

This gives them a significant advantage in local search results.

The good news? Citation cleanup is straightforward once you know what needs to be fixed.

Are you ready to get {{business_name}} the visibility it deserves?

Best regards,
{{your_name}}`
      }
    ]
  }
};

interface PersonalizationData {
  businessName: string;
  ownerName: string;
  industry: string;
  yourName: string;
  competitorName: string;
  auditLink: string;
  rankShareLink: string;
}

export default function EmailGeneratorPage() {
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [selectedNiche, setSelectedNiche] = useState("");
  const [personalization, setPersonalization] = useState<PersonalizationData>({
    businessName: "",
    ownerName: "",
    industry: "",
    yourName: "",
    competitorName: "",
    auditLink: "https://localrank.com/audit/[unique-id]",
    rankShareLink: "https://localrank.com/share/[rank-token]"
  });
  const [generatedCampaign, setGeneratedCampaign] = useState<any>(null);
  const { toast } = useToast();

  const handleGenerateCampaign = () => {
    if (!selectedTemplate || !personalization.businessName || !personalization.ownerName || !personalization.yourName) {
      toast({
        title: "Missing information",
        description: "Fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    const template = campaignTemplates[selectedTemplate as keyof typeof campaignTemplates];
    if (!template) return;

    // Replace placeholders with actual data
    const processedSteps = template.steps.map(step => ({
      ...step,
      subject: replacePlaceholders(step.subject, personalization),
      body: replacePlaceholders(step.body, personalization)
    }));

    setGeneratedCampaign({
      name: template.name,
      steps: processedSteps
    });
  };

  const replacePlaceholders = (text: string, data: PersonalizationData) => {
    return text
      .replace(/\{\{business_name\}\}/g, data.businessName)
      .replace(/\{\{owner_name\}\}/g, data.ownerName)
      .replace(/\{\{industry\}\}/g, data.industry || selectedNiche)
      .replace(/\{\{your_name\}\}/g, data.yourName)
      .replace(/\{\{competitor_name\}\}/g, data.competitorName)
      .replace(/\{\{audit_link\}\}/g, data.auditLink)
      .replace(/\{\{rank_share_link\}\}/g, data.rankShareLink);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied to clipboard",
        description: "Email content copied successfully.",
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Copy failed. Try again.",
        variant: "destructive",
      });
    }
  };

  const handleCopyStep = (step: any, index: number) => {
    const emailText = `Subject: ${step.subject}\n\n${step.body}`;
    copyToClipboard(emailText);
  };

  const handleCopyCampaign = () => {
    if (!generatedCampaign) return;

    const campaignText = generatedCampaign.steps.map((step: any, index: number) =>
      `EMAIL ${index + 1}\nSubject: ${step.subject}\n\n${step.body}\n\n---\n\n`
    ).join('');
    copyToClipboard(campaignText);
  };

  const handleDownloadCampaign = () => {
    if (!generatedCampaign) return;

    const campaignText = generatedCampaign.steps.map((step: any, index: number) =>
      `EMAIL ${index + 1}\nSubject: ${step.subject}\n\n${step.body}\n\n---\n\n`
    ).join('');

    const blob = new Blob([campaignText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generatedCampaign.name.replace(/\s+/g, '-').toLowerCase()}-campaign.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Campaign downloaded",
      description: "Campaign downloaded successfully.",
    });
  };

  return (
    <div className="container max-w-6xl mx-auto p-6">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/leads/email-templates">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Wand2 className="h-8 w-8 text-blue-600" />
            Email Campaign Generator
          </h1>
          <p className="text-gray-600 mt-2">
            Create personalized campaigns in minutes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Configuration Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Campaign Configuration
              </CardTitle>
              <CardDescription>
                Set campaign settings and personalization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="template">Campaign Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a campaign template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gmb-audit">GMB Audit Reveal</SelectItem>
                    <SelectItem value="competitor-alert">Competitor Alert</SelectItem>
                    <SelectItem value="local-pack">Local Pack Domination</SelectItem>
                    <SelectItem value="mobile-first">Mobile-First Strategy</SelectItem>
                    <SelectItem value="citation-cleanup">Citation Cleanup</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="niche">Industry/Niche</Label>
                <Select value={selectedNiche} onValueChange={setSelectedNiche}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select target industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(serviceSlugMap).map(([slug, name]) => (
                      <SelectItem key={slug} value={name}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Target Business Name *</Label>
                  <Input
                    id="businessName"
                    placeholder="ABC Roofing Co."
                    value={personalization.businessName}
                    onChange={(e) => setPersonalization({...personalization, businessName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ownerName">Owner Name *</Label>
                  <Input
                    id="ownerName"
                    placeholder="John Smith"
                    value={personalization.ownerName}
                    onChange={(e) => setPersonalization({...personalization, ownerName: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="yourName">Your Name *</Label>
                  <Input
                    id="yourName"
                    placeholder="Your name here"
                    value={personalization.yourName}
                    onChange={(e) => setPersonalization({...personalization, yourName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="competitorName">Main Competitor</Label>
                  <Input
                    id="competitorName"
                    placeholder="XYZ Roofing"
                    value={personalization.competitorName}
                    onChange={(e) => setPersonalization({...personalization, competitorName: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="auditLink">GBP Audit Link</Label>
                <Input
                  id="auditLink"
                  placeholder="https://localrank.com/audit/[unique-id]"
                  value={personalization.auditLink}
                  onChange={(e) => setPersonalization({...personalization, auditLink: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rankShareLink">Rank Share Link</Label>
                <Input
                  id="rankShareLink"
                  placeholder="https://localrank.com/share/[rank-token]"
                  value={personalization.rankShareLink}
                  onChange={(e) => setPersonalization({...personalization, rankShareLink: e.target.value})}
                />
              </div>

              <Button
                onClick={handleGenerateCampaign}
                className="w-full"
                disabled={!selectedTemplate}
              >
                <Wand2 className="h-4 w-4 mr-2" />
                Generate Campaign
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Preview Panel */}
        <div className="space-y-6">
          {generatedCampaign ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{generatedCampaign.name}</CardTitle>
                    <CardDescription>
                      Personalized for {personalization.businessName}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopyCampaign}>
                      <Copy className="h-4 w-4 mr-1" />
                      Copy All
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleDownloadCampaign}>
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {generatedCampaign.steps.map((step: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4 bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium">Email {index + 1}</h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyStep(step, index)}
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy
                        </Button>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs font-medium text-gray-500 mb-1">Subject:</p>
                          <p className="font-medium text-sm">{step.subject}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-500 mb-1">Body:</p>
                          <Textarea
                            value={step.body}
                            readOnly
                            className="text-sm min-h-[120px] resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-64">
                <div className="text-center">
                  <Wand2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Ready to Generate
                  </h3>
                  <p className="text-gray-500">
                    Fill in the configuration and click "Generate Campaign" to see your personalized emails.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}