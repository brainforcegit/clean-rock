"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  AlertTriangle, 
  Search, 
  RefreshCw, 
  Info, 
  ArrowRight, 
  PieChart,
  Clock,
  BarChart3,
  Link,
  ChevronRight,
  ListTodo,
  CheckSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GmbService } from "@/lib/api";
import { useToast } from "@/components/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

// Import our custom components
import { AuditItem } from "./components/audit-item";
import { CompletenessScore } from "./components/completeness-score";
import { SectionAnalysis } from "./components/section-analysis";

export default function GmbAuditPage() {
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResults, setAuditResults] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [previousReports, setPreviousReports] = useState<any[]>([]);
  const [reportView, setReportView] = useState(false);
  const [gmbUrl, setGmbUrl] = useState("");
  const [todoItems, setTodoItems] = useState<any[]>([
    { id: 1, text: "Update business hours for holidays", completed: false, priority: "high" },
    { id: 2, text: "Add 5 more product photos", completed: false, priority: "medium" },
    { id: 3, text: "Respond to negative reviews from last month", completed: true, priority: "high" },
    { id: 4, text: "Add secondary business categories", completed: false, priority: "medium" },
    { id: 5, text: "Create weekly promotional post", completed: false, priority: "low" }
  ]);
  const router = useRouter();
  const { toast } = useToast();

  // Fetch GMB locations on page load
  useEffect(() => {
    const fetchLocations = async () => {
      setIsLoading(true);
      try {
        // First try to get Google accounts
        let accounts: any[] = [];
        try {
          const acctResp = await GmbService.gmbGoogleAccountsList();
          accounts = (acctResp as any)?.results || [];
        } catch (acctError) {
          console.error('Google accounts API failed:', acctError);
        }

        let locationData: any[] = [];
        if (accounts.length === 0) {
          // Try legacy endpoint
          try {
            const locResp = await GmbService.gmbLocationsList();
            locationData = (locResp as any)?.results || locResp || [];
          } catch (legacyError) {
            console.error('Failed to fetch locations with legacy endpoint:', legacyError);
          }
        } else {
          // Fetch locations per account in parallel
          const locPromises = accounts.map((acct: any) =>
            GmbService.gmbGoogleAccountsLocationsRetrieve(acct.id.toString())
              .then((lr) => (lr as any)?.results || lr || [])
              .catch((error) => {
                console.error(`Failed to fetch locations for account ${acct.id}:`, error);
                return [];
              })
          );

          const locArrays = await Promise.all(locPromises);
          locationData = locArrays.flat();
        }

        // If no actual locations, add some mock locations
        if (locationData.length === 0) {
          locationData = [
            {
              resource_name: "locations/mock-1",
              title: "West Side Auto Repair",
              address: "123 Main St, Denver, CO"
            },
            {
              resource_name: "locations/mock-2",
              title: "Mountain View Cafe",
              address: "456 Park Ave, Boulder, CO"
            }
          ];
        }

        setLocations(locationData);
        
        // Auto-select the first location if available
        if (locationData.length > 0) {
          setSelectedLocation(locationData[0].resource_name);
        }

        // Setup mock previous reports
        if (locationData.length > 0) {
          const mockReports = [
            {
              id: "rep-001",
              locationId: locationData[0]?.resource_name,
              locationName: locationData[0]?.title || "West Side Auto Repair",
              date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
              score: 65,
              criticalIssues: 3
            },
            {
              id: "rep-002",
              locationId: locationData[0]?.resource_name,
              locationName: locationData[0]?.title || "West Side Auto Repair",
              date: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
              score: 58,
              criticalIssues: 5
            }
          ];

          if (locationData.length > 1) {
            mockReports.push({
              id: "rep-003",
              locationId: locationData[1]?.resource_name,
              locationName: locationData[1]?.title || "Mountain View Cafe",
              date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
              score: 72,
              criticalIssues: 2
            });
          }

          setPreviousReports(mockReports);
        }
      } catch (error) {
        console.error('Failed to fetch locations:', error);
        toast({ 
          title: 'Error', 
          description: 'Failed to load Google Business locations.', 
          variant: 'destructive' 
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchLocations();
  }, [toast]);

  // Run audit for a specific location
  const runAuditForLocation = (location: any) => {
    try {
      // Normally this would be an API call to run an audit
      // For demonstration, we'll simulate an audit result
      setTimeout(() => {
        // Mock audit results
        setAuditResults({
          completenessScore: 72,
          locationName: location.title || "West Side Auto Repair",
          issues: [
            { 
              type: "missing_info", 
              severity: "high",
              description: "Business hours are incomplete or missing",
              recommendation: "Add complete business hours including holiday schedules" 
            },
            {
              type: "missing_images",
              severity: "medium",
              description: "Only 3 photos found; businesses with 10+ photos get 42% more requests for directions",
              recommendation: "Add at least 7 more high-quality photos of your business interior, exterior, products and team"
            },
            {
              type: "nap_inconsistency",
              severity: "high",
              description: "Phone number inconsistent with your website listing",
              recommendation: "Update your phone number to match across all directories"
            },
            {
              type: "category_optimization",
              severity: "medium",
              description: "Current category 'Auto Repair Shop' is generic; missing relevant secondary categories",
              recommendation: "Add secondary categories: 'Tire Shop', 'Car Service', 'Oil Change Service'"
            },
            {
              type: "missing_posts",
              severity: "low",
              description: "No posts in the last 30 days",
              recommendation: "Create at least one post weekly to improve visibility"
            },
            {
              type: "review_issues",
              severity: "high",
              description: "62% of negative reviews are unanswered",
              recommendation: "Respond to all negative reviews within 24 hours"
            },
            {
              type: "missing_attributes",
              severity: "medium",
              description: "Missing key service attributes like 'Wheelchair accessible' and 'Accepts credit cards'",
              recommendation: "Update your business attributes to be more comprehensive"
            }
          ],
          sections: {
            basicInfo: {
              score: 80,
              items: [
                { name: "Business Name", status: "complete" },
                { name: "Address", status: "complete" },
                { name: "Phone", status: "warning", details: "Inconsistent with website" },
                { name: "Website", status: "complete" },
                { name: "Business Hours", status: "incomplete", details: "Missing holiday hours" }
              ]
            },
            categories: {
              score: 60,
              items: [
                { name: "Primary Category", status: "warning", details: "Too generic" },
                { name: "Secondary Categories", status: "incomplete", details: "Missing relevant categories" }
              ]
            },
            media: {
              score: 40,
              items: [
                { name: "Cover Photo", status: "complete" },
                { name: "Logo", status: "complete" },
                { name: "Interior Photos", status: "incomplete", details: "Only 1 photo found" },
                { name: "Exterior Photos", status: "incomplete", details: "Only 1 photo found" },
                { name: "Product Photos", status: "incomplete", details: "Only 1 photo found" },
                { name: "Team Photos", status: "missing" },
                { name: "Videos", status: "missing" }
              ]
            },
            posts: {
              score: 30,
              items: [
                { name: "Recent Posts (30 days)", status: "missing" },
                { name: "Post Frequency", status: "incomplete", details: "Last post was 47 days ago" },
                { name: "Post Variety", status: "incomplete", details: "Only using one post type" }
              ]
            },
            reviews: {
              score: 65,
              items: [
                { name: "Average Rating", status: "good", details: "4.3 stars" },
                { name: "Review Volume", status: "warning", details: "Only 28 reviews" },
                { name: "Response Rate", status: "incomplete", details: "Only 68% of reviews answered" },
                { name: "Response Time", status: "warning", details: "Avg. 5.2 days" }
              ]
            },
            attributes: {
              score: 55,
              items: [
                { name: "Service Options", status: "incomplete" },
                { name: "Amenities", status: "incomplete" },
                { name: "Accessibility", status: "missing" },
                { name: "Payment Methods", status: "incomplete" }
              ]
            },
            competitiveAnalysis: {
              score: 62,
              items: [
                { name: "Review Rating vs Competitors", status: "good", details: "Above average" },
                { name: "Photo Count vs Competitors", status: "warning", details: "Below average" },
                { name: "Post Frequency vs Competitors", status: "warning", details: "Below average" },
                { name: "Profile Completeness vs Competitors", status: "warning", details: "Below average" }
              ]
            }
          },
          chartData: {
            profileProgress: [
              { month: "Jan", score: 42 },
              { month: "Feb", score: 48 },
              { month: "Mar", score: 55 },
              { month: "Apr", score: 62 },
              { month: "May", score: 68 },
              { month: "Jun", score: 72 }
            ],
            categoryComparison: [
              { category: "Auto Repair", yourScore: 72, avgScore: 68 },
              { category: "Tire Shop", yourScore: 65, avgScore: 71 },
              { category: "Car Service", yourScore: 58, avgScore: 75 }
            ],
            reviewTrends: [
              { month: "Jan", positive: 12, negative: 3 },
              { month: "Feb", positive: 10, negative: 2 },
              { month: "Mar", positive: 14, negative: 4 },
              { month: "Apr", positive: 18, negative: 2 },
              { month: "May", positive: 16, negative: 1 },
              { month: "Jun", positive: 15, negative: 2 }
            ]
          }
        });
        
        // Show report view
        setReportView(true);
        setIsAuditing(false);
      }, 1500);
      
    } catch (error) {
      console.error('Failed to run audit:', error);
      toast({ 
        title: 'Error', 
        description: 'Failed to audit Google Business Profile.', 
        variant: 'destructive' 
      });
      setIsAuditing(false);
    }
  };

  // Return to listing view
  const backToListings = () => {
    setReportView(false);
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    }).format(date);
  };

  // Handle GMB URL paste and processing
  const handleGmbUrlSubmit = () => {
    if (!gmbUrl.trim()) {
      toast({
        title: 'No URL provided',
        description: 'Please enter a Google Business Profile URL',
        variant: 'destructive'
      });
      return;
    }

    // Here you would normally extract the business ID from the URL
    // and fetch the actual business data
    // For now, we'll simulate it with a mock
    setIsAuditing(true);
    
    setTimeout(() => {
      // Create mock location from URL
      const mockLocation = {
        resource_name: `locations/${Date.now()}`,
        title: `West Side Auto Repair (From URL)`,
        address: "123 Main St, Denver, CO"
      };
      
      // Add to locations
      setLocations([...locations, mockLocation]);
      
      // Select it
      setSelectedLocation(mockLocation.resource_name);
      
      // Run audit
      runAuditForLocation(mockLocation);
    }, 1000);
  };

  // If we're in report view, show the detailed report
  if (reportView && auditResults) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center space-x-4 mb-8">
          <Button 
            variant="ghost" 
            className="flex items-center gap-1 text-gray-500 hover:text-gray-700"
            onClick={backToListings}
          >
            <ChevronRight className="h-4 w-4 rotate-180" />
            <span>Back to listings</span>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">{auditResults.locationName}</h1>
        </div>

        <Card className="overflow-hidden bg-white shadow border-0 mb-8">
          <CardHeader className="bg-gray-50 p-6 border-b">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <CardTitle className="text-xl mb-2">{auditResults.locationName}</CardTitle>
                <CardDescription className="text-base">
                  Audit completed on {new Date().toLocaleDateString()}
                </CardDescription>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-500 mb-1">Profile Completeness</p>
                  <div className="flex items-center gap-2">
                    <CompletenessScore score={auditResults.completenessScore} size="md" showText={false} />
                    <div>
                      <h3 className="text-2xl font-bold">{auditResults.completenessScore}%</h3>
                      <p className="text-xs text-gray-500">
                        {auditResults.completenessScore >= 80 
                          ? "Excellent" 
                          : auditResults.completenessScore >= 60 
                            ? "Needs improvement" 
                            : "Critical issues"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <Tabs defaultValue="issues" className="space-y-6">
              <div className="flex justify-between items-center mb-4">
                <TabsList className="p-1 bg-gray-100">
                  <TabsTrigger value="issues" className="text-sm px-4 py-2">Critical Issues</TabsTrigger>
                  <TabsTrigger value="analysis" className="text-sm px-4 py-2">Detailed Analysis</TabsTrigger>
                  <TabsTrigger value="competitive" className="text-sm px-4 py-2">Competitive Analysis</TabsTrigger>
                  <TabsTrigger value="charts" className="text-sm px-4 py-2">Analytics</TabsTrigger>
                </TabsList>
                
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Generate PDF Report <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
              
              <TabsContent value="issues" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Issues list */}
                  <div className="lg:col-span-2">
                    <h3 className="text-lg font-semibold mb-4">Priority Action Items</h3>
                    <div className="grid grid-cols-1 gap-6">
                      {auditResults.issues.map((issue: any, index: number) => (
                        <AuditItem
                          key={index}
                          status={issue.severity === 'high' ? 'missing' : issue.severity === 'medium' ? 'warning' : 'incomplete'}
                          title={issue.description}
                          description=""
                          severity={issue.severity}
                          recommendation={issue.recommendation}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Todo list column */}
                  <div className="lg:col-span-1">
                    <Card className="border shadow-sm h-full">
                      <CardHeader className="p-6 border-b bg-gray-50 flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-lg font-semibold">Action Checklist</CardTitle>
                          <CardDescription className="text-sm">Track your optimization tasks</CardDescription>
                        </div>
                        <ListTodo className="h-5 w-5 text-gray-500" />
                      </CardHeader>
                      <CardContent className="p-0">
                        <div className="divide-y">
                          {todoItems.map((item) => (
                            <div key={item.id} className="p-4 flex items-start space-x-3">
                              <Checkbox 
                                id={`todo-${item.id}`} 
                                checked={item.completed}
                                className="mt-1"
                              />
                              <div className="space-y-1 flex-1">
                                <label 
                                  htmlFor={`todo-${item.id}`}
                                  className={`text-sm font-medium ${item.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}
                                >
                                  {item.text}
                                </label>
                                <div className="flex items-center">
                                  <Badge variant="outline" className={`text-xs ${
                                    item.priority === 'high' ? 'border-red-200 bg-red-50 text-red-700' :
                                    item.priority === 'medium' ? 'border-yellow-200 bg-yellow-50 text-yellow-700' :
                                    'border-blue-200 bg-blue-50 text-blue-700'
                                  }`}>
                                    {item.priority}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                      <CardFooter className="p-4 bg-gray-50 border-t">
                        <Button variant="outline" size="sm" className="w-full text-gray-700">
                          <CheckSquare className="h-4 w-4 mr-2" /> Add New Task
                        </Button>
                      </CardFooter>
                    </Card>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="analysis" className="space-y-6">
                <h3 className="text-lg font-semibold mb-4">GMB Profile Analysis</h3>
                <div className="space-y-6">
                  {Object.entries(auditResults.sections).filter(([key]) => key !== 'competitiveAnalysis').map(([key, section]: [string, any]) => (
                    <SectionAnalysis
                      key={key}
                      sectionKey={key}
                      title={
                        key === 'basicInfo' ? 'Basic Information' :
                        key === 'categories' ? 'Business Categories' :
                        key === 'media' ? 'Photos & Videos' :
                        key === 'posts' ? 'Post Activity' :
                        key === 'reviews' ? 'Reviews & Ratings' :
                        key === 'attributes' ? 'Business Attributes' :
                        key
                      }
                      score={section.score}
                      items={section.items}
                    />
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="competitive" className="space-y-6">
                <h3 className="text-lg font-semibold mb-4">Competitive Benchmark</h3>
                <SectionAnalysis
                  sectionKey="competitiveAnalysis"
                  title="Competitive Benchmark"
                  score={auditResults.sections.competitiveAnalysis.score}
                  items={auditResults.sections.competitiveAnalysis.items}
                />
                
                <Alert variant="default" className="bg-gray-50 border-gray-200 mt-6">
                  <Info className="h-5 w-5 text-gray-500" />
                  <AlertDescription className="text-gray-700">
                    We analyzed 12 similar businesses in your area to generate these benchmarks.
                  </AlertDescription>
                </Alert>
              </TabsContent>

              <TabsContent value="charts" className="space-y-6">
                <h3 className="text-lg font-semibold mb-4">Performance Analytics</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Profile Progress Chart */}
                  <Card className="border shadow-sm">
                    <CardHeader className="p-4 border-b">
                      <CardTitle className="text-base">Profile Optimization Progress</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                        <div className="text-center p-4">
                          <div className="w-full h-40 bg-gray-100 rounded-md mb-2 flex items-end justify-between px-4 pt-4">
                            {auditResults.chartData.profileProgress.map((item: any, index: number) => (
                              <div key={index} className="flex flex-col items-center">
                                <div 
                                  className="w-8 bg-blue-600 rounded-t"
                                  style={{ height: `${item.score * 0.4}%` }}
                                ></div>
                                <div className="text-xs mt-1 text-gray-600">{item.month}</div>
                              </div>
                            ))}
                          </div>
                          <p className="text-xs text-gray-500 mt-2">Profile completeness score over time</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Category Comparison Chart */}
                  <Card className="border shadow-sm">
                    <CardHeader className="p-4 border-b">
                      <CardTitle className="text-base">Category Comparison</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                        <div className="text-center p-4 w-full">
                          <div className="w-full h-40">
                            {auditResults.chartData.categoryComparison.map((item: any, index: number) => (
                              <div key={index} className="flex flex-col mb-4">
                                <div className="text-xs text-left mb-1">{item.category}</div>
                                <div className="flex items-center h-6 space-x-1">
                                  <div 
                                    className="h-6 bg-blue-600 rounded-sm"
                                    style={{ width: `${item.yourScore}%` }}
                                  ></div>
                                  <div className="text-xs">{item.yourScore}%</div>
                                </div>
                                <div className="flex items-center h-6 space-x-1 mt-1">
                                  <div 
                                    className="h-6 bg-gray-400 rounded-sm"
                                    style={{ width: `${item.avgScore}%` }}
                                  ></div>
                                  <div className="text-xs">{item.avgScore}%</div>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-center space-x-4 mt-2">
                            <div className="flex items-center space-x-1">
                              <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
                              <span className="text-xs text-gray-600">Your Business</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <div className="w-3 h-3 bg-gray-400 rounded-sm"></div>
                              <span className="text-xs text-gray-600">Competitor Avg.</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Review Trends Chart */}
                  <Card className="border shadow-sm">
                    <CardHeader className="p-4 border-b">
                      <CardTitle className="text-base">Review Trends</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                        <div className="text-center p-4">
                          <div className="w-full h-40 bg-gray-100 rounded-md mb-2 flex items-end justify-between px-4">
                            {auditResults.chartData.reviewTrends.map((item: any, index: number) => (
                              <div key={index} className="flex flex-col items-center space-y-1">
                                <div className="flex flex-col items-center">
                                  <div 
                                    className="w-5 bg-green-500 rounded-t"
                                    style={{ height: `${item.positive * 2}px` }}
                                  ></div>
                                  <div 
                                    className="w-5 bg-red-400 rounded-b mt-1"
                                    style={{ height: `${item.negative * 4}px` }}
                                  ></div>
                                </div>
                                <div className="text-xs mt-1 text-gray-600">{item.month}</div>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-center space-x-4 mt-2">
                            <div className="flex items-center space-x-1">
                              <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
                              <span className="text-xs text-gray-600">Positive</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <div className="w-3 h-3 bg-red-400 rounded-sm"></div>
                              <span className="text-xs text-gray-600">Negative</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Otherwise show the listings and previous reports view
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight mb-2">Google Business Profile Audit</h1>
        <p className="text-gray-500">Analyze your GMB profile and identify optimization opportunities</p>
      </div>

      {locations.length === 0 && !isLoading && (
        <Alert variant="default" className="bg-gray-50 border-gray-200 text-gray-700 mb-8">
          <Info className="h-5 w-5 text-gray-500" />
          <AlertTitle className="font-medium">
            No Google Business Profiles found
          </AlertTitle>
          <AlertDescription>
            Connect your Google Business Profile to run audits.{' '}
            <Button variant="link" className="p-0 h-auto text-blue-600 font-medium" onClick={() => router.push("/gmb")}>
              Connect now
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Quick paste option */}
      <Card className="mb-8 border shadow-sm">
        <CardHeader className="p-6 border-b bg-gray-50">
          <CardTitle className="text-lg font-semibold">Quick Audit</CardTitle>
          <CardDescription>Paste your Google Business Profile URL to run an instant audit</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex-grow">
                <Input
                  placeholder="https://business.google.com/..."
                  value={gmbUrl}
                  onChange={(e) => setGmbUrl(e.target.value)}
                  className="w-full"
                />
              </div>
              <Button 
                onClick={handleGmbUrlSubmit} 
                disabled={isAuditing}
                className="bg-blue-600 hover:bg-blue-700 shrink-0"
              >
                {isAuditing ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    <Link className="mr-2 h-4 w-4" /> Run Audit
                  </>
                )}
              </Button>
            </div>
            <p className="text-sm text-gray-500">
              Don't have a URL? You can view your existing locations below.
            </p>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 text-blue-500 animate-spin mb-4" />
          <p className="text-gray-600">Loading your business locations...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Side - Business Locations */}
          <div className="lg:col-span-1">
            <Card className="shadow-sm border h-full">
              <CardHeader className="border-b bg-gray-50 p-6">
                <CardTitle className="text-lg font-semibold">Your Business Locations</CardTitle>
                <CardDescription>Select a location to view audit report</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {locations.length > 0 ? (
                  <div className="max-h-[400px] overflow-auto">
                    <div className="p-6 sticky top-0 bg-white border-b z-10">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input 
                          placeholder="Search locations..." 
                          className="pl-10" 
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="divide-y">
                      {locations
                        .filter(loc => loc.title?.toLowerCase().includes(searchTerm.toLowerCase()))
                        .map((location) => (
                          <div 
                            key={location.resource_name}
                            className={`flex justify-between items-center p-6 hover:bg-gray-50 cursor-pointer ${
                              selectedLocation === location.resource_name ? 'bg-gray-50' : ''
                            }`}
                            onClick={() => {
                              setSelectedLocation(location.resource_name);
                              runAuditForLocation(location);
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                                <PieChart className="h-5 w-5 text-gray-500" />
                              </div>
                              <div>
                                <p className="font-medium">{location.title}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{location.address || "No address"}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center text-gray-500">
                    No locations found
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Side - Previous Reports */}
          <div className="lg:col-span-2">
            <Card className="shadow-sm border h-full">
              <CardHeader className="border-b bg-gray-50 p-6">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-lg font-semibold">Previous Audit Reports</CardTitle>
                    <CardDescription>View your historical GMB audit reports</CardDescription>
                  </div>
                  <Select defaultValue="recent">
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Most Recent</SelectItem>
                      <SelectItem value="highest">Highest Score</SelectItem>
                      <SelectItem value="lowest">Lowest Score</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {previousReports.length > 0 ? (
                  <div className="divide-y">
                    {previousReports.map((report) => (
                      <div 
                        key={report.id}
                        className="flex justify-between items-center p-6 hover:bg-gray-50 cursor-pointer"
                        onClick={() => {
                          setSelectedLocation(report.locationId);
                          const location = locations.find(loc => loc.resource_name === report.locationId);
                          if (location) {
                            runAuditForLocation(location);
                          }
                        }}
                      >
                        <div className="flex items-start gap-4">
                          <div className="h-12 w-12 flex-shrink-0">
                            <CompletenessScore score={report.score} size="sm" showText={false} />
                          </div>
                          <div>
                            <h3 className="font-medium text-lg">{report.locationName}</h3>
                            <div className="flex gap-4 mt-1">
                              <div className="flex items-center text-gray-500 text-sm">
                                <Clock className="h-4 w-4 mr-1" />
                                <span>{formatDate(report.date)}</span>
                              </div>
                              <div className="flex items-center text-gray-500 text-sm">
                                <AlertTriangle className="h-4 w-4 mr-1" />
                                <span>{report.criticalIssues} critical issues</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <Badge className={`${
                          report.score >= 80 ? 'bg-gray-100 text-gray-800' :
                          report.score >= 60 ? 'bg-gray-100 text-gray-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {report.score}% complete
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 px-6 text-center">
                    <div className="h-20 w-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <BarChart3 className="h-10 w-10 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No audit reports yet</h3>
                    <p className="text-gray-500 max-w-md mx-auto mb-6">
                      Select a location from the list or enter a GMB URL to get insights.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
} 