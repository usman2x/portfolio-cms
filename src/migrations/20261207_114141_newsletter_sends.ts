import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "cms"."enum_newsletter_issues_status" AS ENUM('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled');
  CREATE TABLE "cms"."newsletter_issues" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"post_id" uuid NOT NULL,
  	"subject" varchar,
  	"intro" varchar,
  	"status" "cms"."enum_newsletter_issues_status" DEFAULT 'draft' NOT NULL,
  	"scheduled_at" timestamp(3) with time zone,
  	"send_test" boolean DEFAULT false,
  	"recipient_count" numeric DEFAULT 0,
  	"sent_count" numeric DEFAULT 0,
  	"failed_count" numeric DEFAULT 0,
  	"started_at" timestamp(3) with time zone,
  	"finished_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"cursor" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD COLUMN "newsletter_issues_id" uuid;
  ALTER TABLE "cms"."newsletter_settings" ADD COLUMN "issue_email_subject_template" varchar DEFAULT 'New article: {title}';
  ALTER TABLE "cms"."newsletter_settings" ADD COLUMN "issue_email_intro" varchar DEFAULT 'I just published a new article.';
  ALTER TABLE "cms"."newsletter_settings" ADD COLUMN "issue_email_button_label" varchar DEFAULT 'Read the article';
  ALTER TABLE "cms"."newsletter_settings" ADD COLUMN "issue_email_footer_text" varchar DEFAULT 'You are getting this because you subscribed at themuhammadusman.com.';
  ALTER TABLE "cms"."newsletter_settings" ADD COLUMN "issue_email_auto_schedule_hours" numeric;
  ALTER TABLE "cms"."newsletter_issues" ADD CONSTRAINT "newsletter_issues_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "cms"."posts"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "newsletter_issues_post_idx" ON "cms"."newsletter_issues" USING btree ("post_id");
  CREATE INDEX "newsletter_issues_updated_at_idx" ON "cms"."newsletter_issues" USING btree ("updated_at");
  CREATE INDEX "newsletter_issues_created_at_idx" ON "cms"."newsletter_issues" USING btree ("created_at");
  ALTER TABLE "cms"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_newsletter_issues_fk" FOREIGN KEY ("newsletter_issues_id") REFERENCES "cms"."newsletter_issues"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_newsletter_issues_id_idx" ON "cms"."payload_locked_documents_rels" USING btree ("newsletter_issues_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."newsletter_issues" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."newsletter_issues" CASCADE;
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_newsletter_issues_fk";
  
  DROP INDEX "cms"."payload_locked_documents_rels_newsletter_issues_id_idx";
  ALTER TABLE "cms"."payload_locked_documents_rels" DROP COLUMN "newsletter_issues_id";
  ALTER TABLE "cms"."newsletter_settings" DROP COLUMN "issue_email_subject_template";
  ALTER TABLE "cms"."newsletter_settings" DROP COLUMN "issue_email_intro";
  ALTER TABLE "cms"."newsletter_settings" DROP COLUMN "issue_email_button_label";
  ALTER TABLE "cms"."newsletter_settings" DROP COLUMN "issue_email_footer_text";
  ALTER TABLE "cms"."newsletter_settings" DROP COLUMN "issue_email_auto_schedule_hours";
  DROP TYPE "cms"."enum_newsletter_issues_status";`)
}
