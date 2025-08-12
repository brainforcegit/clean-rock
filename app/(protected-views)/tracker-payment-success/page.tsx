"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { TallyFormEmbed } from '../../../components/tally-form-embed';
import { cf } from "@/lib/cf"

export default function TrackerPaymentSuccess() {
  const [name, setName] = useState<string>("");
  
  // Extract name from localStorage on client-side
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user?.name) {
          setName(user.name.split(' ')[0] || '');
        }
      } catch (error) {
        console.error('Error parsing user from localStorage', error);
      }
    }
  }, []);

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Letter Card */}
        <Card className="border shadow-sm flex-1 min-w-[320px]">
          <CardContent className="p-0">
            <div className="text-center py-8 px-6 border-b">
              <div className="mx-auto w-24 h-24 relative mb-4">
                <Image 
                  src={cf("/images/jacky.jpg")} 
                  alt="Jacky Chou"
                  width={96}
                  height={96}
                  className="rounded-full object-cover"
                  unoptimized
                />
              </div>
              <h1 className="text-2xl font-semibold text-gray-800">
                A heartfelt thanks from Jacky Chou, our Founder
              </h1>
            </div>

            <div className="px-8 py-10 space-y-6">
              <h2 className="text-xl font-bold text-gray-800">
                Thanks for becoming a paying customer!
              </h2>

              <p className="text-gray-700">
                As an independent company funded entirely by our customers,
                you make LocalRank possible.
              </p>

              <p className="text-gray-700">
                For nearly a decade, we've been hard at work making the best
                local SEO tools in the business for the best customers in the world.
                We're honored to have you on our team.
              </p>

              <p className="text-gray-700">
                Your rank tracker subscription is now active. You can now track your
                keyword rankings and monitor your SEO progress in real-time. We'll 
                provide daily updates on your position for each keyword you're tracking.
              </p>

              <p className="text-gray-700">
                If you ever need a hand, please contact me directly at
                <a href="mailto:jacky@localrank.so" className="text-blue-600 hover:underline"> jacky@localrank.so</a>. I'm here for you.
              </p>

              <p className="text-gray-700">
                Thanks again and all the best,
              </p>

              <div className="py-2">
                <Image 
                  src={cf("/images/signature.png")} 
                  alt="Jacky Chou's Signature"
                  width={180}
                  height={60}
                  unoptimized
                />
              </div>

              <p className="text-gray-700 font-medium">
                Jacky Chou, Founder of LocalRank
              </p>

              <div className="pt-8">
                <Button asChild className="w-full bg-green-600 hover:bg-green-700 text-white py-6">
                  <Link href="/dashboard">
                    Great, back to Dashboard
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tally Form to the right */}
        <div className="w-full md:w-[420px] flex-shrink-0">
          <h2 className="text-xl font-semibold mb-4">Important: Complete Your Onboarding</h2>
          <Card>
            <CardContent className="p-0">
              <div className="h-[800px]">
                <TallyFormEmbed 
                  formId="mYgzlJ"
                  height={700}
                  title="[IMPORTANT] LocalRank.so ONBOARDING (Rank Tracker)"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 