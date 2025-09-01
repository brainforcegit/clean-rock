import Image from "next/image";
import { Star } from "lucide-react";
import Marquee from "react-fast-marquee";

export function AuthHero() {
  return (
    <div className="flex flex-col justify-center items-center h-full w-full min-h-screen min-w-[400px] p-4 sm:p-6 lg:p-8 xl:p-12 py-8 lg:py-0 border-r border-border bg-muted/30">
      {/* Testimonial Card */}
      <div className="bg-card border-border border rounded-2xl p-6 mb-8 max-w-xl w-full">
        {/* Profile Section */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center overflow-hidden flex-shrink-0">
            <Image 
              src="/jacky.png" 
              alt="Jacky Chou" 
              width={64} 
              height={64}
              className="object-cover w-full h-full dark:invert"
            />
          </div>
          <div className="text-left">
            <h3 className="text-xl font-medium text-foreground">Jacky Chou</h3>
            <p className="text-base text-muted-foreground">Local SEO Expert • Founder of Trackings.ai</p>
          </div>
        </div>

        {/* Rating */}
        <div className="flex items-center space-x-1 mb-5">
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
        <div className="overflow-hidden relative">
          {/* Left gradient overlay */}
          <div className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-muted/90 via-transparent to-muted/90 bg-blend-soft-light pointer-events-none z-10 w-full"></div>
          {/* Right gradient overlay */}
          <Marquee 
            speed={30}
            autoFill={true}
            className="py-2 mt-0 overflow-hidden"
          >
          <div className="flex items-center">
            <div className=" mx-6 flex items-center justify-center">
              <Image 
                src="/1.png" 
                alt="Anthropic" 
                width={50} 
                height={50}
                className="object-contain dark:invert"
              />
            </div>
            <div className=" mx-6 flex items-center justify-center">
              <Image 
                src="/2.png" 
                alt="Gemini" 
                width={50} 
                height={50}
                className="object-contain -mt-3"
              />
            </div>
            <div className="mx-6 flex items-center justify-center">
              <Image 
                src="/3.png" 
                alt="OpenAI" 
                width={50} 
                height={50}
                className="object-contain dark:invert"
              />
            </div>
            <div className="mx-6 flex items-center justify-center">
              <Image 
                src="/perplexity.png" 
                alt="Claude" 
                width={50} 
                height={50}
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
