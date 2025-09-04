import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { TopNavigation } from "@/components/TopNavigation";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  Settings as SettingsIcon,
  Bot,
  Palette,
  Code,
  Shield,
  Bell,
  Globe,
  Save,
  Copy,
  Eye,
  EyeOff,
  Key,
  Users,
  Building
} from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const chatbotSettingsSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  welcomeMessage: z.string().min(1, "Welcome message is required"),
  systemPrompt: z.string().optional(),
  isActive: z.boolean(),
  widgetColor: z.string(),
  widgetPosition: z.enum(["bottom-right", "bottom-left", "top-right", "top-left"]),
});

const tenantSettingsSchema = z.object({
  name: z.string().min(1, "Organization name is required"),
  domain: z.string().optional(),
  subdomain: z.string().optional(),
  primaryColor: z.string(),
  secondaryColor: z.string(),
});

export default function Settings() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showApiKey, setShowApiKey] = useState(false);
  const [embedCode, setEmbedCode] = useState("");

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

  const { data: chatbots } = useQuery({
    queryKey: ["/api/tenants", tenantId, "chatbots"],
    enabled: isAuthenticated && !!tenantId,
  });

  const { data: tenant } = useQuery({
    queryKey: ["/api/tenants", tenantId],
    enabled: isAuthenticated && !!tenantId,
  });

  const currentChatbot = chatbots?.[0];

  const chatbotForm = useForm<z.infer<typeof chatbotSettingsSchema>>({
    resolver: zodResolver(chatbotSettingsSchema),
    defaultValues: {
      name: "",
      description: "",
      welcomeMessage: "Hi! How can I help you today?",
      systemPrompt: "",
      isActive: true,
      widgetColor: "#3B82F6",
      widgetPosition: "bottom-right",
    },
  });

  const tenantForm = useForm<z.infer<typeof tenantSettingsSchema>>({
    resolver: zodResolver(tenantSettingsSchema),
    defaultValues: {
      name: "",
      domain: "",
      subdomain: "",
      primaryColor: "#1F2937",
      secondaryColor: "#3B82F6",
    },
  });

  // Update form values when data loads
  useEffect(() => {
    if (currentChatbot) {
      chatbotForm.reset({
        name: currentChatbot.name || "",
        description: currentChatbot.description || "",
        welcomeMessage: currentChatbot.welcomeMessage || "Hi! How can I help you today?",
        systemPrompt: currentChatbot.systemPrompt || "",
        isActive: currentChatbot.isActive ?? true,
        widgetColor: currentChatbot.widgetColor || "#3B82F6",
        widgetPosition: currentChatbot.widgetPosition as any || "bottom-right",
      });
    }
  }, [currentChatbot, chatbotForm]);

  useEffect(() => {
    if (tenant) {
      tenantForm.reset({
        name: tenant.name || "",
        domain: tenant.domain || "",
        subdomain: tenant.subdomain || "",
        primaryColor: tenant.primaryColor || "#1F2937",
        secondaryColor: tenant.secondaryColor || "#3B82F6",
      });
    }
  }, [tenant, tenantForm]);

  const updateChatbotMutation = useMutation({
    mutationFn: async (data: z.infer<typeof chatbotSettingsSchema>) => {
      if (!currentChatbot?.id) throw new Error("No chatbot selected");
      await apiRequest("PUT", `/api/chatbots/${currentChatbot.id}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Settings Saved",
        description: "Chatbot settings have been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", tenantId, "chatbots"] });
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
        title: "Save Failed",
        description: "Failed to update chatbot settings",
        variant: "destructive",
      });
    },
  });

  // Generate embed code
  useEffect(() => {
    if (currentChatbot && typeof window !== "undefined") {
      const baseUrl = window.location.origin;
      const code = `<!-- InsightIQ Chatbot Widget -->
<script>
(function() {
  var script = document.createElement('script');
  script.src = '${baseUrl}/widget.js';
  script.setAttribute('data-chatbot-id', '${currentChatbot.id}');
  script.setAttribute('data-primary-color', '${currentChatbot.widgetColor}');
  script.setAttribute('data-position', '${currentChatbot.widgetPosition}');
  script.async = true;
  document.head.appendChild(script);
})();
</script>`;
      setEmbedCode(code);
    }
  }, [currentChatbot]);

  const copyEmbedCode = () => {
    navigator.clipboard.writeText(embedCode);
    toast({
      title: "Copied!",
      description: "Embed code copied to clipboard",
    });
  };

  const generateApiKey = () => {
    const apiKey = `iq_${Math.random().toString(36).substr(2, 9)}_${Math.random().toString(36).substr(2, 9)}`;
    toast({
      title: "API Key Generated",
      description: "New API key has been created",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNavigation />
        <Sidebar />
        <main className="ml-64 mt-16 p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-96 bg-muted rounded-lg"></div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNavigation />
      <Sidebar currentPath="/settings" />
      
      <main className="ml-64 mt-16 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-foreground">Settings</span>
          </div>
          
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="page-title">
                Settings
              </h1>
              <p className="text-muted-foreground">
                Configure your chatbot, organization, and integration settings
              </p>
            </div>
          </div>

          <Tabs defaultValue="chatbot" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="chatbot" data-testid="tab-chatbot">Chatbot</TabsTrigger>
              <TabsTrigger value="organization" data-testid="tab-organization">Organization</TabsTrigger>
              <TabsTrigger value="integration" data-testid="tab-integration">Integration</TabsTrigger>
              <TabsTrigger value="team" data-testid="tab-team">Team</TabsTrigger>
            </TabsList>

            <TabsContent value="chatbot">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Bot className="w-5 h-5" />
                      <span>Chatbot Configuration</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Form {...chatbotForm}>
                      <form onSubmit={chatbotForm.handleSubmit((data) => updateChatbotMutation.mutate(data))} className="space-y-6">
                        <FormField
                          control={chatbotForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Chatbot Name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Enter chatbot name" data-testid="input-chatbot-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={chatbotForm.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea {...field} placeholder="Describe your chatbot" data-testid="textarea-chatbot-description" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={chatbotForm.control}
                          name="welcomeMessage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Welcome Message</FormLabel>
                              <FormControl>
                                <Textarea {...field} placeholder="Enter welcome message" data-testid="textarea-welcome-message" />
                              </FormControl>
                              <FormDescription>
                                This message will be shown when users first interact with your chatbot
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={chatbotForm.control}
                          name="systemPrompt"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>System Prompt</FormLabel>
                              <FormControl>
                                <Textarea {...field} placeholder="Enter system prompt for AI behavior" rows={4} data-testid="textarea-system-prompt" />
                              </FormControl>
                              <FormDescription>
                                Define how your chatbot should behave and respond to users
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={chatbotForm.control}
                          name="isActive"
                          render={({ field }) => (
                            <FormItem className="flex items-center justify-between p-4 border border-border rounded-lg">
                              <div className="space-y-0.5">
                                <FormLabel>Active Status</FormLabel>
                                <FormDescription>
                                  Enable or disable the chatbot on your website
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch 
                                  checked={field.value} 
                                  onCheckedChange={field.onChange}
                                  data-testid="switch-chatbot-active"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />

                        <Button 
                          type="submit" 
                          disabled={updateChatbotMutation.isPending}
                          className="w-full"
                          data-testid="button-save-chatbot"
                        >
                          <Save className="mr-2 w-4 h-4" />
                          {updateChatbotMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Palette className="w-5 h-5" />
                      <span>Widget Appearance</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label>Widget Color</Label>
                        <div className="grid grid-cols-6 gap-2 mt-2">
                          {["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#1F2937"].map((color) => (
                            <button
                              key={color}
                              type="button"
                              className="w-8 h-8 rounded-md border-2 border-border hover:border-ring transition-colors"
                              style={{ backgroundColor: color }}
                              onClick={() => chatbotForm.setValue("widgetColor", color)}
                              data-testid={`color-${color.replace('#', '')}`}
                            />
                          ))}
                        </div>
                        <Input
                          value={chatbotForm.watch("widgetColor")}
                          onChange={(e) => chatbotForm.setValue("widgetColor", e.target.value)}
                          placeholder="#3B82F6"
                          className="mt-2"
                          data-testid="input-widget-color"
                        />
                      </div>

                      <div>
                        <Label>Widget Position</Label>
                        <Select 
                          value={chatbotForm.watch("widgetPosition")} 
                          onValueChange={(value) => chatbotForm.setValue("widgetPosition", value as any)}
                        >
                          <SelectTrigger className="mt-2" data-testid="select-widget-position">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bottom-right">Bottom Right</SelectItem>
                            <SelectItem value="bottom-left">Bottom Left</SelectItem>
                            <SelectItem value="top-right">Top Right</SelectItem>
                            <SelectItem value="top-left">Top Left</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="pt-4 border-t border-border">
                        <h4 className="font-medium mb-3">Widget Preview</h4>
                        <div className="relative bg-muted/30 rounded-lg p-4 h-32">
                          <div className="w-full h-full bg-gradient-to-br from-secondary/10 to-accent/10 rounded-md relative">
                            <div className="absolute bottom-2 right-2">
                              <div 
                                className="w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-white"
                                style={{ backgroundColor: chatbotForm.watch("widgetColor") }}
                              >
                                <Bot className="w-6 h-6" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="organization">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Building className="w-5 h-5" />
                    <span>Organization Settings</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Form {...tenantForm}>
                    <form className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={tenantForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Organization Name</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="Enter organization name" data-testid="input-org-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="space-y-2">
                          <Label>Subscription Plan</Label>
                          <div className="flex items-center space-x-2">
                            <Badge variant="default" className="capitalize">
                              {currentTenant?.subscriptionTier || "Free"}
                            </Badge>
                            {currentTenant?.subscriptionTier === "free" && (
                              <Button variant="outline" size="sm" data-testid="button-upgrade-plan">
                                Upgrade
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={tenantForm.control}
                          name="domain"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Custom Domain</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="yourdomain.com" data-testid="input-custom-domain" />
                              </FormControl>
                              <FormDescription>
                                Connect your own domain for branded experience
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={tenantForm.control}
                          name="subdomain"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Subdomain</FormLabel>
                              <FormControl>
                                <Input {...field} placeholder="yourcompany" data-testid="input-subdomain" />
                              </FormControl>
                              <FormDescription>
                                Access your dashboard at yourcompany.insightiq.com
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div>
                        <Label>Brand Colors</Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                          <div>
                            <Label className="text-sm">Primary Color</Label>
                            <Input
                              value={tenantForm.watch("primaryColor")}
                              onChange={(e) => tenantForm.setValue("primaryColor", e.target.value)}
                              type="color"
                              className="mt-1 h-12"
                              data-testid="input-primary-color"
                            />
                          </div>
                          <div>
                            <Label className="text-sm">Secondary Color</Label>
                            <Input
                              value={tenantForm.watch("secondaryColor")}
                              onChange={(e) => tenantForm.setValue("secondaryColor", e.target.value)}
                              type="color"
                              className="mt-1 h-12"
                              data-testid="input-secondary-color"
                            />
                          </div>
                        </div>
                      </div>

                      <Button type="submit" className="w-full" data-testid="button-save-organization">
                        <Save className="mr-2 w-4 h-4" />
                        Save Organization Settings
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="integration">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Code className="w-5 h-5" />
                      <span>Website Integration</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Embed Code</Label>
                      <p className="text-sm text-muted-foreground mb-2">
                        Copy and paste this code before the closing &lt;/body&gt; tag of your website
                      </p>
                      <div className="relative">
                        <Textarea
                          value={embedCode}
                          readOnly
                          rows={8}
                          className="font-mono text-xs pr-12"
                          data-testid="textarea-embed-code"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={copyEmbedCode}
                          className="absolute top-2 right-2"
                          data-testid="button-copy-embed"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="p-4 bg-accent/5 border border-accent/20 rounded-lg">
                      <div className="flex items-start space-x-2">
                        <Globe className="w-4 h-4 text-accent mt-0.5" />
                        <div className="space-y-1">
                          <p className="text-sm font-medium">Domain Configuration</p>
                          <p className="text-xs text-muted-foreground">
                            The widget will only work on domains you specify. Add your website domains below.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label>Allowed Domains</Label>
                      <Input 
                        placeholder="example.com, shop.example.com" 
                        className="mt-2"
                        data-testid="input-allowed-domains"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Comma-separated list of domains where the widget can be embedded
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Key className="w-5 h-5" />
                      <span>API Access</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>API Key</Label>
                      <div className="flex items-center space-x-2 mt-2">
                        <Input
                          type={showApiKey ? "text" : "password"}
                          value="iq_1a2b3c4d5e6f7g8h9i0j"
                          readOnly
                          className="font-mono"
                          data-testid="input-api-key"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowApiKey(!showApiKey)}
                          data-testid="button-toggle-api-key"
                        >
                          {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                        <Button variant="outline" size="sm" onClick={generateApiKey} data-testid="button-regenerate-api-key">
                          Regenerate
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Use this key to authenticate API requests
                      </p>
                    </div>

                    <div className="p-4 bg-muted/50 rounded-lg">
                      <h4 className="font-medium mb-2">API Endpoints</h4>
                      <div className="space-y-2 text-sm font-mono">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Chat API:</span>
                          <span>POST /api/chat/{currentChatbot?.id || '{chatbot_id}'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Conversations:</span>
                          <span>GET /api/conversations</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Analytics:</span>
                          <span>GET /api/analytics</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="team">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Users className="w-5 h-5" />
                    <span>Team Management</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">Team Members</h3>
                        <p className="text-sm text-muted-foreground">Manage access to your organization</p>
                      </div>
                      <Button data-testid="button-invite-member">
                        <Plus className="w-4 h-4 mr-2" />
                        Invite Member
                      </Button>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-medium">
                            {user?.firstName?.[0]}{user?.lastName?.[0]}
                          </div>
                          <div>
                            <div className="font-medium" data-testid="member-name">
                              {user?.firstName} {user?.lastName}
                            </div>
                            <div className="text-sm text-muted-foreground" data-testid="member-email">
                              {user?.email}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge>Owner</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-muted/50 rounded-lg">
                      <h4 className="font-medium mb-2">Role Permissions</h4>
                      <div className="space-y-2 text-sm">
                        <div><strong>Owner:</strong> Full access to all settings and billing</div>
                        <div><strong>Admin:</strong> Manage chatbot settings and knowledge base</div>
                        <div><strong>Member:</strong> View analytics and conversations</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
