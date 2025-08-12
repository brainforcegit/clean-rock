import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { RefreshCw, CheckCircle2 } from "lucide-react";
import { useGbpStore } from "../store/gbpStore";
import { useEffect } from "react";

export default function ConnectedAccountsList() {
    const { connectedAccounts, loadingAccounts, selectedAccountId, setSelectedAccountId } = useGbpStore();

    useEffect(() => {
        if (connectedAccounts.length > 0 && !selectedAccountId) {
            setSelectedAccountId(connectedAccounts[0].credential_id.toString());
        }
    }, [connectedAccounts, selectedAccountId, setSelectedAccountId]);

    return (
        <Card className="shadow-sm p-0 w-full">
                <CardHeader className="py-3 px-5">
                    <CardTitle className="text-xl font-semibold">Your Google Accounts</CardTitle>
                    <CardDescription>Select an account to manage locations</CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                    {loadingAccounts ? (
                        <div className="flex justify-center items-center py-8">
                            <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
                        </div>
                    ) : connectedAccounts.length === 0 ? (
                        <div className="text-center py-8 px-4 flex flex-col items-center">
                            <p className="text-base font-medium text-gray-700 mb-2 w-4/5 text-center">No Google accounts connected yet.</p>
                            <p className="text-sm text-gray-500 mb-2 w-4/5 text-center">Click "Connect Google Account" to get started.</p>
                        </div>
                    ) : (
                        <div className="overflow-hidden divide-y divide-transparent">
                            {connectedAccounts.map((account) => {
                                const isSelected = selectedAccountId === account.credential_id.toString();
                                return (
                                    <div
                                        key={account.credential_id}
                                        className={`flex items-center justify-between p-3 px-5 cursor-pointer transition-colors ${isSelected ? "bg-blue-50" : "bg-white"
                                            }`}
                                        onClick={() => setSelectedAccountId(account.credential_id.toString())}
                                    >
                                        <div className="flex flex-col justify-center items-start gap-0">
                                            <span className="font-medium text-base text-gray-900">{account.business_name}</span>
                                            <span className="text-xs text-gray-500">{account.locations?.length} locations</span>

                                        </div>
                                        <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-800 font-medium text-sm">
                                            <CheckCircle2 className="w-4 h-4" /> Connected
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
    );
}
