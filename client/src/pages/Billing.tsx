import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { TopNavigation } from "@/components/TopNavigation";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { 
  CreditCard,
  Calendar,
  TrendingUp,
  Download,
  AlertTriangle,
  CheckCircle,
  Clock,
  BarChart3,
  Users,
  FileText,
  Crown,
  ExternalLink
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Link } from "wouter";

export default function Billing() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [billingPeriod, setBillingPeriod] = useState("current");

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
  const tenantId = currentTenant?.id;

  const { data: conversations } = useQuery({
    queryKey: ["/api/tenants", tenantId, "conversations"],
    enabled: isAuthenticated && !!tenantId,
  });

  const { data: documents } = useQuery({
    queryKey: ["/api/tenants", tenantId, "documents"],
    enabled: isAuthenticated && !!tenantId,
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async () => {
      // In a real implementation, this would call a cancel subscription API
      throw new Error("Not implemented");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Cancellation Failed",
        description: "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNavigation />
        <Sidebar />
        <main className="ml-64 mt-16 p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-48 bg-muted rounded-lg"></div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const currentPlan = {
    name: currentTenant?.subscriptionTier === "free" ? "Starter" : "Professional",
    price: currentTenant?.subscriptionTier === "free" ? "$0" : "$99",
    period: "/month",
    features: currentTenant?.subscriptionTier === "free" ? [
      "Up to 1,000 conversations/month",
      "5 knowledge base documents",
      "Basic analytics",
      "Email support"
    ] : [
      "Up to 10,000 conversations/month",
      "Unlimited documents",
      "Advanced analytics",
      "Priority support",
      "Custom branding"
    ]
  };

  const usage = {
    conversations: conversations?.length || 0,
    documents: documents?.length || 0,
    conversationLimit: currentTenant?.maxConversations || 1000,
    documentLimit: currentTenant?.maxDocuments || 5,
  };

  const billingHistory = [
    { date: "2025-01-01", amount: "$99.00", status: "Paid", invoice: "INV-001" },
    { date: "2024-12-01", amount: "$99.00", status: "Paid", invoice: "INV-002" },
    { date: "2024-11-01", amount: "$99.00", status: "Paid", invoice: "INV-003" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <Sidebar currentPath="/billing" />
      
      <main className="ml-64 mt-16 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-foreground">Billing</span>
          </div>
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="page-title">
                Billing & Subscription
              </h1>
              <p className="text-muted-foreground">
                Manage your subscription, usage, and billing information
              </p>
            </div>
            <Link href="/subscribe">
              <Button className="bg-primary text-primary-foreground" data-testid="button-upgrade">
                <Crown className="mr-2 w-4 h-4" />
                Upgrade Plan
              </Button>
            </Link>
          </div>

          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList>
              <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
              <TabsTrigger value="usage" data-testid="tab-usage">Usage</TabsTrigger>
              <TabsTrigger value="history" data-testid="tab-history">History</TabsTrigger>
              <TabsTrigger value="payment" data-testid="tab-payment">Payment Methods</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <CreditCard className="w-5 h-5" />
                      <span>Current Plan</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-2xl font-bold text-foreground" data-testid="current-plan-name">
                          {currentPlan.name}
                        </h3>
                        <p className="text-muted-foreground">
                          {currentPlan.price}{currentPlan.period}
                        </p>
                      </div>
                      <Badge variant={currentTenant?.subscriptionTier === "free" ? "secondary" : "default"}>
                        {currentTenant?.subscriptionTier === "free" ? "Free" : "Active"}
                      </Badge>
                    </div>

                    <Separator />

                    <div className="space-y-3">
                      <h4 className="font-medium">Plan Features</h4>
                      <ul className="space-y-2">
                        {currentPlan.features.map((feature, index) => (
                          <li key={index} className="flex items-center space-x-2 text-sm">
                            <CheckCircle className="w-4 h-4 text-accent flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex space-x-2">
                      {currentTenant?.subscriptionTier === "free" ? (
                        <Link href="/subscribe" className="flex-1">
                          <Button className="w-full" data-testid="button-upgrade-plan">
                            Upgrade Now
                          </Button>
                        </Link>
                      ) : (
                        <>
                          <Button variant="outline" className="flex-1" data-testid="button-change-plan">
                            Change Plan
                          </Button>
                          <Button 
                            variant="destructive" 
                            onClick={() => cancelSubscriptionMutation.mutate()}
                            disabled={cancelSubscriptionMutation.isPending}
                            data-testid="button-cancel-subscription"
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Calendar className="w-5 h-5" />
                      <span>Next Billing Date</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-foreground mb-2" data-testid="next-billing-date">
                        February 1, 2025
                      </div>
                      <p className="text-muted-foreground">Next charge: {currentPlan.price}</p>
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Subscription</span>
                        <span className="font-medium">{currentPlan.price}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Tax</span>
                        <span className="font-medium">$0.00</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Total</span>
                        <span className="text-lg font-bold" data-testid="billing-total">{currentPlan.price}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-accent/10 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-accent" />
                        <span className="text-sm font-medium">Auto-renewal enabled</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Your subscription will automatically renew
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="usage">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <BarChart3 className="w-5 h-5" />
                        <span>Conversation Usage</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Current Usage</span>
                        <span className="font-medium" data-testid="usage-conversations">
                          {usage.conversations} / {usage.conversationLimit}
                        </span>
                      </div>
                      <Progress 
                        value={(usage.conversations / usage.conversationLimit) * 100} 
                        className="h-2"
                      />
                      <p className="text-xs text-muted-foreground">
                        {Math.round((usage.conversations / usage.conversationLimit) * 100)}% of monthly limit used
                      </p>
                      
                      {usage.conversations / usage.conversationLimit > 0.8 && (
                        <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <AlertTriangle className="w-4 h-4 text-yellow-600" />
                            <span className="text-sm font-medium">Usage Warning</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            You're approaching your monthly conversation limit
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <FileText className="w-5 h-5" />
                        <span>Document Storage</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Current Usage</span>
                        <span className="font-medium" data-testid="usage-documents">
                          {usage.documents} / {usage.documentLimit}
                        </span>
                      </div>
                      <Progress 
                        value={(usage.documents / usage.documentLimit) * 100} 
                        className="h-2"
                      />
                      <p className="text-xs text-muted-foreground">
                        {Math.round((usage.documents / usage.documentLimit) * 100)}% of document limit used
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Usage Over Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 flex items-end justify-between space-x-2">
                      <div className="flex-1 bg-secondary/20 rounded-t h-[40%]"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[60%]"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[55%]"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[75%]"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[85%]"></div>
                      <div className="flex-1 bg-secondary/20 rounded-t h-[90%]"></div>
                      <div className="flex-1 bg-secondary rounded-t h-[100%]"></div>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground mt-2">
                      <span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="history">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Billing History</CardTitle>
                    <Button variant="outline" data-testid="button-download-invoices">
                      <Download className="mr-2 w-4 h-4" />
                      Download All
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {billingHistory.map((invoice, index) => (
                      <div key={index} className="flex items-center justify-between p-4 border border-border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                            <CreditCard className="w-5 h-5 text-accent" />
                          </div>
                          <div>
                            <div className="font-medium" data-testid={`invoice-date-${index}`}>
                              {new Date(invoice.date).toLocaleDateString()}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Invoice {invoice.invoice}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <div className="font-medium" data-testid={`invoice-amount-${index}`}>
                              {invoice.amount}
                            </div>
                            <Badge variant="default" className="text-xs">
                              {invoice.status}
                            </Badge>
                          </div>
                          <Button variant="outline" size="sm" data-testid={`button-download-${index}`}>
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="payment">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Payment Methods</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                          <CreditCard className="w-5 h-5 text-secondary" />
                        </div>
                        <div>
                          <div className="font-medium">•••• •••• •••• 4242</div>
                          <div className="text-sm text-muted-foreground">Expires 12/26</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge>Primary</Badge>
                        <Button variant="outline" size="sm" data-testid="button-edit-payment">
                          Edit
                        </Button>
                      </div>
                    </div>
                    
                    <Button variant="outline" className="w-full" data-testid="button-add-payment">
                      Add Payment Method
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Billing Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Company Name</Label>
                        <Input value={currentTenant?.name || ""} readOnly className="mt-1" />
                      </div>
                      <div>
                        <Label>Email</Label>
                        <Input value={user?.email || ""} readOnly className="mt-1" />
                      </div>
                    </div>
                    
                    <div>
                      <Label>Billing Address</Label>
                      <Textarea 
                        placeholder="Enter billing address"
                        rows={3}
                        className="mt-1"
                        data-testid="textarea-billing-address"
                      />
                    </div>

                    <Button data-testid="button-update-billing">
                      Update Billing Information
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          {/* Plan Comparison */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Available Plans</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className={`border rounded-lg p-6 ${currentTenant?.subscriptionTier === "free" ? "border-primary bg-primary/5" : "border-border"}`}>
                  <div className="text-center">
                    <h3 className="font-bold text-lg">Starter</h3>
                    <div className="text-3xl font-bold my-4">$0<span className="text-base text-muted-foreground">/month</span></div>
                    <ul className="text-sm space-y-2 text-left">
                      <li>• 1,000 conversations/month</li>
                      <li>• 5 documents</li>
                      <li>• Basic analytics</li>
                      <li>• Email support</li>
                    </ul>
                    <Button className="w-full mt-6" variant={currentTenant?.subscriptionTier === "free" ? "default" : "outline"} disabled={currentTenant?.subscriptionTier === "free"}>
                      {currentTenant?.subscriptionTier === "free" ? "Current Plan" : "Downgrade"}
                    </Button>
                  </div>
                </div>

                <div className={`border rounded-lg p-6 ${currentTenant?.subscriptionTier === "pro" ? "border-primary bg-primary/5" : "border-border"}`}>
                  <div className="text-center">
                    <h3 className="font-bold text-lg">Professional</h3>
                    <div className="text-3xl font-bold my-4">$99<span className="text-base text-muted-foreground">/month</span></div>
                    <ul className="text-sm space-y-2 text-left">
                      <li>• 10,000 conversations/month</li>
                      <li>• Unlimited documents</li>
                      <li>• Advanced analytics</li>
                      <li>• Priority support</li>
                      <li>• Custom branding</li>
                    </ul>
                    <Link href="/subscribe" className="block mt-6">
                      <Button className="w-full" disabled={currentTenant?.subscriptionTier === "pro"}>
                        {currentTenant?.subscriptionTier === "pro" ? "Current Plan" : "Upgrade"}
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="border border-border rounded-lg p-6">
                  <div className="text-center">
                    <h3 className="font-bold text-lg">Enterprise</h3>
                    <div className="text-3xl font-bold my-4">Custom</div>
                    <ul className="text-sm space-y-2 text-left">
                      <li>• Unlimited everything</li>
                      <li>• Custom integrations</li>
                      <li>• Dedicated support</li>
                      <li>• SLA guarantees</li>
                      <li>• On-premise deployment</li>
                    </ul>
                    <Button variant="outline" className="w-full mt-6" data-testid="button-contact-sales">
                      Contact Sales
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
