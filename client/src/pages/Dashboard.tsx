import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { TopNavigation } from "@/components/TopNavigation";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ObjectUploader } from "@/components/ObjectUploader";
import { ChatWidget } from "@/components/ChatWidget";
import { Separator } from "@/components/ui/separator";
import { 
  MessageSquare, 
  CheckCircle, 
  Clock, 
  Star, 
  Upload, 
  Download, 
  Settings,
  TrendingUp,
  AlertCircle,
  FileText,
  Bot,
  Users,
  BarChart3,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function Dashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [selectedTenant, setSelectedTenant] = useState<string>("");

  const { data: conversations } = useQuery({
    queryKey: ["/api/tenants", selectedTenant || user?.tenants?.[0]?.id, "conversations"],
    enabled: isAuthenticated && !!selectedTenant,
  });

  const { data: documents } = useQuery({
    queryKey: ["/api/tenants", selectedTenant || user?.tenants?.[0]?.id, "documents"],
    enabled: isAuthenticated && !!selectedTenant,
  });

  const { data: analytics } = useQuery({
    queryKey: ["/api/tenants", selectedTenant || user?.tenants?.[0]?.id, "analytics"],
    enabled: isAuthenticated && !!selectedTenant,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNavigation />
        <Sidebar />
        <main className="ml-64 mt-16 p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-muted rounded-lg"></div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const currentTenant = user?.tenants?.[0]; // Use first tenant for now

  const handleFileUpload = async () => {
    try {
      const response = await fetch("/api/objects/upload", {
        method: "POST",
        credentials: "include",
      });
      
      if (!response.ok) throw new Error("Failed to get upload URL");
      
      const data = await response.json();
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      toast({
        title: "Upload Error",
        description: "Failed to prepare file upload",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleUploadComplete = async (result: any) => {
    try {
      if (result.successful?.length > 0) {
        const file = result.successful[0];
        const documentResponse = await fetch(`/api/tenants/${currentTenant?.id}/documents`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: file.name,
            filename: file.name,
            fileSize: file.size,
            mimeType: file.type,
            documentURL: file.uploadURL,
          }),
        });

        if (!documentResponse.ok) throw new Error("Failed to create document");

        toast({
          title: "Document Uploaded",
          description: "Your document is being processed for the knowledge base",
        });
      }
    } catch (error) {
      toast({
        title: "Upload Error",
        description: "Failed to process uploaded document",
        variant: "destructive",
      });
    }
  };

  // Mock metrics - in production these would come from the analytics API
  const metrics = {
    totalConversations: conversations?.length || 0,
    resolutionRate: 94.2,
    avgResponseTime: 2.3,
    satisfaction: 4.8,
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <Sidebar currentPath="/" />
      
      <main className="ml-64 mt-16 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-foreground">Overview</span>
          </div>
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="page-title">
                Dashboard Overview
              </h1>
              <p className="text-muted-foreground">
                Monitor your chatbot performance and customer engagement in real-time
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" data-testid="button-export">
                <Download className="mr-2 w-4 h-4" />
                Export Data
              </Button>
              <Button data-testid="button-customize">
                <Settings className="mr-2 w-4 h-4" />
                Customize Widget
              </Button>
            </div>
          </div>
          
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-secondary" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-conversations">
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
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-response-time">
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
                  <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center">
                    <Star className="w-6 h-6 text-yellow-500" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-foreground" data-testid="metric-satisfaction">
                      {metrics.satisfaction}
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
          
          {/* Charts and Analytics Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Conversation Volume</CardTitle>
                  <Button variant="outline" size="sm">
                    Last 7 days
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-end justify-between space-x-2">
                  {/* Simplified chart representation */}
                  <div className="flex-1 bg-secondary/20 rounded-t h-[60%]"></div>
                  <div className="flex-1 bg-secondary/20 rounded-t h-[80%]"></div>
                  <div className="flex-1 bg-secondary/20 rounded-t h-[45%]"></div>
                  <div className="flex-1 bg-secondary/20 rounded-t h-[90%]"></div>
                  <div className="flex-1 bg-secondary/20 rounded-t h-[70%]"></div>
                  <div className="flex-1 bg-secondary/20 rounded-t h-[95%]"></div>
                  <div className="flex-1 bg-secondary rounded-t h-[100%]"></div>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-2">
                  <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Top Categories</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-secondary rounded-full"></div>
                    <span className="text-sm font-medium">Product Support</span>
                  </div>
                  <span className="text-sm text-muted-foreground">34%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-accent rounded-full"></div>
                    <span className="text-sm font-medium">Order Status</span>
                  </div>
                  <span className="text-sm text-muted-foreground">28%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                    <span className="text-sm font-medium">Returns</span>
                  </div>
                  <span className="text-sm text-muted-foreground">18%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-destructive rounded-full"></div>
                    <span className="text-sm font-medium">General Inquiry</span>
                  </div>
                  <span className="text-sm text-muted-foreground">20%</span>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Recent Activity and Knowledge Base Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Conversations</CardTitle>
                  <Button variant="ghost" size="sm">View All</Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {conversations?.slice(0, 3).map((conversation: any) => (
                  <div key={conversation.id} className="flex items-start space-x-4 p-3 hover:bg-muted/50 rounded-md transition-colors">
                    <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                      <Users className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{conversation.customerName || "Anonymous"}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(conversation.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        Session: {conversation.sessionId}
                      </p>
                      <div className="flex items-center space-x-2 mt-2">
                        <Badge variant={conversation.isResolved ? "default" : "secondary"}>
                          {conversation.isResolved ? "Resolved" : "In Progress"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {conversation.resolvedBy === "ai" ? "Auto-resolved by AI" : "Manual resolution"}
                        </span>
                      </div>
                    </div>
                  </div>
                )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No conversations yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Knowledge Base Status</CardTitle>
                  <ObjectUploader
                    maxNumberOfFiles={5}
                    maxFileSize={10485760}
                    onGetUploadParameters={handleFileUpload}
                    onComplete={handleUploadComplete}
                    buttonClassName="text-sm"
                  >
                    <Upload className="w-4 h-4 mr-1" />
                    Add Document
                  </ObjectUploader>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {documents?.slice(0, 3).map((document: any) => (
                  <div key={document.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-accent" />
                      <div>
                        <div className="font-medium text-sm">{document.name}</div>
                        <div className="text-xs text-muted-foreground">
                          Updated {new Date(document.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={document.status === 'ready' ? 'default' : 'secondary'}>
                        {document.status === 'ready' ? 'Active' : 'Processing'}
                      </Badge>
                    </div>
                  </div>
                )) || (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No documents uploaded yet</p>
                  </div>
                )}
                
                <div className="mt-6 p-4 bg-accent/5 border border-accent/20 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Info className="w-4 h-4 text-accent" />
                    <span className="font-medium text-sm">AI Training Status</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Your chatbot is continuously learning from uploaded documents and conversations
                  </p>
                  <Progress value={78} className="mb-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>78% trained</span>
                    <span>~2 hours remaining</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Widget Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Widget Configuration</CardTitle>
                  <Button variant="outline" size="sm">
                    <Settings className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Widget Theme</label>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="border-2 border-secondary bg-secondary/5 p-3 rounded-lg cursor-pointer">
                      <div className="w-4 h-4 bg-secondary rounded-full mb-2"></div>
                      <div className="text-xs font-medium">Primary</div>
                    </div>
                    <div className="border border-border p-3 rounded-lg cursor-pointer hover:border-accent transition-colors">
                      <div className="w-4 h-4 bg-accent rounded-full mb-2"></div>
                      <div className="text-xs font-medium">Accent</div>
                    </div>
                    <div className="border border-border p-3 rounded-lg cursor-pointer hover:border-primary transition-colors">
                      <div className="w-4 h-4 bg-primary rounded-full mb-2"></div>
                      <div className="text-xs font-medium">Dark</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Live Widget Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative bg-muted/30 rounded-lg p-4 h-80">
                  <div className="w-full h-full bg-gradient-to-br from-secondary/10 to-accent/10 rounded-md relative overflow-hidden">
                    <div className="absolute inset-0 bg-white/50"></div>
                    <div className="absolute top-4 left-4 right-4">
                      <div className="h-4 bg-muted rounded mb-2"></div>
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                    </div>
                    
                    <div className="absolute bottom-6 right-6">
                      <ChatWidget
                        chatbotId="preview"
                        primaryColor="#3B82F6"
                        botName="Fashion Assistant"
                        welcomeMessage="Hi there! How can I help you today?"
                        isEmbedded={true}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
