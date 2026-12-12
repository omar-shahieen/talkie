import { ChannelsService } from './channels.service';
import { ChannelType } from './entities/channel.entity';

describe('ChannelsService authorization', () => {
  const channelsRepo = {
    create: jest.fn((v) => v),
    save: jest.fn((v) => Promise.resolve(v)),
    findOneBy: jest.fn(),
    remove: jest.fn(),
    findOne: jest.fn(),
    manager: { findOneBy: jest.fn(), existsBy: jest.fn() },
  };
  const service = new ChannelsService(
    channelsRepo as never,
    {} as never,
    { resolveForChannel: jest.fn() } as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('rejects channel creation by a non-owner', async () => {
    channelsRepo.manager.findOneBy.mockResolvedValue({
      id: 's1',
      ownerId: 'o',
    });
    await expect(
      service.create({ name: 'x', serverId: 's1' }, 'intruder'),
    ).rejects.toThrow(/owner/i);
    expect(channelsRepo.save).not.toHaveBeenCalled();
  });

  it('allows the owner to create, update and delete', async () => {
    channelsRepo.manager.findOneBy.mockResolvedValue({
      id: 's1',
      ownerId: 'o',
    });
    channelsRepo.findOneBy.mockResolvedValue({ id: 'c1', serverId: 's1' });
    await expect(
      service.create({ name: 'x', serverId: 's1' }, 'o'),
    ).resolves.toBeDefined();
    await expect(
      service.update('c1', { name: 'y' }, 'o'),
    ).resolves.toBeDefined();
    await expect(service.remove('c1', 'o')).resolves.toBeUndefined();
  });

  it('rejects update/delete by a non-owner', async () => {
    channelsRepo.manager.findOneBy.mockResolvedValue({
      id: 's1',
      ownerId: 'o',
    });
    channelsRepo.findOneBy.mockResolvedValue({ id: 'c1', serverId: 's1' });
    await expect(service.update('c1', { name: 'y' }, 'x')).rejects.toThrow();
    await expect(service.remove('c1', 'x')).rejects.toThrow();
    expect(channelsRepo.remove).not.toHaveBeenCalled();
  });

  it('denies channel access to non-members', async () => {
    channelsRepo.findOne.mockResolvedValue(null);
    await expect(service.assertCanAccessChannel('c1', 'u')).rejects.toThrow(
      /access/i,
    );
    expect(ChannelType.DM).toBeDefined();
  });
});
