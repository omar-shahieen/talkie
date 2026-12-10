import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796907931654 implements MigrationInterface {
  name = 'InitialSchema1796907931654';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "firstName" character varying NOT NULL, "lastName" character varying, "email" character varying NOT NULL, "username" character varying NOT NULL, "avatar" character varying, "password" character varying, "googleId" character varying, "currentJwtToken" character varying, "isTfaEnabled" boolean NOT NULL DEFAULT false, "tfaSecret" character varying, "status_preference" "public"."users_status_preference_enum", "dnd_until" TIMESTAMP, "appRole" "public"."users_approle_enum" NOT NULL DEFAULT 'user', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "UQ_f382af58ab36057334fb262efd5" UNIQUE ("googleId"), CONSTRAINT "UQ_df85724526ba7edd96d0cb12f5c" UNIQUE ("currentJwtToken"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "auditLog" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "action" character varying NOT NULL, "payload" jsonb NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_34466746a1486ee722a21b63287" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "roles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "position" integer NOT NULL DEFAULT '0', "permissions" character varying(20) NOT NULL DEFAULT '0', "isEveryone" boolean NOT NULL DEFAULT false, "serverId" uuid NOT NULL, CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "channel_overwrites" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "channelId" uuid NOT NULL, "targetId" uuid NOT NULL, "targetType" "public"."channel_overwrites_targettype_enum" NOT NULL, "allow" character varying(20) NOT NULL DEFAULT '0', "deny" character varying(20) NOT NULL DEFAULT '0', CONSTRAINT "PK_b9e61ed10d25962ebe353fd8d73" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "channel_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "channelId" uuid NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "UQ_f21aaa9a3ea3b8c45a686a8b4f0" UNIQUE ("channelId", "userId"), CONSTRAINT "PK_95976b619edca48aed364c70c36" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "channels" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" "public"."channels_type_enum" NOT NULL DEFAULT 'SERVER_TEXT', "name" character varying, "serverId" uuid, "lastMessageId" uuid, CONSTRAINT "PK_bc603823f3f741359c2339389f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "server_members" ("memberId" character varying NOT NULL, "serverId" uuid NOT NULL, CONSTRAINT "PK_f80998add333ae429597ce80de8" PRIMARY KEY ("memberId", "serverId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "inviteCode" character varying NOT NULL, "serverId" uuid NOT NULL, "inviterId" uuid NOT NULL, "currentUses" integer NOT NULL DEFAULT '0', "maxUses" integer, "expiresAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_b00bd6342a2586132b792e93ae3" UNIQUE ("inviteCode"), CONSTRAINT "PK_5dec98cfdfd562e4ad3648bbb07" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "servers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "ownerId" character varying NOT NULL, "isPublic" boolean NOT NULL DEFAULT false, "icon" character varying NOT NULL DEFAULT '', "description" character varying, "category" character varying, "tags" text, CONSTRAINT "PK_c0947efd9f3db2dcc010164d20b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "recipientId" uuid NOT NULL, "senderId" uuid NOT NULL, "serverId" uuid, "channelId" uuid, "content" character varying NOT NULL, "link" character varying NOT NULL, "type" "public"."notifications_type_enum" NOT NULL, "isRead" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "message_attachments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "messageId" uuid NOT NULL, "url" text NOT NULL, "fileName" character varying, "mimeType" character varying, "sizeBytes" integer, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e5085d973567c61e9306f10f95b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "message_reactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "messageId" uuid NOT NULL, "userId" character varying NOT NULL, "emoji" character varying(64) NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_ddd819b0d57d406abdc573c6cdf" UNIQUE ("messageId", "userId", "emoji"), CONSTRAINT "PK_654a9f0059ff93a8f156be66a5b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "content" text NOT NULL, "authorId" uuid NOT NULL, "channelId" uuid NOT NULL, "parentMessageId" character varying, "threadRootMessageId" character varying, "isDeleted" boolean NOT NULL DEFAULT false, "editedAt" TIMESTAMP WITH TIME ZONE, "deletedAt" TIMESTAMP WITH TIME ZONE, "deletedForEveryone" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "friend_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sender_id" uuid NOT NULL, "receiver_id" uuid NOT NULL, "status" character varying NOT NULL DEFAULT 'pending', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_3827ba86ce64ecb4b90c92eeea6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_4c33ef2d7043d4b1b3142a4985" ON "friend_requests" ("sender_id", "receiver_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "friendships" ("user_id_1" uuid NOT NULL, "user_id_2" uuid NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d982028080801d1873edde50b78" PRIMARY KEY ("user_id_1", "user_id_2"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "read_states" ("userId" uuid NOT NULL, "channelId" uuid NOT NULL, "lastReadMessageId" uuid, "lastReadAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_85232628d8a947df6b26009a613" PRIMARY KEY ("userId", "channelId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "member_roles" ("memberId" character varying NOT NULL, "serverId" uuid NOT NULL, "roleId" uuid NOT NULL, CONSTRAINT "PK_fcf69959f1203381ed7e81c4945" PRIMARY KEY ("memberId", "serverId", "roleId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_12ab33652a9c48f39fee7d9912" ON "member_roles" ("memberId", "serverId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_644bb76e4fff74a74d6797a25b" ON "member_roles" ("roleId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" ADD CONSTRAINT "FK_7ac3d5b480100e412548d8bc730" FOREIGN KEY ("serverId") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "channel_overwrites" ADD CONSTRAINT "FK_0510e6dd363b3a647b797e7e382" FOREIGN KEY ("channelId") REFERENCES "channels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "channel_members" ADD CONSTRAINT "FK_db73d12c31aa45d249f6efeaa01" FOREIGN KEY ("channelId") REFERENCES "channels"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "channels" ADD CONSTRAINT "FK_c8977548e8603ffa96cfeb31cd0" FOREIGN KEY ("serverId") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_members" ADD CONSTRAINT "FK_dbc9b3681e9df9ee7c6d39ae122" FOREIGN KEY ("serverId") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_5add638b7f5960578d44d344722" FOREIGN KEY ("serverId") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_925ca5a02bf01ec03252a3050fd" FOREIGN KEY ("inviterId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_attachments" ADD CONSTRAINT "FK_5b4f24737fcb6b35ffdd4d16e13" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_reactions" ADD CONSTRAINT "FK_7623d77216e8457a552490259e0" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "messages" ADD CONSTRAINT "FK_fad0fd6def6fa89f66dcf5aaca5" FOREIGN KEY ("channelId") REFERENCES "channels"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "friend_requests" ADD CONSTRAINT "FK_c034dd387df6cd4ce9aaebdd480" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "friend_requests" ADD CONSTRAINT "FK_781744f1014838837741581a8b7" FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" ADD CONSTRAINT "FK_e2643bb5d2d6b3ef70a1c1cbef3" FOREIGN KEY ("user_id_1") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" ADD CONSTRAINT "FK_113a0d8673a825691ca495f1219" FOREIGN KEY ("user_id_2") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "member_roles" ADD CONSTRAINT "FK_12ab33652a9c48f39fee7d9912c" FOREIGN KEY ("memberId", "serverId") REFERENCES "server_members"("memberId","serverId") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "member_roles" ADD CONSTRAINT "FK_644bb76e4fff74a74d6797a25b3" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "member_roles" DROP CONSTRAINT "FK_644bb76e4fff74a74d6797a25b3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "member_roles" DROP CONSTRAINT "FK_12ab33652a9c48f39fee7d9912c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" DROP CONSTRAINT "FK_113a0d8673a825691ca495f1219"`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" DROP CONSTRAINT "FK_e2643bb5d2d6b3ef70a1c1cbef3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "friend_requests" DROP CONSTRAINT "FK_781744f1014838837741581a8b7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "friend_requests" DROP CONSTRAINT "FK_c034dd387df6cd4ce9aaebdd480"`,
    );
    await queryRunner.query(
      `ALTER TABLE "messages" DROP CONSTRAINT "FK_fad0fd6def6fa89f66dcf5aaca5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_reactions" DROP CONSTRAINT "FK_7623d77216e8457a552490259e0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_attachments" DROP CONSTRAINT "FK_5b4f24737fcb6b35ffdd4d16e13"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_925ca5a02bf01ec03252a3050fd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_5add638b7f5960578d44d344722"`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_members" DROP CONSTRAINT "FK_dbc9b3681e9df9ee7c6d39ae122"`,
    );
    await queryRunner.query(
      `ALTER TABLE "channels" DROP CONSTRAINT "FK_c8977548e8603ffa96cfeb31cd0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "channel_members" DROP CONSTRAINT "FK_db73d12c31aa45d249f6efeaa01"`,
    );
    await queryRunner.query(
      `ALTER TABLE "channel_overwrites" DROP CONSTRAINT "FK_0510e6dd363b3a647b797e7e382"`,
    );
    await queryRunner.query(
      `ALTER TABLE "roles" DROP CONSTRAINT "FK_7ac3d5b480100e412548d8bc730"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_644bb76e4fff74a74d6797a25b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_12ab33652a9c48f39fee7d9912"`,
    );
    await queryRunner.query(`DROP TABLE "member_roles"`);
    await queryRunner.query(`DROP TABLE "read_states"`);
    await queryRunner.query(`DROP TABLE "friendships"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4c33ef2d7043d4b1b3142a4985"`,
    );
    await queryRunner.query(`DROP TABLE "friend_requests"`);
    await queryRunner.query(`DROP TABLE "messages"`);
    await queryRunner.query(`DROP TABLE "message_reactions"`);
    await queryRunner.query(`DROP TABLE "message_attachments"`);
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TABLE "servers"`);
    await queryRunner.query(`DROP TABLE "invitations"`);
    await queryRunner.query(`DROP TABLE "server_members"`);
    await queryRunner.query(`DROP TABLE "channels"`);
    await queryRunner.query(`DROP TABLE "channel_members"`);
    await queryRunner.query(`DROP TABLE "channel_overwrites"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(`DROP TABLE "auditLog"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
