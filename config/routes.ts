import {
  BookOpen,
  DollarSign,
  GalleryVerticalEnd,
  HelpCircle,
  Home,
  Image,
  Lightbulb,
  Map,
  MessageSquareText,
  Newspaper,
  Palette,
  PieChart,
  Settings2,
  Sparkles,
  Coins, 
  Wallet,
  Trophy,
  Zap,
  Mail,
  Bot,
  Inbox,
  BarChart4,
  Target,
  Settings,
  Users,
  Phone,
  ExternalLink,
  GraduationCap,
  Wand2,
  Crown
} from "lucide-react"
import { LucideIcon } from "lucide-react"

interface Route {
  name: string
  path: string
  pathname: string
  icon: LucideIcon
  target?: string
}

export const dashboardRoutes: Route[] = [
  {
    name: "Dashboard",
    path: "/dashboard", 
    pathname: "/dashboard",
    icon: Home
  }
]

export const rankTrackerRoutes: Route[] = [
  {
    name: "Scans",
    path: "/scan",
    pathname: "/scan", 
    icon: Map
  }
]

export const citationRoutes: Route[] = [
  {
    name: "Citations",
    path: "/citations",
    pathname: "/citations",
    icon: BookOpen
  }
]

export const leadsRoutes: Route[] = [
  {
    name: "Leads",
    path: "/leads/search",
    pathname: "/leads/search",
    icon: Users
  }
]

export const gbpRoutes: Route[] = [
  {
    name: "GBP",
    path: "/gbp",
    pathname: "/gbp",
    icon: Bot
  },
  {
    name: "GBP Reviews",
    path: "/gbp-reviews",
    pathname: "/gbp-reviews",
    icon: MessageSquareText
  }
]

export const emailAgentRoutes: Route[] = [
  {
    name: "Email Agent",
    path: "/agent",
    pathname: "/agent",
    icon: Bot
  },
  {
    name: "Email Campaigns",
    path: "/agent/campaigns",
    pathname: "/agent/campaigns",
    icon: Mail
  },
  {
    name: "Email Inbox",
    path: "/agent/inbox",
    pathname: "/agent/inbox",
    icon: Inbox
  },
  {
    name: "Email Analytics",
    path: "/agent/analytics",
    pathname: "/agent/analytics",
    icon: BarChart4
  },
  {
    name: "Email Objectives",
    path: "/agent/objectives",
    pathname: "/agent/objectives",
    icon: Target
  },
  {
    name: "Email Settings",
    path: "/agent/settings",
    pathname: "/agent/settings",
    icon: Settings
  }
]

export const utilityRoutes: Route[] = [
  {
    name: "What's New",
    path: "/extra/whats-new",
    pathname: "/extra/whats-new",
    icon: Sparkles
  },
  {
    name: "PRO PERK",
    path: "/extra/pro-perks",
    pathname: "/extra/pro-perks",
    icon: Crown
  },
  {
    name: "Billing",
    path: "/extra/billing",
    pathname: "/extra/billing",
    icon: DollarSign
  },
  {
    name: "LocalRank Games",
    path: "/extra/games",
    pathname: "/extra/games",
    icon: Trophy
  },
  {
    name: "Suggest a feature",
    path: "https://localrank.featurebase.app/",
    pathname: "https://localrank.featurebase.app/",
    icon: Lightbulb,
    target: "_blank"
  },
  {
    name: "Changelog",
    path: "https://localrank.so/changelog",
    pathname: "https://localrank.so/changelog",
    icon: GalleryVerticalEnd,
    target: "_blank"
  },
  {
    name: "Earn $$",
    path: "/extra/earn",
    pathname: "/extra/earn",
    icon: Wallet
  },
  {
    name: "Customer Success",
    path: "/extra/customer-success",
    pathname: "/extra/customer-success",
    icon: Phone
  }
]

export const learnRoutes: Route[] = [
  {
    name: "Learn",
    path: "/learn",
    pathname: "/learn",
    icon: GraduationCap
  }
]

export const academyRoutes: Route[] = [
  {
    name: "Academy",
    path: "/academy",
    pathname: "/academy",
    icon: GraduationCap
  }
]

export const marketingAssetsRoutes: Route[] = [
  {
    name: "Marketing Assets",
    path: "/marketing-assets",
    pathname: "/marketing-assets",
    icon: Wand2
  }
]

export const marketingRoutes: {
  home: Route,
  pricing: Route,
  features: Route,
  faq: Route
} = {
  home: {
    name: "Home",
    path: "/",
    pathname: "/",
    icon: Home,
  },
  pricing: {
    name: "Pricing",
    path: "/pricing",
    pathname: "/pricing",
    icon: DollarSign,
  },
  features: {
    name: "Features",
    path: "/features",
    pathname: "/features",
    icon: Sparkles,
  },
  faq: {
    name: "FAQ",
    path: "/faq",
    pathname: "/faq",
    icon: HelpCircle,
  }
}

export const authRoutes = {
  login: {
    path: '/auth/login',
    label: 'Login',
  },
  signup: {
    path: '/auth/signup',
    label: 'Sign Up',
  },
} as const

export const dashboardMenuRoutes = {
  dashboard: {
    path: '/dashboard',
    label: 'Dashboard',
  },
  upgrade: {
    path: '/upgrade',
    label: 'Upgrade',
    icon: Sparkles,
  }

} as const
