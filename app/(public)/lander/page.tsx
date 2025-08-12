"use client";

import { Button } from "@/components/ui/button";
import { Github } from "lucide-react";
import Link from "next/link";

export default function LanderPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-6">
        <div className="flex items-center space-x-12">
          <div className="flex items-center space-x-3">
            <div className="w-7 h-7 bg-white rounded-md flex items-center justify-center">
              <div className="w-3 h-3 bg-black rounded-sm"></div>
            </div>
            <span className="text-xl font-medium">Devin</span>
          </div>
          <nav className="hidden md:flex items-center space-x-8">
            <Link href="#" className="text-gray-400 hover:text-white transition-colors text-sm">Enterprise</Link>
            <Link href="#" className="text-gray-400 hover:text-white transition-colors text-sm">Pricing</Link>
            <Link href="#" className="text-gray-400 hover:text-white transition-colors text-sm">Customers</Link>
            <Link href="#" className="text-gray-400 hover:text-white transition-colors text-sm">Blog</Link>
          </nav>
        </div>
        <Button variant="outline" className="bg-transparent border-gray-700 text-gray-300 hover:bg-gray-900 hover:text-white px-4 py-2 text-sm rounded-md">
          Log in
        </Button>
      </header>

      {/* Main Content */}
      <div className="flex flex-col lg:flex-row items-center justify-between px-6 py-12 lg:py-20 max-w-7xl mx-auto">
        {/* Left Column - Hero Content */}
        <div className="flex-1 lg:pr-16 mb-12 lg:mb-0">
          <h1 className="text-5xl lg:text-7xl font-bold mb-10 leading-[1.1] tracking-tight">
            Devin, the AI<br />
            software engineer
          </h1>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-12">
            <Button className="bg-blue-600 text-white hover:bg-blue-700 px-8 py-4 text-base font-medium rounded-lg shadow-lg">
              <Github className="w-5 h-5 mr-2" />
              Start with Github
            </Button>
            <Button variant="outline" className="bg-transparent border-gray-600 text-gray-300 hover:bg-gray-800 hover:text-white px-8 py-4 text-base font-medium rounded-lg">
              Sign Up
            </Button>
          </div>

          <p className="text-xl text-gray-300 mb-16 max-w-lg">
            Crush your backlog <span className="text-gray-500">with your personal AI engineering team.</span>
          </p>

          {/* Workflow Steps */}
          <div className="space-y-2">
            <div className="flex items-start space-x-3 p-4 bg-white rounded-lg border border-gray-200">
              <div className="flex-shrink-0 w-7 h-7 bg-gray-800 text-white rounded-full flex items-center justify-center font-bold text-sm">
                1
              </div>
              <div>
                <h3 className="text-base font-semibold mb-0 text-gray-900">Ticket</h3>
                <p className="text-gray-600 text-sm">Integrates with Slack and Linear</p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-4 bg-gray-800 rounded-lg">
              <div className="flex-shrink-0 w-7 h-7 bg-gray-700 text-gray-400 rounded-full flex items-center justify-center font-bold text-sm">
                2
              </div>
              <div>
                <h3 className="text-base font-semibold mb-0 text-gray-300">Plan</h3>
                <p className="text-gray-500 text-sm">Devin can ask for more info</p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-4 bg-gray-800 rounded-lg">
              <div className="flex-shrink-0 w-7 h-7 bg-gray-700 text-gray-400 rounded-full flex items-center justify-center font-bold text-sm">
                3
              </div>
              <div>
                <h3 className="text-base font-semibold mb-0 text-gray-300">Test</h3>
                <p className="text-gray-500 text-sm">Devin makes sure the changes work</p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-4 bg-gray-800 rounded-lg">
              <div className="flex-shrink-0 w-7 h-7 bg-gray-700 text-gray-400 rounded-full flex items-center justify-center font-bold text-sm">
                4
              </div>
              <div>
                <h3 className="text-base font-semibold mb-0 text-gray-300">PR</h3>
                <p className="text-gray-500 text-sm">Request changes directly on the PR</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Slack Integration Mockup */}
        <div className="flex-1 lg:pl-12">
          <div className="bg-gradient-to-br from-gray-100 to-gray-300 rounded-2xl p-1 shadow-2xl">
            <div className="bg-white rounded-xl overflow-hidden">
              {/* Slack Header */}
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">S</span>
                    </div>
                    <span className="font-medium text-gray-700">slack</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-gray-400 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">L</span>
                    </div>
                    <span className="font-medium text-gray-700">Linear</span>
                  </div>
                </div>
              </div>

              {/* Channel Header */}
              <div className="px-4 py-2 bg-white border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-600">#</span>
                    <span className="font-medium">frontend</span>
                    <span className="text-sm text-gray-500">Frontend discussions, UI updates &amp; impl...</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="flex -space-x-1">
                      <div className="w-6 h-6 bg-yellow-400 rounded-full border-2 border-white"></div>
                      <div className="w-6 h-6 bg-green-400 rounded-full border-2 border-white"></div>
                      <div className="w-6 h-6 bg-blue-400 rounded-full border-2 border-white"></div>
                    </div>
                    <span className="text-sm font-medium">40</span>
                  </div>
                </div>
              </div>

              {/* Today Header */}
              <div className="px-4 py-2 bg-gray-50">
                <span className="text-sm font-medium text-gray-600">Today</span>
              </div>

              {/* Messages */}
              <div className="p-4 space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-bold">S</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium">Silas</span>
                      <span className="text-sm text-gray-500">2:50 PM</span>
                    </div>
                    <p className="text-gray-700">@Devin can you make the knowledge fields always editable?</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-400 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-bold">D</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium">Devin</span>
                      <span className="text-sm text-gray-500">2:50 PM</span>
                    </div>
                    <p className="text-gray-700">@Silas of course! Creating a session and making the changes. See <span className="text-blue-600 underline">here</span>.</p>
                  </div>
                </div>
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="flex-1 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="text-gray-500">Message</span>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center space-x-2">
                    <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                      <span className="text-gray-400">+</span>
                    </button>
                    <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                      <span className="text-gray-400">Aa</span>
                    </button>
                    <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                      <span className="text-gray-400">😊</span>
                    </button>
                    <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                      <span className="text-gray-400">@</span>
                    </button>
                    <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                      <span className="text-gray-400">📎</span>
                    </button>
                    <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                      <span className="text-gray-400">🎤</span>
                    </button>
                  </div>
                  <button className="p-1 hover:bg-gray-100 rounded transition-transform duration-150 active:scale-[0.98]">
                    <span className="text-gray-400">⚡</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
