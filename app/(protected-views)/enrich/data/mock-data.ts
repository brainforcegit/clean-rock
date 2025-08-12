// Add interface for the lead type
interface Lead {
  id: string;
  name: string;
  email: string;
  company: string;
  title?: string;
  phone?: string;
  position?: string;
  signupDate: string;
  abandonedStep: string;
  status: string;
  linkedin?: string;
  twitter?: string | null;
  recentActivity?: string;
  enriched: boolean;
  recoveryProbability: number;
  potentialValue: number;
  leadSource?: string;
  notes?: string;
  history?: Array<{
    date: string;
    action: string;
    description: string;
  }>;
}

// Mock Lead Data
export const mockLeads: Lead[] = [
  {
    id: "lead-1",
    name: "John Smith",
    email: "john.smith@acmecorp.com",
    company: "Acme Corporation",
    title: "Marketing Director",
    phone: "+1 (555) 123-4567",
    position: "Marketing Director",
    signupDate: "2023-10-15T14:30:00Z",
    abandonedStep: "Payment Information",
    status: "Not Contacted",
    linkedin: "linkedin.com/in/johnsmith",
    twitter: "twitter.com/johnsmith",
    recentActivity: "Posted about marketing automation on LinkedIn 2 days ago",
    enriched: true,
    recoveryProbability: 78,
    potentialValue: 1200,
    leadSource: "Website Visit",
    notes: "Interested in our marketing automation platform for their team of 15",
    history: [
      { date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), action: "Lead Created", description: "Lead generated from website visit" },
      { date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), action: "Added to CRM", description: "Lead information added to CRM system" },
      { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), action: "Abandoned Checkout", description: "Started payment process but didn't complete" },
      { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), action: "Contact Enriched", description: "Lead data enriched from social profiles" }
    ]
  },
  {
    id: "lead-2",
    name: "Sarah Johnson",
    email: "sarah.j@techvision.io",
    company: "TechVision",
    title: "CTO",
    phone: "+1 (555) 987-6543",
    position: "CTO",
    signupDate: "2023-10-16T09:15:00Z",
    abandonedStep: "Plan Selection",
    status: "Email Sent",
    linkedin: "linkedin.com/in/sarahjohnson",
    twitter: "twitter.com/sarahj_tech",
    recentActivity: "Published an article about AI implementation",
    enriched: true,
    recoveryProbability: 65,
    potentialValue: 3500,
    leadSource: "Free Trial",
    notes: "Started free trial but didn't upgrade to paid plan. Comparing several solutions.",
    history: [
      { date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), action: "Lead Created", description: "Signed up for free trial" },
      { date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), action: "Trial Started", description: "Began using product trial" },
      { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), action: "Trial Expired", description: "Free trial ended without conversion" },
      { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), action: "Contact Enriched", description: "Lead data enriched from social profiles" },
      { date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), action: "Email Sent", description: "Recovery email sent with special offer" }
    ]
  },
  {
    id: "lead-3",
    name: "Michael Wong",
    email: "m.wong@globalinc.com",
    company: "Global Inc",
    title: "Sales Manager",
    phone: "+1 (555) 765-4321",
    position: "Sales Manager",
    signupDate: "2023-10-14T16:45:00Z",
    abandonedStep: "Account Creation",
    status: "Responded",
    linkedin: "linkedin.com/in/michaelwong",
    twitter: null,
    recentActivity: "Viewed your pricing page 3 times in the last week",
    enriched: true,
    recoveryProbability: 89,
    potentialValue: 2100,
    leadSource: "Product Demo",
    notes: "Attended product demo but didn't create account. Expressed concerns about implementation time.",
    history: [
      { date: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(), action: "Lead Created", description: "Registered for product demo" },
      { date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), action: "Demo Completed", description: "Attended product demonstration" },
      { date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), action: "Account Creation Abandoned", description: "Started but didn't complete account setup" },
      { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), action: "Contact Enriched", description: "Lead data enriched from social profiles" },
      { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), action: "Email Sent", description: "Follow-up email sent" },
      { date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), action: "Lead Response", description: "Lead responded with interest, requesting more information" }
    ]
  },
  {
    id: "lead-4",
    name: "Alex Davis",
    email: "alex.davis@startuphub.co",
    company: "Startup Hub",
    title: "Founder & CEO",
    phone: "+1 (555) 444-1234",
    position: "Founder & CEO",
    signupDate: "2023-10-17T11:20:00Z",
    abandonedStep: "Integration Setup",
    status: "Not Contacted",
    linkedin: "linkedin.com/in/alexdavis",
    twitter: "twitter.com/alexdavis_sh",
    recentActivity: "Looking for CRM solutions based on recent tweets",
    enriched: false,
    recoveryProbability: 72,
    potentialValue: 4500,
    leadSource: "Webinar",
    notes: "Attended integration webinar but didn't complete setup steps. High value potential client.",
    history: [
      { date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), action: "Lead Created", description: "Signed up through website form" },
      { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), action: "Documentation Downloaded", description: "Downloaded integration guide" },
      { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), action: "Integration Abandoned", description: "Started but didn't complete integration setup" }
    ]
  },
  {
    id: "lead-5",
    name: "Emma Wilson",
    email: "ewilson@edutech.org",
    company: "EduTech Solutions",
    title: "Product Manager",
    signupDate: "2023-10-13T13:10:00Z",
    abandonedStep: "Feature Configuration",
    status: "Recovered",
    linkedin: "linkedin.com/in/emmawilson",
    twitter: "twitter.com/emma_wilson",
    recentActivity: "Mentioned your competitor in a LinkedIn comment",
    enriched: true,
    recoveryProbability: 95,
    potentialValue: 1800
  },
  {
    id: "lead-6",
    name: "Daniel Park",
    email: "dpark@healthsolutions.med",
    company: "Health Solutions Inc",
    title: "Operations Director",
    signupDate: "2023-10-12T15:35:00Z",
    abandonedStep: "Team Invitation",
    status: "Email Sent",
    linkedin: "linkedin.com/in/danielpark",
    twitter: null,
    recentActivity: "Recently changed jobs from MedTech to Health Solutions",
    enriched: true,
    recoveryProbability: 60,
    potentialValue: 2800
  },
  {
    id: "lead-7",
    name: "Olivia Martinez",
    email: "olivia@retailgroup.com",
    company: "Retail Group International",
    title: "Digital Marketing Specialist",
    signupDate: "2023-10-18T10:05:00Z",
    abandonedStep: "Payment Information",
    status: "Not Contacted",
    linkedin: "linkedin.com/in/oliviamartinez",
    twitter: "twitter.com/olivia_mktg",
    recentActivity: "Searching for automation tools according to their Google Analytics",
    enriched: false,
    recoveryProbability: 81,
    potentialValue: 1500
  },
  {
    id: "lead-8",
    name: "Robert Chen",
    email: "robert.c@financeplus.net",
    company: "Finance Plus",
    title: "IT Director",
    signupDate: "2023-10-11T14:55:00Z",
    abandonedStep: "Data Import",
    status: "Recovered",
    linkedin: "linkedin.com/in/robertchen",
    twitter: "twitter.com/robertc_tech",
    recentActivity: "Liked your recent product announcement on Twitter",
    enriched: true,
    recoveryProbability: 92,
    potentialValue: 3200
  }
]; 