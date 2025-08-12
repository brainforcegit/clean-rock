"use client";

import { useState, useEffect } from 'react';
import { ReviewBoosterService, CustomerOptinStatusEnum } from '@/lib/api/generated';
import type { CustomerOptin } from '@/lib/api/generated';

interface UseContactsOptions {
  campaignId?: string;
}

export function useContacts(options: UseContactsOptions = {}) {
  const [contacts, setContacts] = useState<CustomerOptin[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await ReviewBoosterService.reviewBoosterContactsList();
      
      let contactsList = response.results || [];
      
      // Filter by campaign if specified
      if (options.campaignId) {
        contactsList = contactsList.filter(contact => contact.campaign === options.campaignId);
      }
      
      setContacts(contactsList);
    } catch (err: any) {
      console.error('Error fetching contacts:', err);
      setError(err.message || 'Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  };

  const sendReminder = async (contactId: string) => {
    try {
      setError(null);
      
      // Find the contact to get its campaign and email
      const contact = contacts.find(c => c.id === contactId);
      if (!contact) {
        throw new Error('Contact not found');
      }
      
      await ReviewBoosterService.reviewBoosterContactsSendReminderCreate(contactId, {
        campaign: contact.campaign,
        email: contact.email,
        email_consent: contact.email_consent,
        sms_consent: contact.sms_consent,
        review_submitted: contact.review_submitted
      });
      
      // Update the contact's status locally
      setContacts(prev => prev.map(contact => 
        contact.id === contactId 
          ? { ...contact, status: CustomerOptinStatusEnum.SENT }
          : contact
      ));
      
      return true;
    } catch (err: any) {
      console.error('Error sending reminder:', err);
      setError(err.message || 'Failed to send reminder');
      return false;
    }
  };

  const sendBulkReminders = async (contactIds: string[]) => {
    try {
      setError(null);
      await ReviewBoosterService.reviewBoosterContactsBulkSendRemindersCreate({
        contact_ids: contactIds
      } as any);
      
      // Update contacts' status locally
      setContacts(prev => prev.map(contact => 
        contactIds.includes(contact.id || '') 
          ? { ...contact, status: CustomerOptinStatusEnum.SENT }
          : contact
      ));
      
      return true;
    } catch (err: any) {
      console.error('Error sending bulk reminders:', err);
      setError(err.message || 'Failed to send bulk reminders');
      return false;
    }
  };

  const updateContactStatus = async (contactId: string, status: CustomerOptinStatusEnum) => {
    try {
      setError(null);
      await ReviewBoosterService.reviewBoosterContactsPartialUpdate(contactId, { status } as any);
      
      // Update locally
      setContacts(prev => prev.map(contact => 
        contact.id === contactId ? { ...contact, status } : contact
      ));
      
      return true;
    } catch (err: any) {
      console.error('Error updating contact status:', err);
      setError(err.message || 'Failed to update contact status');
      return false;
    }
  };

  const deleteContact = async (contactId: string) => {
    try {
      setError(null);
      await ReviewBoosterService.reviewBoosterContactsDestroy(contactId);
      
      // Remove from local state
      setContacts(prev => prev.filter(contact => contact.id !== contactId));
      
      return true;
    } catch (err: any) {
      console.error('Error deleting contact:', err);
      setError(err.message || 'Failed to delete contact');
      return false;
    }
  };

  const clearError = () => setError(null);

  // Auto-fetch on mount and when campaignId changes
  useEffect(() => {
    fetchContacts();
  }, [options.campaignId]);

  // Auto-refresh every 30 seconds to pick up status changes from backend
  useEffect(() => {
    const interval = setInterval(() => {
      fetchContacts();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [options.campaignId]);

  return {
    contacts,
    loading,
    error,
    fetchContacts,
    sendReminder,
    sendBulkReminders,
    updateContactStatus,
    deleteContact,
    clearError
  };
}