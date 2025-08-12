import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Play, Pause, XCircle } from "lucide-react";
import { useScan, ScanData } from "./ScanComponent";
import { useToast } from "@/components/hooks/use-toast";

interface ScanControlsProps {
  scan: ScanData;
  onStatusChange?: (newStatus: ScanData["status"]) => void;
}

export default function ScanControls({ scan, onStatusChange }: ScanControlsProps) {
  const [loading, setLoading] = useState(false);
  const { startScan, pauseScan, cancelScan } = useScan();
  const { toast } = useToast();

  const handleStartScan = async () => {
    try {
      setLoading(true);
      await startScan(scan.id);
      toast({
        title: "Scan started",
        description: `${scan.business} scan has been started.`,
      });
      if (onStatusChange) onStatusChange("processing");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start scan. Please try again.",
        variant: "destructive",
      });
      console.error("Failed to start scan:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePauseScan = async () => {
    try {
      setLoading(true);
      await pauseScan(scan.id);
      toast({
        title: "Scan paused",
        description: `${scan.business} scan has been paused.`,
      });
      if (onStatusChange) onStatusChange("paused");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to pause scan. Please try again.",
        variant: "destructive",
      });
      console.error("Failed to pause scan:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelScan = async () => {
    try {
      setLoading(true);
      await cancelScan(scan.id);
      toast({
        title: "Scan cancelled",
        description: `${scan.business} scan has been cancelled.`,
      });
      if (onStatusChange) onStatusChange("cancelled");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to cancel scan. Please try again.",
        variant: "destructive",
      });
      console.error("Failed to cancel scan:", error);
    } finally {
      setLoading(false);
    }
  };

  // Show the appropriate control buttons based on the current scan status
  return (
    <div className="flex items-center space-x-2">
      {loading ? (
        <Button variant="outline" disabled>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </Button>
      ) : (
        <>
          {/* Start button - shown when scan is pending or paused */}
          {(scan.status === "pending" || scan.status === "paused") && (
            <Button onClick={handleStartScan} variant="default" size="sm">
              <Play className="mr-2 h-4 w-4" />
              {scan.status === "pending" ? "Start" : "Resume"}
            </Button>
          )}

          {/* Pause button - shown when scan is processing */}
          {scan.status === "processing" && (
            <Button onClick={handlePauseScan} variant="outline" size="sm">
              <Pause className="mr-2 h-4 w-4" />
              Pause
            </Button>
          )}

          {/* Cancel button - shown when scan is not completed, cancelled, or failed */}
          {!["completed", "cancelled", "failed"].includes(scan.status) && (
            <Button onClick={handleCancelScan} variant="destructive" size="sm">
              <XCircle className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          )}
        </>
      )}
    </div>
  );
} 