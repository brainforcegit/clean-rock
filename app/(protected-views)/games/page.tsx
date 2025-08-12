'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Trophy, Target, ArrowUp, Youtube, Users, ArrowRight, Medal, Check, Video, Sparkles, GraduationCap, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ActivityFeed } from "@/components/activity-feed";
import { LearningsFeed } from "@/components/learnings-feed";

interface Participant {
  id: string;
  name: string;
  revenue: number;
  progress: number;
  initials: string;
  business: string;
  joinedDate: string;
  color: string;
}

export default function GamesPage() {
  const [progress, setProgress] = useState(0);
  const [currentRevenue, setCurrentRevenue] = useState(0);
  const [hasJoined, setHasJoined] = useState(false);
  const [countdownState, setCountdownState] = useState<'before' | 'during' | 'after'>('before');
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });
  const targetRevenue = 10000;
  const startDate = new Date('2025-05-05');
  const endDate = new Date('2025-05-06');
  const totalDays = 90;
  const [participants, setParticipants] = useState<Participant[]>([
    {
      id: '1',
      name: 'Ryan Kimber',
      revenue: 11929,
      progress: 119.29,
      initials: 'R',
      business: 'Local SEO Pro',
      joinedDate: '',
      color: 'bg-blue-500'
    },
    {
      id: '2',
      name: 'Bryan Karlovitz',
      revenue: -9500,
      progress: -95,
      initials: 'B',
      business: 'Local SEO Agency',
      joinedDate: '',
      color: 'bg-purple-500'
    },

    {
      id: '6',
      name: 'Ethan Howard',
      revenue: 500,
      progress: 5,
      initials: 'E',
      business: 'Local SEO Agency',
      joinedDate: '',
      color: 'bg-indigo-500'
    },
    {
      id: '7',
      name: 'Cache Vanderpuye',
      revenue: 0,
      progress: 0,
      initials: 'C',
      business: 'Local SEO Specialist',
      joinedDate: '',
      color: 'bg-blue-500'
    },
    {
      id: '8',
      name: 'Nick',
      revenue: 750,
      progress: 7.5,
      initials: 'N',
      business: 'Local SEO Games',
      joinedDate: '',
      color: 'bg-green-500'
    }
  ]);

  const contestantVideos = [
    {
      id: '1',
      name: 'Ryhan',
      business: 'Ex-Computer Science Major',
      videoId: '53QuZvhty8k',
      progress: 0,
      revenue: 0,
      clientsClosed: 0,
      maxClients: 10,
      youtubeChannel: 'https://www.youtube.com/@RyhanGrowsLocalSEO',
      description: 'Growing agency to $10K/month',
      latestVideoTitle: 'Local SEO Agency Journey',
      uploadDate: ''
    },
    {
      id: '2',
      name: 'Bryan',
      business: 'Local SEO Specialist',
      videoId: '0leGgfqAq38',
      progress: 0,
      revenue: 0,
      clientsClosed: 0,
      maxClients: 10,
      youtubeChannel: 'https://www.youtube.com/@BryanLocalSEO',
      description: 'Building a Local SEO Empire',
      latestVideoTitle: 'Starting My Local SEO Journey',
      uploadDate: ''
    },
    {
      id: '5',
      name: 'Ryan',
      business: 'Local SEO Expert',
      videoId: 'jOdIZMGnRd8',
      progress: 0,
      revenue: 0,
      clientsClosed: 0,
      maxClients: 10,
      youtubeChannel: 'https://www.youtube.com/@RyanLocalSEO',
      description: 'Growing to $10K with Local SEO',
      latestVideoTitle: 'First Steps in My SEO Business',
      uploadDate: ''
    },
    {
      id: '8',
      name: 'Curtis',
      business: 'Local SEO Specialist',
      videoId: 'IsOIgqR_6TY',
      progress: 0,
      revenue: 0,
      clientsClosed: 0,
      maxClients: 10,
      youtubeChannel: 'https://www.youtube.com/@CurtisLocalSEO',
      description: 'Building My Local SEO Business',
      latestVideoTitle: 'Starting My Local SEO Journey',
      uploadDate: ''
    },
    {
      id: '9',
      name: 'Cash',
      business: 'Local SEO Expert',
      videoId: 'ttmqTlE_17I',
      progress: 0,
      revenue: 0,
      clientsClosed: 0,
      maxClients: 10,
      youtubeChannel: 'https://www.youtube.com/@CashLocalSEO',
      description: 'Growing to $10K with Local SEO',
      latestVideoTitle: 'My Local SEO Challenge Begins',
      uploadDate: ''
    },
    {
      id: '11',
      name: 'Cameron',
      business: 'Local SEO Specialist',
      videoId: 'eXgj9H1C2LQ',
      progress: 0,
      revenue: 0,
      clientsClosed: 0,
      maxClients: 10,
      youtubeChannel: 'https://www.youtube.com/@CameronLocalSEO',
      description: 'Building My Local SEO Business',
      latestVideoTitle: 'My Local SEO Journey',
      uploadDate: ''
    }
  ];

  const challengeStart = new Date('2025-05-06T00:00:00');
  const challengeEnd = new Date('2025-08-04T00:00:00');

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      if (now < challengeStart) {
        setCountdownState('before');
        const diff = challengeStart.getTime() - now.getTime();
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((diff / 1000 / 60) % 60),
          seconds: Math.floor((diff / 1000) % 60)
        });
      } else if (now >= challengeStart && now < challengeEnd) {
        setCountdownState('during');
        const diff = challengeEnd.getTime() - now.getTime();
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((diff / 1000 / 60) % 60),
          seconds: Math.floor((diff / 1000) % 60)
        });
      } else {
        setCountdownState('after');
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const totalRevenue = participants.reduce((sum, participant) => sum + participant.revenue, 0);
    setCurrentRevenue(totalRevenue);
    setProgress((totalRevenue / targetRevenue) * 100);
  }, [participants]);

  return (
    <div className="container mx-auto p-6 space-y-6 relative">
      {/* Link to YouTube Shorts */}
      <div className="mb-4 bg-blue-50 p-3 rounded-lg text-center">
        <Link href="https://www.youtube.com/@localrankso/shorts" target="_blank" className="text-blue-600 hover:text-blue-800 font-medium flex items-center justify-center gap-2">
          <Youtube className="h-4 w-4" />
          Watch all the latest updates here
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Header with Countdown */}
      <div className="space-y-1 mb-8 relative">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Trophy className="h-8 w-8 text-orange-500" />
          LocalRank Games - Season 1
        </h1>
        <p className="text-gray-600 text-lg">Follow 15 business owners scale their local SEO agency from $0 to $10K in 90 days</p>
      </div>

      {/* Top Row: Leaderboard and Challenge Details */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {/* Leaderboard Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Medal className="h-5 w-5 text-orange-500" />
              Challenge Leaders
            </CardTitle>
            <p className="text-sm text-gray-600">See who's making progress toward the $10K goal</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {participants.slice(0, 5).map((participant, index) => (
                <div key={participant.id} className="space-y-1">
                  <div className="flex items-center gap-3">
                    <div className={`relative w-10 h-10 rounded-full ${participant.color} flex items-center justify-center text-white font-semibold`}>
                      {participant.initials}
                      {index < 3 && (
                        <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0 ? 'bg-yellow-400' : index === 1 ? 'bg-gray-300' : 'bg-orange-400'
                        } text-white border-2 border-white`}>
                          {index + 1}
                        </div>
                      )}
                    </div>
                    <div className="flex-grow">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold text-sm">{participant.name}</h3>
                          <p className="text-xs text-gray-600">{participant.business}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm">${participant.revenue.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="mt-1">
                        <Progress value={(participant.revenue / targetRevenue) * 100} className="h-1.5" />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>$0</span>
                          <span>$10K</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Challenge Details */}
        <div className="bg-orange-50 rounded-lg p-6 flex flex-col gap-4 items-stretch">
          {/* Countdown inside About Season 1 card */}
          <div className="mb-2 flex justify-center">
            <div className="bg-orange-100 rounded-md px-4 py-2 text-center w-full max-w-xs border border-orange-100">
              {countdownState === 'before' && (
                <>
                  <div className="text-xs font-medium text-orange-600 mb-1">Challenge starts in</div>
                  <div className="flex gap-1 justify-center mb-1">
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-orange-500 text-base">{timeLeft.days}</span>
                      <span className="block text-[10px] text-gray-500">d</span>
                    </div>
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-orange-500 text-base">{timeLeft.hours}</span>
                      <span className="block text-[10px] text-gray-500">h</span>
                    </div>
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-orange-500 text-base">{timeLeft.minutes}</span>
                      <span className="block text-[10px] text-gray-500">m</span>
                    </div>
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-orange-500 text-base">{timeLeft.seconds}</span>
                      <span className="block text-[10px] text-gray-500">s</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-gray-400">Starts May 6, 2025</div>
                </>
              )}
              {countdownState === 'during' && (
                <>
                  <div className="text-xs font-medium text-green-700 mb-1">Season 1 in progress</div>
                  <div className="flex gap-1 justify-center mb-1">
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-green-600 text-base">{timeLeft.days}</span>
                      <span className="block text-[10px] text-gray-500">d</span>
                    </div>
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-green-600 text-base">{timeLeft.hours}</span>
                      <span className="block text-[10px] text-gray-500">h</span>
                    </div>
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-green-600 text-base">{timeLeft.minutes}</span>
                      <span className="block text-[10px] text-gray-500">m</span>
                    </div>
                    <div className="bg-white rounded px-2 py-1">
                      <span className="font-bold text-green-600 text-base">{timeLeft.seconds}</span>
                      <span className="block text-[10px] text-gray-500">s</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-gray-400">Ends Aug 4, 2025</div>
                </>
              )}
              {countdownState === 'after' && (
                <div className="text-xs font-medium text-gray-500">Challenge completed</div>
              )}
            </div>
          </div>
          <h2 className="font-semibold text-lg mt-2">About Season 1</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Follow along as 15 business owners start from scratch and build their local SEO agencies to $10K monthly revenue in just 90 days.
          </p>
          <p className="text-sm text-gray-600 leading-relaxed">
            Watch their journey, learn their strategies, and see exactly how they land clients and grow their businesses step by step.
          </p>
          <div className="flex flex-col items-center gap-2 pt-6">
            <div className="flex items-center gap-2 text-sm text-orange-600">
              <Target className="h-4 w-4" />
              <span className="font-medium">90 Day Challenge: $0 to $10K Monthly</span>
            </div>
            <Button variant="outline" asChild className="mt-1 w-full max-w-xs">
              <Link href="https://www.youtube.com/watch?v=O3GbTB29RW8" target="_blank" className="flex items-center gap-2 justify-center w-full">
                <Youtube className="h-4 w-4" />
                Watch the challenge introduction
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Latest Updates Section */}
      <div className="space-y-4 mb-8">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Video className="h-5 w-5 text-orange-500" />
            Latest Updates
          </h2>
          <p className="text-sm text-gray-600">See how our participants are progressing and learn from their experiences</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {contestantVideos.map((contestant) => (
            <Card key={contestant.id} className="overflow-hidden shadow-sm rounded-xl">
              {/* Video Container at the top */}
              <div className="aspect-video bg-gray-100">
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${contestant.videoId}`}
                  title={contestant.latestVideoTitle}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
              
              {/* Content below video */}
              <div className="p-5">
                <div className="mb-3">
                  <h3 className="font-semibold text-lg">{contestant.name}</h3>
                  <p className="text-sm text-gray-600">{contestant.business}</p>
                </div>
                
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">{contestant.latestVideoTitle}</h4>
                  
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center">
                      {/* YouTube channel link commented out
                      <Link 
                        href={contestant.youtubeChannel}
                        target="_blank"
                        className="text-red-500 hover:text-red-600 mr-3"
                      >
                        <Youtube className="h-4 w-4" />
                      </Link>
                      */}
                      {contestant.uploadDate && (
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          <span>May 10, 2025</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="text-right">
                      <span className="text-green-600 font-medium">${contestant.revenue.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  {/* MRR Progress */}
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>MRR Progress</span>
                      <span>${contestant.revenue} / $10,000</span>
                    </div>
                    <Progress value={contestant.progress} className="h-1.5" />
                  </div>
                  
                  {/* Clients Closed Progress */}
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1 mt-3">
                      <span>Clients Closed</span>
                      <span>{contestant.clientsClosed} / {contestant.maxClients}</span>
                    </div>
                    <Progress 
                      value={(contestant.clientsClosed / contestant.maxClients) * 100} 
                      className="h-1.5 bg-gray-200" 
                    />
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Activity Feed */}
      <div className="space-y-4 mb-8">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Calendar className="h-5 w-5 text-orange-500" />
            Recent Activity
          </h2>
          <p className="text-sm text-gray-600">Stay up to date with the latest happenings in the challenge</p>
        </div>
        <ActivityFeed />
      </div>

      {/* Learnings Feed */}
      <div className="space-y-4 mb-8">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold flex items-center gap-1">
            <GraduationCap className="h-5 w-5 text-orange-500" />
            Key Learnings
          </h2>
          <p className="text-sm text-gray-600">Discover valuable insights and strategies from our participants</p>
        </div>
        <LearningsFeed />
      </div>

      {/* Large Join Challenge Card at the bottom */}
      {!hasJoined && (
        <Card className="border-2 border-orange-100 bg-gradient-to-br from-orange-50 to-white mt-8">
          <CardContent className="p-8">
            <div className="text-center space-y-6 max-w-3xl mx-auto">
              <div className="space-y-4">
                <Users className="h-12 w-12 mx-auto text-orange-500" />
                <h2 className="text-3xl font-bold">Ready to join the challenge?</h2>
                <p className="text-lg text-gray-600">
                  Take the first step toward building your dream business. We'll help you close sales calls, build your personal brand, and grow your revenue.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6 text-left">
                <div className="space-y-4">
                  <h3 className="font-semibold text-xl flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-orange-500" />
                    Free Training & Support
                  </h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>Weekly masterclass sessions with industry experts</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>Group coaching calls to help you stay on track</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>Access to our private community of like-minded entrepreneurs</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-xl flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-orange-500" />
                    Premium Benefits
                  </h3>
                  <ul className="space-y-3">
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>Professional video editing for your journey documentation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>Personalized strategy sessions to help you grow</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>Chance to be featured as a success story</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-6">
                <Button size="lg" asChild className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-6 text-lg">
                  <Link href="https://www.youtube.com/@localrankso" target="_blank">
                    Watch the entire challenge live
                  </Link>
                </Button>
                <p className="text-sm text-gray-600 mt-4">
                  Join {participants.length} other businesses already in the challenge
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}                