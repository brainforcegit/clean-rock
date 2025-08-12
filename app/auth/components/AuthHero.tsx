import Image from "next/image";
import { FaCheck } from "react-icons/fa6";

export function AuthHero() {
  return (
    <div className="flex flex-col justify-center min-h-fit lg:min-h-screen p-4 sm:p-6 lg:p-12 text-center lg:text-left py-8 lg:py-0">
      {/* Logo */}
      <div className="flex items-center justify-center lg:justify-start space-x-2 mb-4 lg:mb-8">
        <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-md bg-primary flex items-center justify-center">
          <Image 
            src="/icon.svg" 
            alt="airank.so" 
            width={20} 
            height={20}
            className="text-white lg:w-6 lg:h-6"
          />
        </div>
        <span className="text-lg lg:text-xl font-medium text-foreground">airank.so</span>
      </div>

      {/* Main Heading */}
      <div className="space-y-4 mb-4 lg:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-light text-foreground leading-tight tracking-tight">
          Start tracking your 
          clients&apos; AI search 
          rankings for free
        </h1>
      </div>

      {/* Separator - Hidden on mobile */}
      <div className="hidden lg:block w-16 h-px bg-border mb-8"></div>

      {/* Features List - Hidden on mobile */}
      <div className="hidden lg:block space-y-4 mb-8">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <FaCheck className="w-3 h-3 text-primary" />
          </div>
          <div className="flex-1">
            <span className="text-sm font-light text-muted-foreground leading-relaxed">Stop guessing your AI visibility.</span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <FaCheck className="w-3 h-3 text-primary" />
          </div>
          <div className="flex-1">
            <span className="text-sm font-light text-muted-foreground leading-relaxed">All your clients, keywords, and rankings in one place.</span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <FaCheck className="w-3 h-3 text-primary" />
          </div>
          <div className="flex-1">
            <span className="text-sm font-light text-muted-foreground leading-relaxed">Automated tracking and historical trend analysis.</span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <FaCheck className="w-3 h-3 text-primary" />
          </div>
          <div className="flex-1">
            <span className="text-sm font-light text-muted-foreground leading-relaxed">Trusted by SEO agencies worldwide.</span>
          </div>
        </div>
      </div>

      {/* Integration Section - Hidden on mobile */}
      <div className="hidden lg:block space-y-3">
        <p className="text-xs font-light text-muted-foreground uppercase tracking-wide">
          Easily integrate with your business technologies
        </p>
        <div className="grid grid-cols-4 gap-2">
          {/* Integration logos */}
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">DataForSEO</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">OpenAI</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">Perplexity</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">Claude</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">Gemini</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">Zapier</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">Slack</span>
          </div>
          <div className="h-8 bg-muted border border-border rounded flex items-center justify-center">
            <span className="text-[10px] font-light text-muted-foreground">Discord</span>
          </div>
        </div>
      </div>
    </div>
  );
}