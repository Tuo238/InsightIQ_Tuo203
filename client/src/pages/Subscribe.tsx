import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { TopNavigation } from "@/components/TopNavigation";
import { 
  CheckCircle, 
  Crown, 
  ArrowLeft, 
  CreditCard,
  Shield,
  Zap,
  Users,
  BarChart3,
  MessageSquare,
  Bot,
  Globe
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const SubscribeForm = () => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/billing`,
      },
    });

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Payment Successful",
        description: "Welcome to InsightIQ Professional!",
      });
    }

    setIsLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button 
        type="submit" 
        disabled={!stripe || isLoading} 
        className="w-full bg-primary text-primary-foreground"
        data-testid="button-subscribe"
      >
        {isLoading ? "Processing..." : "Subscribe to Professional"}
      </Button>
    </form>
  );
};

export default function Subscribe() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [clientSecret, setClientSecret] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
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
  }, [isAuthenticated, authLoading, toast]);

  useEffect(() => {
    if (isAuthenticated) {
      setIsLoading(true);
      // Create subscription as soon as the page loads
      apiRequest("POST", "/api/create-subscription")
        .then((res) => res.json())
        .then((data) => {
          if (data.clientSecret) {
            setClientSecret(data.clientSecret);
          } else {
            // User already has active subscription
            toast({
              title: "Already Subscribed",
              description: "You already have an active subscription",
            });
            window.location.href = "/billing";
          }
        })
        .catch((error) => {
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
            title: "Subscription Error",
            description: "Failed to create subscription. Please try again.",
            variant: "destructive",
          });
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isAuthenticated, toast]);

  const features = [
    {
      icon: MessageSquare,
      title: "10,000 Conversations/Month",
      description: "Handle up to 10,000 customer conversations per month"
    },
    {
      icon: Bot,
      title: "Unlimited Documents",
      description: "Upload unlimited documents to your knowledge base"
    },
    {
      icon: BarChart3,
      title: "Advanced Analytics",
      description: "Detailed insights into chatbot performance and customer satisfaction"
    },
    {
      icon: Crown,
      title: "Priority Support",
      description: "Get priority email and chat support when you need help"
    },
    {
      icon: Zap,
      title: "Custom Branding",
      description: "Customize the chatbot widget with your brand colors and logo"
    },
    {
      icon: Globe,
      title: "API Access",
      description: "Full REST API access for custom integrations"
    },
    {
      icon: Shield,
      title: "Advanced Security",
      description: "Enterprise-grade security with SOC 2 compliance"
    },
    {
      icon: Users,
      title: "Team Collaboration",
      description: "Add team members and manage permissions"
    }
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNavigation />
        <main className="pt-16">
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" aria-label="Loading"/>
              <p className="text-muted-foreground">Setting up your subscription...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="min-h-screen bg-background">
        <TopNavigation />
        <main className="pt-16">
          <div className="min-h-screen flex items-center justify-center">
            <Card className="w-full max-w-md mx-4">
              <CardContent className="pt-6 text-center">
                <CheckCircle className="w-16 h-16 text-accent mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-foreground mb-2">Already Subscribed</h1>
                <p className="text-muted-foreground mb-6">
                  You already have an active subscription to InsightIQ Professional.
                </p>
                <Button onClick={() => window.location.href = "/billing"} className="w-full">
                  Go to Billing
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  // Make SURE to wrap the form in <Elements> which provides the stripe context.
  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      
      <main className="pt-16">
        <div className="container mx-auto px-6 py-12 max-w-6xl">
          {/* Header */}
          <div className="text-center mb-12">
            <Button 
              variant="ghost" 
              onClick={() => window.history.back()}
              className="mb-6"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                <Crown className="text-primary-foreground w-6 h-6" />
              </div>
              <Badge className="bg-accent text-accent-foreground px-4 py-1">
                Upgrade to Professional
              </Badge>
            </div>
            
            <h1 className="text-4xl font-bold text-foreground mb-4" data-testid="page-title">
              Unlock Premium Features
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Take your customer support to the next level with advanced analytics, 
              unlimited documents, and priority support.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            {/* Features */}
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-6">
                  What's included in Professional
                </h2>
                
                <div className="space-y-4">
                  {features.map((feature, index) => {
                    const Icon = feature.icon;
                    return (
                      <div key={index} className="flex items-start space-x-4 p-4 bg-card border border-border rounded-lg">
                        <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Icon className="w-5 h-5 text-secondary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground mb-1">
                            {feature.title}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Plan Comparison */}
              <div className="p-6 bg-muted/30 rounded-lg">
                <h3 className="font-semibold text-foreground mb-4">Compare Plans</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Monthly Conversations</span>
                    <div className="flex space-x-4">
                      <span className="text-sm text-muted-foreground">1,000 (Starter)</span>
                      <span className="text-sm font-semibold text-accent">10,000 (Pro)</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Knowledge Base Documents</span>
                    <div className="flex space-x-4">
                      <span className="text-sm text-muted-foreground">5 (Starter)</span>
                      <span className="text-sm font-semibold text-accent">Unlimited (Pro)</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Advanced Analytics</span>
                    <div className="flex space-x-4">
                      <span className="text-sm text-muted-foreground">✗ (Starter)</span>
                      <span className="text-sm font-semibold text-accent">✓ (Pro)</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Priority Support</span>
                    <div className="flex space-x-4">
                      <span className="text-sm text-muted-foreground">✗ (Starter)</span>
                      <span className="text-sm font-semibold text-accent">✓ (Pro)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Form */}
            <div className="lg:sticky lg:top-24">
              <Card className="shadow-lg">
                <CardHeader className="text-center">
                  <CardTitle className="flex items-center justify-center space-x-2">
                    <CreditCard className="w-5 h-5" />
                    <span>Complete Your Upgrade</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Pricing */}
                  <div className="text-center p-6 bg-secondary/5 rounded-lg border border-secondary/20">
                    <div className="text-4xl font-bold text-foreground mb-2">
                      $99
                      <span className="text-lg text-muted-foreground font-normal">/month</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Billed monthly, cancel anytime
                    </p>
                  </div>

                  <Separator />

                  {/* User Info */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Account:</span>
                      <span className="font-medium" data-testid="user-email">
                        {user?.email}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Organization:</span>
                      <span className="font-medium" data-testid="organization-name">
                        {user?.tenants?.[0]?.name || "Personal"}
                      </span>
                    </div>
                  </div>

                  <Separator />

                  {/* Payment Form */}
                  <Elements stripe={stripePromise} options={{ clientSecret }}>
                    <SubscribeForm />
                  </Elements>

                  {/* Security Notice */}
                  <div className="p-3 bg-accent/5 border border-accent/20 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Shield className="w-4 h-4 text-accent" />
                      <span className="text-sm font-medium">Secure Payment</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your payment information is encrypted and secure. Powered by Stripe.
                    </p>
                  </div>

                  {/* Terms */}
                  <p className="text-xs text-muted-foreground text-center">
                    By subscribing, you agree to our{" "}
                    <a href="#" className="text-primary hover:underline">Terms of Service</a>
                    {" "}and{" "}
                    <a href="#" className="text-primary hover:underline">Privacy Policy</a>.
                    You can cancel your subscription at any time.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
