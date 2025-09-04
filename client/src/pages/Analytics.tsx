import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { TopNavigation } from "@/components/TopNavigation";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  Download,
  Filter,
  MessageSquare,
  Clock,
  Star,
  CheckCircle,
  Users,
  Target,
  Activity
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Analytics() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [timeRange, setTimeRange] = useState("7d");
  const [selectedTenant, setSelectedTenant] = useState("");

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const currentTenant = user?.tenants?.[0];
  const tenantId = selectedTenant || currentTenant?.id;

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ["/api/tenants", tenantId, "analytics"],
    enabled: isAuthenticated && !!tenantId,
  });

  const { data: conversations } = useQuery({
    queryKey: ["/api/tenants", tenantId, "conversations"],
    enabled: isAuthenticated && !!tenantId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNavigation />
        <Sidebar />
        <main className="ml-64 mt-16 p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-muted rounded-lg"></div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Calculate metrics from data
  const calculateMetrics = () => {
    const totalConversations = conversations?.length || 0;
    const resolvedConversations = conversations?.filter((c: any) => c.isResolved).length || 0;
    const resolutionRate = totalConversations > 0 ? (resolvedConversations / totalConversations * 100) : 0;
    
    const avgSatisfaction = conversations?.reduce((sum: number, c: any) => sum + (c.satisfaction || 0), 0) / Math.max(totalConversations, 1) || 0;
    
    // Mock response time calculation
    const avgResponseTime = 2.3;

    return {
      totalConversations,
      resolutionRate: resolutionRate.toFixed(1),
      avgResponseTime,
      avgSatisfaction: avgSatisfaction.toFixed(1),
    };
  };

  const metrics = calculateMetrics();

  const performanceData = [
    { date: "Today", conversations: 156, resolutionRate: "96.2%", responseTime: "2.1s", satisfaction: "4.9", status: "Excellent", trend: "up" },
    { date: "Yesterday", conversations: 143, resolutionRate: "94.8%", responseTime: "2.3s", satisfaction: "4.7", status: "Good", trend: "up" },
    { date: "2 days ago", conversations: 128, resolutionRate: "91.4%", responseTime: "2.7s", satisfaction: "4.5", status: "Fair", trend: "down" },
    { date: "3 days ago", conversations: 134, resolutionRate: "93.2%", responseTime: "2.5s", satisfaction: "4.6", status: "Good", trend: "up" },
    { date: "4 days ago", conversations: 121, resolutionRate: "89.7%", responseTime: "3.1s", satisfaction: "4.3", status: "Fair", trend: "down" },
  ];

  const categoryData = [
    { name: "Product Support", percentage: 34, color: "bg-secondary" },
    { name: "Order Status", percentage: 28, color: "bg-accent" },
    { name: "Returns", percentage: 18, color: "bg-yellow-500" },
    { name: "General Inquiry", percentage: 20, color: "bg-destructive" },
  ];

  const handleExport = () => {
    toast({
      title: "Export Started",
      description: "Your analytics data is being prepared for download",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <Sidebar currentPath="/analytics" />
      
      <main className="ml-64 mt-16 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-foreground">Analytics</span>
          </div>
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="page-title">
                Analytics Dashboard
              </h1>
              <p className="text-muted-foreground">
                Deep insights into your chatbot performance and customer engagement
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-40" data-testid="select-time-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={handleExport} data-testid="button-export">
                <Download className="mr-2 w-4 h-4" />
                Export
              </Button>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-secondary" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-total-conversations">
                      {metrics.totalConversations}
                    </div>
                    <div className="text-xs text-muted-foreground">Total Conversations</div>
                  </div>
                </div>
                <div className="flex items-center text-sm">
                  <TrendingUp className="w-4 h-4 text-accent mr-1" />
                  <span className="text-accent font-medium">+12%</span>
                  <span className="text-muted-foreground ml-2">vs last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-accent" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-resolution-rate">
                      {metrics.resolutionRate}%
                    </div>
                    <div className="text-xs text-muted-foreground">Resolution Rate</div>
                  </div>
                </div>
                <div className="flex items-center text-sm">
                  <TrendingUp className="w-4 h-4 text-accent mr-1" />
                  <span className="text-accent font-medium">+2.1%</span>
                  <span className="text-muted-foreground ml-2">vs last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-avg-response">
                      {metrics.avgResponseTime}s
                    </div>
                    <div className="text-xs text-muted-foreground">Avg Response Time</div>
                  </div>
                </div>
                <div className="flex items-center text-sm">
                  <TrendingUp className="w-4 h-4 text-accent mr-1" />
                  <span className="text-accent font-medium">-0.5s</span>
                  <span className="text-muted-foreground ml-2">vs last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <Star className="w-6 h-6 text-yellow-500" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-satisfaction">
                      {metrics.avgSatisfaction}
                    </div>
                    <div className="text-xs text-muted-foreground">Customer Satisfaction</div>
                  </div>
                </div>
                <div className="flex items-center text-sm">
                  <TrendingUp className="w-4 h-4 text-accent mr-1" />
                  <span className="text-accent font-medium">+0.3</span>
                  <span className="text-muted-foreground ml-2">vs last month</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList>
              <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
              <TabsTrigger value="conversations" data-testid="tab-conversations">Conversations</TabsTrigger>
              <TabsTrigger value="performance" data-testid="tab-performance">Performance</TabsTrigger>
              <TabsTrigger value="categories" data-testid="tab-categories">Categories</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Conversation Volume Trends</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 flex items-end justify-between space-x-2">
                      <div className="flex-1 bg-secondary/20 rounded-t h-[60%]" data-testid="chart-bar-1"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[80%]" data-testid="chart-bar-2"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[45%]" data-testid="chart-bar-3"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[90%]" data-testid="chart-bar-4"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[70%]" data-testid="chart-bar-5"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[95%]" data-testid="chart-bar-6"></div>
                      <div className="flex-1 bg-secondary rounded-t h-[100%]" data-testid="chart-bar-7"></div>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground mt-2">
                      <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Conversation Categories</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {categoryData.map((category, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 ${category.color} rounded-full`}></div>
                          <span className="text-sm font-medium">{category.name}</span>
                        </div>
                        <span className="text-sm text-muted-foreground">{category.percentage}%</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="conversations">
              <Card>
                <CardHeader>
                  <CardTitle>Conversation Details</CardTitle>
                </CardHeader>
                <CardContent>
                  {conversations && conversations.length > 0 ? (
                    <div className="space-y-4">
                      {conversations.map((conversation: any) => (
                        <div key={conversation.id} className="border border-border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-3">
                              <Users className="w-4 h-4 text-muted-foreground" />
                              <span className="font-medium">{conversation.customerName || "Anonymous User"}</span>
                              {conversation.customerEmail && (
                                <span className="text-sm text-muted-foreground">({conversation.customerEmail})</span>
                              )}
                            </div>
                            <Badge variant={conversation.isResolved ? "default" : "secondary"}>
                              {conversation.status}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Created:</span>
                              <div className="font-medium">{new Date(conversation.createdAt).toLocaleDateString()}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Resolved By:</span>
                              <div className="font-medium">{conversation.resolvedBy || "Pending"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Satisfaction:</span>
                              <div className="font-medium">{conversation.satisfaction ? `${conversation.satisfaction}/5` : "N/A"}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Session:</span>
                              <div className="font-medium text-xs">{conversation.sessionId.slice(0, 8)}...</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No conversation data available</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="performance">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Daily Performance Metrics</CardTitle>
                    <div className="flex items-center space-x-3">
                      <Button variant="outline" size="sm" data-testid="button-filter">
                        <Filter className="mr-1 w-4 h-4" />
                        Filter
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleExport} data-testid="button-export-performance">
                        <Download className="mr-1 w-4 h-4" />
                        Export
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Conversations</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Resolution Rate</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Avg Response Time</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Satisfaction</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {performanceData.map((row, index) => (
                          <tr key={index} className="border-b border-border hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-4 text-sm" data-testid={`row-date-${index}`}>{row.date}</td>
                            <td className="py-3 px-4 text-sm font-medium" data-testid={`row-conversations-${index}`}>{row.conversations}</td>
                            <td className="py-3 px-4 text-sm">
                              <div className="flex items-center space-x-2">
                                <span className="text-accent font-medium">{row.resolutionRate}</span>
                                {row.trend === "up" ? 
                                  <TrendingUp className="w-4 h-4 text-accent" /> : 
                                  <TrendingDown className="w-4 h-4 text-destructive" />
                                }
                              </div>
                            </td>
                            <td className="py-3 px-4 text-sm" data-testid={`row-response-time-${index}`}>{row.responseTime}</td>
                            <td className="py-3 px-4 text-sm">
                              <div className="flex items-center space-x-1">
                                <span className="font-medium">{row.satisfaction}</span>
                                <div className="flex text-yellow-400">
                                  {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={`w-3 h-3 ${i < Math.floor(parseFloat(row.satisfaction)) ? 'fill-current' : ''}`} />
                                  ))}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant={row.status === "Excellent" ? "default" : row.status === "Good" ? "secondary" : "outline"}>
                                {row.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="categories">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Category Distribution</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {categoryData.map((category, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{category.name}</span>
                          <span className="text-sm text-muted-foreground">{category.percentage}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${category.color.replace('bg-', 'bg-').replace('destructive', 'red-500')}`}
                            style={{ width: `${category.percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Category Trends</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {categoryData.map((category, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border border-border rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className={`w-4 h-4 ${category.color} rounded-full`}></div>
                            <div>
                              <div className="font-medium text-sm">{category.name}</div>
                              <div className="text-xs text-muted-foreground">{category.percentage}% of total</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center text-sm">
                              <TrendingUp className="w-4 h-4 text-accent mr-1" />
                              <span className="text-accent font-medium">+5%</span>
                            </div>
                            <div className="text-xs text-muted-foreground">vs last week</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
