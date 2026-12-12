import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ChannelsService } from './channels.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';
import { type AuthenticatedRequest } from '../auth/types/authenticated-request.type';

@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @Post()
  create(
    @Body() createChannelDto: CreateChannelDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.channelsService.create(createChannelDto, req.user.id);
  }

  @Get()
  findAll() {
    return this.channelsService.findAll();
  }

  @Get('server/:serverId/visible/:userId')
  findVisibleByServer(
    @Param('serverId') serverId: string,
    @Param('userId') userId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    if (userId !== req.user.id) {
      throw new ForbiddenException('You can only list your own channels.');
    }
    return this.channelsService.findVisibleByServer(serverId, userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.channelsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateChannelDto: UpdateChannelDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.channelsService.update(id, updateChannelDto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.channelsService.remove(id, req.user.id);
  }

  @Post('/:channelId/ack')
  ackChannel(
    @Param('channelId') channelId: string,
    @Body('messageId') messageId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.channelsService.ackChannel(channelId, req.user.id, messageId);
  }
}
