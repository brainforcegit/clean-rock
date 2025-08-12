import React from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Link as LinkIcon, X, AlertCircle, ChevronDown } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Updated CTA types with descriptions and categories
export const CTA_TYPES = [
  {
    category: "Commerce",
    items: [
      { 
        value: "BOOK", 
        label: "Book", 
        description: "Add a booking or reservation link",
        placeholder: "Enter booking URL (e.g., https://booking.com/your-business)"
      },
      { 
        value: "ORDER", 
        label: "Order", 
        description: "Add an ordering or purchase link",
        placeholder: "Enter order URL (e.g., https://orders.your-business.com)"
      },
      { 
        value: "SHOP", 
        label: "Shop", 
        description: "Link to your online store",
        placeholder: "Enter shop URL (e.g., https://shop.your-business.com)"
      },
    ]
  },
  {
    category: "Engagement",
    items: [
      { 
        value: "LEARN_MORE", 
        label: "Learn More", 
        description: "Link to more information about your business",
        placeholder: "Enter information URL (e.g., https://your-business.com/about)"
      },
      { 
        value: "SIGN_UP", 
        label: "Sign Up", 
        description: "Add a registration or newsletter signup link",
        placeholder: "Enter signup URL (e.g., https://your-business.com/signup)"
      },
    ]
  },
  {
    category: "Contact",
    items: [
      { 
        value: "CALL", 
        label: "Call", 
        description: "Add a phone number for customers to call",
        placeholder: "Enter phone URL (e.g., tel:+1234567890)"
      },
    ]
  }
];

interface CtaFormProps {
  showCta: boolean;
  onToggle: () => void;
  ctaType?: string;
  setCtaType: (value: string) => void;
  ctaUrl?: string;
  setCtaUrl: (value: string) => void;
}

const CtaForm: React.FC<CtaFormProps> = ({
  showCta,
  onToggle,
  ctaType,
  setCtaType,
  ctaUrl,
  setCtaUrl,
}) => {
  // Find the selected CTA type details
  const selectedCtaType = CTA_TYPES
    .flatMap(category => category.items)
    .find(item => item.value === ctaType);

  // URL validation
  const isValidUrl = (url: string) => {
    try {
      if (ctaType === 'CALL') {
        return url.startsWith('tel:') && url.length > 4;
      }
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const hasUrlError = ctaUrl && !isValidUrl(ctaUrl);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium">Call to Action</h3>
          <p className="text-xs text-gray-500">Add a clickable button to your post <span className="text-gray-400">(optional)</span></p>
        </div>
        <Button 
          variant={showCta ? "ghost" : "outline"} 
          size="sm" 
          onClick={onToggle}
          className={showCta ? "text-gray-600" : "text-blue-600"}
        >
          {showCta ? (
            <>
              <X className="h-4 w-4 mr-2" />
              Remove CTA
            </>
          ) : (
            <>
              <LinkIcon className="h-4 w-4 mr-2" />
              Add CTA Button
            </>
          )}
        </Button>
      </div>

      {showCta && (
        <div className="space-y-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
          <Select value={ctaType} onValueChange={(value) => {
            setCtaType(value);
            setCtaUrl(''); // Reset URL when type changes
          }}>
            <SelectTrigger className="bg-white">
              <SelectValue placeholder="Choose button type" />
            </SelectTrigger>
            <SelectContent>
              {CTA_TYPES.map((category) => (
                <div key={category.category}>
                  <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 bg-gray-50">
                    {category.category}
                  </div>
                  {category.items.map((type) => (
                    <SelectItem 
                      key={type.value} 
                      value={type.value}
                      className="cursor-pointer focus:bg-blue-50"
                    >
                      <div className="py-1">
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs text-gray-500">{type.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </div>
              ))}
            </SelectContent>
          </Select>

          {selectedCtaType && (
            <div className="space-y-2">
              <Input
                placeholder={selectedCtaType.placeholder}
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                className={`bg-white ${hasUrlError ? "border-red-500 focus-visible:ring-red-500" : ""}`}
              />
              {hasUrlError ? (
                <Alert variant="destructive" className="py-2">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    {ctaType === 'CALL' 
                      ? "Please enter a valid phone number URL (e.g., tel:+1234567890)"
                      : "Please enter a valid URL starting with http:// or https://"
                    }
                  </AlertDescription>
                </Alert>
              ) : (
                <p className="text-xs text-gray-500">
                  {ctaType === 'CALL' 
                    ? "Enter a phone number in the format: tel:+1234567890"
                    : "Enter a valid URL starting with http:// or https://"
                  }
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CtaForm; 