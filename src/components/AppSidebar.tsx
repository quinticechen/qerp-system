
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';
import { ROUTE_PERMISSIONS } from '@/lib/routePermissions';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarTrigger,
  useSidebar
} from '@/components/ui/sidebar';
import { OrganizationSwitcher } from '@/components/organization/OrganizationSwitcher';
import { UserMenu } from '@/components/UserMenu';
import { 
  Package, 
  Users, 
  Factory, 
  Warehouse, 
  ShoppingCart, 
  BarChart3,
  Settings,
  User,
  ClipboardList,
  Truck,
  Shield,
  LayoutGrid
} from 'lucide-react';

export function AppSidebar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission, loading } = usePermissions();
  const { open, isMobile, setOpenMobile } = useSidebar();
  const toggleLabel = open || isMobile ? t('nav.collapse') : t('nav.expand');

  const menuItems = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: BarChart3, path: '/dashboard' },
    { id: 'product', label: t('nav.product'), icon: Package, path: '/product' },
    { id: 'order', label: t('nav.order'), icon: ShoppingCart, path: '/order' },
    { id: 'purchase', label: t('nav.purchase'), icon: ClipboardList, path: '/purchase' },
    { id: 'shelf', label: t('nav.shelf'), icon: LayoutGrid, path: '/shelf' },
    { id: 'inventory', label: t('nav.inventory'), icon: Warehouse, path: '/inventory' },
    { id: 'shipping', label: t('nav.shipping'), icon: Truck, path: '/shipping' },
    { id: 'factory', label: t('nav.factory'), icon: Factory, path: '/factory' },
    { id: 'customer', label: t('nav.customer'), icon: Users, path: '/customer' },
    { id: 'user', label: t('nav.user'), icon: User, path: '/user' },
    { id: 'permission', label: t('nav.permission'), icon: Shield, path: '/permission' },
    { id: 'system', label: t('nav.system'), icon: Settings, path: '/system' }
  ];

  // Only list pages the member can open; protected pages appear once permissions have loaded
  const visibleItems = menuItems.filter((item) => {
    const permission = ROUTE_PERMISSIONS[item.path];
    return !permission || (!loading && hasPermission(permission));
  });

  const openPage = (path: string) => {
    navigate(path);
    setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center gap-1 group-data-[collapsible=icon]:flex-col">
        <div className="min-w-0 flex-1 group-data-[collapsible=icon]:flex-none">
          <OrganizationSwitcher />
        </div>
        <SidebarTrigger
          className="h-8 w-8 shrink-0 text-muted-foreground [&_svg]:size-4"
          aria-label={toggleLabel}
          title={toggleLabel}
        />
      </SidebarHeader>
      <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto">
        <SidebarGroup>
          <SidebarGroupLabel className="font-medium">{t('nav.group')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      onClick={() => openPage(item.path)}
                      isActive={isActive}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={item.label}
                      tooltip={item.label}
                      className="h-9 gap-3 text-sidebar-foreground/80 data-[active=true]:font-semibold"
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <UserMenu />
      </SidebarFooter>
    </Sidebar>
  );
}
