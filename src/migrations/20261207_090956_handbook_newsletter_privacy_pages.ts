import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "cms"."handbook_page_audience" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "cms"."handbook_page_contents" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "cms"."handbook_page" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"seo_title" varchar DEFAULT 'Post-quantum cryptography handbook' NOT NULL,
  	"seo_description" varchar DEFAULT 'A practical handbook for moving TLS, VPNs, code signing and data at rest to post-quantum cryptography. Free to download.' NOT NULL,
  	"eyebrow" varchar DEFAULT 'Free handbook',
  	"title" varchar DEFAULT 'Post-quantum cryptography handbook' NOT NULL,
  	"lead" varchar DEFAULT 'A practical guide to getting your systems ready for post-quantum cryptography: what changes, which deadlines matter, and how to test your own endpoints.' NOT NULL,
  	"cover_id" uuid,
  	"cover_alt" varchar DEFAULT 'Cover of the post-quantum cryptography handbook',
  	"audience_title" varchar DEFAULT 'Who it is for',
  	"contents_title" varchar DEFAULT 'What is inside',
  	"author_line" varchar DEFAULT 'Written by Muhammad Usman, software architect.',
  	"form_title" varchar DEFAULT 'Get the handbook',
  	"form_description" varchar DEFAULT 'I will email you a download link.',
  	"form_email_label" varchar DEFAULT 'Work email',
  	"form_name_label" varchar DEFAULT 'Name',
  	"form_company_label" varchar DEFAULT 'Company',
  	"form_role_label" varchar DEFAULT 'Role',
  	"form_working_on_label" varchar DEFAULT 'What are you working on that made you want this?',
  	"form_snapshot_label" varchar DEFAULT 'I''d like a free readiness snapshot of our endpoints',
  	"form_newsletter_label" varchar DEFAULT 'Also send me the newsletter (you will confirm by email)',
  	"form_submit_label" varchar DEFAULT 'Email me the handbook',
  	"form_submitting_label" varchar DEFAULT 'Sending…',
  	"form_consent_text" varchar DEFAULT 'I use these details to send the handbook and, if you ask, to follow up. No spam, no sharing.',
  	"form_error_message" varchar DEFAULT 'Your request could not be sent. Please try again.',
  	"success_title" varchar DEFAULT 'Check your inbox',
  	"success_message" varchar DEFAULT 'The download link is on its way. If it has not arrived in a few minutes, check your spam folder.',
  	"success_book_call_text" varchar DEFAULT 'Want help applying it to your systems?',
  	"success_book_call_label" varchar DEFAULT 'Book a call',
  	"link_notices_expired" varchar DEFAULT 'That download link has expired. Request the handbook again and I will send a fresh one.',
  	"link_notices_invalid" varchar DEFAULT 'That download link is not valid. Request the handbook again below.',
  	"link_notices_unavailable" varchar DEFAULT 'The handbook is being updated. Please try your link again later.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "cms"."newsletter_settings" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"title" varchar DEFAULT 'Get new articles by email',
  	"description" varchar DEFAULT 'Software engineering, architecture and security, a few times a month at most. Unsubscribe any time.',
  	"email_label" varchar DEFAULT 'Email address',
  	"button_label" varchar DEFAULT 'Subscribe',
  	"submitting_label" varchar DEFAULT 'Subscribing…',
  	"success_message" varchar DEFAULT 'Almost done: check your inbox and confirm your subscription.',
  	"error_message" varchar DEFAULT 'That did not work. Please try again.',
  	"popup_enabled" boolean DEFAULT true,
  	"popup_scroll_depth" numeric DEFAULT 50,
  	"popup_dismiss_days" numeric DEFAULT 30,
  	"popup_title" varchar DEFAULT 'Enjoying this article?',
  	"popup_description" varchar DEFAULT 'Get the next one by email.',
  	"status_page_confirmed_title" varchar DEFAULT 'You are subscribed',
  	"status_page_confirmed_message" varchar DEFAULT 'Thanks for confirming. New articles will arrive in your inbox.',
  	"status_page_unsubscribed_title" varchar DEFAULT 'You are unsubscribed',
  	"status_page_unsubscribed_message" varchar DEFAULT 'You will not receive any more newsletter emails.',
  	"status_page_invalid_title" varchar DEFAULT 'That link did not work',
  	"status_page_invalid_message" varchar DEFAULT 'The link is not valid or has already been used. You can subscribe again below.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "cms"."privacy_page_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" varchar NOT NULL
  );
  
  CREATE TABLE "cms"."privacy_page" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"seo_title" varchar DEFAULT 'Privacy',
  	"seo_description" varchar DEFAULT 'What the contact, handbook and newsletter forms collect, why, for how long, and how to remove it.',
  	"title" varchar DEFAULT 'Privacy' NOT NULL,
  	"intro" varchar DEFAULT 'This site has no accounts and no login. It only collects what you type into its three forms: contact, handbook request and newsletter.',
  	"last_updated" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "cms"."handbook_page_audience" ADD CONSTRAINT "handbook_page_audience_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."handbook_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."handbook_page_contents" ADD CONSTRAINT "handbook_page_contents_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."handbook_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."handbook_page" ADD CONSTRAINT "handbook_page_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "cms"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cms"."privacy_page_sections" ADD CONSTRAINT "privacy_page_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "cms"."privacy_page"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "handbook_page_audience_order_idx" ON "cms"."handbook_page_audience" USING btree ("_order");
  CREATE INDEX "handbook_page_audience_parent_id_idx" ON "cms"."handbook_page_audience" USING btree ("_parent_id");
  CREATE INDEX "handbook_page_contents_order_idx" ON "cms"."handbook_page_contents" USING btree ("_order");
  CREATE INDEX "handbook_page_contents_parent_id_idx" ON "cms"."handbook_page_contents" USING btree ("_parent_id");
  CREATE INDEX "handbook_page_cover_idx" ON "cms"."handbook_page" USING btree ("cover_id");
  CREATE INDEX "privacy_page_sections_order_idx" ON "cms"."privacy_page_sections" USING btree ("_order");
  CREATE INDEX "privacy_page_sections_parent_id_idx" ON "cms"."privacy_page_sections" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "cms"."handbook_page_audience" CASCADE;
  DROP TABLE "cms"."handbook_page_contents" CASCADE;
  DROP TABLE "cms"."handbook_page" CASCADE;
  DROP TABLE "cms"."newsletter_settings" CASCADE;
  DROP TABLE "cms"."privacy_page_sections" CASCADE;
  DROP TABLE "cms"."privacy_page" CASCADE;`)
}
