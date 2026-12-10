BEGIN;
CREATE OR REPLACE FUNCTION stoxa_random_identifier(prefix text) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE alphabet constant text := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        bytes bytea; candidate text;
BEGIN
  IF prefix NOT IN ('TNT','ORG','ACC','MBR','ADM') THEN RAISE EXCEPTION 'Unsupported identifier prefix'; END IF;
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


-- Preserve existing immutable administrator IDs and audit references.
ALTER TABLE "PlatformRoleAssignment" ALTER COLUMN "adminId" SET DEFAULT stoxa_random_identifier('ADM');
COMMIT;
