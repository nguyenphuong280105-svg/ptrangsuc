import { SetMetadata } from '@nestjs/common';
import { ADMIN_ROLE_METADATA, AdminRole } from './admin-auth.constants';

export const AdminRoles = (...roles: AdminRole[]) => SetMetadata(ADMIN_ROLE_METADATA, roles);
