import { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { Server, ServerOptions } from 'socket.io';
import { LoggingService } from '../../logging/logging.service';
import { getRedisCacheUrl } from '../config/connection-urls';
import { attachErrorLogging } from '../config/redis-clients';
import { ioRedisOptionsFromUrl } from '../config/redis-url';

/**
 * Socket.IO adapter backed by Redis Pub/Sub so WebSocket rooms, presence,
 * and broadcasts work across multiple API replicas.
 */
export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private pubClient?: Redis;
  private subClient?: Redis;

  constructor(
    app: INestApplicationContext,
    private readonly config: ConfigService,
    private readonly logging: LoggingService,
  ) {
    super(app);
  }

  async connectToRedis(): Promise<void> {
    const opts = ioRedisOptionsFromUrl(getRedisCacheUrl(this.config));
    this.pubClient = new Redis({ ...opts, lazyConnect: true });
    this.subClient = this.pubClient.duplicate();

    attachErrorLogging(this.pubClient, 'SocketIORedisPub', this.logging);
    attachErrorLogging(this.subClient, 'SocketIORedisSub', this.logging);

    await Promise.all([this.pubClient.connect(), this.subClient.connect()]);
    this.adapterConstructor = createAdapter(this.pubClient, this.subClient);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }

  override async close(
    server: Parameters<IoAdapter['close']>[0],
  ): Promise<void> {
    await super.close(server);
    await Promise.allSettled([this.pubClient?.quit(), this.subClient?.quit()]);
  }
}
