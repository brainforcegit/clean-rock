import { GmbService } from "@/lib/api";
import { useEffect } from "react";
import { useGbpStore } from "../store/gbpStore";
import { toast } from "@/components/hooks/use-toast";

export default function useGbpLogic() {
    const { setConnectedAccounts, setLoadingAccounts } = useGbpStore();

    useEffect(() => {
        const fetchConnectedAccountsAndLocations = async () => {
            try {
                setLoadingAccounts(true);
                const response = await GmbService.gmbGoogleAccountsAccountsWithLocationsRetrieve();
                setConnectedAccounts(response.accounts);
            } catch (error) {
                console.error('Failed to fetch connected accounts:', error);
                toast({
                    title: 'Failed to fetch connected accounts',
                    description: 'Please try again later',
                    variant: 'destructive'
                });
            } finally {
                setLoadingAccounts(false);
            }
        };

        fetchConnectedAccountsAndLocations();
    }, []);

    return {
        googleAccounts: [],
        selectedAccountId: null
    }
}
