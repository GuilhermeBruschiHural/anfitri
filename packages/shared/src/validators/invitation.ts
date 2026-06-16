import { UserRole } from '@imobia/database';
import { z } from 'zod';

/** Papéis que podem ser convidados (OWNER é único e definido no signup inicial). */
export const INVITABLE_ROLES: { value: UserRole; label: string }[] = [
  { value: UserRole.ADMIN, label: 'Administrador' },
  { value: UserRole.BROKER, label: 'Corretor' },
];

export const ROLE_LABEL: Record<UserRole, string> = {
  [UserRole.OWNER]: 'Dono',
  [UserRole.ADMIN]: 'Administrador',
  [UserRole.BROKER]: 'Corretor',
};

export const createInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  role: z
    .nativeEnum(UserRole)
    .refine((r) => r !== UserRole.OWNER, 'Não é possível convidar como Dono'),
});

export type CreateInvitationData = z.output<typeof createInvitationSchema>;
