
import React from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import Header from '@/components/Header';
import { RoutePermissionGuard } from '@/components/RoutePermissionGuard';
import { OrganizationActivationGate } from '@/components/billing/OrganizationActivationGate';

const Layout = ({ children }: { children?: React.ReactNode }) => {
  return (
    <SidebarProvider>
      {/* While the Query sidebar is open, the ERP leaves its width free (QueryFloatButton.tsx). */}
      <div className="min-h-screen flex w-full bg-background pr-[var(--query-sidebar-width,0px)] transition-[padding] duration-300">
        <AppSidebar />
        {/* min-w-0: a wide table scrolls inside its own frame instead of widening the page */}
        <SidebarInset className="min-w-0 bg-background">
          <Header />
          <main className="flex-1 p-6 bg-background">
            <RoutePermissionGuard>
              <OrganizationActivationGate>{children || <Outlet />}</OrganizationActivationGate>
            </RoutePermissionGuard>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Layout;
