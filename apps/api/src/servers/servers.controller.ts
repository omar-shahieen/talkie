import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ServersService } from './servers.service';
import { CreateServerDto } from './dto/create-server.dto';
import { UpdateServerDto } from './dto/update-server.dto';
import { DiscoverServersDto } from './dto/discover-servers.dto';
import { CreateInvitationDto } from './dto/create-invititaion.dto';
import { type AuthenticatedRequest } from '../auth/types/authenticated-request.type';
import { Permission } from '../access-control/server-permissions/serverPermissions.constants';
import { RequireServerPermissions } from '../access-control/server-permissions/requireServerPermission.decorator';
import { Public } from '../auth/decorators/public.decorator';

@Controller('servers')
export class ServersController {
  constructor(private readonly serversService: ServersService) {}

  @Post()
  create(
    @Body() createServerDto: CreateServerDto,
    @Req() req: AuthenticatedRequest,
  ) {
    createServerDto.ownerId = req.user.id;
    return this.serversService.create(createServerDto);
  }

  @Get()
  findAll() {
    return this.serversService.findAll();
  }

  @Get('mine/:userId')
  findForUser(
    @Param('userId') userId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (userId !== req.user.id) {
      throw new ForbiddenException('You can only list your own servers.');
    }
    return this.serversService.findForUser(userId);
  }

  @Public()
  @Get('discovery/public')
  discover(@Query() query: DiscoverServersDto) {
    return this.serversService.discover(query);
  }

  @Delete(':id/leave/:userId')
  leave(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (userId !== req.user.id) {
      throw new ForbiddenException('You can only leave a server yourself.');
    }
    return this.serversService.leaveServer(id, userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.serversService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateServerDto: UpdateServerDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.serversService.update(id, updateServerDto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    // Identity comes from the JWT, never from a client-supplied query param.
    return this.serversService.remove(id, req.user.id);
  }

  @Post('/:serverId/invitation')
  @RequireServerPermissions(Permission.Administrator)
  async craeteInvitation(
    @Body() payload: CreateInvitationDto,
    @Req() req: AuthenticatedRequest,
    @Param('serverId') serverId: string,
  ) {
    return this.serversService.createInviation(req.user.id, serverId, payload);
  }

  @Get('/:serverId/invitation')
  @RequireServerPermissions(Permission.Administrator)
  async findUserInvitations(
    @Req() req: AuthenticatedRequest,
    @Param('serverId') serverId: string,
  ) {
    return this.serversService.findUserInvitations(req.user.id, serverId);
  }
}
