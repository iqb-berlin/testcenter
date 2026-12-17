-- Switches the database from release-named patches, stamped into meta.dbSchemaVersion, to the
-- schema patch counter in meta.schemaPatch (see SchemaPatches).
-- The release-named patches are gone, so only a database at 19.2.0 has every change this patch
-- builds on. An older one is left untouched and has to be updated with a 19.2.x release first.
DO $$
DECLARE
  schema_version text;
BEGIN
  SELECT value INTO schema_version FROM meta WHERE "metaKey" = 'dbSchemaVersion';

  IF schema_version IS DISTINCT FROM '19.2.0' THEN
    RAISE EXCEPTION 'This database is on schema %. Update to Testcenter 19.2.x first, then to this release.',
      coalesce(schema_version, '(none)');
  END IF;
END $$;

DELETE FROM meta WHERE "metaKey" = 'dbSchemaVersion';
