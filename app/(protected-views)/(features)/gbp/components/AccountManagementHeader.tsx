import { toast } from "@/components/hooks/use-toast";
import { AlertTitle } from "@/components/ui/alert";
import { AlertDescription } from "@/components/ui/alert";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { GmbService } from "@/lib/api";
import AuthService from "@/lib/auth";
import { Info, Plus, RefreshCw, Link, RotateCw, MessageSquareText, Sparkles } from "lucide-react";
import { useState } from "react";

export default function AccountManagementHeader() {
    const [isConnectDialogOpen, setIsConnectDialogOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleConnectGBP = async () => {
        setIsLoading(true);
        try {
          const jwt = AuthService.getInstance().getAccessToken() || '';
          
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
          const baseUrl = apiUrl.endsWith('/')
            ? apiUrl.slice(0, -1)
            : apiUrl;
            
          const url = `${baseUrl}/gmb/auth/start/?token=${encodeURIComponent(jwt)}`;
          
          window.location.href = url;
        } catch (error) {
          console.error("Error connecting to Google Business Profile:", error);
          
          // Extract error details from the new format
          let errorMessage = 'An error occurred while connecting to Google Business Profile.';
          if (error && typeof error === 'object' && 'error' in error) {
            const errorData = (error as any).error;
            errorMessage = errorData?.message || errorData?.details || errorMessage;
          }
          
          toast({
            title: "Connection Error",
            description: errorMessage,
            variant: "destructive",
          });
          
          setIsLoading(false);
        }
      };

    return (
        <div className="flex flex-col w-full gap-y-6">
            {/* Beta notification banner */}
            <Alert className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <AlertTitle className="text-amber-800 font-medium">BETA Feature - FREE until {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</AlertTitle>
                <AlertDescription className="text-amber-700">
                    Google Business Profile integration is currently in beta. It's FREE for EVERYONE while we test and improve.
                    
                    WARNING: You may encounter some bugs, we will fix them immidately as we test it.
                    
                    Join our <a href="https://join.slack.com/t/localrankworkspace/shared_invite/zt-35zolx6ok-en7AE5g0XAcjR1vKcz1bZg" className="font-medium underline decoration-amber-400 hover:text-amber-800">Slack</a> to share feedback and for any issues with this GBP automation.
                </AlertDescription>
            </Alert>

            <div className="flex flex-row gap-x-5 justify-between items-center w-full">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Google Business Profile</h1>
                    <p className="text-gray-600 mt-1">Connect your Google Business Profile to manage locations and reviews</p>
                </div>
                <Dialog open={isConnectDialogOpen} onOpenChange={setIsConnectDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" /> Connect Google Account
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Connect Google Account</DialogTitle>
                            <DialogDescription>
                                Connect your Google Business Profile to manage your locations.
                            </DialogDescription>
                        </DialogHeader>

                        {/* Added explanation of what happens after connecting */}
                        <div className="py-4 space-y-4">
                            <h4 className="font-medium text-gray-900">What happens after you connect:</h4>
                            <div className="space-y-3">
                                <div className="flex gap-3">
                                    <div className="flex-shrink-0 h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                                        <span className="text-blue-600 font-medium text-sm">1</span>
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-800">Access your locations</p>
                                        <p className="text-sm text-gray-600">We'll import all your Google Business Profile locations</p>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <div className="flex-shrink-0 h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                                        <span className="text-blue-600 font-medium text-sm">2</span>
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-800">Sync your reviews</p>
                                        <p className="text-sm text-gray-600">We'll pull in reviews so you can monitor and respond to them</p>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <div className="flex-shrink-0 h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                                        <span className="text-blue-600 font-medium text-sm">3</span>
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-800">Automate responses</p>
                                        <p className="text-sm text-gray-600">You'll be able to set up automatic responses to new reviews</p>
                                    </div>
                                </div>
                            </div>

                            <Alert className="mt-4 bg-blue-50 border-blue-100">
                                <Info className="h-4 w-4 text-blue-600" />
                                <AlertTitle className="text-blue-800 text-sm font-medium">Why we need access</AlertTitle>
                                <AlertDescription className="text-blue-700 text-xs">
                                    We only request the minimum permissions needed to help you manage your GBP listings and reviews. Your data remains secure and private.
                                </AlertDescription>
                            </Alert>
                        </div>

                        <Button
                            type="submit"
                            onClick={handleConnectGBP}
                            disabled={isLoading}
                            className=""
                        >
                            {isLoading ? (
                                <>
                                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Connecting...
                                </>
                            ) : (
                                "Connect with Google"
                            )}
                        </Button>
                    </DialogContent>
                </Dialog>
            </div>

        </div>
    );
}
