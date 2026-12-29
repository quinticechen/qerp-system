import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronsUpDown, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import ProfileSettingsDialog from '@/components/auth/ProfileSettingsDialog';
import { useAuth } from '@/hooks/useAuth';
import { useOpenAfterMenuClose } from '@/hooks/useOpenAfterMenuClose';
import { supabase } from '@/integrations/supabase/client';

/** Account menu at the bottom of the sidebar: personal settings and sign out. */
export const UserMenu = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const { requestOpen, onCloseAutoFocus } = useOpenAfterMenuClose(() => setProfileOpen(true));

  const handleLogout = async () => {
    // Only this browser: several people can use one account at the same time (the Demo Account)
    await supabase.auth.signOut({ scope: 'local' });
    navigate('/login');
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            size="lg"
            aria-label={t('header.userMenu')}
            title={user?.email}
            className="gap-3 group-data-[collapsible=icon]:justify-center"
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-blue-600 text-white">
                {user?.email?.charAt(0).toUpperCase() ?? 'U'}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden">{user?.email}</span>
            <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" side="top" align="start" onCloseAutoFocus={onCloseAutoFocus}>
          <div className="flex flex-col space-y-1 p-2">
            <p className="truncate text-sm font-medium leading-none">{user?.email}</p>
            <p className="text-xs leading-none text-muted-foreground">{t('header.signedInAs')}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="cursor-pointer" onSelect={requestOpen}>
            <User className="mr-2 h-4 w-4" />
            <span>{t('header.personalSettings')}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="cursor-pointer text-red-600 focus:text-red-600" onSelect={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>{t('header.signOut')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ProfileSettingsDialog open={profileOpen} onOpenChange={setProfileOpen} />
    </>
  );
};
