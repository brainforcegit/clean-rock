"use client";

import React from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import ReviewManagementHeader from './components/ReviewManagementHeader';
import ReviewList from './components/ReviewList';
import PaginationRow from './components/PaginationRow';
import useReviewLogic from './logic/useReviewLogic';

export default function ReviewManagementPage() {
  useReviewLogic();
  //being called to start data fetching into global zustand state that will be provided to all components

  return (
    <TooltipProvider>
      <div className='flex flex-col justify-start items-center w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-[10%] pt-10'>
        <ReviewManagementHeader />
        <ReviewList />
        <PaginationRow />
      </div>
    </TooltipProvider>
  );
}                        