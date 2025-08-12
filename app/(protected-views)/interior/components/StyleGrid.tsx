"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export interface DesignStyle {
  id: string;
  name: string;
  description: string;
  image: string;
  isNew?: boolean;
}

const designStyles: DesignStyle[] = [
  {
    id: "modern-minimalist",
    name: "Modern Minimalist",
    description: "Clean lines, neutral colors, uncluttered spaces",
    image: "https://images.unsplash.com/photo-1565183997392-2f6f122e5912?w=400&h=300&fit=crop",
  },
  {
    id: "cozy-scandinavian",
    name: "Cozy Scandinavian",
    description: "Warm, functional, hygge-inspired comfort",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&h=300&fit=crop",
  },
  {
    id: "industrial-chic",
    name: "Industrial Chic",
    description: "Raw materials, exposed elements, urban feel",
    image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop",
  },
  {
    id: "bohemian",
    name: "Bohemian",
    description: "Eclectic, colorful, free-spirited design",
    image: "https://images.unsplash.com/photo-1522444690501-325c0b5c0a8f?w=400&h=300&fit=crop",
  },
  {
    id: "classic-traditional",
    name: "Classic Traditional",
    description: "Timeless elegance, rich textures, formal",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop",
  },
  {
    id: "contemporary",
    name: "Contemporary",
    description: "Current trends, flexible, sophisticated",
    image: "https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?w=400&h=300&fit=crop",
  },
  {
    id: "rustic-farmhouse",
    name: "Rustic Farmhouse",
    description: "Natural wood, vintage pieces, cozy charm",
    image: "https://images.unsplash.com/photo-1489171078254-c3365d6e359f?w=400&h=300&fit=crop",
  },
  {
    id: "mid-century-modern",
    name: "Mid-Century Modern",
    description: "Retro aesthetic, organic curves, bold colors",
    image: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=400&h=300&fit=crop",
  },
  {
    id: "luxury-glam",
    name: "Luxury Glam",
    description: "Opulent materials, metallic accents, drama",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=400&h=300&fit=crop",
    isNew: true,
  },
  {
    id: "coastal-beach",
    name: "Coastal Beach",
    description: "Light, airy, ocean-inspired tranquility",
    image: "https://images.unsplash.com/photo-1505577058444-a3dab90d4253?w=400&h=300&fit=crop",
    isNew: true,
  },
];

interface StyleGridProps {
  selectedStyle?: string;
  onStyleSelect?: (styleId: string) => void;
  showAll?: boolean;
}

export function StyleGrid({ selectedStyle, onStyleSelect, showAll }: StyleGridProps) {
  const stylesToShow = showAll ? designStyles : designStyles.slice(0, 6);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {stylesToShow.map((style) => (
        <div
          key={style.id}
          onClick={() => onStyleSelect?.(style.id)}
          className={cn(
            "group relative rounded-lg overflow-hidden cursor-pointer transition-all",
            selectedStyle === style.id
              ? "ring-2 ring-purple-500 ring-offset-2"
              : "hover:shadow-lg"
          )}
        >
          {/* Style Image */}
          <div className="aspect-[4/3] relative overflow-hidden">
            <img
              src={style.image}
              alt={style.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            
            {/* Selected Indicator */}
            {selectedStyle === style.id && (
              <div className="absolute top-2 right-2 h-6 w-6 rounded-full bg-purple-500 flex items-center justify-center">
                <Check className="h-4 w-4 text-white" />
              </div>
            )}

            {/* New Badge */}
            {style.isNew && (
              <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
                NEW
              </div>
            )}
          </div>

          {/* Style Info */}
          <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
            <h3 className="font-medium text-sm">{style.name}</h3>
            <p className="text-xs opacity-90 line-clamp-1">{style.description}</p>
          </div>
        </div>
      ))}

      {/* Show More Styles */}
      {!showAll && designStyles.length > 6 && (
        <div className="col-span-full text-center mt-2">
          <p className="text-sm text-gray-500">
            + {designStyles.length - 6} more styles available
          </p>
        </div>
      )}
    </div>
  );
}