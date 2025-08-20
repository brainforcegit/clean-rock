import Image from "next/image";
import { Star } from "lucide-react";
import Marquee from "react-fast-marquee";

export function AuthHero() {
  return (
    <div className="flex flex-col justify-center min-h-fit lg:min-h-screen p-4 sm:p-6 lg:p-12 text-center lg:text-left py-8 lg:py-0 border-r border-border">
      {/* Testimonial Card */}
      <div className="bg-card rounded-lg p-8 mb-8 max-w-md mx-auto lg:mx-0">
        {/* Profile Section */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center overflow-hidden">
            <Image 
              src="/jacky.png" 
              alt="Jacky Chou" 
              width={64} 
              height={64}
              className="object-cover dark:invert"
            />
          </div>
          <div>
            <h3 className="text-lg font-medium text-foreground">Jacky Chou</h3>
            <p className="text-sm text-muted-foreground">Local SEO Expert • Founder of Trackings.ai</p>
          </div>
        </div>

        {/* Rating */}
        <div className="flex items-center space-x-1 mb-4">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} className="w-4 h-4 status-warning fill-current" />
          ))}
          <span className="text-sm font-medium text-foreground ml-2">5.0</span>
        </div>

        {/* Testimonial Quote */}
        <blockquote className="text-foreground text-sm leading-relaxed">
          "Trackings.ai has helped over <span className="text-primary font-medium">500+</span> businesses track & improve their local LLM search rankings. Our proven system makes local SEO simple and effective."
        </blockquote>
      </div>

      {/* Integration Section */}
      <div className="space-y-0">
        <p className="text-xs font-light text-muted-foreground uppercase tracking-wide">
          KEEP TABS ON YOUR SEARCH VISIBILITY ACROSS ALL POPULAR AI SEARCH ENGINES
        </p>
        <Marquee 
          speed={30}
          gradient={true}
          gradientColor="hsl(var(--background))"
          autoFill={true}
          className="py-2 mt-0 overflow-y-hidden"
        >
          <div className="flex items-center space-x-6">
            <div className="h-16 w-36 mx-4 flex items-center justify-center">
              <Image 
                src="/1.png" 
                alt="Anthropic" 
                width={500} 
                height={48}
                className="object-contain dark:invert"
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
                className="object-contain dark:invert"
              />
            </div>
            <div className="h-16 w-36 mx-4 flex items-center justify-center">
              <Image 
                src="/perplexity.png" 
                alt="Claude" 
                width={140} 
                height={48}
                className="object-contain dark:invert"
              />
            </div>
          </div>
        </Marquee>
      </div>
    </div>
  );
}
