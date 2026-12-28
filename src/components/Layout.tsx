
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { SkipLink } from '@/components/common/SkipLink';
import { RoutePermissionGuard } from '@/components/RoutePermissionGuard';
import { OrganizationActivationGate } from '@/components/billing/OrganizationActivationGate';

// ui/sidebar.tsx writes this cookie on every toggle
const isSidebarCollapsed = () => document.cookie.split('; ').includes('sidebar:state=false');

const Layout = ({ children }: { children?: React.ReactNode }) => {
  const { t } = useTranslation();

  return (
    <SidebarProvider defaultOpen={!isSidebarCollapsed()}>
      <SkipLink label={t('nav.skip')} />
      {/* While the Query sidebar is open, the ERP leaves its width free (QueryFloatButton.tsx). */}
      <div className="min-h-screen flex w-full bg-background pr-[var(--query-sidebar-width,0px)] transition-[padding] duration-300">
        <AppSidebar />
        <SidebarInset className="min-w-0 bg-background">
          {/* On mobile the sidebar is a closed drawer, so the page needs its own button to open it */}
          <div className="sticky top-0 z-10 flex border-b bg-background px-4 py-2 md:hidden">
            <SidebarTrigger className="h-9 w-9" aria-label={t('nav.open')} title={t('nav.open')} />
          </div>
          <main id="main" className="flex-1 p-6 bg-background">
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
