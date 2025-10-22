"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Zap, TrendingUp, Clock, DollarSign, Info } from "lucide-react";

interface UpvoteBoostDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (config: UpvoteBoostConfig) => void;
  isSubmitting: boolean;
  commentUrl: string;
  currentUpvotes: number;
  upvotesNeeded: number;
  isEasyTakeOver: boolean;
  testMode?: boolean;
  title?: string;
  description?: string;
  showGap?: boolean;
  defaultQuantity?: number;
  recommendedLabel?: string;
}

export interface UpvoteBoostConfig {
  quantity: number;
  speed: number;
}

const SPEED_OPTIONS = [
  { value: 12, label: "Slowest (1 vote/6 min)", votesPerHour: 12 },
  { value: 30, label: "Slow (1 vote/2 min)", votesPerHour: 30 },
  { value: 60, label: "Medium (1 vote/min)", votesPerHour: 60 },
  { value: 120, label: "Fast (2 votes/min)", votesPerHour: 120 },
  { value: 180, label: "Faster (3 votes/min)", votesPerHour: 180 },
  { value: 240, label: "Very Fast (4 votes/min)", votesPerHour: 240 },
  { value: 300, label: "Fastest (5 votes/min)", votesPerHour: 300 },
];

const CREDITS_PER_UPVOTE = 2; // Our pricing (2 credits per upvote)
const MIN_UPVOTE_QUANTITY = 5; // BuyUpvotes API minimum
const MAX_UPVOTE_QUANTITY = 500; // BuyUpvotes API maximum

export function UpvoteBoostDialog({
  open,
  onClose,
  onSubmit,
  isSubmitting,
  commentUrl,
  currentUpvotes,
  upvotesNeeded,
  isEasyTakeOver,
  testMode = false,
  title,
  description,
  showGap = true,
  defaultQuantity,
  recommendedLabel,
}: UpvoteBoostDialogProps) {
  const recommendedQuantity = Math.min(Math.max(upvotesNeeded + 5, MIN_UPVOTE_QUANTITY), 50);
  const [quantity, setQuantity] = useState(defaultQuantity ?? recommendedQuantity);
  const [speed, setSpeed] = useState(60); // Default to medium speed

  useEffect(() => {
    if (open) {
      setQuantity(defaultQuantity ?? recommendedQuantity);
      setSpeed(60);
    }
  }, [open, defaultQuantity, recommendedQuantity]);

  const selectedSpeed = SPEED_OPTIONS.find((opt) => opt.value === speed);
  const estimatedTime = selectedSpeed
    ? Math.ceil(quantity / selectedSpeed.votesPerHour)
    : 0;
  const totalCredits = quantity * CREDITS_PER_UPVOTE;

  const handleSubmit = () => {
    onSubmit({ quantity, speed });
  };

  const handleQuantityChange = (value: string) => {
    const num = parseInt(value);
    if (!isNaN(num) && num >= MIN_UPVOTE_QUANTITY && num <= MAX_UPVOTE_QUANTITY) {
      setQuantity(num);
    } else if (!isNaN(num) && num >= 0) {
      // Allow typing the value even if it's below minimum (for better UX while typing)
      setQuantity(num);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            {title ?? "Boost Upvotes to Top"}
          </DialogTitle>
          <DialogDescription>
            {description ?? "Configure upvote delivery for your comment using BuyUpvotes (Standard Network)"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Current Status */}
          <div className="rounded-lg border bg-muted/50 p-3 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current Upvotes:</span>
              <span className="font-semibold">{currentUpvotes}</span>
            </div>
            {showGap && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">To Reach Top:</span>
                <span className="font-semibold">
                  +{upvotesNeeded} upvotes needed
                </span>
              </div>
            )}
            {showGap && isEasyTakeOver && (
              <Alert className="mt-2 bg-success/10 border-success/30">
                <TrendingUp className="h-4 w-4 text-success" />
                <AlertDescription className="text-xs text-success">
                  🎯 Easy Take-Over: Small gap makes this a quick win!
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Quantity Input */}
          <div className="space-y-2">
            <Label htmlFor="quantity" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Upvote Quantity
            </Label>
            <Input
              id="quantity"
              type="number"
              min={MIN_UPVOTE_QUANTITY}
              max={MAX_UPVOTE_QUANTITY}
              value={quantity}
              onChange={(e) => handleQuantityChange(e.target.value)}
              placeholder={`Enter quantity (${MIN_UPVOTE_QUANTITY}-${MAX_UPVOTE_QUANTITY})`}
              className={quantity < MIN_UPVOTE_QUANTITY ? "border-destructive" : ""}
            />
            {quantity < MIN_UPVOTE_QUANTITY ? (
              <p className="text-xs text-destructive">
                Minimum {MIN_UPVOTE_QUANTITY} upvotes required
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {recommendedLabel
                  ? recommendedLabel
                  : `Recommended: ${Math.max(upvotesNeeded + 5, MIN_UPVOTE_QUANTITY)} votes (gap + buffer)`}
              </p>
            )}
          </div>

          {/* Speed Selection */}
          <div className="space-y-2">
            <Label htmlFor="speed" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Delivery Speed
            </Label>
            <Select value={speed.toString()} onValueChange={(v) => setSpeed(parseInt(v))}>
              <SelectTrigger id="speed">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPEED_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value.toString()}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Estimated completion: ~{estimatedTime} hour{estimatedTime !== 1 ? "s" : ""}
            </p>
          </div>

          {/* Cost Summary */}
          <div className="rounded-lg border bg-primary/5 p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <DollarSign className="h-4 w-4" />
              Cost Summary
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {quantity} upvotes × {CREDITS_PER_UPVOTE} credit
              </span>
              <span className="font-bold text-primary">
                {testMode ? "0 credits (Test Mode)" : `${totalCredits} credits`}
              </span>
            </div>
          </div>

          {/* Info Alert */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Upvotes are delivered gradually at your selected speed. You can check
              status and cancel anytime from the comment modal.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || quantity < MIN_UPVOTE_QUANTITY || quantity > MAX_UPVOTE_QUANTITY}
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin mr-2">⚡</span>
                Submitting...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                Boost {quantity} Upvotes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
