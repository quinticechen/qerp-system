
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronsUpDown, Building2, Plus } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useOpenAfterMenuClose } from '@/hooks/useOpenAfterMenuClose';
import { CreateOrganizationDialog } from './CreateOrganizationDialog';
import { OrganizationLogo } from './OrganizationLogo';

export const OrganizationSwitcher: React.FC = () => {
  const { t } = useTranslation();
  const { 
    organizations, 
    currentOrganization, 
    loading, 
    switchOrganization 
  } = useOrganizationContext();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const { requestOpen, onCloseAutoFocus } = useOpenAfterMenuClose(() => setShowCreateDialog(true));

  if (loading || !currentOrganization) {
    return (
      <div className="flex h-12 items-center gap-3 px-2 text-muted-foreground group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <Building2 className="h-5 w-5 shrink-0" />
        <span className="text-sm group-data-[collapsible=icon]:hidden">{t('loading')}</span>
      </div>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            size="lg"
            aria-label={t('organizationSwitcher.trigger', { name: currentOrganization.name })}
            title={currentOrganization.name}
            className="gap-3 group-data-[collapsible=icon]:justify-center"
          >
            <OrganizationLogo
              logoPath={currentOrganization.logo_path}
              name={currentOrganization.name}
              className="!h-6 !w-6 shrink-0 rounded-sm"
            />
            <span className="min-w-0 flex-1 truncate font-semibold group-data-[collapsible=icon]:hidden">
              {currentOrganization.name}
            </span>
            <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="start" className="w-64" onCloseAutoFocus={onCloseAutoFocus}>
          <div className="px-2 py-1.5">
            <p className="text-sm font-medium">{t('organizationSwitcher.title')}</p>
            <p className="text-xs text-gray-500">{t('organizationSwitcher.hint')}</p>
          </div>
          
          <DropdownMenuSeparator />
          
          {organizations.map((userOrg) => (
            <DropdownMenuItem
              key={userOrg.organization.id}
              onClick={() => switchOrganization(userOrg.organization.id)}
              className="flex items-center justify-between px-2 py-2"
            >
              <div className="flex items-center space-x-2">
                <OrganizationLogo
                  logoPath={userOrg.organization.logo_path}
                  name={userOrg.organization.name}
                  className="h-5 w-5 rounded-sm"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">
                    {userOrg.organization.name}
                  </span>
                  {userOrg.organization.description && (
                    <span className="text-xs text-gray-500">
                      {userOrg.organization.description}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="flex items-center space-x-1">
                {currentOrganization.id === userOrg.organization.id && (
                  <Badge variant="secondary" className="text-xs">
                    {t('organizationSwitcher.current')}
                  </Badge>
                )}
                
                {userOrg.organization.owner_id === userOrg.user_id && (
                  <Badge variant="outline" className="text-xs">
                    {t('organizationSwitcher.owner')}
                  </Badge>
                )}
              </div>
            </DropdownMenuItem>
          ))}
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            onSelect={requestOpen}
            className="flex items-center space-x-2 px-2 py-2"
          >
            <Plus className="h-4 w-4" />
            <span className="text-sm">{t('organizationSwitcher.create')}</span>
          </DropdownMenuItem>

        </DropdownMenuContent>
      </DropdownMenu>

      <CreateOrganizationDialog 
        open={showCreateDialog} 
        onOpenChange={setShowCreateDialog}
      />
    </>
  );
};
