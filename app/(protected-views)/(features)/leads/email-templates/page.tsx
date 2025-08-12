"use client";

import { useState } from "react";
import { Search, Mail, Copy, Filter, Wand2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/hooks/use-toast";

// Email campaign templates data
const emailCampaigns = [
  {
    id: 1,
    name: "GMB Audit Reveal",
    description: "Lead with value by revealing GMB issues",
    niche: "all",
    nicheLabel: "All Industries",
    steps: [
      {
        stepNumber: 1,
        subject: "Found 3 critical issues with {{business_name}}'s Google listing",
        body: `Hi {{owner_name}},

I was researching local {{industry}} businesses and came across {{business_name}}. I noticed some issues with your Google Business Profile that are likely costing you customers.

Would you like me to send you a free audit showing exactly what needs to be fixed?

Best regards,
{{your_name}}`
      },
      {
        stepNumber: 2,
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
        stepNumber: 3,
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
  {
    id: 2,
    name: "Competitor Alert",
    description: "Urgency-based approach highlighting competitor threats",
    niche: "competitive",
    nicheLabel: "Competitive Industries",
    steps: [
      {
        stepNumber: 1,
        subject: "{{competitor_name}} just passed {{business_name}} in Google rankings",
        body: `Hi {{owner_name}},

I track local search rankings for {{industry}} businesses, and I noticed {{competitor_name}} just moved ahead of {{business_name}} for several important searches.

This means potential customers are now seeing them first instead of you.

Would you like to see exactly where you're losing ground?

Best regards,
{{your_name}}`
      },
      {
        stepNumber: 2,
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
        stepNumber: 3,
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
  {
    id: 3,
    name: "Local Pack Domination",
    description: "Focus on Google 3-Pack visibility",
    niche: "service",
    nicheLabel: "Service Businesses",
    steps: [
      {
        stepNumber: 1,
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
        stepNumber: 2,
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
        stepNumber: 3,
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
  {
    id: 4,
    name: "Review Management Focus",
    description: "Target businesses with review challenges",
    niche: "reputation",
    nicheLabel: "Reputation-Sensitive",
    steps: [
      {
        stepNumber: 1,
        subject: "Your Google reviews are hurting {{business_name}}'s rankings",
        body: `Hi {{owner_name}},

I was analyzing local {{industry}} businesses and noticed that {{business_name}}'s Google reviews might be impacting your search rankings.

Google uses review signals to determine which businesses to show first in local search results.

Even businesses with great service can struggle if their review profile isn't optimized properly.

Would you like me to send you a free analysis of your review profile?

Best regards,
{{your_name}}`
      },
      {
        stepNumber: 2,
        subject: "Compare your reviews to top competitors",
        body: `Hi {{owner_name}},

I've completed the review analysis for {{business_name}}.

Here's how you compare to your top competitors: {{rank_share_link}}

The analysis shows specific areas where improving your review strategy could boost your local search rankings significantly.

Most business owners don't realize how much their review profile affects their visibility.

Would you like me to walk you through the opportunities I found?

Best regards,
{{your_name}}`
      },
      {
        stepNumber: 3,
        subject: "Free review management checklist for {{business_name}}",
        body: `Hi {{owner_name}},

I wanted to follow up with something helpful for {{business_name}}.

I've created a review management checklist that shows exactly how to:
- Get more positive reviews naturally
- Respond to negative reviews properly
- Use reviews to improve your Google rankings

This checklist has helped dozens of {{industry}} businesses improve their online reputation and search visibility.

Would you like me to send it over?

Best regards,
{{your_name}}`
      }
    ]
  },
  {
    id: 5,
    name: "Mobile-First Strategy",
    description: "Target businesses with poor mobile optimization",
    niche: "mobile",
    nicheLabel: "Mobile Optimization",
    steps: [
      {
        stepNumber: 1,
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
        stepNumber: 2,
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
        stepNumber: 3,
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
  {
    id: 6,
    name: "Citation Cleanup",
    description: "Address NAP inconsistencies across directories",
    niche: "citations",
    nicheLabel: "Directory Listings",
    steps: [
      {
        stepNumber: 1,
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
        stepNumber: 2,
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
        stepNumber: 3,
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
];

interface EmailStep {
  stepNumber: number;
  subject: string;
  body: string;
}

interface CampaignCardProps {
  campaign: typeof emailCampaigns[0];
  onCopyStep: (step: EmailStep) => void;
  onCopyCampaign: (campaign: typeof emailCampaigns[0]) => void;
}

function CampaignCard({ campaign, onCopyStep, onCopyCampaign }: CampaignCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Card className="w-full border shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold mb-2">{campaign.name}</CardTitle>
            <CardDescription className="text-sm text-gray-600 mb-3">
              {campaign.description}
            </CardDescription>
            <Badge variant="outline" className="text-xs">
              {campaign.nicheLabel}
            </Badge>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onCopyCampaign(campaign)}
              className="text-xs"
            >
              <Copy className="h-3 w-3 mr-1" />
              Copy All
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs"
            >
              {isExpanded ? 'Collapse' : 'Expand'}
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0">
          <div className="space-y-4">
            {campaign.steps.map((step, index) => (
              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-sm">Step {step.stepNumber}</h4>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onCopyStep(step)}
                    className="text-xs"
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1">Subject:</p>
                    <p className="text-sm font-medium">{step.subject}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1">Body:</p>
                    <p className="text-sm whitespace-pre-line text-gray-700">{step.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function EmailTemplatesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedNiche, setSelectedNiche] = useState("all");
  const { toast } = useToast();

  const filteredCampaigns = emailCampaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         campaign.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesNiche = selectedNiche === "all" || campaign.niche === selectedNiche;
    return matchesSearch && matchesNiche;
  });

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

  const handleCopyStep = (step: EmailStep) => {
    const emailText = `Subject: ${step.subject}\n\n${step.body}`;
    copyToClipboard(emailText);
  };

  const handleCopyCampaign = (campaign: typeof emailCampaigns[0]) => {
    const campaignText = campaign.steps.map((step, index) =>
      `EMAIL ${index + 1}\nSubject: ${step.subject}\n\n${step.body}\n\n---\n\n`
    ).join('');
    copyToClipboard(campaignText);
  };

  return (
    <div className="container max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Mail className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold">Email Campaign Templates</h1>
          </div>
          <Link href="/leads/email-generator">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Wand2 className="h-4 w-4 mr-2" />
              Create Custom Campaign
            </Button>
          </Link>
        </div>
        <p className="text-gray-600 text-lg">
          Copy proven email campaigns. Personalize and send.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search campaigns..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="md:w-64">
          <Select value={selectedNiche} onValueChange={setSelectedNiche}>
            <SelectTrigger>
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter by niche" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Industries</SelectItem>
              <SelectItem value="competitive">Competitive Industries</SelectItem>
              <SelectItem value="service">Service Businesses</SelectItem>
              <SelectItem value="reputation">Reputation-Sensitive</SelectItem>
              <SelectItem value="mobile">Mobile Optimization</SelectItem>
              <SelectItem value="citations">Directory Listings</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredCampaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            onCopyStep={handleCopyStep}
            onCopyCampaign={handleCopyCampaign}
          />
        ))}
      </div>

      {filteredCampaigns.length === 0 && (
        <div className="text-center py-12">
          <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns found</h3>
          <p className="text-gray-500">
            Adjust your search or filter settings.
          </p>
        </div>
      )}

      <div className="mt-12 p-6 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold mb-3">How to Use These Templates</h3>
        <div className="space-y-2 text-sm text-gray-700">
          <p><strong>Personalization Tokens:</strong></p>
          <ul className="list-disc pl-6 space-y-1">
            <li><code>{'{{business_name}}'}</code> - Target business name</li>
            <li><code>{'{{owner_name}}'}</code> - Business owner's name</li>
            <li><code>{'{{industry}}'}</code> - Business industry/niche</li>
            <li><code>{'{{audit_link}}'}</code> - Link to GBP audit report</li>
            <li><code>{'{{rank_share_link}}'}</code> - Link to ranking comparison</li>
            <li><code>{'{{your_name}}'}</code> - Your name</li>
            <li><code>{'{{competitor_name}}'}</code> - Main competitor's name</li>
          </ul>
        </div>
      </div>
    </div>
  );
}