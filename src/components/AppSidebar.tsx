
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useLocation } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';
import { ROUTE_PERMISSIONS } from '@/lib/routePermissions';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader
} from '@/components/ui/sidebar';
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

  return (
    <Sidebar className="border-r border-slate-200 dark:border-slate-700">
      <SidebarHeader className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{t('nav.title')}</h2>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-600 dark:text-slate-400 font-medium">{t('nav.group')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    onClick={() => navigate(item.path)}
                    isActive={location.pathname === item.path}
                    className={`w-full transition-all duration-200 ${
                      location.pathname === item.path 
                        ? 'bg-blue-500 text-white hover:bg-blue-600 font-medium shadow-sm' 
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <item.icon size={20} />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
