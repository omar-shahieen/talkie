import { Controller, Delete, Get, Param, Post, Req } from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { type AuthenticatedRequest } from '../auth/types/authenticated-request.type';
import { Public } from '../auth/decorators/public.decorator';

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}
  @Public()
  @Get('/:inviteCode')
  async findInvitation(@Param('inviteCode') inviteCode: string) {
    return this.invitationsService.resolveInvitationCode(inviteCode);
  }

  @Delete('/:inviteCode')
  async removeInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('inviteCode') inviteCode: string,
  ) {
    return this.invitationsService.removeInvitation(inviteCode, req.user.id);
  }
  @Post('/:inviteCode/accept')
  async acceptInvitationCode(
    @Req() req: AuthenticatedRequest,
    @Param('inviteCode') inviteCode: string,
  ) {
    return this.invitationsService.acceptInviationCode(req.user.id, inviteCode);
  }
}
