"use client";

import { Plus } from "lucide-react";
import React from "react";

// Background color extracted from the reference screenshot
const backgroundHex = "#F1EEE4";

interface StackItem {
  src: string;
  label: string;
  // Tailwind classes for absolute positioning & sizing
  className: string;
}

const stackItems: StackItem[] = [
  {
    src: "https://images.unsplash.com/photo-1587614382346-ac5ce068fe85?w=512&q=80",
    label: "MacBook Pro",
    className: "left-6 top-32 w-44",
  },
  {
    src: "https://images.unsplash.com/photo-1614156769428-b316e2c0539a?w=512&q=80",
    label: "Espresso Maker",
    className: "left-1/2 -translate-x-1/2 top-8 w-40",
  },
  {
    src: "https://images.unsplash.com/photo-1582735689946-3f5aa72e0d22?w=512&q=80",
    label: "Birkenstock Boston",
    className: "right-6 top-48 w-40",
  },
  {
    src: "https://images.unsplash.com/photo-1606813902801-9f854c30258b?w=512&q=80",
    label: "Knitted Jumper",
    className: "right-0 top-1/4 translate-x-1/4 w-40",
  },
  {
    src: "https://images.unsplash.com/photo-1582719478250-c0f2a33c2ca9?w=512&q=80",
    label: "Diptyque Tam Dao",
    className: "right-20 top-1/2 translate-y-6 w-32",
  },
  {
    src: "https://images.unsplash.com/photo-1596392181923-d2ee6f3e0ff4?w=512&q=80",
    label: "Vitamix",
    className: "right-12 bottom-8 w-40",
  },
  {
    src: "https://images.unsplash.com/photo-1507680434567-5739c1023610?w=512&q=80",
    label: "The inner game of tennis",
    className: "left-1/2 translate-x-14 bottom-24 w-28",
  },
  {
    src: "https://images.unsplash.com/photo-1551024709-8f23befc6cf7?w=512&q=80",
    label: "Iced Americano",
    className: "left-1/3 top-2/3 w-28",
  },
  {
    src: "https://images.unsplash.com/photo-1600185365777-1b7b14925111?w=512&q=80",
    label: "Asics Sneakers",
    className: "left-4 bottom-16 w-44",
  },
];

export default function FlexPage() {
  return (
    <main
      className="relative min-h-screen overflow-hidden"
      style={{ backgroundColor: backgroundHex }}
    >
      {/* Stack items placed around */}
      {stackItems.map(({ src, label, className }) => (
        <figure
          key={label}
          className={`absolute flex flex-col items-center ${className}`}
        >
          {/* Using regular <img> to avoid remotePatterns updates */}
          <img
            src={src}
            alt={label}
            className="object-contain select-none pointer-events-none"
          />
          <figcaption className="mt-2 text-xs font-medium bg-white/90 backdrop-blur-sm rounded-full px-3 py-0.5 shadow border border-gray-200">
            {label}
          </figcaption>
        </figure>
      ))}

      {/* Central profile */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <img
          src="https://instagram.fdps9-1.fna.fbcdn.net/v/t51.2885-19/349301986_3498296010491150_8352715110642237273_n.jpg?&_nc_ht=instagram.fdps9-1.fna.fbcdn.net&_nc_cat=102&_nc_oc=Q6cZ2QGOxOvegupLa1tUM8IIDWL2J2is46O-vkwWI_4GWtZxamywTKF_3Z9_jIUZu-FNR0o&_nc_ohc=oGn2J-qSYV0Q7kNvwHR6DH9&_nc_gid=fApODqUhvQE6iAZoW545aQ&edm=ALGbJPMBAAAA&ccb=7-5&oh=00_AfEeA6xkPkiIs0xMDdh8akhi1xXvsrQjwNjn6dOl5Krz8w&oe=680E5706&_nc_sid=7d3ac5"
          alt="Profile"
          className="w-56 h-auto object-contain drop-shadow-xl select-none pointer-events-none"
        />
        <button className="mt-4 inline-flex items-center gap-1 bg-black text-white text-sm px-4 py-1.5 rounded-full shadow transition-transform duration-150 active:scale-[0.98]">
          Sam's Stack <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* CTA at bottom */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white/80 border border-gray-300 text-gray-700 rounded-full px-6 py-3 text-sm backdrop-blur-md shadow">
        Create your stack
      </div>
    </main>
  );
} 