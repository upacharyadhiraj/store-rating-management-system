-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SYSTEM_ADMIN', 'NORMAL_USER', 'STORE_OWNER');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" TEXT NOT NULL,
    "address" VARCHAR(400) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'NORMAL_USER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stores" (
    "id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "address" VARCHAR(400) NOT NULL,
    "owner_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ratings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "store_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ratings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_name_idx" ON "users"("name");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "stores_email_key" ON "stores"("email");

-- CreateIndex
CREATE INDEX "stores_owner_id_idx" ON "stores"("owner_id");

-- CreateIndex
CREATE INDEX "stores_name_idx" ON "stores"("name");

-- CreateIndex
CREATE INDEX "stores_created_at_idx" ON "stores"("created_at");

-- CreateIndex
CREATE INDEX "ratings_user_id_idx" ON "ratings"("user_id");

-- CreateIndex
CREATE INDEX "ratings_store_id_idx" ON "ratings"("store_id");

-- CreateIndex
CREATE INDEX "ratings_rating_idx" ON "ratings"("rating");

-- CreateIndex
CREATE INDEX "ratings_created_at_idx" ON "ratings"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ratings_user_store" ON "ratings"("user_id", "store_id");

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Database-level business rule constraints
ALTER TABLE "users"
  ADD CONSTRAINT "chk_users_name_length" CHECK (char_length("name") >= 20 AND char_length("name") <= 60),
  ADD CONSTRAINT "chk_users_address_length" CHECK (char_length("address") <= 400);

ALTER TABLE "stores"
  ADD CONSTRAINT "chk_stores_name_length" CHECK (char_length("name") >= 20 AND char_length("name") <= 60),
  ADD CONSTRAINT "chk_stores_address_length" CHECK (char_length("address") <= 400);

ALTER TABLE "ratings"
  ADD CONSTRAINT "chk_ratings_value_range" CHECK ("rating" >= 1 AND "rating" <= 5);

-- Enforce that stores.owner_id always references a user with role = 'STORE_OWNER'
CREATE OR REPLACE FUNCTION enforce_store_owner_role()
RETURNS TRIGGER AS $$
DECLARE
  owner_role "Role";
BEGIN
  SELECT "role" INTO owner_role FROM "users" WHERE "id" = NEW."owner_id";
  IF owner_role IS NULL THEN
    RAISE EXCEPTION 'Referenced store owner (%) does not exist', NEW."owner_id";
  END IF;
  IF owner_role <> 'STORE_OWNER' THEN
    RAISE EXCEPTION 'Store owner (%) must have role STORE_OWNER (found %)', NEW."owner_id", owner_role;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_store_owner_role
  BEFORE INSERT OR UPDATE OF "owner_id" ON "stores"
  FOR EACH ROW
  EXECUTE FUNCTION enforce_store_owner_role();

-- Prevent demoting a user away from STORE_OWNER while they still own stores
CREATE OR REPLACE FUNCTION prevent_demoting_active_store_owner()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD."role" = 'STORE_OWNER' AND NEW."role" <> 'STORE_OWNER' THEN
    IF EXISTS (SELECT 1 FROM "stores" WHERE "owner_id" = OLD."id") THEN
      RAISE EXCEPTION 'Cannot change role of store owner (%) while stores are assigned', OLD."id";
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_demoting_active_store_owner
  BEFORE UPDATE OF "role" ON "users"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_demoting_active_store_owner();
