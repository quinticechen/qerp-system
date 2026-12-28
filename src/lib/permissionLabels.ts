
// Permission keys grouped by feature, in sidebar order (docs/requirements/MULTI_TENANT_RBAC.md §4.3).
// Which role holds which key is stored in the database table role_permissions.
// `action` names the text of organization:roles.action shown in the role overview, e.g. 查看、新增、編輯.
export const PERMISSION_GROUPS = {
  product: [
    { key: 'canViewProducts', action: 'view' },
    { key: 'canCreateProducts', action: 'create' },
    { key: 'canEditProducts', action: 'edit' },
  ],
  order: [
    { key: 'canViewOrders', action: 'view' },
    { key: 'canCreateOrders', action: 'create' },
    { key: 'canEditOrders', action: 'edit' },
  ],
  purchase: [
    { key: 'canViewPurchases', action: 'view' },
    { key: 'canCreatePurchases', action: 'create' },
    { key: 'canEditPurchases', action: 'edit' },
  ],
  shelf: [
    { key: 'canViewShelves', action: 'view' },
    { key: 'canCreateShelves', action: 'create' },
    { key: 'canEditShelves', action: 'edit' },
  ],
  inventory: [
    { key: 'canViewInventory', action: 'view' },
    { key: 'canCreateInventory', action: 'receive' },
    { key: 'canEditInventory', action: 'edit' },
  ],
  shipping: [
    { key: 'canViewShipping', action: 'view' },
    { key: 'canCreateShipping', action: 'create' },
    { key: 'canEditShipping', action: 'edit' },
  ],
  factory: [
    { key: 'canViewFactories', action: 'view' },
    { key: 'canCreateFactories', action: 'create' },
    { key: 'canEditFactories', action: 'edit' },
  ],
  customer: [
    { key: 'canViewCustomers', action: 'view' },
    { key: 'canCreateCustomers', action: 'create' },
    { key: 'canEditCustomers', action: 'edit' },
  ],
  user: [
    { key: 'canViewUsers', action: 'view' },
    { key: 'canCreateUsers', action: 'invite' },
    { key: 'canEditUsers', action: 'edit' },
  ],
  organization: [
    { key: 'canViewPermissions', action: 'viewRoles' },
    { key: 'canViewSystemSettings', action: 'viewSettings' },
    { key: 'canEditSystemSettings', action: 'editSettings' },
  ],
} as const;

export type PermissionGroup = keyof typeof PERMISSION_GROUPS;
export type PermissionAction = (typeof PERMISSION_GROUPS)[PermissionGroup][number]['action'];
export type PermissionKey = (typeof PERMISSION_GROUPS)[keyof typeof PERMISSION_GROUPS][number]['key'];

export const PERMISSION_KEYS: PermissionKey[] = Object.values(PERMISSION_GROUPS).flatMap((group) =>
  group.map((permission) => permission.key),
);
