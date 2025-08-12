"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Copy, Layers, Grid3X3 } from "lucide-react";

interface VariationControlsProps {
  count: number;
  onCountChange: (count: number) => void;
}

const variations = [
  {
    value: 1,
    label: "Single version",
    description: "Generate one version of each format",
    icon: <Copy className="h-4 w-4" />,
  },
  {
    value: 3,
    label: "3 variations",
    description: "Generate 3 different versions to choose from",
    icon: <Layers className="h-4 w-4" />,
    recommended: true,
  },
  {
    value: 5,
    label: "5 variations",
    description: "Maximum variations for A/B testing",
    icon: <Grid3X3 className="h-4 w-4" />,
  },
];

export function VariationControls({ count, onCountChange }: VariationControlsProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">Variations</Label>
        <Badge variant="outline" className="text-xs">
          {count === 1 ? "1 version" : `${count} versions`} per format
        </Badge>
      </div>
      
      <RadioGroup value={count.toString()} onValueChange={(value) => onCountChange(parseInt(value))}>
        <div className="space-y-2">
          {variations.map((variation) => (
            <label
              key={variation.value}
              className={`flex items-center space-x-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                count === variation.value
                  ? "border-primary bg-primary/5"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <RadioGroupItem value={variation.value.toString()} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  {variation.icon}
                  <span className="font-medium text-sm">{variation.label}</span>
                  {variation.recommended && (
                    <Badge variant="secondary" className="text-xs">
                      Recommended
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {variation.description}
                </p>
              </div>
            </label>
          ))}
        </div>
      </RadioGroup>
      
      <p className="text-xs text-muted-foreground">
        More variations give you options but take longer to generate
      </p>
    </div>
  );
}