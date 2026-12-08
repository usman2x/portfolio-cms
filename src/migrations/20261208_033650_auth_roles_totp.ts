import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "cms"."enum_users_status" AS ENUM('invited', 'active');
  CREATE TYPE "cms"."enum_auth_codes_purpose" AS ENUM('invite', 'reset');
  -- A value added with ADD VALUE can't be used in the same transaction, so the role type is
  -- rebuilt with both values instead. Existing users keep their role (all are admins).
  ALTER TYPE "cms"."enum_users_role" RENAME TO "enum_users_role_old";
  CREATE TYPE "cms"."enum_users_role" AS ENUM('admin', 'editor');
  ALTER TABLE "cms"."users" ALTER COLUMN "role" DROP DEFAULT;
  ALTER TABLE "cms"."users" ALTER COLUMN "role" SET DATA TYPE "cms"."enum_users_role" USING "role"::text::"cms"."enum_users_role";
  DROP TYPE "cms"."enum_users_role_old";
  CREATE TABLE "cms"."auth_codes" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"user_id" uuid NOT NULL,
  	"purpose" "cms"."enum_auth_codes_purpose" NOT NULL,
  	"code_hash" varchar NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"used_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cms"."totp_attempts" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"lock_until" timestamp(3) with time zone
  );
  
  ALTER TABLE "cms"."users" ALTER COLUMN "role" SET DEFAULT 'editor';
  ALTER TABLE "cms"."users" ADD COLUMN "status" "cms"."enum_users_status" DEFAULT 'active' NOT NULL;
  ALTER TABLE "cms"."users" ADD COLUMN "totp_secret" varchar;
  ALTER TABLE "cms"."auth_codes" ADD CONSTRAINT "auth_codes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "cms"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "auth_codes_user_idx" ON "cms"."auth_codes" USING btree ("user_id");
  CREATE INDEX "auth_codes_updated_at_idx" ON "cms"."auth_codes" USING btree ("updated_at");
  CREATE INDEX "auth_codes_created_at_idx" ON "cms"."auth_codes" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   -- Fails while editors exist rather than silently turning them into admins.
  ALTER TABLE "cms"."auth_codes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."totp_attempts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."auth_codes" CASCADE;
  DROP TABLE "cms"."totp_attempts" CASCADE;
  ALTER TABLE "cms"."users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "cms"."users" ALTER COLUMN "role" SET DEFAULT 'admin'::text;
  DROP TYPE "cms"."enum_users_role";
  CREATE TYPE "cms"."enum_users_role" AS ENUM('admin');
  ALTER TABLE "cms"."users" ALTER COLUMN "role" SET DEFAULT 'admin'::"cms"."enum_users_role";
  ALTER TABLE "cms"."users" ALTER COLUMN "role" SET DATA TYPE "cms"."enum_users_role" USING "role"::"cms"."enum_users_role";
  ALTER TABLE "cms"."users" DROP COLUMN "status";
  ALTER TABLE "cms"."users" DROP COLUMN "totp_secret";
  DROP TYPE "cms"."enum_users_status";
  DROP TYPE "cms"."enum_auth_codes_purpose";`)
}
