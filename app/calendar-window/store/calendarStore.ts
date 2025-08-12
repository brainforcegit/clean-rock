import { create } from 'zustand';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  date: string; // Format: YYYY-MM-DD
  priority?: 'low' | 'medium' | 'high';
  status?: 'pending' | 'in-progress' | 'completed';
  color?: string;
  details?: string;
  tags?: string[];
}

interface CalendarStore {
  currentDate: Date;
  selectedEventId: string | null;
  showEventDetails: boolean;
  events: Map<string, CalendarEvent[]>;
  setCurrentDate: (date: Date) => void;
  navigateDay: (direction: 'prev' | 'next') => void;
  getEventsForDate: (date: Date) => CalendarEvent[];
  setSelectedEvent: (eventId: string | null) => void;
  setShowEventDetails: (show: boolean) => void;
  navigateEvents: (direction: 'up' | 'down') => void;
}

// Helper function to format date as YYYY-MM-DD
const formatDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Generate demo events for multiple dates
const generateDemoEvents = (): Map<string, CalendarEvent[]> => {
  const eventsMap = new Map<string, CalendarEvent[]>();
  const today = new Date();
  
  // Today's events
  const todayKey = formatDateKey(today);
  eventsMap.set(todayKey, [
    {
      id: `${todayKey}-1`,
      title: 'Morning Standup',
      description: 'Daily team synchronization meeting',
      details: 'Review yesterday\'s progress, discuss today\'s priorities, identify blockers. Team members: Sarah (frontend), Mike (backend), Lisa (QA). Focus on authentication module completion and API integration issuesReview yesterday\'s progress, discuss today\'s priorities, identify blockers. Team members: Sarah (frontend), Mike (backend), Lisa (QA). Focus on authentication module completion and API integration issuesReview yesterday\'s progress, discuss today\'s priorities, identify blockers. Team members: Sarah (frontend), Mike (backend), Lisa (QA). Focus on authentication module completion and API integration issuesReview yesterday\'s progress, discuss today\'s priorities, identify blockers. Team members: Sarah (frontend), Mike (backend), Lisa (QA). Focus on authentication module completion and API integration issuesReview yesterday\'s progress, discuss today\'s priorities, identify blockers. Team members: Sarah (frontend), Mike (backend), Lisa (QA). Focus on authentication module completion and API integration issues.',
      startTime: '09:00',
      endTime: '10:30',
      date: todayKey,
      status: 'completed',
      color: '#00FF00',
      tags: ['meeting', 'daily', 'team']
    },
    {
      id: `${todayKey}-2`,
      title: 'Fix OAuth Integration',
      description: 'Critical authentication bug affecting production',
      details: 'Users experiencing 401 errors when attempting Google OAuth login. Issue started after yesterday\'s deployment. Error occurs during callback URL processing. Need to check CORS settings, validate redirect URIs, and ensure proper token handling. Customer impact: ~300 users affected.',
      startTime: '09:45',
      endTime: '11:30',
      date: todayKey,
      priority: 'high',
      status: 'in-progress',
      color: '#FF0000',
      tags: ['bug', 'auth', 'critical', 'production']
    },
    {
      id: `${todayKey}-3`,
      title: 'Quick Sync with DevOps',
      description: 'Deployment pipeline discussion',
      details: 'Discuss CI/CD improvements and staging environment issues. Topics: Docker image optimization, build time reduction, automated testing coverage.',
      startTime: '10:00',
      endTime: '10:15',
      date: todayKey,
      color: '#FF69B4',
      tags: ['devops', 'sync']
    },
    {
      id: `${todayKey}-4`,
      title: 'API Endpoint Development',
      description: 'Implement new user profile endpoints',
      details: 'Create REST endpoints for user profile management: GET /api/v2/users/:id/profile, PUT /api/v2/users/:id/profile, POST /api/v2/users/:id/avatar. Include validation, error handling, rate limiting. Write unit tests and update Swagger documentation.',
      startTime: '11:30',
      endTime: '13:00',
      date: todayKey,
      priority: 'medium',
      status: 'pending',
      color: '#FFA500',
      tags: ['backend', 'api', 'development']
    },
    {
      id: `${todayKey}-5`,
      title: 'Lunch & Learn',
      description: 'WebAssembly in Modern Web Apps',
      details: 'Team presentation on WASM integration strategies. Topics covered: Performance benefits, use cases, Rust/WASM toolchain, practical examples with image processing.',
      startTime: '12:30',
      endTime: '13:30',
      date: todayKey,
      color: '#9370DB',
      tags: ['learning', 'team', 'tech-talk']
    },
    {
      id: `${todayKey}-6`,
      title: 'Code Review Session',
      description: 'Review PRs #234, #235, #237',
      details: 'PR #234: New payment integration (stripe webhook handlers). PR #235: Frontend performance optimizations (lazy loading, code splitting). PR #237: Database migration scripts for user analytics. Focus on security, performance, and code maintainability.',
      startTime: '14:00',
      endTime: '15:00',
      date: todayKey,
      color: '#00FFFF',
      tags: ['review', 'collaboration']
    },
    {
      id: `${todayKey}-7`,
      title: 'Client Demo Preparation',
      description: 'Prepare demo for tomorrow\'s client meeting',
      details: 'Set up demo environment with latest features. Prepare presentation slides covering: New dashboard analytics, improved performance metrics (40% faster load times), mobile app updates, Q4 roadmap. Test all demo scenarios and prepare backup plans.',
      startTime: '15:00',
      endTime: '16:30',
      date: todayKey,
      priority: 'high',
      status: 'pending',
      color: '#FF00FF',
      tags: ['client', 'demo', 'preparation']
    },
    {
      id: `${todayKey}-8`,
      title: 'Security Patch Review',
      description: 'Review and apply critical security updates',
      details: 'CVE-2024-1234 affecting dependency X. Need to update package versions, run security audit, test affected components. Risk level: High. Affected services: Auth, Payment processing.',
      startTime: '15:30',
      endTime: '16:00',
      date: todayKey,
      priority: 'high',
      status: 'pending',
      color: '#DC143C',
      tags: ['security', 'urgent']
    },
    {
      id: `${todayKey}-9`,
      title: 'Sprint Planning',
      description: 'Plan next sprint tasks and priorities',
      details: 'Review backlog items, estimate story points, assign tasks. Sprint goals: Complete user management module, implement real-time notifications, improve test coverage to 80%. Team capacity: 120 story points.',
      startTime: '16:30',
      endTime: '17:30',
      date: todayKey,
      priority: 'medium',
      color: '#32CD32',
      tags: ['planning', 'sprint', 'agile']
    },
    {
      id: `${todayKey}-10`,
      title: 'Database Optimization',
      description: 'Optimize slow queries identified in monitoring',
      details: 'Queries taking >2s: user_analytics aggregation, transaction history joins. Add indexes, optimize query structure, consider caching strategy. Expected improvement: 60% reduction in query time.',
      startTime: '17:30',
      endTime: '18:30',
      date: todayKey,
      priority: 'medium',
      status: 'pending',
      color: '#FFD700',
      tags: ['database', 'performance', 'backend']
    }
  ]);
  
  // Tomorrow's events
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = formatDateKey(tomorrow);
  
  eventsMap.set(tomorrowKey, [
    {
      id: `${tomorrowKey}-1`,
      title: 'Early Architecture Review',
      description: 'Microservices architecture discussion',
      details: 'Review proposed microservices split: User Service, Payment Service, Notification Service. Discuss inter-service communication (gRPC vs REST), data consistency strategies, deployment orchestration with Kubernetes.',
      startTime: '08:30',
      endTime: '10:00',
      date: tomorrowKey,
      priority: 'high',
      color: '#4B0082',
      tags: ['architecture', 'planning', 'technical']
    },
    {
      id: `${tomorrowKey}-2`,
      title: 'Client Presentation',
      description: 'Q4 Progress & Roadmap Presentation',
      details: 'Present to Acme Corp stakeholders. Agenda: Q3 achievements (15 min), Live demo of new features (30 min), Q4 roadmap discussion (20 min), Q&A (25 min). Key stakeholders: CEO, CTO, Product Manager. Focus on ROI metrics and user engagement improvements.',
      startTime: '10:00',
      endTime: '11:30',
      date: tomorrowKey,
      priority: 'high',
      status: 'pending',
      color: '#FF1493',
      tags: ['client', 'presentation', 'important']
    },
    {
      id: `${tomorrowKey}-3`,
      title: 'Performance Testing',
      description: 'Load testing for new features',
      details: 'Run load tests simulating 10K concurrent users. Test scenarios: Login flow, Dashboard rendering, Report generation, API rate limiting. Tools: K6, Grafana. Success criteria: <200ms response time at p95, <0.1% error rate.',
      startTime: '11:30',
      endTime: '13:00',
      date: tomorrowKey,
      priority: 'medium',
      color: '#00CED1',
      tags: ['testing', 'performance', 'qa']
    },
    {
      id: `${tomorrowKey}-4`,
      title: 'Tech Interview',
      description: 'Senior Frontend Developer position',
      details: 'Interview candidate for senior role. Technical assessment: React/TypeScript expertise, System design (45 min), Coding challenge (45 min), Cultural fit discussion (30 min). Prepare questions on performance optimization, state management, and team collaboration.',
      startTime: '14:00',
      endTime: '15:30',
      date: tomorrowKey,
      color: '#FF8C00',
      tags: ['interview', 'hiring', 'hr']
    },
    {
      id: `${tomorrowKey}-5`,
      title: 'Security Audit Meeting',
      description: 'Quarterly security review',
      details: 'Review penetration testing results, discuss OWASP top 10 compliance, plan security improvements. Findings: 2 critical, 5 medium, 12 low severity issues. Priority focus on SQL injection prevention and XSS mitigation.',
      startTime: '14:30',
      endTime: '15:00',
      date: tomorrowKey,
      priority: 'high',
      color: '#8B0000',
      tags: ['security', 'audit', 'compliance']
    },
    {
      id: `${tomorrowKey}-6`,
      title: 'Mobile App Bug Fixes',
      description: 'Fix critical issues in v2.3.1',
      details: 'Issues to fix: Crash on iOS 17 devices during photo upload, Android notification delays, Dark mode UI glitches, Memory leak in chat module. Test on physical devices before release.',
      startTime: '15:30',
      endTime: '17:00',
      date: tomorrowKey,
      priority: 'high',
      status: 'pending',
      color: '#FF4500',
      tags: ['mobile', 'bugfix', 'ios', 'android']
    },
    {
      id: `${tomorrowKey}-7`,
      title: 'Documentation Sprint',
      description: 'Update technical documentation',
      details: 'Update API docs with new endpoints, write deployment guide for new infrastructure, create onboarding documentation for new developers, update README files. Use swagger for API docs, markdown for guides.',
      startTime: '17:00',
      endTime: '18:00',
      date: tomorrowKey,
      priority: 'low',
      color: '#708090',
      tags: ['documentation', 'technical-writing']
    },
    {
      id: `${tomorrowKey}-8`,
      title: 'Team Retrospective',
      description: 'Sprint retrospective and team feedback',
      details: 'Discuss what went well, what could be improved, action items for next sprint. Topics: Communication improvements, tool adoption (new monitoring system), process optimization. Use start/stop/continue format.',
      startTime: '17:30',
      endTime: '18:30',
      date: tomorrowKey,
      color: '#20B2AA',
      tags: ['team', 'agile', 'retrospective']
    }
  ]);
  
  return eventsMap;
};

export const useCalendarStore = create<CalendarStore>((set, get) => ({
  currentDate: new Date(),
  selectedEventId: null,
  showEventDetails: false,
  events: generateDemoEvents(),
  
  setCurrentDate: (date) => set({ currentDate: date }),
  
  navigateDay: (direction) => {
    const { currentDate } = get();
    const newDate = new Date(currentDate);
    if (direction === 'next') {
      newDate.setDate(newDate.getDate() + 1);
    } else {
      newDate.setDate(newDate.getDate() - 1);
    }
    set({ currentDate: newDate, selectedEventId: null });
  },
  
  getEventsForDate: (date) => {
    const { events } = get();
    const dateKey = formatDateKey(date);
    return events.get(dateKey) || [];
  },
  
  setSelectedEvent: (eventId) => set({ selectedEventId: eventId }),
  
  setShowEventDetails: (show) => set({ showEventDetails: show }),
  
  navigateEvents: (direction) => {
    const { currentDate, selectedEventId, getEventsForDate } = get();
    const events = getEventsForDate(currentDate);
    
    if (events.length === 0) return;
    
    // Sort events by start time, then by end time for proper visual order
    const sortedEvents = [...events].sort((a, b) => {
      const aStart = parseInt(a.startTime.replace(':', ''));
      const bStart = parseInt(b.startTime.replace(':', ''));
      
      if (aStart !== bStart) {
        return aStart - bStart;
      }
      
      // If start times are equal, sort by end time
      const aEnd = parseInt(a.endTime.replace(':', ''));
      const bEnd = parseInt(b.endTime.replace(':', ''));
      return aEnd - bEnd;
    });
    
    if (!selectedEventId) {
      // Select first or last event based on direction
      const newSelectedId = direction === 'down' ? sortedEvents[0].id : sortedEvents[sortedEvents.length - 1].id;
      set({ selectedEventId: newSelectedId });
    } else {
      // Find current index in sorted array and navigate
      const currentIndex = sortedEvents.findIndex(e => e.id === selectedEventId);
      let newIndex = currentIndex;
      
      if (direction === 'down') {
        newIndex = (currentIndex + 1) % sortedEvents.length;
      } else {
        newIndex = currentIndex - 1 < 0 ? sortedEvents.length - 1 : currentIndex - 1;
      }
      
      set({ selectedEventId: sortedEvents[newIndex].id });
    }
  }
}));