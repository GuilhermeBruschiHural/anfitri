import { Controller, Get, Param } from '@nestjs/common';
import { InvitationService, type PublicInvitation } from './invitation.service';

/**
 * Endpoint público (sem sessão): a tela de signup consulta o convite por token
 * para exibir e-mail/organização. Não expõe dados além do necessário.
 */
@Controller('api/invitations')
export class InvitationPublicController {
  constructor(private readonly invitations: InvitationService) {}

  @Get(':token')
  getByToken(@Param('token') token: string): Promise<PublicInvitation> {
    return this.invitations.getByToken(token);
  }
}
