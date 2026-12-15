import { BusinessSettings, RolePermissions, UserRole } from '../types/crm';

export function getActivePermissions(role: UserRole, settings: BusinessSettings): RolePermissions {
  return settings.permissions[role];
}

export function maskPhoneIfRestricted(phone: string, allowed: boolean): string {
  if (allowed) return phone;
  if (!phone || phone.length < 6) return 'Restricted';
  return `${phone.slice(0, 5)} •••• ${phone.slice(-2)}`;
}
