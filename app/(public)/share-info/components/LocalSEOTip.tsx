"use client";

import { useState, useEffect } from "react";
import { TrendingUp, Users, Star, Zap, Globe } from "lucide-react";

const seoTips = [
  {
    title: "Google Business Profile Impact",
    stat: "+70%",
    subtitle: "Visibility Increase",
    content: "Complete profiles with photos and reviews dominate local search results",
    icon: Globe,
    gradient: "from-blue-500 via-blue-600 to-indigo-700",
    chartData: [20, 35, 45, 60, 70, 85, 90],
  },
  {
    title: "NAP Consistency Score",
    stat: "95%",
    subtitle: "Accuracy Required",
    content: "Identical Name, Address, Phone across all directories for top rankings",
    icon: Users,
    gradient: "from-purple-500 via-purple-600 to-pink-700",
    chartData: [40, 45, 50, 65, 75, 85, 95],
  },
  {
    title: "Local Keyword Performance",
    stat: "3.5x",
    subtitle: "More Clicks",
    content: "Neighborhood-specific keywords outperform generic terms dramatically",
    icon: TrendingUp,
    gradient: "from-emerald-500 via-emerald-600 to-teal-700",
    chartData: [100, 150, 200, 250, 300, 325, 350],
  },
  {
    title: "Review Response Rate",
    stat: "48h",
    subtitle: "Maximum Time",
    content: "Fast responses to reviews signal active business engagement to Google",
    icon: Star,
    gradient: "from-orange-500 via-orange-600 to-red-700",
    chartData: [90, 85, 75, 60, 40, 25, 10],
  },
  {
    title: "Mobile Page Speed",
    stat: "<3s",
    subtitle: "Load Time",
    content: "Every second of delay costs 20% in potential conversions",
    icon: Zap,
    gradient: "from-indigo-500 via-indigo-600 to-purple-700",
    chartData: [100, 95, 85, 70, 50, 30, 20],
  },
];

export default function LocalSEOTip() {
  const [currentTip, setCurrentTip] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [chartProgress, setChartProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentTip((prev) => (prev + 1) % seoTips.length);
        setIsAnimating(false);
        setChartProgress(0);
      }, 300);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isAnimating) {
      const timer = setTimeout(() => setChartProgress(100), 100);
      return () => clearTimeout(timer);
    }
  }, [isAnimating, currentTip]);

  const tip = seoTips[currentTip];
  const Icon = tip.icon;

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-160px)] px-4 py-8">
      <div className="max-w-4xl w-full">
        <div
          className={`relative bg-gradient-to-br ${tip.gradient} rounded-[2rem] shadow-2xl p-1 transition-all duration-500 ${
            isAnimating ? "scale-95 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <div className="bg-white rounded-[1.9rem] p-12 md:p-16">
            <div className="flex items-start justify-between mb-8">
              <div>
                <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-2">
                  {tip.title}
                </h2>
                <p className="text-xl md:text-2xl text-gray-600 font-medium">
                  {tip.content}
                </p>
              </div>
              <div className={`hidden md:block p-4 bg-gradient-to-br ${tip.gradient} rounded-2xl shadow-lg`}>
                <Icon className="w-8 h-8 text-white" strokeWidth={2.5} />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <div className={`text-7xl md:text-8xl font-black bg-gradient-to-r ${tip.gradient} bg-clip-text text-transparent mb-2`}>
                  {tip.stat}
                </div>
                <div className="text-2xl md:text-3xl font-bold text-gray-700">
                  {tip.subtitle}
                </div>
              </div>

              <div className="relative h-40">
                <div className="absolute inset-0 flex items-end justify-between gap-2">
                  {tip.chartData.map((value, index) => (
                    <div
                      key={index}
                      className="flex-1 bg-gray-100 rounded-t-lg relative overflow-hidden"
                      style={{ height: `${value}%` }}
                    >
                      <div
                        className={`absolute inset-0 bg-gradient-to-t ${tip.gradient} rounded-t-lg transition-all duration-1000 ease-out`}
                        style={{
                          transform: `translateY(${100 - chartProgress}%)`,
                          transitionDelay: `${index * 100}ms`,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12 flex justify-center gap-3">
              {seoTips.map((tipItem, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setIsAnimating(true);
                    setTimeout(() => {
                      setCurrentTip(index);
                      setIsAnimating(false);
                      setChartProgress(0);
                    }, 300);
                  }}
                  className={`transition-all duration-300 ${
                    index === currentTip
                      ? "w-12 h-3 rounded-full"
                      : "w-3 h-3 rounded-full bg-gray-300 hover:bg-gray-400"
                  }`}
                  style={{
                    background: index === currentTip ? `linear-gradient(to right, ${tipItem.gradient.split(' ').join(', ')})` : undefined,
                  }}
                  aria-label={`Go to tip ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}