import Image from "next/image";
import { FaCheck } from "react-icons/fa6";
import Marquee from "react-fast-marquee";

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
          KEEP TAPS ON YOUR SEARCH VISIBLITY ACROSS ALL POPULAR AI SEARCH ENGINES
        </p>
        <Marquee 
          speed={30}
          gradient={true}
          gradientColor="#111111"
          autoFill={true}
          className="py-2 mt-5 overflow-y-hidden"

        >
          <div className="flex items-center space-x-6">
            <div className="h-16 w-36 mx-4 flex items-center justify-center">
              <Image 
                src="/1.png" 
                alt="Anthropic" 
                width={500} 
                height={48}
                className="object-contain invert"
              />
            </div>
            <div className="h-16 w-24 mx-4 flex items-center justify-center">
              <Image 
                src="/2.png" 
                alt="Gemini" 
                width={100} 
                height={48}
                className="object-contain -mt-3"
              />
            </div>
            <div className="h-12 w-16 mx-4 flex items-center justify-center">
              <Image 
                src="/3.png" 
                alt="Perplexity" 
                width={36} 
                height={48}
                className="object-contain invert"
              />
            </div>
            <div className="h-16 w-36 mx-4 flex items-center justify-center">
              <Image 
                src="/perplexity.png" 
                alt="Claude" 
                width={140} 
                height={48}
                className="object-contain invert"
              />
            </div>
          </div>
        </Marquee>
      </div>
    </div>
  );
}