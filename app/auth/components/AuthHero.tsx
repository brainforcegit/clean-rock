import Image from "next/image";
import { Star } from "lucide-react";
import Marquee from "react-fast-marquee";

export function AuthHero() {
  return (
    <div className="flex flex-col justify-center items-center h-full w-full min-h-screen p-4 sm:p-6 lg:p-8 xl:p-16 py-8 lg:py-0 border-r border-border bg-muted/30">
      {/* Testimonial Card */}
      <div className="bg-card border-border border rounded-2xl p-10 mb-10 max-w-xl w-full">
        {/* Profile Section */}
        <div className="flex items-center space-x-5 mb-8">
          <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center overflow-hidden">
            <Image 
              src="/jacky.png" 
              alt="Jacky Chou" 
              width={80} 
              height={80}
              className="object-cover dark:invert"
            />
          </div>
          <div className="text-left">
            <h3 className="text-xl font-medium text-foreground">Jacky Chou</h3>
            <p className="text-base text-muted-foreground">Local SEO Expert • Founder of Trackings.ai</p>
          </div>
        </div>

        {/* Rating */}
        <div className="flex items-center space-x-1 mb-6">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} className="w-5 h-5 status-warning fill-current" />
          ))}
          <span className="text-base font-medium text-foreground ml-2">5.0</span>
        </div>

        {/* Testimonial Quote */}
        <blockquote className="text-foreground text-base leading-relaxed">
          "Trackings.ai has helped over <span className="text-primary font-medium">500+</span> businesses track & improve their local LLM search rankings. Our proven system makes local SEO simple and effective."
        </blockquote>
      </div>

      {/* Integration Section */}
      <div className="w-full max-w-xl space-y-2">
        <p className="text-sm font-normal text-muted-foreground uppercase tracking-normal text-center flex flex-col justify-center items-center">
          KEEP TABS ON YOUR SEARCH VISIBILITY <br/> ACROSS ALL AI SEARCH ENGINES
        </p>
        <div className="overflow-hidden">
          <Marquee 
            speed={30}
            gradient={true}
            gradientColor="hsl(var(--background))"
            autoFill={true}
            className="py-2 mt-0 overflow-hidden"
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
                alt="OpenAI" 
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
    </div>
  );
}
