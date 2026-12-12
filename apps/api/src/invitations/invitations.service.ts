import { Injectable } from '@nestjs/common';
import { Invitation } from './entities/invitation.entity';
import { DataSource, Repository } from 'typeorm';
import { ServerMember } from '../servers/entities/server-member.entity';
import { Server } from '../servers/entities/server.entity';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '../common/exceptions/domain.exception';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(ServerMember)
    private readonly membersRepository: Repository<ServerMember>,
    @InjectRepository(Invitation)
    private readonly invitationsRepository: Repository<Invitation>,
    @InjectDataSource() private dataSource: DataSource,
  ) {}

  private validateInvite(invite: Invitation): void {
    if (invite.expiresAt && invite.expiresAt <= new Date()) {
      throw new ForbiddenException(
        'This invite code has expired and can no longer be used. Request a new one from the server owner.',
        {
          action: 'validateInvite',
          inviteCode: invite.inviteCode,
        },
      );
    }
    if (invite.maxUses && invite.maxUses <= invite.currentUses) {
      throw new ForbiddenException(
        'This invite code has reached its usage limit and can no longer be used. Request a new one from the server owner.',
        {
          action: 'validateInvite',
          inviteCode: invite.inviteCode,
        },
      );
    }
  }

  async resolveInvitationCode(inviteCode: string) {
    const invite = await this.invitationsRepository.findOne({
      where: { inviteCode },
      relations: ['server'],
    });

    if (!invite) {
      throw new NotFoundException('invite code', inviteCode, {
        inviteCode,
        message: 'This invite code does not exist or has been revoked.',
      });
    }

    this.validateInvite(invite);

    const memberCount = await this.membersRepository.count({
      where: { serverId: invite.serverId },
    });

    return {
      icon: invite.server.icon,
      name: invite.server.name,
      memberCount: memberCount,
    };
  }

  async acceptInviationCode(userId: string, inviteCode: string) {
    await this.dataSource.transaction(async (manager) => {
      // Lock only the invitation row: Postgres cannot apply FOR UPDATE to the
      // nullable side of the joins that loading the server relations needs.
      const invite = await manager.findOne(Invitation, {
        where: { inviteCode },
        lock: { mode: 'pessimistic_write' }, // This row is now locked for others
      });

      if (!invite) {
        throw new NotFoundException('invite code', inviteCode, {
          inviteCode,
          message: 'This invite code does not exist or has been revoked.',
        });
      }

      this.validateInvite(invite);

      const server = await manager.findOneOrFail(Server, {
        where: { id: invite.serverId },
        relations: ['members', 'roles'],
      });

      const existingMember = server.members.filter(
        (m) => userId === m.memberId,
      )[0];
      if (existingMember) {
        throw new BadRequestException(
          'You are already a member of this server. You do not need to use an invite code again.',
        );
      }

      const everyoneRole = server.roles.filter((role) => role.isEveryone);

      const member = manager.create(ServerMember, {
        serverId: server.id,
        memberId: userId,
        roles: everyoneRole ?? [],
      });

      await manager.save(member);

      invite.currentUses += 1;

      await manager.save(invite);
    });

    return { message: 'Invitation accepted successfully.' };
  }

  async removeInvitation(inviteCode: string, requesterId: string) {
    const invitaion = await this.invitationsRepository.findOne({
      where: {
        inviteCode,
      },
      relations: ['server'],
    });
    if (!invitaion) {
      throw new NotFoundException('invite code', inviteCode, {
        inviteCode,
        message: 'This invite code does not exist or has been revoked.',
      });
    }

    // The route has no serverId, so the guard cannot resolve it: check here.
    const isOwner = invitaion.server?.ownerId === requesterId;
    const isInviter = invitaion.inviterId === requesterId;
    if (!isOwner && !isInviter) {
      throw new ForbiddenException(
        'Only the server owner or the inviter can revoke this invite.',
        { inviteCode, requesterId },
      );
    }

    await this.invitationsRepository.softDelete({ inviteCode });

    return { message: 'Invitation revoked successfully.' };
  }
}
