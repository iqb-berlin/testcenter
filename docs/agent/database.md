- When writing SQL queries (in .php and .sql), use ALLCAPS for SQL keywords
- Base database-related changes only on the table shape in `scripts/database/full.sql`; current database contents are unavailable.
- `full.sql` is hand-maintained, not dumped from a running database. Its comments record the decisions that are not
  visible in the DDL itself (collations, the constant `file_type` column, the `reviewtime` triggers); read them
  before you change the schema.
- Every schema change is a patch of its own: `scripts/database/patches.d/NNNN-short-name.sql`, with the next free
  number. Apply the same change to `full.sql` and raise the `schemaPatch` it stamps to that number.
  `meta.schemaPatch` holds the number of the last patch a database received, and `installPatches()` runs every patch
  with a higher number - in dev through `make init-backend`. A fresh installation runs `full.sql` and then every
  patch above its stamp, and the test database runs `full.sql` alone - so if the two drift apart, either a patch is
  applied a second time or the tests run against a different schema than production. `SchemaPatchesTest` fails if
  the stamp is not the newest patch.
- Patches are forward-only: to change what a merged patch did, add another one. A merged patch may only be edited or
  removed before it is part of a release, and every database that already ran it (test server, dev databases) then
  has to be fixed or recreated by hand. Two branches that take the same number conflict on the stamp in `full.sql`;
  the one merged second takes the next free number. `installPatches()` refuses duplicate numbers.
- The newest patch number is the schema a build requires (`SchemaPatches::getRequiredNumber()`).
  `backend/check-db-compatibility.php` compares it to `meta.schemaPatch` on every backend start and refuses to
  serve on a mismatch, so applying patches is a separate, explicit step (`make testcenter-init`, `make init-backend`
  in dev) rather than something a container start does.
- Patch releases of older lines cannot change the schema: the numbers form one sequence on `master`, and a number
  taken on an older line would be missing there or mean a different patch.
- Upgrade stops: when a release cannot be reached from every older one, the patch that needs it checks the
  precondition itself and aborts before changing anything, and the CHANGELOG names the stop under „Betrieb &
  Schnittstellen“. The first one, `0001-switch-to-schema-patch-counter.sql`, requires 19.2.x.
- when modifying the number of rows of any sql table within the sampledata, make sure to adapt calls to 'expect_table_to_have_rows' in all scripts in backend/test/initialization/tests/general
- Seeds go in `backend/test/unit/testdata.sql` (INSERT statements only).
- Collation: columns marked `COLLATE german2_ci` use a non-deterministic ICU collation, which gives them the
  case-insensitive comparison they had in MySQL. PostgreSQL refuses `LIKE`, `ILIKE`, `~` and every other pattern
  match on such a column ("nondeterministic collations are not supported for LIKE"). No query does this today.
  Where one has to, either compare with `COLLATE "C"` in the query itself or make the column deterministic and
  put a functional index on `lower(...)`.
- Timestamps: `timestamptz` columns come back as `YYYY-MM-DD HH:MM:SS+00`, with up to six
  fractional-second digits when they are not zero. The offset identifies the instant, so never
  reinterpret such a value in the display timezone. Convert it at the call site: use
  `TimeStamp::fromSQLFormat()` wherever the caller is promised an integer Unix timestamp, and
  `TimeStamp::sqlToDisplayFormat()` wherever it is promised a readable timestamp. Passing the raw
  value through to an API field or an export is only correct if that field is documented as
  carrying the database format.
