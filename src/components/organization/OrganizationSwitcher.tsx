
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Building2, Plus } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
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

  if (loading || !currentOrganization) {
    return (
      <div className="flex items-center space-x-2">
        <Building2 className="h-4 w-4 text-gray-400" />
        <span className="text-sm text-gray-400">{t('loading')}</span>
      </div>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center space-x-2 px-3 py-2">
            <OrganizationLogo
              logoPath={currentOrganization.logo_path}
              name={currentOrganization.name}
              className="h-6 w-6 rounded-sm"
            />
            <span className="font-medium">{currentOrganization.name}</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="start" className="w-64">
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
            onClick={() => setShowCreateDialog(true)}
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
