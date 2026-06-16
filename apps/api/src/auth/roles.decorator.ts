import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@imobia/database';

export const ROLES_KEY = 'roles';

/** Restringe um handler/controller a determinados papéis (usar junto do RolesGuard). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
