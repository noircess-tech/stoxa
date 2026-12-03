BEGIN;
-- Existing primary keys and foreign keys are intentionally preserved.
CREATE FUNCTION stoxa_uuid_v7() RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
        millis bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
BEGIN
  FOR i IN 0..5 LOOP
    bytes := set_byte(bytes, i, ((millis >> ((5-i)*8)) & 255)::integer);
  END LOOP;
  bytes := set_byte(bytes, 6, (get_byte(bytes, 6) & 15) | 112);
  bytes := set_byte(bytes, 8, (get_byte(bytes, 8) & 63) | 128);
  RETURN encode(bytes, 'hex')::uuid::text;
END $$;

-- Reservations survive record deletion: public identifiers must never be recycled.
CREATE TABLE "IssuedIdentifier" (
  "value" text PRIMARY KEY,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "IdentifierCounter" (
  "organisationId" text NOT NULL REFERENCES "Organisation"("id") ON DELETE CASCADE,
  "kind" text NOT NULL CHECK ("kind" IN ('BRN','DPT','TEM','REG','EMP')),
  "lastValue" integer NOT NULL CHECK ("lastValue" > 0),
  PRIMARY KEY ("organisationId", "kind")
);
ALTER TABLE "IssuedIdentifier" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "IdentifierCounter" ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION stoxa_random_identifier(prefix text) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE alphabet constant text := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        bytes bytea; candidate text;
BEGIN
  IF prefix NOT IN ('TNT','ORG','ACC','MBR') THEN RAISE EXCEPTION 'Unsupported identifier prefix'; END IF;
  LOOP
    bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    candidate := prefix || '-';
    -- Rejection sampling avoids modulo bias. Skip UUID version/variant bytes.
    FOR i IN 0..15 LOOP
      IF i IN (6,8) OR get_byte(bytes,i) >= 252 THEN CONTINUE; END IF;
      candidate := candidate || substr(alphabet, (get_byte(bytes,i) % 36) + 1, 1);
      EXIT WHEN length(candidate) = 12;
    END LOOP;
    IF length(candidate) <> 12 THEN CONTINUE; END IF;
    INSERT INTO "IssuedIdentifier"("value") VALUES (candidate) ON CONFLICT DO NOTHING;
    IF FOUND THEN RETURN candidate; END IF;
  END LOOP;
END $$;

CREATE FUNCTION stoxa_next_identifier(org text, prefix text) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE next_value integer; width integer;
BEGIN
  IF prefix NOT IN ('BRN','DPT','TEM','REG','EMP') THEN RAISE EXCEPTION 'Unsupported sequential identifier prefix'; END IF;
  width := CASE WHEN prefix = 'EMP' THEN 6 ELSE 4 END;
  INSERT INTO "IdentifierCounter"("organisationId","kind","lastValue") VALUES (org,prefix,1)
    ON CONFLICT ("organisationId","kind") DO UPDATE SET "lastValue" = "IdentifierCounter"."lastValue" + 1
    RETURNING "lastValue" INTO next_value;
  IF next_value >= power(10,width) THEN RAISE EXCEPTION 'Identifier sequence exhausted for %', prefix; END IF;
  RETURN prefix || '-' || lpad(next_value::text,width,'0');
END $$;

ALTER TABLE "Account" ADD COLUMN "publicId" text;
ALTER TABLE "Organisation" ADD COLUMN "publicId" text, ADD COLUMN "tenantId" text;
ALTER TABLE "OrganisationMembership" ADD COLUMN "publicId" text;
ALTER TABLE "BusinessLocation" ADD COLUMN "publicId" text;
ALTER TABLE "PosRegister" ADD COLUMN "publicId" text;
UPDATE "Account" SET "publicId" = stoxa_random_identifier('ACC');
UPDATE "Organisation" SET "publicId" = stoxa_random_identifier('ORG'), "tenantId" = stoxa_random_identifier('TNT');
UPDATE "OrganisationMembership" SET "publicId" = stoxa_random_identifier('MBR');
-- Stable assignment for existing sequential records; never alter their primary keys.
DO $$ DECLARE row record; BEGIN
  FOR row IN SELECT "id","organisationId" FROM "BusinessLocation" WHERE "type" = 'BRANCH' OR "type" IS NULL ORDER BY "organisationId","createdAt","id" LOOP
    UPDATE "BusinessLocation" SET "publicId" = stoxa_next_identifier(row."organisationId",'BRN') WHERE "id" = row."id";
  END LOOP;
  FOR row IN SELECT "id","organisationId" FROM "PosRegister" ORDER BY "organisationId","createdAt","id" LOOP
    UPDATE "PosRegister" SET "publicId" = stoxa_next_identifier(row."organisationId",'REG') WHERE "id" = row."id";
  END LOOP;
END $$;
ALTER TABLE "Account" ALTER COLUMN "publicId" SET NOT NULL;
ALTER TABLE "Organisation" ALTER COLUMN "publicId" SET NOT NULL, ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "OrganisationMembership" ALTER COLUMN "publicId" SET NOT NULL;
ALTER TABLE "PosRegister" ALTER COLUMN "publicId" SET NOT NULL;
CREATE UNIQUE INDEX "Account_publicId_key" ON "Account"("publicId");
CREATE UNIQUE INDEX "Organisation_publicId_key" ON "Organisation"("publicId");
CREATE UNIQUE INDEX "Organisation_tenantId_key" ON "Organisation"("tenantId");
CREATE UNIQUE INDEX "OrganisationMembership_publicId_key" ON "OrganisationMembership"("publicId");
CREATE UNIQUE INDEX "BusinessLocation_organisationId_publicId_key" ON "BusinessLocation"("organisationId","publicId");
CREATE UNIQUE INDEX "PosRegister_organisationId_publicId_key" ON "PosRegister"("organisationId","publicId");

CREATE FUNCTION stoxa_record_identifier() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW."publicId" IS DISTINCT FROM OLD."publicId" THEN RAISE EXCEPTION 'Public identifiers are immutable'; END IF;
    IF TG_TABLE_NAME = 'Organisation' THEN
      IF NEW."tenantId" IS DISTINCT FROM OLD."tenantId" THEN RAISE EXCEPTION 'Tenant identifiers are immutable'; END IF;
    END IF;
    IF TG_TABLE_NAME IN ('BusinessLocation','PosRegister') THEN
      IF NEW."organisationId" IS DISTINCT FROM OLD."organisationId" THEN RAISE EXCEPTION 'Cannot move an identified resource between organisations'; END IF;
    END IF;
    IF TG_TABLE_NAME = 'BusinessLocation' THEN
      IF (NEW."type" = 'BRANCH' OR NEW."type" IS NULL) IS DISTINCT FROM (OLD."type" = 'BRANCH' OR OLD."type" IS NULL) THEN
        RAISE EXCEPTION 'Cannot change a branch into another location type';
      END IF;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW."publicId" IS NOT NULL THEN RAISE EXCEPTION 'Public identifiers are generated by the database'; END IF;
  CASE TG_TABLE_NAME
    WHEN 'Account' THEN NEW."publicId" := stoxa_random_identifier('ACC');
    WHEN 'Organisation' THEN
      IF NEW."tenantId" IS NOT NULL THEN RAISE EXCEPTION 'Tenant identifiers are generated by the database'; END IF;
      NEW."publicId" := stoxa_random_identifier('ORG'); NEW."tenantId" := stoxa_random_identifier('TNT');
    WHEN 'OrganisationMembership' THEN NEW."publicId" := stoxa_random_identifier('MBR');
    WHEN 'BusinessLocation' THEN
      IF NEW."type" = 'BRANCH' OR NEW."type" IS NULL THEN NEW."publicId" := stoxa_next_identifier(NEW."organisationId",'BRN'); END IF;
    WHEN 'PosRegister' THEN NEW."publicId" := stoxa_next_identifier(NEW."organisationId",'REG');
  END CASE;
  RETURN NEW;
END $$;
CREATE TRIGGER account_identifier BEFORE INSERT OR UPDATE ON "Account" FOR EACH ROW EXECUTE FUNCTION stoxa_record_identifier();
CREATE TRIGGER organisation_identifier BEFORE INSERT OR UPDATE ON "Organisation" FOR EACH ROW EXECUTE FUNCTION stoxa_record_identifier();
CREATE TRIGGER membership_identifier BEFORE INSERT OR UPDATE ON "OrganisationMembership" FOR EACH ROW EXECUTE FUNCTION stoxa_record_identifier();
CREATE TRIGGER location_identifier BEFORE INSERT OR UPDATE ON "BusinessLocation" FOR EACH ROW EXECUTE FUNCTION stoxa_record_identifier();
CREATE TRIGGER register_identifier BEFORE INSERT OR UPDATE ON "PosRegister" FOR EACH ROW EXECUTE FUNCTION stoxa_record_identifier();
ALTER TABLE "Account" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "Session" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "AuthChallenge" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "MfaFactor" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "MfaRecoveryCode" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "Invitation" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "Organisation" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "OrganisationMembership" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "BusinessLocation" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "SubscriptionPlan" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "Subscription" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "PaymentAttempt" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "AuditEvent" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "ContactMessage" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "WaitlistSignup" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "SubscriptionAction" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "BillingEvent" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "BillingInvoice" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "BillingCollection" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
ALTER TABLE "PosRegister" ALTER COLUMN "id" SET DEFAULT stoxa_uuid_v7();
-- Supabase API roles must not call internal allocators through RPC.
REVOKE ALL ON "IssuedIdentifier", "IdentifierCounter" FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION stoxa_uuid_v7(), stoxa_random_identifier(text), stoxa_next_identifier(text,text), stoxa_record_identifier() FROM PUBLIC;
DO $$ DECLARE api_role text; BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON "IssuedIdentifier", "IdentifierCounter" FROM %I', api_role);
      EXECUTE format('REVOKE EXECUTE ON FUNCTION stoxa_uuid_v7(), stoxa_random_identifier(text), stoxa_next_identifier(text,text), stoxa_record_identifier() FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
COMMIT;
