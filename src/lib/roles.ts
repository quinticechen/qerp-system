import i18n from '@/i18n';

// Fixed organization roles (docs/requirements/MULTI_TENANT_RBAC.md §4.2). What each role may do lives in the
// database table role_permissions; this file only holds what the UI shows for each role.

// Roles a member can be given; the owner is decided by organizations.owner_id instead
export type MemberRole = 'admin' | 'editor' | 'viewer';
export type OrganizationRole = MemberRole | 'owner';

export const MEMBER_ROLES: MemberRole[] = ['admin', 'editor', 'viewer'];
const ORGANIZATION_ROLES: OrganizationRole[] = ['owner', ...MEMBER_ROLES];

// Labels follow the Interface Locale, so read them while rendering
export const roleLabel = (role: OrganizationRole): string => i18n.t(`terms:role.${role}`);
export const roleDescription = (role: OrganizationRole): string => i18n.t(`organization:roles.${role}Description`);

/** Translate a role name the database returns in Chinese; other names are shown as they are. */
export const roleNameLabel = (name: string): string => {
  const role = ORGANIZATION_ROLES.find((value) => i18n.t(`terms:role.${value}`, { lng: 'zh-TW' }) === name);
  return role ? roleLabel(role) : name;
};

export const ROLE_BADGE_CLASSES: Record<OrganizationRole, string> = {
  owner: 'bg-purple-100 text-purple-800 border-purple-200',
  admin: 'bg-red-100 text-red-800 border-red-200',
  editor: 'bg-blue-100 text-blue-800 border-blue-200',
  viewer: 'bg-gray-100 text-gray-800 border-gray-200',
};

export const isMemberRole = (value: unknown): value is MemberRole =>
  value === 'admin' || value === 'editor' || value === 'viewer';
export const isOrganizationRole = (value: unknown): value is OrganizationRole => value === 'owner' || isMemberRole(value);
