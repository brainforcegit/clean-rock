'use client';

import { useEffect, useState, useRef } from 'react';
import { useAction, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

export default function LoadingScreen() {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);
  const [displayText, setDisplayText] = useState('');
  const [displayBottomText, setDisplayBottomText] = useState('');
  const animationFrameRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Auth states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOtpInvalid, setIsOtpInvalid] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpTimestamp, setOtpTimestamp] = useState(0);
  
  const sendOtpViaEmail = useAction(api.auth.sendOtp);
  const findOrCreateUserMutation = useMutation(api.auth.findOrCreateUser);

  // Check localStorage for existing user
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const uid = localStorage.getItem('uid');
      if (uid) {
        setIsAuthenticated(true);
      }
    }
  }, []);

  const handleSendOtp = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      // Generate OTP locally
      const otp = crypto.randomUUID().slice(0, 8).toUpperCase();
      setGeneratedOtp(otp);
      setOtpTimestamp(Date.now());
      
      // Send email with OTP
      await sendOtpViaEmail({ email, otpCode: otp });
      setShowOtpInput(true);
    } catch (err) {
      setError('Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      // Check if OTP expired (10 minutes)
      const isExpired = Date.now() - otpTimestamp > 10 * 60 * 1000;
      if (isExpired) {
        setError('OTP expired');
        setIsLoading(false);
        return;
      }

      // Verify OTP locally
      if (otpCode.toUpperCase() !== generatedOtp) {
        setIsOtpInvalid(true);
        setIsLoading(false);
        return;
      }

      // Find existing user or create new one in Convex
      const userId = await findOrCreateUserMutation({ email });
      localStorage.setItem('uid', userId);
           // Hard refresh to reset all localStorage-dependent components
      window.location.reload(); 
    } catch (err) {
      setError('Failed to verify');
    } finally {
      setIsLoading(false);
    }
  };

  const asciiLogo = `                                                                                          ÆÆ                                                                                             
                                                                                          ÆÆÆÆÆÆ                                                                                         
                                                                                           ÆÆÆÆÆÆÆ                                                                                       
                                                                                           ÆÆÆÆÆÆÆÆÆ                                                                                     
                                                                                          ÆÆÆÆÆÆÆÆÆÆÆ                                                                                    
                                                                             ÆÆÆÆÆ       ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                                                  
                                                                           ÆÆÆÆÆÆÆ     ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                                                 
                                                                           ÆÆÆÆÆÆÆ    ÆÆÆÆÆÆÆÆ ÆÆÆÆÆÆÆÆÆÆ                                                                                
                                                                            ÆÆÆÆ     ÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆ                                                                                
                                                                           ÆÆÆÆÆ     ÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆ                                                                               
                                                                           ÆÆÆÆÆ    ÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆ                                                                               
                                                                           ÆÆÆÆÆ    ÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                                               
                                                                           ÆÆÆÆ     ÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆÆ                 ÆÆÆÆ                                                          
                                                                           ÆÆÆÆ     ÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ        ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                         
                                                                            ÆÆÆ     ÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                        
                                                                            ÆÆÆ     ÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆÆ     ÆÆÆÆÆÆÆÆÆÆÆÆ ÆÆÆÆÆ                                                         
                                                                             ÆÆÆ    ÆÆÆÆÆ   ÆÆÆÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆÆÆ                                                                     
                                                       ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ      ÆÆ     ÆÆÆÆ   ÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆ                                                                          
                                                    ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ    Æ    ÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆ ÆÆ         ÆÆÆÆÆÆÆÆÆÆÆÆÆ          ÆÆÆ                                           
                                                 ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ        ÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆ         ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                            
                                               ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ       ÆÆÆ  ÆÆÆÆÆÆÆÆÆÆ       ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                            
                                              ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ      ÆÆÆ  ÆÆÆÆÆÆÆ       ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                             
                                             ÆÆÆÆÆÆÆÆÆÆÆÆÆ ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ       Æ  ÆÆÆÆÆÆÆ     ÆÆÆÆÆÆÆÆÆÆÆ               ÆÆÆÆÆÆÆÆÆ                                             
                                                   ÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ        ÆÆÆÆÆ     ÆÆÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                              
                                                     ÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ      ÆÆÆ    ÆÆÆÆ   ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                              
                                                      ÆÆÆÆÆÆÆÆÆÆÆÆ    ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ    ÆÆ   Æ   ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                               
                                                        ÆÆÆÆÆÆÆÆÆÆÆÆÆ        ÆÆÆÆÆÆÆÆ                  ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                 
                                                          ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ          ÆÆÆ              ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                  
                                                    ÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  Æ          ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                     
                                                  ÆÆÆÆÆ         ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ     ÆÆÆ         ÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                       
                                                  ÆÆÆÆÆÆ                             ÆÆÆÆ                       ÆÆ     ÆÆÆÆ                                                              
                                                  ÆÆÆÆÆÆÆÆÆÆÆÆ                    ÆÆÆÆÆÆÆ   ÆÆÆÆÆ    ÆÆÆ         ÆÆÆÆÆ                                                                   
                                                   ÆÆÆÆ ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ    ÆÆÆÆÆÆÆÆ     ÆÆÆÆÆÆÆÆ  ÆÆÆÆÆ       ÆÆÆÆÆÆ                                                                
                                                         ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆÆÆÆÆÆÆ  Æ    ÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆ       ÆÆÆÆÆ                                                              
                                                            ÆÆÆÆÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆ    ÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆ      ÆÆÆÆÆ                                                            
                                                                       ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆ     ÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆ      ÆÆÆÆÆÆ                                                          
                                                                     ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆ     ÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆ     ÆÆÆÆÆÆÆ                                                        
                                                                    ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆ     ÆÆÆÆÆÆ                                                        
                                                                   ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆ     ÆÆÆÆÆ                                                        
                                                                  ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆ      ÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆ      ÆÆÆÆÆ                                                      
                                                                 ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆ     ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆ    ÆÆÆÆÆÆÆ                                                     
                                                                ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆÆÆ     ÆÆ ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆ    ÆÆÆÆÆÆ                                                      
                                                                ÆÆÆÆÆÆÆÆÆÆÆÆÆ   ÆÆÆÆÆÆÆÆÆ     ÆÆÆ ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ ÆÆÆÆÆÆÆÆ   ÆÆÆÆÆ                                                       
                                                                ÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆÆÆÆÆ     ÆÆÆ   ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ  ÆÆÆÆÆÆÆ                                                               
                                                                ÆÆÆÆÆÆÆÆÆÆ ÆÆÆÆÆÆÆÆÆÆÆÆ     ÆÆÆÆ    ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ ÆÆÆÆÆÆÆ                                                               
                                                                ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ     ÆÆÆÆÆÆ     ÆÆÆÆÆÆÆÆÆÆÆÆÆÆ ÆÆÆÆÆÆ                                                               
                                                                ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ     ÆÆÆÆÆÆÆ        ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                               
                                                                ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ      ÆÆÆÆÆÆÆ           ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                               
                                                                 ÆÆÆÆÆÆÆÆÆÆÆÆÆ         ÆÆÆÆÆÆ              ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                              
                                                                 ÆÆÆÆÆÆÆÆ         ÆÆÆÆÆÆÆÆÆÆ                  ÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆÆ                                                           
                                                                  ÆÆÆÆ            ÆÆÆÆÆÆÆ                           ÆÆÆÆÆÆ                                                               
                                                                   ÆÆ             ÆÆÆÆÆÆÆ                                                                                                
                                                                                    ÆÆÆÆ`;

  useEffect(() => {
    const lines = asciiLogo.split('\n');
    const totalFrames = 50; // 5 seconds at 10fps
    const bottomText = 'crude.space';
    
    // Character progression for build effect
    const charProgression = [' ', '·', '░', '', '▓', 'Æ'];
    const textCharProgression = [' ', '·', '░', '▒', '▓', '█'];
    
    const animate = () => {
      const frame = animationFrameRef.current;
      
      if (frame < 13) {
        // Phase 1: Scan line reveal (0-1.3s)
        const scanProgress = frame / 13;
        const animatedLines = lines.map((line, lineIndex) => {
          const normalizedIndex = lineIndex / lines.length;
          
          // Create scan line effect - reveal from top to bottom
          if (normalizedIndex > scanProgress) {
            // Not scanned yet - empty
            return ' '.repeat(line.length);
          } else if (normalizedIndex > scanProgress - 0.1) {
            // Active scan line - show scrambled characters
            return line.split('').map((char) => {
              if (char === ' ') return ' ';
              return charProgression[Math.floor(Math.random() * 4) + 1];
            }).join('');
          } else {
            // Already scanned - show progressively building characters
            const buildLevel = Math.min(5, Math.floor((scanProgress - normalizedIndex) * 10));
            return line.split('').map((char) => {
              if (char === ' ') return ' ';
              return charProgression[buildLevel];
            }).join('');
          }
        });
        setDisplayText(animatedLines.join('\n'));
        
      } else if (frame < 20) {
        // Phase 2: Solidify to final form (1.3-2.0s)
        const solidifyProgress = (frame - 13) / 7;
        const animatedLines = lines.map((line) => {
          return line.split('').map((char) => {
            if (char === ' ') return ' ';
            // Gradually replace all characters with the final Æ
            if (Math.random() < solidifyProgress) {
              return 'Æ';
            } else {
              return charProgression[4]; // Show ▓
            }
          }).join('');
        });
        setDisplayText(animatedLines.join('\n'));
        
      } else {
        // Phase 3: 2D Spinning effect until end (2.0-5s)
        const rotationFrame = frame - 20;
        // Calculate rotation angle - slower rotation (20 degrees per second at 10fps)
        const angle = (rotationFrame * -.2) * (Math.PI / 180);
        
        // Parse the logo to get character positions
        const logoMatrix: string[][] = [];
        const maxWidth = Math.max(...lines.map(l => l.length));
        
        // Create a 2D matrix of the logo
        lines.forEach(line => {
          const paddedLine = line.padEnd(maxWidth, ' ');
          logoMatrix.push(paddedLine.split(''));
        });
        
        // Create rotated matrix
        const rotatedMatrix: string[][] = Array(logoMatrix.length)
          .fill(null)
          .map(() => Array(maxWidth).fill(' '));
        
        const centerY = logoMatrix.length / 2;
        const centerX = maxWidth / 2;
        
        // Rotate each character around the center
        logoMatrix.forEach((row, y) => {
          row.forEach((char, x) => {
            if (char !== ' ' && char !== undefined) {
              // Calculate position relative to center
              const relX = x - centerX;
              const relY = y - centerY;
              
              // Apply 2D rotation transformation
              const newX = Math.round(relX * Math.cos(angle) - relY * Math.sin(angle) + centerX);
              const newY = Math.round(relX * Math.sin(angle) + relY * Math.cos(angle) + centerY);
              
              // Place character in new position if within bounds
              if (newY >= 0 && newY < rotatedMatrix.length && 
                  newX >= 0 && newX < maxWidth) {
                rotatedMatrix[newY][newX] = char;
              }
            }
          });
        });
        
        // Convert matrix back to string
        const animatedLines = rotatedMatrix.map(row => row.join(''));
        setDisplayText(animatedLines.join('\n'));
      }
      
      // Animate bottom text throughout all phases
      let animatedBottomText = '';
      if (frame < 13) {
        // Phase 1: Scan effect on text (0-1.3s)
        const textProgress = frame / 13;
        animatedBottomText = bottomText.split('').map((char, index) => {
          const charProgress = (index + 1) / bottomText.length;
          if (charProgress > textProgress) {
            return ' ';
          } else if (charProgress > textProgress - 0.2) {
            // Active scan character - glitch effect
            return char === ' ' ? ' ' : textCharProgression[Math.floor(Math.random() * 4) + 1];
          } else {
            // Already scanned - build up character
            const buildLevel = Math.min(4, Math.floor((textProgress - charProgress) * 8));
            return char === ' ' ? ' ' : (buildLevel >= 4 ? char : textCharProgression[buildLevel]);
          }
        }).join('');
      } else if (frame < 20) {
        // Phase 2: Solidify text (1.3-2.0s) 
        const solidifyProgress = (frame - 13) / 7;
        animatedBottomText = bottomText.split('').map(char => {
          if (char === ' ') return ' ';
          if (Math.random() < solidifyProgress) {
            return char;
          } else {
            return textCharProgression[4]; // Show █
          }
        }).join('');
      } else if (frame < 42) {
        // Phase 3: Stable text with occasional glitch (2.0-4.2s)
        animatedBottomText = bottomText.split('').map(char => {
          if (char === ' ') return ' ';
          // Random glitch effect - very occasional
          if (Math.random() < 0.02) {
            return textCharProgression[Math.floor(Math.random() * 4) + 1];
          }
          return char;
        }).join('');
      } else {
        // Phase 4: Final stable form (4.2-5s)
        animatedBottomText = bottomText;
      }
      
      setDisplayBottomText(animatedBottomText);
      
      animationFrameRef.current++;
      
      // Start fade at frame 45 (4.5s)
      if (frame === 45) {
        setIsFading(true);
      }
      
      // Hide after 50 frames (5s) if authenticated, or keep showing if not authenticated
      if (frame >= totalFrames) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
        if (isAuthenticated) {
          setIsVisible(false);
        }
      }
    };
    
    // Start animation
    animate(); // Initial frame
    intervalRef.current = setInterval(animate, 80); // 10 fps for smooth ASCII animation
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isAuthenticated]);

  if (!isVisible) return null;

  // If user is authenticated and animation is complete, don't show loading screen
  if (isAuthenticated && animationFrameRef.current >= 50) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-300">
      <div className="w-full h-full flex flex-col items-center justify-center overflow-visible">
        <pre className="text-amber-500 text-[0.08rem] sm:text-[0.1rem] md:text-[0.12rem] lg:text-[0.14rem] xl:text-[0.16rem] leading-none whitespace-pre font-mono select-none overflow-visible">
          {displayText || ''}
        </pre>
        <div className="mt-8 text-amber-500 text-base sm:text-lg md:text-xl font-mono tracking-wider">
          {displayBottomText || 'crude.space'}
        </div>
        
        {/* Auth section - only show if not authenticated and animation finished */}
        {!isAuthenticated && animationFrameRef.current >= 50 && (
          <div className="mt-12 flex flex-col items-center space-y-4 max-w-md">
            {!showOtpInput ? (
              <>
                <div className="text-amber-500 font-mono text-sm mb-2">
                  $ enter your email to access terminal
                </div>
                <input
                  type="email"
                  placeholder="user@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 bg-black border border-amber-500 text-amber-500 font-mono placeholder-amber-700 focus:outline-none focus:border-amber-400"
                  onKeyDown={(e) => e.key === 'Enter' && email && handleSendOtp()}
                />
                <button
                  onClick={handleSendOtp}
                  disabled={!email || isLoading}
                  className="w-full px-6 py-2 bg-black border border-amber-500 text-amber-500 font-mono hover:bg-amber-500 hover:text-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? '> sending...' : '> send access code'}
                </button>
              </>
            ) : (
              <>
                <div className="text-amber-500 font-mono text-sm mb-2">
                  $ check your email for the access code
                </div>
                <input
                  type="text"
                  placeholder="enter access code"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value);
                    setIsOtpInvalid(false); // Reset invalid state when user types
                  }}
                  className="w-full px-4 py-2 bg-black border border-amber-500 text-amber-500 font-mono placeholder-amber-700 focus:outline-none focus:border-amber-400"
                  onKeyDown={(e) => e.key === 'Enter' && otpCode && handleVerifyOtp()}
                />
                <button
                  onClick={handleVerifyOtp}
                  disabled={!otpCode || isLoading}
                  className={`w-full px-6 py-2 font-mono transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    isOtpInvalid
                      ? 'bg-red-900 border border-red-500 text-red-400 hover:bg-red-800 hover:text-red-300'
                      : 'bg-black border border-amber-500 text-amber-500 hover:bg-amber-500 hover:text-black'
                  }`}
                >
                  {isLoading ? '> verifying...' : isOtpInvalid ? '> invalid code - try again' : '> verify & access'}
                </button>
                <button
                  onClick={() => setShowOtpInput(false)}
                  className="text-amber-700 font-mono text-sm hover:text-amber-500"
                >
                  ← back
                </button>
              </>
            )}
            
            {error && !isOtpInvalid && (
              <div className="text-red-400 font-mono text-sm mt-2">
                ! {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}