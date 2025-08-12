import { create } from 'zustand'

interface EmailAccount {
  id: string
  email: string
  provider: 'gmail' | 'outlook' | 'other'
  isActive: boolean
  lastSync: Date
}

interface TwitterAccount {
  id: string
  handle: string
  isActive: boolean
  lastSync: Date
}

interface MonitoredEmail {
  id: string
  accountId: string
  from: string
  to: string[]
  subject: string
  body: string
  receivedAt: Date
  keywords: string[]
  importance: 'low' | 'medium' | 'high'
  isRead: boolean
  isStarred: boolean
  labels: string[]
}

interface MonitoredTweet {
  id: string
  accountId: string
  tweetId: string
  author: string
  authorHandle: string
  content: string
  likes: number
  retweets: number
  replies: number
  engagementRate: number
  createdAt: Date
  hashtags: string[]
  mentions: string[]
  sentiment: 'positive' | 'neutral' | 'negative'
}

interface Alert {
  id: string
  type: 'keyword' | 'threshold' | 'account' | 'custom'
  title: string
  description: string
  trigger: string
  isActive: boolean
  createdAt: Date
  lastTriggered?: Date
  notificationChannels: ('email' | 'inApp' | 'push')[]
}

interface MonitoringConfig {
  keywords: string[]
  phrases: string[]
  excludeKeywords: string[]
  monitoringFrequency: number // in minutes
  retentionDays: number
}

interface MonitoringStore {
  // Accounts
  emailAccounts: EmailAccount[]
  twitterAccounts: TwitterAccount[]
  addEmailAccount: (account: EmailAccount) => void
  addTwitterAccount: (account: TwitterAccount) => void
  removeEmailAccount: (id: string) => void
  removeTwitterAccount: (id: string) => void
  toggleAccountStatus: (type: 'email' | 'twitter', id: string) => void

  // Monitored Content
  emails: MonitoredEmail[]
  tweets: MonitoredTweet[]
  setEmails: (emails: MonitoredEmail[]) => void
  setTweets: (tweets: MonitoredTweet[]) => void
  updateEmail: (id: string, updates: Partial<MonitoredEmail>) => void
  updateTweet: (id: string, updates: Partial<MonitoredTweet>) => void

  // Alerts
  alerts: Alert[]
  addAlert: (alert: Alert) => void
  updateAlert: (id: string, updates: Partial<Alert>) => void
  removeAlert: (id: string) => void
  toggleAlert: (id: string) => void

  // Configuration
  config: MonitoringConfig
  updateConfig: (updates: Partial<MonitoringConfig>) => void

  // Loading states
  isLoadingEmails: boolean
  isLoadingTweets: boolean
  isLoadingAccounts: boolean
  setIsLoadingEmails: (loading: boolean) => void
  setIsLoadingTweets: (loading: boolean) => void
  setIsLoadingAccounts: (loading: boolean) => void

  // Filters
  emailFilter: {
    search: string
    sender: string
    dateRange: { start: Date | null; end: Date | null }
    importance: 'all' | 'low' | 'medium' | 'high'
    starred: boolean | null
  }
  tweetFilter: {
    search: string
    author: string
    dateRange: { start: Date | null; end: Date | null }
    minEngagement: number
    sentiment: 'all' | 'positive' | 'neutral' | 'negative'
  }
  setEmailFilter: (filter: Partial<MonitoringStore['emailFilter']>) => void
  setTweetFilter: (filter: Partial<MonitoringStore['tweetFilter']>) => void
}

export const useMonitoringStore = create<MonitoringStore>((set) => ({
  // Accounts
  emailAccounts: [],
  twitterAccounts: [],
  addEmailAccount: (account) => set((state) => ({ 
    emailAccounts: [...state.emailAccounts, account] 
  })),
  addTwitterAccount: (account) => set((state) => ({ 
    twitterAccounts: [...state.twitterAccounts, account] 
  })),
  removeEmailAccount: (id) => set((state) => ({ 
    emailAccounts: state.emailAccounts.filter(acc => acc.id !== id) 
  })),
  removeTwitterAccount: (id) => set((state) => ({ 
    twitterAccounts: state.twitterAccounts.filter(acc => acc.id !== id) 
  })),
  toggleAccountStatus: (type, id) => set((state) => ({
    ...(type === 'email' 
      ? { emailAccounts: state.emailAccounts.map(acc => acc.id === id ? { ...acc, isActive: !acc.isActive } : acc) }
      : { twitterAccounts: state.twitterAccounts.map(acc => acc.id === id ? { ...acc, isActive: !acc.isActive } : acc) }
    )
  })),

  // Monitored Content
  emails: [],
  tweets: [],
  setEmails: (emails) => set({ emails }),
  setTweets: (tweets) => set({ tweets }),
  updateEmail: (id, updates) => set((state) => ({
    emails: state.emails.map(email => email.id === id ? { ...email, ...updates } : email)
  })),
  updateTweet: (id, updates) => set((state) => ({
    tweets: state.tweets.map(tweet => tweet.id === id ? { ...tweet, ...updates } : tweet)
  })),

  // Alerts
  alerts: [],
  addAlert: (alert) => set((state) => ({ alerts: [...state.alerts, alert] })),
  updateAlert: (id, updates) => set((state) => ({
    alerts: state.alerts.map(alert => alert.id === id ? { ...alert, ...updates } : alert)
  })),
  removeAlert: (id) => set((state) => ({
    alerts: state.alerts.filter(alert => alert.id !== id)
  })),
  toggleAlert: (id) => set((state) => ({
    alerts: state.alerts.map(alert => alert.id === id ? { ...alert, isActive: !alert.isActive } : alert)
  })),

  // Configuration
  config: {
    keywords: [],
    phrases: [],
    excludeKeywords: [],
    monitoringFrequency: 15, // 15 minutes default
    retentionDays: 30
  },
  updateConfig: (updates) => set((state) => ({
    config: { ...state.config, ...updates }
  })),

  // Loading states
  isLoadingEmails: false,
  isLoadingTweets: false,
  isLoadingAccounts: false,
  setIsLoadingEmails: (loading) => set({ isLoadingEmails: loading }),
  setIsLoadingTweets: (loading) => set({ isLoadingTweets: loading }),
  setIsLoadingAccounts: (loading) => set({ isLoadingAccounts: loading }),

  // Filters
  emailFilter: {
    search: '',
    sender: '',
    dateRange: { start: null, end: null },
    importance: 'all',
    starred: null
  },
  tweetFilter: {
    search: '',
    author: '',
    dateRange: { start: null, end: null },
    minEngagement: 0,
    sentiment: 'all'
  },
  setEmailFilter: (filter) => set((state) => ({
    emailFilter: { ...state.emailFilter, ...filter }
  })),
  setTweetFilter: (filter) => set((state) => ({
    tweetFilter: { ...state.tweetFilter, ...filter }
  }))
}))