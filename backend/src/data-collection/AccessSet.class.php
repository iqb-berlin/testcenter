<?php

/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);

// TODO add unit-tests

class AccessSet extends DataCollectionTypeSafe {

  protected string $token;
  protected string $displayName;
  protected string $loginName;
  protected ?string $groupLabel;
  protected ?int $id;
  protected ?bool $pwSetByAdmin;
  protected object $customTexts;
  protected array $flags;
  protected object $claims;
  protected ?string $groupToken;
  protected array $viewSettings;
  protected ?string $loginMode;

  public function __construct(
    string $token,
    string $displayName,
    string $loginName,
    ?string $groupLabel,
    array $flags = [],
    stdClass $customTexts = null,
    ?string $groupToken = null,
    ?int $id = null,
    ?bool $pwSetByAdmin = null,
    ?array $viewSettings = [],
    ?string $loginMode = null,
  ) {
    $this->token = $token;
    $this->displayName = $displayName;
    $this->loginName = $loginName;
    $this->groupLabel = $groupLabel;
    $this->flags = array_map(static function ($flag) {
      return (string) $flag;
    }, $flags);
    $this->claims = (object) [];
    $this->customTexts = $customTexts ?? (object) [];
    $this->groupToken = $groupToken;
    $this->id = $id ?? null;
    $this->pwSetByAdmin = $pwSetByAdmin;
    $this->viewSettings = $viewSettings;
    $this->loginMode = $loginMode;
  }

  static function createFromPersonSession(
    PersonSession $loginWithPerson,
    WorkspaceData|TestData|Group|SystemCheck ...$accessItems
  ): AccessSet {
    $login = $loginWithPerson->getLoginSession()->getLogin();

    $displayName = self::getDisplayName(
      $login->getGroupLabel(),
      $login->getName(),
      $loginWithPerson->getPerson()->getNameSuffix()
    );

    $groupLabel = $login->getGroupLabel();
    $loginName = $login->getName();

    $accessSet = new AccessSet(
      $loginWithPerson->getPerson()->getToken(),
      $displayName,
      $loginName,
      $groupLabel,
      [],
      $login->getCustomTexts() ?? new stdClass(),
      null,
      null,
      null,
      $login->getViewSettings(),
      $login->getMode()
    );

    $accessSet->groupToken = $loginWithPerson->getLoginSession()->getGroupToken();

    foreach ($accessItems as $accessItem) {
      switch (get_class($accessItem)) {
        // todo this is wrong use of WorkspaceData - Use create a new class instead, as we are not in admin login
        case 'WorkspaceData':
          if ($login->getMode() == 'monitor-study') {
            $accessSet->addStudyMonitor($accessItem);
          }
          break;
        case 'Group':
          $accessSet->addGroupMonitors($login, $accessItem);
          break;
        case 'TestData':
          $accessSet->addTests($accessItem);
          break;
        case 'SystemCheck':
          $accessSet->addSystemChecks($accessItem);
      }
    }

    if (($login->getMode() == 'monitor-group') and str_starts_with($login->getGroupName(), 'experimental')) {
      $accessSet->addAccessObjects(
        AccessObjectType::ATTACHMENT_MANAGER,
        new AccessObject($login->getGroupName(), AccessObjectType::ATTACHMENT_MANAGER, $login->getGroupLabel())
      );
    }

    if ($login->getMode() === 'run-review') {
      $accessSet->addAccessObjects(AccessObjectType::REVIEW);
    }

    return $accessSet;
  }

  static function createFromAdminToken(Admin $admin, WorkspaceData ...$workspaces): AccessSet {
    $accessSet = new AccessSet(
      token: $admin->getToken(),
      displayName: $admin->getName(),
      loginName: $admin->getName(),
      groupLabel: null,
      id: $admin->getId(),
      pwSetByAdmin: $admin->isPwSetByAdmin(),
    );

    $accessObjects = array_map(
      static function (WorkspaceData $workspace): AccessObject {
        return new AccessObject(
          (string) $workspace->getId(),
          AccessObjectType::WORKSPACE_ADMIN,
          $workspace->getName(),
          ["mode" => $workspace->getMode()]
        );
      },
      $workspaces
    );

    $accessSet->addAccessObjects(AccessObjectType::WORKSPACE_ADMIN, ...$accessObjects);

    if ($admin->isSuperadmin()) {
      $accessSet->addAccessObjects(AccessObjectType::SUPER_ADMIN);
    }

    return $accessSet;
  }

  static function createFromLoginSession(LoginSession $loginSession): AccessSet {
    return new AccessSet(
      $loginSession->getToken(),
      "{$loginSession->getLogin()->getGroupLabel()}/{$loginSession->getLogin()->getName()}",
      $loginSession->getLogin()->getName(),
      $loginSession->getLogin()->getGroupLabel(),
      $loginSession->getLogin()->isCodeRequired() ? ['codeRequired'] : [],
      $loginSession->getLogin()->getCustomTexts(),
      $loginSession->getGroupToken(),
      null,
      null,
      $loginSession->getLogin()->getViewSettings(),
      $loginSession->getLogin()->getMode(),
    );
  }

  function jsonSerialize(): mixed {
    $json = parent::jsonSerialize();
    $deprecatedFormat = (object) [];
    foreach ($this->claims as $accessType => $accessObjectList) {
      $deprecatedFormat->$accessType = [];

      foreach ($accessObjectList as $accessObject) {
        /** @var $accessObject AccessObject */
        $deprecatedFormat->$accessType[] = $accessObject->id;
      }
    }
    $json['access'] = $deprecatedFormat;
    return $json;
  }

  static function getDisplayName(string $groupLabel, string $loginName, ?string $nameSuffix): string {
    $displayName = "$groupLabel/$loginName";
    $displayName .= $nameSuffix ? '/' . $nameSuffix : '';
    return $displayName;
  }

  public function hasAccessType(AccessObjectType $type): bool {
    $accessType = $type->value;
    return isset($this->claims->$accessType);
  }

  private function addAccessObjects(AccessObjectType $type, AccessObject ...$accessObjects): void {
    $accessType = $type->value;
    if (!isset($this->claims->$accessType)) {
      $this->claims->$accessType = [];
    }

    array_push($this->claims->$accessType, ...$accessObjects);
  }

  private function addTests(TestData ...$testsOfPerson): void {
    $bookletsData = array_map(
      static function (TestData $testData): AccessObject {
        return new AccessObject(
          $testData->name,
          AccessObjectType::TEST,
          $testData->label,
          [
            'locked' => $testData->locked,
            'running' => $testData->running
          ]
        );
      },
      $testsOfPerson
    );
    $this->addAccessObjects(AccessObjectType::TEST, ...$bookletsData);
  }

  private function addGroupMonitors(Login $login, Group ...$groups): void {
    $profiles = $login->getProfiles();

    foreach ($groups as $group) {
      $flags = [];
      if ($group->_expired->type == ExpirationStateType::Expired) {
        $flags['expired'] = $group->_expired->timestamp * 1000;
      } else if ($group->_expired->type == ExpirationStateType::Scheduled) {
        $flags['scheduled'] = $group->_expired->timestamp * 1000;
      }
      if (count($profiles)) {
        foreach ($profiles as $profile) {
          $profileFlags = $flags;
          $profileFlags['profile'] = $profile['id'];
          $profileFlags['subLabel'] = $profile['label'];
          $this->addAccessObjects(
            AccessObjectType::TEST_GROUP_MONITOR,
            new AccessObject($group->name, AccessObjectType::TEST_GROUP_MONITOR, $group->label, $profileFlags)
          );
        }
      } else {
        $this->addAccessObjects(
          AccessObjectType::TEST_GROUP_MONITOR,
          new AccessObject($group->name, AccessObjectType::TEST_GROUP_MONITOR, $group->label, $flags)
        );
      }
    }
  }

  private function addStudyMonitor(WorkspaceData $accessItem): void {
    $this->addAccessObjects(
      AccessObjectType::STUDY_MONITOR,
      new AccessObject(
        (string) $accessItem->getId(),
        AccessObjectType::STUDY_MONITOR,
        $accessItem->getName()
      )
    );
  }

  private function addSystemChecks(SystemCheck ...$accessItems): void {
    $systemChecks = array_map(
      static function (SystemCheck $systemCheck) {
        return new SystemCheckAccessObject(
          $systemCheck->getWorkspaceId(),
          $systemCheck->getId(),
          AccessObjectType::SYS_CHECK,
          $systemCheck->getLabel(),
          $systemCheck->getDescription()
        );
      },
      $accessItems
    );

    $this->addAccessObjects(AccessObjectType::SYS_CHECK, ...$systemChecks);
  }
}
