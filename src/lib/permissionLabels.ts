
// Permission keys grouped by feature, in sidebar order (docs/requirements/MULTI_TENANT_RBAC.md §4.3).
// Which role holds which key is stored in the database table role_permissions.
// `action` names the text of organization:roles.action shown in the role overview, e.g. 查看、新增、編輯.
export const PERMISSION_GROUPS = {
  product: [
    { key: 'canViewProducts', label: '查看產品', action: 'view' },
    { key: 'canCreateProducts', label: '新增產品', action: 'create' },
    { key: 'canEditProducts', label: '編輯產品', action: 'edit' },
  ],
  order: [
    { key: 'canViewOrders', label: '查看訂單', action: 'view' },
    { key: 'canCreateOrders', label: '新增訂單', action: 'create' },
    { key: 'canEditOrders', label: '編輯訂單', action: 'edit' },
  ],
  purchase: [
    { key: 'canViewPurchases', label: '查看採購', action: 'view' },
    { key: 'canCreatePurchases', label: '新增採購', action: 'create' },
    { key: 'canEditPurchases', label: '編輯採購', action: 'edit' },
  ],
  shelf: [
    { key: 'canViewShelves', label: '查看貨架', action: 'view' },
    { key: 'canCreateShelves', label: '新增貨架', action: 'create' },
    { key: 'canEditShelves', label: '編輯貨架', action: 'edit' },
  ],
  inventory: [
    { key: 'canViewInventory', label: '查看庫存', action: 'view' },
    { key: 'canCreateInventory', label: '入庫', action: 'receive' },
    { key: 'canEditInventory', label: '編輯庫存', action: 'edit' },
  ],
  shipping: [
    { key: 'canViewShipping', label: '查看出貨', action: 'view' },
    { key: 'canCreateShipping', label: '新增出貨', action: 'create' },
    { key: 'canEditShipping', label: '編輯出貨', action: 'edit' },
  ],
  factory: [
    { key: 'canViewFactories', label: '查看工廠', action: 'view' },
    { key: 'canCreateFactories', label: '新增工廠', action: 'create' },
    { key: 'canEditFactories', label: '編輯工廠', action: 'edit' },
  ],
  customer: [
    { key: 'canViewCustomers', label: '查看客戶', action: 'view' },
    { key: 'canCreateCustomers', label: '新增客戶', action: 'create' },
    { key: 'canEditCustomers', label: '編輯客戶', action: 'edit' },
  ],
  user: [
    { key: 'canViewUsers', label: '查看用戶', action: 'view' },
    { key: 'canCreateUsers', label: '邀請用戶', action: 'invite' },
    { key: 'canEditUsers', label: '編輯用戶', action: 'edit' },
  ],
  organization: [
    { key: 'canViewPermissions', label: '查看角色說明', action: 'viewRoles' },
    { key: 'canViewSystemSettings', label: '查看組織設定', action: 'viewSettings' },
    { key: 'canEditSystemSettings', label: '編輯組織設定', action: 'editSettings' },
  ],
} as const;

export type PermissionGroup = keyof typeof PERMISSION_GROUPS;
export type PermissionAction = (typeof PERMISSION_GROUPS)[PermissionGroup][number]['action'];
export type PermissionKey = (typeof PERMISSION_GROUPS)[keyof typeof PERMISSION_GROUPS][number]['key'];

export const PERMISSION_KEYS: PermissionKey[] = Object.values(PERMISSION_GROUPS).flatMap((group) =>
  group.map((permission) => permission.key),
);

// Keys that only appear in edit history from before the fixed roles
const LEGACY_PERMISSION_LABELS: Record<string, string> = {
  canDeleteProducts: '刪除產品',
  canEditPermissions: '編輯權限',
  canManageOrganization: '管理組織',
  canManageUsers: '管理用戶',
  canManageRoles: '管理角色',
};

// Flat key → label lookup, e.g. for showing permission changes in the edit history
export const PERMISSION_LABELS: Record<string, string> = {
  ...LEGACY_PERMISSION_LABELS,
  ...Object.fromEntries(
    Object.values(PERMISSION_GROUPS).flatMap((group) => group.map((permission) => [permission.key, permission.label])),
  ),
};
