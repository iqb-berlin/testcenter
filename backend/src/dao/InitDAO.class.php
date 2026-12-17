<?php

/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);
// TODO unit tests
/* TODO refactor: this should not *be* a DAO, because it initializes several DAOs itself, it should
    - inherit from the controller maybe instead of DAO
    - can be merged with WorkspaceInitializer maybe (since files and db management is not separable anymore anyways)
*/

class InitDAO extends SessionDAO {
  /**
   * PostgreSQL enum types owned by the Testcenter database schema.
   *
   * Unlike MySQL's inline ENUM declarations, these objects are independent
   * from the tables using them. Consequently, dropping every application table
   * does not remove the types. Keeping the ownership list next to clearDB()
   * makes the overwrite operation cover the complete schema created by
   * scripts/database/full.sql.
   */
  const schemaTypes = [
    'file_type',
    'verona_module_type',
    'file_relationship_type',
    'attachment_type',
    'assignment_scope'
  ];

  const legacyTableNames = [
    'admintokens',
    'persons',
    'logins',
    'bookletlogs',
    'bookletreviews',
    'booklets',
    'unitlogs',
    'unitreviews'
  ];

  public function createSampleLoginsReviewsLogs(): void {
    $timestamp = TimeStamp::now();
    // Logs and data parts carry the client's own clock, which browsers report in milliseconds -
    // see the same conversion in AttachmentFiles::addFile().
    $clientTimestamp = $timestamp * 1000;

    $sessionDAO = new SessionDAO();
    $testDAO = new TestDAO();

    $testLogin = new Login(
      'test',
      Password::encrypt('user123', $this->passwordSalt),
      'run-hot-return',
      'sample_group',
      'sample_group',
      ['xxx' => ['BOOKLET.SAMPLE-1']],
      1,
      TimeStamp::fromXMLFormat('1/1/2030 12:00'),
      0,
      0,
      (object) ['somStr' => 'someLabel']
    );
    $loginSession = $sessionDAO->createLoginSession($testLogin);

    $personSession = $sessionDAO->createOrUpdatePersonSession($loginSession, 'xxx');
    $test = $testDAO->getOrCreateTest(
      $personSession->getPerson()->getId(),
      new TestName('BOOKLET.SAMPLE-1'),
      'Sample Booklet 1'
    );
    $testDAO->setTestRunning($test->id);
    $testDAO->updateUnitState(
      $test->id,
      "UNIT.SAMPLE",
      [
        [
          "key" => "PRESENTATIONCOMPLETE",
          "timeStamp" => 1000,
          "content" => "yes"
        ]
      ],
      "UNIT.SAMPLE"
    );
    $testDAO->addTestReview(
      $test->id,
      1,
      "content",
      "luigi: sample booklet review",
      'Firefox/126.0',
      1,
    );
    $testDAO->addUnitReview(
      $test->id,
      "UNIT.SAMPLE",
      1,
      "content",
      "mario: this is a sample unit review",
      'Firefox/126.0',
      "UNIT.SAMPLE",
      1,
      1,
      'page-1',

    );
    $testDAO->addUnitLogs([new UnitLog($test->id, 'UNIT.SAMPLE', "sample unit log", $clientTimestamp)]);
    $testDAO->addTestLogs([new TestLog($test->id, "sample log entry", $clientTimestamp)]);
    $testDAO->updateDataParts(
      $test->id,
      'UNIT.SAMPLE',
      ["all" => "{\"name\":\"Sam Sample\",\"age\":34}"],
      "example-data-format",
      $clientTimestamp
    );
    $testDAO->updateTestState(
      $test->id,
      [
        [
          "key" => "CURRENT_UNIT_ID",
          "timeStamp" => 1001,
          "content" => "UNIT.SAMPLE"
        ]
      ]
    );
    $test2 = $testDAO->getOrCreateTest(
      $personSession->getPerson()->getId(),
      new TestName('BOOKLET.SAMPLE-3'),
      'Sample Booklet 3'
    );
    $testDAO->lockTest($test2->id);
    $testDAO->setTestRunning($test2->id);
  }

  public function createSampleExpiredSessions(): void {
    $login = new Login(
      'test-expired',
      '',
      'run-hot-return',
      'expired_group',
      'expired_group',
      ['xxx' => ['BOOKLET.SAMPLE-1']],
      1,
      TimeStamp::fromXMLFormat('1/1/2000 12:00')
    );
    $login = $this->createLoginSession($login);
    $this->createOrUpdatePersonSession($login, 'xxx', true);
  }

  public function createSampleWorkspaceAdmins(): void {
    $superAdminDAO = new SuperAdminDAO();
    $adminDAO = new AdminDAO();
    $superAdminDAO->createUser("workspace_admin", "ws_password");
    $adminDAO->createAdminToken("workspace_admin", "ws_password", TimeStamp::fromXMLFormat('1/1/2000 12:00'));
    $superAdminDAO->createUser("expired_user", "whatever", true);
    $adminDAO->createAdminToken("expired_user", "whatever", TimeStamp::fromXMLFormat('1/1/2000 12:00'));
  }

  public function createSampleMonitorSessions(): array {
    $personsSessions = [];

    $login = new Login(
      'test-group-monitor',
      'user123',
      'monitor-group',
      'sample_group',
      'sample_group',
      [],
      1,
      TimeStamp::fromXMLFormat('1/1/2030 12:00')
    );
    $loginSession = $this->createLoginSession($login);
    $personsSessions['test-group-monitor'] = $this->createOrUpdatePersonSession($loginSession, '');

    $profileMonitorSession = $this->getOrCreateLoginSession('test-group-monitor-2', 'user123');
    if ($profileMonitorSession instanceof FailedLogin) {
      throw new RuntimeException('Could not create the sample monitor session with profiles.');
    }
    $personsSessions['test-group-monitor-2'] = $this->createOrUpdatePersonSession($profileMonitorSession, '');

    $login = new Login(
      'expired-group-monitor',
      'user123',
      'monitor-group',
      'expired_group',
      'expired_group',
      ['' => ['']],
      1,
      TimeStamp::fromXMLFormat('1/1/2000 12:00')
    );
    $loginSession = $this->createLoginSession($login);
    $personsSessions['expired-group-monitor'] = $this->createOrUpdatePersonSession($loginSession, '', true);

    $login = new Login(
      'test-study-monitor',
      'user123',
      'monitor-study',
      'study_group',
      "A group for the study monitor",
      [],
      1
    );
    $loginSession = $this->createLoginSession($login);
    $personsSessions['test-study-monitor'] = $this->createOrUpdatePersonSession($loginSession, '');

    $login = new Login(
      'expired-study-monitor',
      'user123',
      'monitor-study',
      'expired_group',
      'expired_group',
      ['' => ['']],
      1,
      TimeStamp::fromXMLFormat('1/1/2000 12:00')
    );
    $loginSession = $this->createLoginSession($login);
    $personsSessions['expired-study-monitor'] = $this->createOrUpdatePersonSession($loginSession, '', true);

    return $personsSessions;
  }

  public function createAdmin(string $username, string $password): int {
    $superAdminDAO = new SuperAdminDAO();
    $admin = $superAdminDAO->createUser($username, $password, true);
    $adminDAO = new AdminDAO();
    $adminDAO->createAdminToken($username, $password); // TODO why?
    return (int) $admin['id'];
  }

  public function createWorkspace(string $workspaceName): int {
    $superAdminDAO = new SuperAdminDAO();
    $workspace = $superAdminDAO->createWorkspace($workspaceName);
    return (int) $workspace['id'];
  }

  public function addWorkspacesToAdmin(int $adminId, array $workspaceIds): void {
    $superAdminDAO = new SuperAdminDAO();
    $superAdminDAO->setWorkspaceRightsByUser(
      $adminId,
      array_map(
        static function (int $wsId) {
          return (object) [
            "role" => "RW",
            "id" => $wsId
          ];
        },
        $workspaceIds
      )
    );
  }

  public function clearDB(): array {
    $existingTables = $this->getExistingTables();
    $droppedTables = [];

    foreach (array_merge($this::legacyTableNames, $this::tables) as $table) {
      if (!in_array($table, $existingTables, true)) {
        continue;
      }

      $droppedTables[] = $table;
      $this->_("DROP TABLE IF EXISTS $table CASCADE");
    }

    // PostgreSQL keeps named enum types after their consuming tables are gone.
    // Remove exactly the application-owned types so full.sql can recreate the
    // schema during --overwrite_existing_installation. Deliberately omit
    // CASCADE here: an unexpected dependency should stop the destructive reset
    // instead of silently deleting a database object not owned by Testcenter.
    foreach ($this::schemaTypes as $type) {
      $this->_("DROP TYPE IF EXISTS $type");
    }

    return $droppedTables;
  }

  // TODO unit-test
  public function getDbStatus(): array {
    $tableStatus = [
      'used' => [],
      'missing' => [],
      'empty' => []
    ];

    $existingTables = $this->getExistingTables();

    foreach ($this::tables as $table) {
      if (!in_array($table, $existingTables, true)) {
        $tableStatus['missing'][] = $table;
        continue;
      }

      $tableStatus[$this->isTableEmpty($table) ? 'empty' : 'used'][] = $table;
    }

    $used = count($tableStatus['used']);
    $missing = count($tableStatus['missing']);
    $tables = $missing
      ? ($missing == count($this::tables) ? 'empty' : 'incomplete')
      : 'complete';

    return [
      'message' => $tables
        . ". \nMissing Tables: "
        . ($missing ? implode(', ', $tableStatus['missing']) : 'none')
        . ". \nUsed Tables: "
        . ($used ? implode(', ', $tableStatus['used']) : 'none')
        . '.',
      'used' => !!$used,
      'tables' => $tables
    ];
  }

  /**
   * Names of all tables present in the database's current schema.
   *
   * Existence is read from the catalog, never from whether a query against a table fails: on
   * PostgreSQL a failed statement is a real server error - it is written to the server log, and
   * inside a transaction it aborts every following statement until rollback.
   *
   * @return string[]
   */
  private function getExistingTables(): array {
    $tables = $this->_(
      "select table_name from information_schema.tables where table_schema = current_schema()",
      [],
      true
    );

    return array_column($tables, 'table_name');
  }

  /**
   * Whether the given table holds no rows at all. The table has to exist, see getExistingTables().
   */
  private function isTableEmpty(string $table): bool {
    return $this->_("select 1 from $table limit 1") === null;
  }

  public function createSampleCommands(int $commanderId): void {
    $adminDAO = new AdminDAO();
    $adminDAO->storeCommand($commanderId, [1], new Command(-1, 'COMMAND', 1597906980, 'p4'));
    $adminDAO->storeCommand($commanderId, [1], new Command(-1, 'COMMAND', 1597906970, 'p3'));
    $adminDAO->storeCommand($commanderId, [1], new Command(-1, 'COMMAND', 1597906960, 'p1', 'p2'));
  }

  public function importScanImage(int $workspaceId, string $imagePath): void {
    $adminDAO = new AdminDAO();
    $attachment = $adminDAO->getAttachmentById("$workspaceId:UNIT.SAMPLE:v2");
    AttachmentFiles::importFiles($workspaceId, [$imagePath], $attachment, 'image');
  }

  public function adminExists(): bool {
    $admins = $this->_("select count(*) as count from users where is_superadmin = true");
    return (int) $admins['count'] > 0;
  }

  public function workspacesExist(): bool {
    $workspaces = $this->_("select count(*) as count from workspaces");
    return (int) $workspaces['count'] > 0;
  }

  public function createWorkspaceIfMissing(Workspace $workspace): array {
    $workspaceFromDb = $this->_(
      "select workspaces.id, workspaces.name from workspaces where id = :ws_id",
      [':ws_id' => $workspace->getId()]
    );

    if ($workspaceFromDb) {
      return $workspaceFromDb;
    }

    $name = "ws {$workspace->getId()} [restored " . TimeStamp::toDisplayFormat(TimeStamp::now()) . "]";

    $this->_(
      'insert into workspaces (name, id) values (:ws_name, :ws_id)',
      [':ws_name' => $name, ':ws_id' => $workspace->getId()]
    );

    // The ID comes from the folder name and is inserted explicitly, which leaves the identity sequence untouched.
    // Without this repair the next workspace created in the UI collides with an existing ID.
    // greatest() with nextval() keeps the sequence monotonic: max(id) alone could move it backwards behind IDs it
    // has already issued, re-using the ID of a deleted workspace. The value nextval() consumes is skipped.
    $this->_(
      "select setval(
            pg_get_serial_sequence('workspaces', 'id'),
            greatest(
              (select max(id) from workspaces),
              nextval(pg_get_serial_sequence('workspaces', 'id'))
            )
          )"
    );

    return [
      "name" => $name,
      "restored" => true,
      "id" => $workspace->getId()
    ];
  }

  /**
   * Runs every patch numbered higher than the database's schema patch, in order, and stops at the
   * first one that fails. See SchemaPatches.
   */
  public function installPatches(): array {
    $report = [
      'patches' => [],
      'errors' => []
    ];

    $appliedPatch = $this->getSchemaPatch();

    foreach (SchemaPatches::findAll() as $number => $fileName) {
      if ($number <= $appliedPatch) {
        continue;
      }

      try {
        $report['patches'][] = $fileName;
        $this->runFile(SchemaPatches::DIR . "/$fileName");
        $this->setSchemaPatch($number);

      } catch (PDOException $exception) {
        $report['errors'][$fileName] = self::getPatchErrorMessage($exception);

        return $report;
      }
    }

    return $report;
  }

  /**
   * A patch aborts on purpose with RAISE EXCEPTION (SQLSTATE P0001), e.g. to refuse an upgrade it
   * cannot handle. That message is written for the operator, so it comes without the driver's
   * wrapping and the PL/pgSQL context. Any other error keeps the full message for diagnosis.
   */
  private static function getPatchErrorMessage(PDOException $exception): string {
    $matches = [];
    $isRaisedByPatch = ($exception->errorInfo[0] ?? null) === 'P0001'
      && preg_match('/^ERROR:\s+(.*)$/m', $exception->errorInfo[2] ?? '', $matches);

    return $isRaisedByPatch ? $matches[1] : $exception->getMessage();
  }

  /**
   * The number of the last schema patch the database has received. A database without the entry
   * predates the schema patch counter and counts as 0, so it receives every patch: the first one
   * converts it. Requires the meta table, see getDbStatus().
   */
  public function getSchemaPatch(): int {
    $value = $this->_("SELECT value FROM meta WHERE \"metaKey\" = 'schemaPatch'")['value'] ?? '0';

    if (!ctype_digit($value)) {
      throw new Exception("meta.schemaPatch holds `$value`, which is not a patch number.");
    }

    return (int) $value;
  }

  private function setSchemaPatch(int $number): void {
    $this->_("DELETE FROM meta WHERE \"metaKey\" = 'schemaPatch'");
    $this->_(
      "INSERT INTO meta (\"metaKey\", value) VALUES ('schemaPatch', :number)",
      [':number' => (string) $number]
    );
  }

  public function getDBContentDump(bool $includeLegacyTables = false): array {
    $tables = $includeLegacyTables ? array_merge($this::legacyTableNames, $this::tables) : $this::tables;

    $report = [];

    foreach ($tables as $table) {
      try {
        $entries = $this->_("SELECT * FROM $table", [], true);
        $report[$table] = CSV::build($entries);
      } catch (Exception) {
        $report[$table] = 'not found';
      }
    }

    return $report;
  }

  public function createSampleMetaData(): void {
    $this->setMeta('appConfig', 'aKey', 'newValue');
  }

}
