import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateChannelDto } from './dto/create-channel.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';
import { Channel, ChannelType } from './entities/channel.entity';
import { In, Repository } from 'typeorm';
import { Permission } from '../access-control/server-permissions/serverPermissions.constants';
import { ReadState } from './entities/readState.entity';
import { ServerPermissionsService } from '../access-control/server-permissions/serverPermissions.service';
import {
  ForbiddenException,
  NotFoundException,
} from '../common/exceptions/domain.exception';
import { Server } from '../servers/entities/server.entity';
import { ServerMember } from '../servers/entities/server-member.entity';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectRepository(Channel)
    private readonly channelsRepository: Repository<Channel>,
    @InjectRepository(ReadState)
    private readonly readStatesRepository: Repository<ReadState>,
    private readonly permissionsService: ServerPermissionsService,
  ) {}

  private async assertServerOwner(serverId: string, userId: string) {
    const server = await this.channelsRepository.manager.findOneBy(Server, {
      id: serverId,
    });
    if (!server) {
      throw new NotFoundException('server', serverId, { serverId });
    }
    if (server.ownerId !== userId) {
      throw new ForbiddenException(
        'Only the server owner can manage channels.',
        { serverId, userId },
      );
    }
  }

  async isMemberOfServer(serverId: string, userId: string) {
    return this.channelsRepository.manager.existsBy(ServerMember, {
      serverId,
      memberId: userId,
    });
  }

  /** True if the user may read the channel (DM participant or can view it). */
  async canAccessChannel(channelId: string, userId: string) {
    return (
      (await this.isDmMember(channelId, userId)) ||
      (await this.isServerMember(channelId, userId))
    );
  }

  async assertCanAccessChannel(channelId: string, userId: string) {
    if (!(await this.canAccessChannel(channelId, userId))) {
      throw new ForbiddenException('You do not have access to this channel.', {
        channelId,
        userId,
      });
    }
  }

  async create(
    createChannelDto: CreateChannelDto,
    requesterId?: string,
  ): Promise<Channel> {
    if (requesterId !== undefined) {
      await this.assertServerOwner(createChannelDto.serverId, requesterId);
    }
    const channel = this.channelsRepository.create(createChannelDto);
    return this.channelsRepository.save(channel);
  }

  async findAll(): Promise<Channel[]> {
    return this.channelsRepository.find();
  }

  async findOne(id: string): Promise<Channel> {
    const channel = await this.channelsRepository.findOneBy({ id });
    if (!channel) {
      throw new NotFoundException('channel', id, {
        channelId: id,
        message: 'This channel does not exist or has been deleted.',
      });
    }
    return channel;
  }

  async update(
    id: string,
    updateChannelDto: UpdateChannelDto,
    requesterId?: string,
  ): Promise<Channel> {
    const channel = await this.findOne(id);
    if (requesterId !== undefined && channel.serverId) {
      await this.assertServerOwner(channel.serverId, requesterId);
    }
    Object.assign(channel, updateChannelDto);
    return this.channelsRepository.save(channel);
  }

  async remove(id: string, requesterId?: string): Promise<void> {
    const channel = await this.findOne(id);
    if (requesterId !== undefined && channel.serverId) {
      await this.assertServerOwner(channel.serverId, requesterId);
    }
    await this.channelsRepository.remove(channel);
  }

  async ackChannel(channelId: string, userId: string, messageId: string) {
    let readState = await this.readStatesRepository.findOne({
      where: { channelId, userId },
    });

    if (!readState) {
      readState = this.readStatesRepository.create({
        channelId,
        userId,
      });
    }
    readState.lastReadMessageId = messageId;
    readState.lastReadAt = new Date();

    return this.readStatesRepository.save(readState);
  }

  async findVisibleByServer(serverId: string, userId: string) {
    const channels = await this.channelsRepository.findBy({ serverId });

    // Pre-fetch all read states for this user in this server to avoid N+1 queries
    const channelIds = channels.map((c) => c.id);
    const readStates = await this.readStatesRepository.find({
      where: { userId, channelId: In(channelIds) },
    });
    const readStateMap = new Map(readStates.map((rs) => [rs.channelId, rs]));

    const visibilityAndUnread = await Promise.all(
      channels.map(async (channel) => {
        try {
          const permissions = await this.permissionsService.resolveForChannel(
            userId,
            serverId,
            channel.id,
          );

          const isVisible = permissions.has(Permission.ViewChannel);
          if (!isVisible) return { channel, visible: false };

          // 1. Get user's read state for this channel from our pre-fetched map
          const readState = readStateMap.get(channel.id);

          // 2. Determine unread status using the channel's lastMessageId
          // If there is a last message, AND (they have no read state OR their read state doesn't match the last message)
          // Note: This relies on string comparison of IDs, or assuming if they aren't equal, it's unread.
          // For exact chronological comparisons you might still need the message dates, but ID equality is a fast heuristic.
          const hasUnread =
            channel.lastMessageId !== null &&
            (!readState ||
              readState.lastReadMessageId !== channel.lastMessageId);

          // Return the channel with the computed unread property
          return { channel: { ...channel, hasUnread }, visible: true };
        } catch {
          return { channel, visible: false };
        }
      }),
    );

    return visibilityAndUnread
      .filter((entry) => entry.visible)
      .map((entry) => entry.channel);
  }

  async isDmMember(channelId: string, userId: string) {
    const channel = await this.channelsRepository.findOne({
      where: {
        id: channelId,
        dmMembers: { userId },
      },
      select: ['id'],
    });

    return channel && channel.type === ChannelType.DM ? true : false;
  }
  async isServerMember(channelId: string, userId: string) {
    const channel = await this.channelsRepository.findOne({
      where: {
        id: channelId,
      },
      relations: ['dmMembers'],
    });

    if (!channel || channel.type === ChannelType.DM || !channel.serverId)
      return false;

    try {
      // For Server channels: Evaluate their permission to view the channel
      const permissions = await this.permissionsService.resolveForChannel(
        userId,
        channel.serverId,
        channel.id,
      );
      return permissions.has(Permission.ViewChannel);
    } catch {
      return false;
    }
  }
}
