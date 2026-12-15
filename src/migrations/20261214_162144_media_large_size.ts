import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."posts" ALTER COLUMN "kind" DROP DEFAULT;
  ALTER TABLE "cms"."_posts_v" ALTER COLUMN "version_kind" DROP DEFAULT;
  ALTER TABLE "cms"."media" ADD COLUMN "sizes_large_url" varchar;
  ALTER TABLE "cms"."media" ADD COLUMN "sizes_large_width" numeric;
  ALTER TABLE "cms"."media" ADD COLUMN "sizes_large_height" numeric;
  ALTER TABLE "cms"."media" ADD COLUMN "sizes_large_mime_type" varchar;
  ALTER TABLE "cms"."media" ADD COLUMN "sizes_large_filesize" numeric;
  ALTER TABLE "cms"."media" ADD COLUMN "sizes_large_filename" varchar;
  CREATE INDEX "media_sizes_large_sizes_large_filename_idx" ON "cms"."media" USING btree ("sizes_large_filename");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "cms"."media_sizes_large_sizes_large_filename_idx";
  ALTER TABLE "cms"."posts" ALTER COLUMN "kind" SET DEFAULT 'article';
  ALTER TABLE "cms"."_posts_v" ALTER COLUMN "version_kind" SET DEFAULT 'article';
  ALTER TABLE "cms"."media" DROP COLUMN "sizes_large_url";
  ALTER TABLE "cms"."media" DROP COLUMN "sizes_large_width";
  ALTER TABLE "cms"."media" DROP COLUMN "sizes_large_height";
  ALTER TABLE "cms"."media" DROP COLUMN "sizes_large_mime_type";
  ALTER TABLE "cms"."media" DROP COLUMN "sizes_large_filesize";
  ALTER TABLE "cms"."media" DROP COLUMN "sizes_large_filename";`)
}
