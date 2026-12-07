import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "cms"."enum_handbook_requests_status" AS ENUM('new', 'contacted', 'closed', 'spam');
  CREATE TYPE "cms"."enum_subscribers_status" AS ENUM('pending', 'confirmed', 'unsubscribed', 'spam');
  CREATE TABLE "cms"."handbook_requests" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"email" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"company" varchar,
  	"role" varchar,
  	"working_on" varchar,
  	"wants_snapshot" boolean DEFAULT false,
  	"wants_newsletter" boolean DEFAULT false,
  	"status" "cms"."enum_handbook_requests_status" DEFAULT 'new' NOT NULL,
  	"email_sent" boolean DEFAULT false,
  	"download_token" varchar,
  	"link_expires_at" timestamp(3) with time zone,
  	"download_count" numeric DEFAULT 0,
  	"first_downloaded_at" timestamp(3) with time zone,
  	"last_downloaded_at" timestamp(3) with time zone,
  	"source_url" varchar,
  	"user_agent" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cms"."subscribers" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"email" varchar NOT NULL,
  	"status" "cms"."enum_subscribers_status" DEFAULT 'pending' NOT NULL,
  	"source" varchar,
  	"confirmation_sent_at" timestamp(3) with time zone,
  	"confirmed_at" timestamp(3) with time zone,
  	"unsubscribed_at" timestamp(3) with time zone,
  	"confirm_token" varchar,
  	"unsubscribe_token" varchar,
  	"source_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cms"."downloads" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "cms"."handbook_settings" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"file_id" uuid,
  	"link_valid_days" numeric DEFAULT 30 NOT NULL,
  	"email_subject" varchar DEFAULT 'Your post-quantum cryptography handbook' NOT NULL,
  	"email_intro" varchar DEFAULT 'Thanks for requesting the post-quantum cryptography handbook. Your download link is below.' NOT NULL,
  	"book_call_url" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "handbook_requests_id" uuid;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "subscribers_id" uuid;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "downloads_id" uuid;
  ALTER TABLE "cms"."handbook_settings" ADD CONSTRAINT "handbook_settings_file_id_downloads_id_fk" FOREIGN KEY ("file_id") REFERENCES "cms"."downloads"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "handbook_requests_email_idx" ON "cms"."handbook_requests" USING btree ("email");
  CREATE UNIQUE INDEX "handbook_requests_download_token_idx" ON "cms"."handbook_requests" USING btree ("download_token");
  CREATE INDEX "handbook_requests_updated_at_idx" ON "cms"."handbook_requests" USING btree ("updated_at");
  CREATE INDEX "handbook_requests_created_at_idx" ON "cms"."handbook_requests" USING btree ("created_at");
  CREATE UNIQUE INDEX "subscribers_email_idx" ON "cms"."subscribers" USING btree ("email");
  CREATE UNIQUE INDEX "subscribers_confirm_token_idx" ON "cms"."subscribers" USING btree ("confirm_token");
  CREATE UNIQUE INDEX "subscribers_unsubscribe_token_idx" ON "cms"."subscribers" USING btree ("unsubscribe_token");
  CREATE INDEX "subscribers_updated_at_idx" ON "cms"."subscribers" USING btree ("updated_at");
  CREATE INDEX "subscribers_created_at_idx" ON "cms"."subscribers" USING btree ("created_at");
  CREATE INDEX "downloads_updated_at_idx" ON "cms"."downloads" USING btree ("updated_at");
  CREATE INDEX "downloads_created_at_idx" ON "cms"."downloads" USING btree ("created_at");
  CREATE UNIQUE INDEX "downloads_filename_idx" ON "cms"."downloads" USING btree ("filename");
  CREATE INDEX "handbook_settings_file_idx" ON "cms"."handbook_settings" USING btree ("file_id");
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_handbook_requests_fk" FOREIGN KEY ("handbook_requests_id") REFERENCES "cms"."handbook_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subscribers_fk" FOREIGN KEY ("subscribers_id") REFERENCES "cms"."subscribers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_downloads_fk" FOREIGN KEY ("downloads_id") REFERENCES "cms"."downloads"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_handbook_requests_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("handbook_requests_id");
  CREATE INDEX "payload_locked_documents_rels_subscribers_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("subscribers_id");
  CREATE INDEX "payload_locked_documents_rels_downloads_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("downloads_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."handbook_requests" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."subscribers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."downloads" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."handbook_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."handbook_requests" CASCADE;
  DROP TABLE "cms"."subscribers" CASCADE;
  DROP TABLE "cms"."downloads" CASCADE;
  DROP TABLE "cms"."handbook_settings" CASCADE;
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_handbook_requests_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_subscribers_fk";
  
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_downloads_fk";
  
  DROP INDEX "cms"."payload_locked_documents_rels_handbook_requests_id_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_subscribers_id_idx";
  DROP INDEX "cms"."payload_locked_documents_rels_downloads_id_idx";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "handbook_requests_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "subscribers_id";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "downloads_id";
  DROP TYPE "cms"."enum_handbook_requests_status";
  DROP TYPE "cms"."enum_subscribers_status";`)
}
