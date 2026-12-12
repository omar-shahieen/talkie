import { Controller, Get, Param, ParseUUIDPipe, Req } from '@nestjs/common';
import { type AuthenticatedRequest } from '../auth/types/authenticated-request.type';
import { ServerMembersService } from './server-members.service';

@Controller('servers')
export class ServerMembersController {
  constructor(private readonly serverMembersService: ServerMembersService) {}

  @Get(':id/members')
  findMembers(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.serverMembersService.findMembers(id, req.user.id);
  }
}
