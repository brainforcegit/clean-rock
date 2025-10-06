'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    X,
    ChevronDown,
    ChevronRight,
    ExternalLink,
    BookOpen,
    Target,
    BarChart3,
    Search,
    Settings,
    Users,
    Play,
    TrendingUp,
    MessageSquareText,
    Building2,
    Sparkles,
    ArrowRight,
    Eye,
    Home,
    FolderOpen,
    Plus,
    CreditCard,
    Brain,
    Bot,
    Zap,
    Star,
    Circle,
    CheckCircle2,
    Check
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

interface Feature {
    id: string;
    title: string;
    description: string;
    route: string;
    icon: React.ReactNode;
    category: 'core' | 'ultra' | 'demo';
    prefetch?: boolean;
    status?: 'completed' | 'current' | 'locked';
}

interface PersistentGuideProps {
    isOpen: boolean;
    onClose: () => void;
}

export function PersistentGuide({ isOpen, onClose }: PersistentGuideProps) {
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['core']));
    const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
    const router = useRouter();
    const pathname = usePathname();

    // Demo scan functionality
    const createDemoProject = async () => {
        try {
            router.push('/dashboard/projects/new?demo=true');
        } catch (error) {
            console.error('Failed to create demo project:', error);
        }
    };

    // All available features
    const features: Feature[] = [
        {
            id: 'dashboard',
            title: 'Dashboard',
            description: '',
            route: '/dashboard',
            icon: <Home className="h-4 w-4" />,
            category: 'core',
            prefetch: true,
            status: 'completed'
        },
        {
            id: 'create-project',
            title: 'Your First AI Rank Tracker Scan',
            description: 'You Brand Ranking Across 6 Different Engines ',
            route: '/dashboard/projects/new?test_mode=2',
            icon: <Plus className="h-4 w-4" />,
            category: 'core',
            prefetch: true,
            status: 'current'
        },
        {
            id: 'billing',
            title: 'Upgrade 🔥',
            description: 'Lock-in early-bird pricing, FOREVER!',
            route: '/dashboard/billing',
            icon: <CreditCard className="h-4 w-4" />,
            category: 'core',
            prefetch: true,
            status: 'completed'
        },
        {
            id: 'reddit-automations',
            title: 'Reddit Boost',
            description: 'AI Reddit Marketing Agent',
            route: '/dashboard/reddit-automations',
            icon: <Bot className="h-4 w-4" />,
            category: 'ultra',
            prefetch: true,
            status: 'completed'
        },
        {
            id: 'sentiment',
            title: 'Sentiment Analysis',
            description: 'Analyze brand sentiment across AI platforms',
            route: '/dashboard/sentiment',
            icon: <Brain className="h-4 w-4" />,
            category: 'ultra',
            prefetch: true,
            status: 'completed'
        },
        {
            id: 'keyword-research',
            title: 'Keyword Research',
            description: 'LLM Search Traffic Data for your Keywords',
            route: '/dashboard/keyword-research',
            icon: <Search className="h-4 w-4" />,
            category: 'ultra',
            prefetch: true,
            status: 'completed'
        }
    ];

    // Load completed steps from localStorage
    useEffect(() => {
        const savedSteps = localStorage.getItem('onboarding-completed-steps');
        if (savedSteps) {
            try {
                const parsedSteps = JSON.parse(savedSteps);
                setCompletedSteps(new Set(parsedSteps));
            } catch (error) {
                console.error('Failed to parse completed steps:', error);
            }
        }
    }, []);

    // Expand all categories if onboarding is not complete
    useEffect(() => {
        const savedSteps = localStorage.getItem('onboarding-completed-steps');
        const isOnboardingComplete = savedSteps && JSON.parse(savedSteps).length >= features.length;
        
        if (!isOnboardingComplete) {
            // Expand all categories for new users
            setExpandedCategories(new Set(['core', 'ultra', 'demo']));
        }
    }, []);

    // Track route changes and mark steps as completed
    useEffect(() => {
        const currentPath = pathname;

        // Check if current path matches any feature route
        features.forEach(feature => {
            if (currentPath === feature.route ||
                (feature.route === '/dashboard' && currentPath.startsWith('/dashboard')) ||
                (feature.route === '/dashboard/projects' && currentPath.startsWith('/dashboard/projects')) ||
                (feature.route === '/dashboard/projects/new' && currentPath.includes('/dashboard/projects/new'))) {

                setCompletedSteps(prev => {
                    const newSet = new Set(prev);
                    newSet.add(feature.id);

                    // Save to localStorage
                    localStorage.setItem('onboarding-completed-steps', JSON.stringify([...newSet]));

                    return newSet;
                });
            }
        });
    }, [pathname]);

    // Prefetch routes for faster navigation
    useEffect(() => {
        features.forEach(feature => {
            if (feature.prefetch) {
                router.prefetch(feature.route);
            }
        });
    }, []);

    // Group features by category
    const featuresByCategory = features.reduce((acc, feature) => {
        if (!acc[feature.category]) {
            acc[feature.category] = [];
        }
        acc[feature.category].push(feature);
        return acc;
    }, {} as Record<string, Feature[]>);

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(category)) {
                newSet.delete(category);
            } else {
                newSet.add(category);
            }
            return newSet;
        });
    };

    const navigateToFeature = (feature: Feature) => {
        if (feature.id === 'demo-scan') {
            createDemoProject();
        } else {
            router.push(feature.route);
        }
    };

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'core': return <Zap className="h-4 w-4" />;
            case 'advanced': return <Brain className="h-4 w-4" />;
            case 'demo': return <Star className="h-4 w-4" />;
            default: return <Eye className="h-4 w-4" />;
        }
    };

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'core': return 'text-blue-500';
            case 'advanced': return 'text-purple-500';
            case 'demo': return 'text-green-500';
            default: return 'text-gray-500';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed': return <CheckCircle2 className="h-3 w-3 text-primary" />;
            case 'current': return <Circle className="h-3 w-3 text-primary fill-primary" />;
            case 'locked': return <Circle className="h-3 w-3 text-muted-foreground" />;
            default: return <Circle className="h-3 w-3 text-muted-foreground" />;
        }
    };

    const getStatusTextColor = (status: string) => {
        switch (status) {
            case 'completed': return 'text-foreground';
            case 'current': return 'text-foreground';
            case 'locked': return 'text-muted-foreground';
            default: return 'text-muted-foreground';
        }
    };

    // Calculate progress percentage based on actual completed steps
    const progressPercentage = (completedSteps.size / features.length) * 100;

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-4 right-4 z-50 w-96 "
        >
            <Card className="border border-primary/20 bg-background/95 backdrop-blur-sm shadow-2xl shadow-primary">
                <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-semibold">
                            Take a tour
                        </CardTitle>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-5 w-5 p-0"
                            onClick={onClose}
                        >
                            <X className="h-3 w-3" />
                        </Button>
                    </div>
                    {/* Progress Bar */}
                    <div className="mt-1">
                        <div className="w-full bg-muted rounded-full h-1">
                            <div
                                className="bg-primary h-1 rounded-full transition-all duration-300"
                                style={{ width: `${progressPercentage}%` }}
                            />
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="space-y-0 max-h-[500px] overflow-y-auto">
                    {Object.entries(featuresByCategory).map(([category, categoryFeatures], index) => (
                        <div key={category}>
                            {/* Category Header */}
                            <button
                                onClick={() => toggleCategory(category)}
                                className="flex items-center gap-2 w-full text-left hover:bg-muted/50 rounded-none p-1.5 transition-colors"
                            >
                                <span className="font-medium text-sm text-foreground capitalize">{category}</span>
                                {expandedCategories.has(category) ? (
                                    <ChevronDown className="h-3 w-3 text-muted-foreground ml-auto" />
                                ) : (
                                    <ChevronRight className="h-3 w-3 text-muted-foreground ml-auto" />
                                )}
                            </button>

                            {/* Category Features */}
                            {expandedCategories.has(category) && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="ml-3 space-y-0"
                                >
                                    {categoryFeatures.map((feature, featureIndex) => {
                                        const isCompleted = completedSteps.has(feature.id);
                                        const isCurrent = !isCompleted && (feature.status === 'current' || featureIndex === 0);

                                        return (
                                            <div key={feature.id}>
                                                <motion.button
                                                    onClick={() => navigateToFeature(feature)}
                                                    className={`cursor-pointer ${feature.title=="Reddit Boost" ? 'bg-gradient-to-b from-primary/10 to-primary/20 animate-pulse rounded-sm' : ''} flex items-center gap-2 w-full text-left rounded-none p-1.5 transition-all duration-200 hover:bg-muted/30 group ${isCompleted || isCurrent ? 'bg-muted/30' : ''}`}
                                                    whileHover={{ scale: 1.01 }}
                                                    whileTap={{ scale: 0.99 }}
                                                >
                                                    <div className="flex-shrink-0">
                                                        {isCompleted ? (
                                                            <div className="h-4 w-4 bg-primary/90 rounded-full flex items-center justify-center">
                                                                <Check className="h-3 w-3 text-white" />
                                                            </div>
                                                        ) : isCurrent ? (
                                                            <Circle className="h-4 w-4 text-primary fill-foreground/5" />
                                                        ) : (
                                                            <Circle className="h-4 w-4 text-muted-foreground" />
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col justify-start items-start min-w-0">
                                                        <span className={`text-sm font-medium truncate transition-colors ${isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground'
                                                            }`}>
                                                            {feature.title}
                                                        </span>
                                                        <span className={`text-xs font-normal truncate transition-colors ${isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground'
                                                            }`}>
                                                            {feature.description}
                                                        </span>
                                                    </div>
                                                </motion.button>
                                            </div>
                                        );
                                    })}
                                </motion.div>
                            )}

                            {/* Separator Line */}
                            {index < Object.entries(featuresByCategory).length - 1 && (
                                <div className="border-t border-border/50 mx-1 my-0.5" />
                            )}
                        </div>
                    ))}
                </CardContent>
            </Card>
        </motion.div>
    );
}
