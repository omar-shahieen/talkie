import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { MessagesService } from './messages.service';
import {
  HardDeleteMessageJobData,
  MessageRetentionJobName,
} from './dtos/hard-delete-message-job.dto';
import { MESSAGE_QUEUE } from './message.constant';

@Processor(MESSAGE_QUEUE)
export class MessageRetentionConsumer extends WorkerHost {
  constructor(private readonly messagesService: MessagesService) {
    super();
  }

  async process(
    job: Job<HardDeleteMessageJobData, void, MessageRetentionJobName>,
  ) {
    switch (job.name) {
      case 'hard-delete-message':
        await this.messagesService.hardDeleteSoftDeletedMessage(
          job.data.messageId,
        );
        return;
      default:
        throw new Error(`Unknown message retention job: ${String(job.name)}`);
    }
  }
}
