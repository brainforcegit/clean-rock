import { OpenAPI } from "@/lib/api";
import { SubscriptionsService, LeadsService } from "@/lib/api";
import { useSubscriptionStore } from "../store/subscriptionStore";
import { useEffect } from "react";
import { toast } from "@/components/hooks/use-toast";
import { useAuth } from '@/contexts/auth-context';
import { useSearchParams } from 'next/navigation';

export default function useSubscriptionLogic(useV2Api: boolean = false){

    const {
        plansData,
        setPlansData,
        isLoadingPlans,
        setIsLoadingPlans,
        setTypeToggle,
        setLeadCredits,
        setIsLoadingLeadCredits,
        interval,
        setInterval
    } = useSubscriptionStore();
    
    const { user } = useAuth();
    const searchParams = useSearchParams();

    function fetchAllPlans(){
        setIsLoadingPlans(true);
        
        // Use v2 API if flag is enabled, otherwise use v1
        const apiCall = useV2Api 
            ? SubscriptionsService.v2SubscriptionStatus()
            : SubscriptionsService.currentSubscription();
            
        apiCall.then((res) => {
            console.log("🔥 DEBUG: API Response:", res);
            console.log("🔥 DEBUG: Using v2 API:", useV2Api);
            console.log("🔥 DEBUG: Available fields:", Object.keys(res || {}));
            setPlansData(res);
            setIsLoadingPlans(false);
        }).catch((err) => {
            console.log("error fetching active product list", err);
            toast({
                variant:"destructive",
                title:"Error fetching active product list",
                description:err.message
            })
            setIsLoadingPlans(false);
        })
    }

    function fetchLeadCredits() {
        if (!user) return;
        
        setIsLoadingLeadCredits(true);
        LeadsService.getUserLeadCreditBalance()
            .then(data => {
                setLeadCredits(data);
            })
            .catch(error => {
                console.error('Error fetching lead credits:', error);
                toast({
                    variant: "destructive",
                    title: "Error fetching lead credits",
                    description: "Failed to load your lead credit balance"
                });
            })
            .finally(() => {
                setIsLoadingLeadCredits(false);
            });
    }

    // Initialize typeToggle based on URL parameters
    function initializeTypeToggle() {
        const tabParam = searchParams.get("tab");
        const showOneTimePurchase = searchParams.get('one-time-purchase') !== null;
        
        // Map of tab params to type toggles
        const tabToTypeMap: Record<string, 'growth' | 'ranktracker' | 'leads'> = {
            'growth': 'growth',
            'citations': 'growth',
            'ranktracker': 'ranktracker',
            'leads': 'leads'
        };
        
        if (showOneTimePurchase) {
            setTypeToggle('one-time-purchase');
        } else if (tabParam && tabToTypeMap[tabParam]) {
            setTypeToggle(tabToTypeMap[tabParam]);
        } else {
            setTypeToggle('growth');
        }
    }

    // Initialize interval from store
    useEffect(() => {
        const storeInterval = interval;
        setInterval(storeInterval === 'annual' ? 'annual' : 'monthly');
    }, []);

    // Initialize typeToggle when URL changes
    useEffect(() => {
        initializeTypeToggle();
    }, [searchParams]);

    // Fetch plans on mount
    useEffect(() => {
        fetchAllPlans();
    }, []);

    // Fetch lead credits when user is available
    useEffect(() => {
        if (user) {
            fetchLeadCredits();
        }
    }, [user]);

    return {
        fetchAllPlans,
        fetchLeadCredits
    };
}