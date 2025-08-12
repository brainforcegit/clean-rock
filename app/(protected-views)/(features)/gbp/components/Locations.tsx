import { Card, CardHeader, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RefreshCw, Search, ChevronRight, AlertTriangle, X, Loader2 } from "lucide-react";
import { useGbpStore } from "../store/gbpStore";
import { useMemo, useState } from "react";
import LocationCard from "./LocationCard";
import { GmbService } from "@/lib/api";
import { toast } from "@/components/hooks/use-toast";
import { useRouter } from "next/navigation";
import HowItWorksCard from "./HowItWorksCard";

export default function Locations() {
    const { connectedAccounts, selectedAccountId,setSelectedAccountId,setConnectedAccounts,loadingAccounts } = useGbpStore();
    const [searchTerm, setSearchTerm] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const router = useRouter();
    const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false);
    
    const selectedAccount = useMemo(() => connectedAccounts.find(acc => acc.credential_id.toString() === selectedAccountId), [connectedAccounts, selectedAccountId]);
    const locations = selectedAccount?.locations || [];
    const filteredLocations = useMemo(() => locations.filter(loc => loc.title?.toLowerCase().includes(searchTerm.toLowerCase())), [locations, searchTerm]);

    return (
        <div className="w-[65%]">
            <Card className="shadow-sm ">
                <CardHeader className="border-b border-gray-200 p-0 px-5 py-3">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-3">
                        <p className="text-lg font-semibold">{selectedAccount?.business_name || selectedAccount?.account_name || 'Google Account'}</p>
                        <div className="relative w-full sm:w-64">
                            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search locations..."
                                className="pl-8"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <CardDescription className="">
                        {selectedAccount ? (
                            "Manage your connected Google Business Profile locations"
                        ) : "Select an account to manage locations"}
                    </CardDescription>
                </CardHeader>
                <div className="p-0">
                    <div className="p-4">
                        {loadingAccounts ? (
                            <div className="text-center py-12">
                                <RefreshCw className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-spin" />
                                <p className="text-gray-700 font-medium">Loading locations...</p>
                                <p className="text-gray-500 mt-1">Please wait while we fetch your Google Business locations.</p>
                            </div>
                        ) : selectedAccount ? (
                            filteredLocations.length > 0 ? (
                                <div className="space-y-2">
                                    {filteredLocations.map((location) => (
                                        <LocationCard key={location.resource_name} location={location} />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                                    <p className="text-gray-700 font-medium">No locations found</p>
                                    <p className="text-gray-500 mt-1">No Google Business locations were found for this account.</p>
                                </div>
                            )
                        ) : (
                            <div className="text-center py-16 flex flex-col justify-center items-center">
                                <p className="text-gray-700 font-medium text-lg">Select a Google Account</p>
                                <p className="text-gray-500 text-sm mt-1 mb-4 w-3/5 text-center">Choose an account from the left panel to manage its locations.</p>
                            </div>
                        )}
                    </div>
                </div>
                <CardFooter className="p-6 border-t border-gray-200">
                    <Collapsible className="w-full">
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" className="w-full flex items-center justify-between text-red-600 hover:text-red-800">
                                <span className="flex items-center">
                                    <AlertTriangle className="h-4 w-4 mr-2" />
                                    Danger Zone
                                </span>
                                <ChevronRight className="h-4 w-4 transition-transform ui-open:rotate-90" />
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                            <div className="mt-4 space-y-4 p-4 bg-red-50 rounded-md border border-red-200">
                                <div>
                                    <h4 className="font-medium text-gray-900 mb-1">Disconnect Google Business Profile</h4>
                                    <p className="text-sm text-gray-600 mb-3">
                                        This will disconnect your Google Business Profile connection and remove access to all locations.
                                    </p>
                                    <Dialog open={isDeletePopupOpen} onOpenChange={setIsDeletePopupOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="destructive" size="sm">
                                                <X className="h-4 w-4 mr-2" /> Disconnect Profile
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[425px]">
                                            <DialogHeader>
                                                <DialogTitle className="flex items-center gap-2 text-red-600">
                                                    <AlertTriangle className="h-5 w-5" />
                                                    Confirm Disconnection
                                                </DialogTitle>
                                                <DialogDescription>
                                                    Are you sure you want to disconnect your Google Business Profile?
                                                </DialogDescription>
                                            </DialogHeader>
                                            <div className="py-4">
                                                <Alert variant="destructive">
                                                    <AlertTriangle className="h-4 w-4" />
                                                    <AlertTitle>Warning</AlertTitle>
                                                    <AlertDescription>
                                                        This will remove access to all your Google Business locations and stop all review syncing.
                                                    </AlertDescription>
                                                </Alert>
                                            </div>
                                            <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button
                                                        onClick={() => {
                                                        }}
                                                        variant="outline">Cancel</Button>
                                                </DialogClose>

                                                <Button
                                                    disabled={isDeleting}
                                                    onClick={async () => {
                                                        setIsDeleting(true);
                                                        if (selectedAccountId) {
                                                            try {
                                                                await GmbService.gmbCredentialsDestroy(selectedAccountId);
                                                                toast({
                                                                    title: "Profile Disconnected",
                                                                    description: "Your Google Business Profile has been disconnected.",
                                                                });
                                                                window.location.reload();
                                                            } catch (error) {
                                                                toast({
                                                                    variant: "destructive",
                                                                    title: "Disconnection Failed",
                                                                    description: "Failed to disconnect your Google Business Profile. Please try again.",
                                                                });
                                                                console.error("Failed to disconnect GBP account:", error);
                                                            } finally {
                                                                setIsDeleting(false);
                                                                setIsDeletePopupOpen(false);
                                                            }
                                                        } else {
                                                            setIsDeleting(false);
                                                        }
                                                    }}
                                                    variant="destructive">
                                                    {`${isDeleting ? "Disconnecting..." : "Yes, Disconnect Profile"} `}
                                                    {isDeleting ? <Loader2 className="h-4 w-4 ml-2 animate-spin" /> : ""}
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>
                </CardFooter>
            </Card>

            {
                connectedAccounts.length === 0 && (
                    <div className="mt-4">
                        <HowItWorksCard />
                    </div>
                )
            }
        </div>
    );
}
