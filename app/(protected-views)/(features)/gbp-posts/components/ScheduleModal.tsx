"use client";

import React, { useState, useEffect } from "react";
import { Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (scheduledDate: Date) => void;
  currentScheduledTime?: string | null;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  onSchedule,
  currentScheduledTime,
}) => {
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [userTimezone, setUserTimezone] = useState("");

  useEffect(() => {
    setUserTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    
    if (currentScheduledTime) {
      const date = new Date(currentScheduledTime);
      setSelectedDate(date.toISOString().split('T')[0]);
      setSelectedTime(date.toTimeString().slice(0, 5));
    } else {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      setSelectedDate(tomorrow.toISOString().split('T')[0]);
      setSelectedTime("09:00");
    }
  }, [currentScheduledTime, isOpen]);

  const handleSchedule = () => {
    if (!selectedDate || !selectedTime) return;
    
    const scheduledDateTime = new Date(`${selectedDate}T${selectedTime}`);
    onSchedule(scheduledDateTime);
    onClose();
  };

  const getPreviewTime = () => {
    if (!selectedDate || !selectedTime) return "";
    
    const scheduledDateTime = new Date(`${selectedDate}T${selectedTime}`);
    return scheduledDateTime.toLocaleString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });
  };

  const isValidDateTime = () => {
    if (!selectedDate || !selectedTime) return false;
    
    const scheduledDateTime = new Date(`${selectedDate}T${selectedTime}`);
    const now = new Date();
    return scheduledDateTime > now;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Schedule Post
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pl-10"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="time">Time</Label>
            <div className="relative">
              <Clock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="time"
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
            <div className="font-medium mb-1">Your timezone: {userTimezone}</div>
            {getPreviewTime() && (
              <div>Scheduled for: {getPreviewTime()}</div>
            )}
          </div>
          
          {!isValidDateTime() && selectedDate && selectedTime && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
              Please select a future date and time.
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSchedule}
            disabled={!isValidDateTime()}
          >
            {currentScheduledTime ? "Update Schedule" : "Schedule Post"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
