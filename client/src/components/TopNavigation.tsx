import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Bell, ChevronDown, Brain } from "lucide-react";

export function TopNavigation() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <nav className="bg-card border-b border-border h-16 flex items-center justify-between px-6 fixed top-0 left-0 right-0 z-50">
        <div className="animate-pulse flex items-center space-x-8">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-muted rounded-lg"></div>
            <div className="w-24 h-6 bg-muted rounded"></div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="bg-card border-b border-border h-16 flex items-center justify-between px-6 fixed top-0 left-0 right-0 z-50">
      <div className="flex items-center space-x-8">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Brain className="text-primary-foreground w-4 h-4" />
          </div>
          <span className="font-bold text-xl text-foreground">InsightIQ</span>
        </div>
        
        <div className="flex items-center space-x-6">
          <a 
            href="/" 
            className="text-sm font-medium text-foreground hover:text-primary transition-colors"
            data-testid="nav-dashboard"
          >
            Dashboard
          </a>
          <a 
            href="/analytics" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-testid="nav-analytics"
          >
            Analytics
          </a>
          <a 
            href="/knowledge-base" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-testid="nav-knowledge-base"
          >
            Knowledge Base
          </a>
          <a 
            href="/settings" 
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-testid="nav-settings"
          >
            Settings
          </a>
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        <Button 
          variant="ghost" 
          size="sm" 
          className="relative p-2"
          data-testid="button-notifications"
        >
          <Bell className="h-5 w-5 text-muted-foreground" />
          <Badge className="absolute -top-1 -right-1 px-1 min-w-5 h-5 text-xs bg-destructive">
            3
          </Badge>
        </Button>
        
        <div className="flex items-center space-x-3 pl-4 border-l border-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center space-x-3 p-2" data-testid="button-user-menu">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.profileImageUrl} alt={user?.firstName || "User"} />
                  <AvatarFallback>
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="text-sm text-left">
                  <div className="font-medium" data-testid="text-user-name">
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="text-muted-foreground text-xs" data-testid="text-user-role">
                    {user?.role === 'super_admin' ? 'Super Admin' : 
                     user?.role === 'tenant_admin' ? 'Tenant Admin' : 'User'}
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem data-testid="menu-profile">
                Profile Settings
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="menu-billing">
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="menu-support">
                Support
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => window.location.href = '/api/logout'}
                data-testid="menu-logout"
              >
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}
