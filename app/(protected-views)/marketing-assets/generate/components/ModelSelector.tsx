"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Sparkles } from "lucide-react";

interface ModelSelectorProps {
  selectedModel: "gpt-4" | "claude-4-sonnet";
  onModelChange: (model: "gpt-4" | "claude-4-sonnet") => void;
}

const models = [
  {
    id: "gpt-4",
    name: "GPT-4 Turbo",
    description: "OpenAI's most capable model with excellent reasoning",
    icon: <Brain className="h-5 w-5" />,
    badge: "Popular",
    badgeVariant: "default" as const,
  },
  {
    id: "claude-4-sonnet",
    name: "Claude 4 Sonnet",
    description: "Anthropic's balanced model for quality and speed",
    icon: <Sparkles className="h-5 w-5" />,
    badge: "New",
    badgeVariant: "secondary" as const,
  },
];

export function ModelSelector({ selectedModel, onModelChange }: ModelSelectorProps) {
  return (
    <div className="space-y-3">
      <Label className="text-base font-semibold">AI Model</Label>
      <RadioGroup value={selectedModel} onValueChange={(value) => onModelChange(value as any)}>
        <div className="grid gap-3">
          {models.map((model) => (
            <Card
              key={model.id}
              className={`relative cursor-pointer transition-all ${
                selectedModel === model.id
                  ? "border-primary ring-2 ring-primary ring-offset-2"
                  : "hover:border-gray-400"
              }`}
              onClick={() => onModelChange(model.id as any)}
            >
              <div className="flex items-start p-4">
                <RadioGroupItem value={model.id} className="mt-0.5" />
                <div className="ml-3 flex-1">
                  <div className="flex items-center gap-2">
                    {model.icon}
                    <Label className="font-medium cursor-pointer">
                      {model.name}
                    </Label>
                    {model.badge && (
                      <Badge variant={model.badgeVariant} className="text-xs">
                        {model.badge}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {model.description}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </RadioGroup>
    </div>
  );
}