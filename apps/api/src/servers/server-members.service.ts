import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ForbiddenException } from '../common/exceptions/domain.exception';
import { PresenceService } from '../presence/presence.service';
import { User } from '../users/entities/user.entity';
import { ServerMember } from './entities/server-member.entity';
import { Server } from './entities/server.entity';

@Injectable()
export class ServerMembersService {
  constructor(
    @InjectRepository(ServerMember)
    private readonly membersRepository: Repository<ServerMember>,
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly presenceService: PresenceService,
  ) {}

  async findMembers(serverId: string, requesterId: string) {
    const memberships = await this.membersRepository.find({
      where: { serverId },
      relations: ['roles'],
    });

    if (!memberships.some((member) => member.memberId === requesterId)) {
      throw new ForbiddenException(
        'You must be a member of this server to see its members.',
        { action: 'findMembers', serverId, userId: requesterId },
      );
    }

    const server = await this.serversRepository.findOneByOrFail({
      id: serverId,
    });
    const users = await this.usersRepository.find({
      where: { id: In(memberships.map((member) => member.memberId)) },
      select: ['id', 'username', 'firstName', 'lastName', 'avatar'],
    });
    const rolesById = new Map(
      memberships.map((member) => [member.memberId, member.roles]),
    );

    return Promise.all(
      users.map(async (user) => ({
        id: user.id,
        name: [user.firstName, user.lastName].filter(Boolean).join(' '),
        username: user.username,
        avatar: user.avatar,
        isOwner: user.id === server.ownerId,
        roles: (rolesById.get(user.id) ?? [])
          .filter((role) => !role.isEveryone)
          .map((role) => role.name),
        status: await this.presenceService.getEffectiveStatus(user.id),
      })),
    );
  }
}
