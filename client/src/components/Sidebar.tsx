import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BarChart3, 
  MessageSquare, 
  Settings, 
  Bot, 
  BookOpen, 
  Users, 
  CreditCard, 
  Crown,
  Store,
  ChevronDown 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface SidebarProps {
  currentPath?: string;
}

export function Sidebar({ currentPath = "/" }: SidebarProps) {
  const { user } = useAuth();
  const [selectedTenant, setSelectedTenant] = useState<string>("");

  const { data: tenants } = useQuery({
    queryKey: ["/api/auth/user"],
    select: (data) => data?.tenants || [],
  });

  const menuItems = [
    { path: "/", label: "Dashboard", icon: BarChart3 },
    { path: "/conversations", label: "Conversations", icon: MessageSquare },
    { path: "/chatbot", label: "Chatbot Settings", icon: Bot },
    { path: "/knowledge-base", label: "Knowledge Base", icon: BookOpen },
    { path: "/team", label: "Team", icon: Users },
    { path: "/analytics", label: "Analytics", icon: BarChart3 },
    { path: "/billing", label: "Billing", icon: CreditCard },
    { path: "/settings", label: "Settings", icon: Settings },
  ];

  const currentTenant = tenants?.find(t => t.id === selectedTenant) || tenants?.[0];

  return (
    <aside className="fixed top-16 left-0 w-64 h-[calc(100vh-4rem)] bg-card border-r border-border overflow-y-auto">
      <div className="p-6">
        {/* Workspace Selector */}
        <div className="mb-6">
          <label className="text-xs font-medium text-muted-foreground mb-2 block">
            CURRENT WORKSPACE
          </label>
          <Select 
            value={selectedTenant || tenants?.[0]?.id || ""}
            onValueChange={setSelectedTenant}
          >
            <SelectTrigger className="bg-muted" data-testid="select-workspace">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-accent rounded-sm flex items-center justify-center">
                  <Store className="w-3 h-3 text-accent-foreground" />
                </div>
                <SelectValue placeholder="Select workspace" />
              </div>
            </SelectTrigger>
            <SelectContent>
              {tenants?.map((tenant) => (
                <SelectItem key={tenant.id} value={tenant.id} data-testid={`option-tenant-${tenant.id}`}>
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-accent rounded-sm flex items-center justify-center">
                      <Store className="w-2 h-2 text-accent-foreground" />
                    </div>
                    <span>{tenant.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* Navigation Menu */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;
            
            return (
              <a
                key={item.path}
                href={item.path}
                className={cn(
                  "flex items-center space-x-3 px-3 py-2 rounded-md text-sm transition-colors",
                  isActive
                    ? "bg-secondary/10 text-secondary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
        
        {/* Upgrade Plan Section */}
        <div className="mt-8 pt-6 border-t border-border">
          <div className="bg-accent/10 p-4 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Crown className="w-4 h-4 text-accent" />
              <span className="font-medium text-sm">Upgrade Plan</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Get unlimited conversations and advanced analytics
            </p>
            <Button 
              size="sm" 
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
              data-testid="button-upgrade"
            >
              Upgrade Now
            </Button>
          </div>
        </div>

        {/* Subscription Status */}
        {currentTenant && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground">Current Plan</span>
              <Badge variant={currentTenant.subscriptionTier === 'free' ? 'secondary' : 'default'}>
                {currentTenant.subscriptionTier?.charAt(0).toUpperCase() + currentTenant.subscriptionTier?.slice(1)}
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground">
              <div>Conversations: {currentTenant.maxConversations || 'Unlimited'}</div>
              <div>Documents: {currentTenant.maxDocuments || 'Unlimited'}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
