<?php

/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);

// TODO unit tests !

use Slim\Exception\HttpBadRequestException;
use Slim\Exception\HttpNotFoundException;
use Slim\Http\Response;
use Slim\Http\ServerRequest as Request;

class WorkspaceController extends Controller {
  /**
   * @deprecated
   */
  public static function get(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');

    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');

    return $response->withJson([
      "id" => $workspaceId,
      "name" => self::workspaceDAO($workspaceId)->getWorkspaceName(),
      "role" => self::adminDAO()->getWorkspaceRole($authToken->getToken(), $workspaceId)
    ]);
  }

  public static function put(Request $request, Response $response): Response {
    $requestBody = JSON::decode($request->getBody()->getContents());
    if (!isset($requestBody->name)) {
      throw new HttpBadRequestException($request, "New workspace name missing");
    }

    $workspaceCreated = self::superAdminDAO()->createWorkspace($requestBody->name);

    $response->getBody()->write(htmlspecialchars($workspaceCreated['id']));
    return $response->withStatus(201);
  }

  public static function patch(Request $request, Response $response): Response {
    $requestBody = JSON::decode($request->getBody()->getContents());
    $workspaceId = (int) $request->getAttribute('ws_id');

    if (!isset($requestBody->name) or (!$requestBody->name)) {
      throw new HttpBadRequestException($request, "New name (name) is missing");
    }

    self::superAdminDAO()->setWorkspaceName($workspaceId, $requestBody->name);

    return $response;
  }

  public static function patchUsers(Request $request, Response $response): Response {
    $requestBody = JSON::decode($request->getBody()->getContents());
    $workspaceId = (int) $request->getAttribute('ws_id');

    if (!isset($requestBody->u) or (!count($requestBody->u))) {
      throw new HttpBadRequestException($request, "User-list (u) is missing");
    }

    self::superAdminDAO()->setUserRightsForWorkspace($workspaceId, $requestBody->u);

    return $response->withHeader('Content-type', 'text/plain;charset=UTF-8');
  }

  public static function getUsers(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');

    return $response->withJson(self::superAdminDAO()->getUsersByWorkspace($workspaceId));
  }

  public static function getResults(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $results = self::adminDAO()->getResultStats($workspaceId, self::getRequestedGroups($request));

    return $response->withJson($results);
  }

  public static function getStudyResults(Request $request, Response $response): Response {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');
    $workspaceId = (int) $request->getAttribute('ws_id');
    $groups = self::getRequestedGroups($request);

    if ($authToken->getMode() === 'monitor-group') {
      if ($groups and !in_array($authToken->getGroup(), $groups, true)) {
        return $response->withJson([]);
      }
      $groups = [$authToken->getGroup()];
    }

    return $response->withJson(self::adminDAO()->getResultStats($workspaceId, $groups));
  }

  /**
   * @return string[]
   */
  private static function getRequestedGroups(Request $request): array {
    $groups = $request->getParam('groups', '');
    return $groups === '' ? [] : explode(',', $groups);
  }

  public static function getTests(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $testSessions = self::adminDAO()->getTestSessionsWithState($workspaceId);

    return $response->withJson($testSessions);
  }

  public static function deleteResponses(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $groups = RequestHelper::getRequiredField($request, 'groups');

    foreach ($groups as $group) {
      self::adminDAO()->deleteResultData($workspaceId, $group);
    }

    BroadcastService::send('system/clean');

    return $response;
  }

  public static function deleteResponsesByTest(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $setsToDelete = RequestHelper::getArrayOfFieldsets(
      $request,
      ['loginName' => 'REQUIRED', 'code' => '', 'nameSuffix' => '', 'bookletName' => 'REQUIRED'],
      'personSessions'
    );

    if (!is_array($setsToDelete) || empty($setsToDelete)) {
      throw new HttpBadRequestException($request, "sets to be deleted must be a non-empty array");
    }

    self::adminDAO()->deleteResultDataByPersonAndBooklet($workspaceId, $setsToDelete);

    BroadcastService::send('system/clean'); //TODO why does this only deactivate the deleted sessions and not all in broadcaster?

    return $response;
  }

  public static function getFile(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id', 0);
    $fileType = (string) $request->getAttribute('type', '');
    $filename = (string) $request->getAttribute('filename', '');

    $filePath = (new Workspace($workspaceId))->getFilePath($fileType, $filename);
    if (!$filePath) {
      throw new HttpNotFoundException($request, "File not found: $fileType/$filename");
    }

    $contentType = ($fileType === 'Resource') ? 'application/octet-stream' : 'text/xml';

    return FileResponse::stream($response, $filePath, $filename, $contentType);
  }

  public static function postFile(Request $request, Response $response): Response {
    set_time_limit(600); // because password hashing may take a lot of time if many testtakers are provided
    $workspaceId = (int) $request->getAttribute('ws_id');
    $workspace = new Workspace($workspaceId);

    $importedFilesReports = Folder::useTempDirectory(
      'upload-',
      static function(string $stagingPath) use ($request, $workspace): array {
        $filesToImport = UploadedFilesHandler::handleUploadedFiles($request, 'fileforvo', $stagingPath);
        return $workspace->importUncategorizedFiles($stagingPath, $filesToImport);
      }
    );
    $workspace->setWorkspaceHash();

    $loginsAffected = false;
    $containsErrors = false;
    foreach ($importedFilesReports as $localPath => $report) {
      $containsErrors = ($containsErrors or !empty($importedFilesReports[$localPath]['error']));
      $loginsAffected = ($loginsAffected or ($containsErrors and ($importedFilesReports[$localPath]['type'] == 'Testtakers')));
      $importedFilesReports[$localPath] = array_splice(
        $report,
        1
      ); // revert to current structure for output so not to needlessly change the API
    }

    if ($loginsAffected) {
      BroadcastService::send('system/clean');
    }

    return $response->withJson($importedFilesReports)->withStatus($containsErrors ? 207 : 201);
  }

  public static function getFiles(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $workspace = new Workspace($workspaceId);

    $files = $workspace->workspaceDAO->getAllFiles();

    // TODo change the FE and endpoint to accept it with keys
    $fileDigestList = [];
    foreach ($files as $fileType => $fileList) {
      $fileDigestList[$fileType] = array_values(File::removeDeprecatedValues($fileList));
    }

    return $response->withJson($fileDigestList);
  }

  public static function getFilesWithDependencies(Request $request, Response $response) {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $names = RequestHelper::getRequiredField($request, 'body');

    $workspace = new Workspace($workspaceId);
    $files = $workspace->workspaceDAO->getFilesByNames($names);

    $fileDigestList = [];
    foreach ($files as $fileType => $fileList) {
      $fileDigestList[$fileType] = array_values(File::removeDeprecatedValues($fileList));
    }

    return $response->withJson($fileDigestList);
  }

  /** TODO since only allowed files are in the five main folders, a better syntax for the body would suit
   * eg [{"type": "Booklet", "name": "SAMPLE_BOOKLET.XML"}]
   */
  public static function deleteFiles(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $filesToDelete = RequestHelper::getRequiredField($request, 'f');

    $workspace = new Workspace($workspaceId);
    $deletionReport = $workspace->deleteFiles($filesToDelete);

    foreach ($deletionReport->deleted as $deletedFile) {
      list($type) = explode('/', $deletedFile);
      if ($type == 'Testtakers') {
        BroadcastService::send('system/clean');
        break;
      }
    }

    $workspace->setWorkspaceHash();

    return $response->withJson($deletionReport)->withStatus(207);
  }

  public static function getReport(Request $request, Response $response): ?Response {
    $workspaceId = (int) $request->getAttribute('ws_id');

    // null: no filter, the report covers all groups / sys-checks of the workspace
    $dataIds = $request->getParam('dataIds', '') === ''
      ? null
      : explode(',', $request->getParam('dataIds', ''));

    try {
      $reportType = ReportType::from($request->getAttribute('type'));
    } catch (ValueError $exception) {
      throw new HttpNotFoundException($request, "Report type '{$request->getAttribute('type')}' not found.");
    }

    $reportFormat = ReportFormat::fromAcceptHeader($request->getHeaderLine('Accept'), ReportFormat::JSON);

    $report = ReportOutputFactory::createReportOutput($workspaceId, $dataIds, $reportType, $reportFormat);

    if ($report->generate($request->getParam('useNewVersion') === 'true')) {
      $response->getBody()->write($report->asString());
    }
    return $reportFormat === ReportFormat::CSV
      ? $response->withHeader('Content-type', 'text/csv;charset=UTF-8')
      : $response->withHeader('Content-Type', 'application/json');
  }

  public static function getSysCheckReportsOverview(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');

    $sysChecksFolder = new SysChecksFolder($workspaceId);
    $reports = $sysChecksFolder->getSysCheckReportList();

    return $response->withJson($reports);
  }

  public static function deleteSysCheckReports(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $checkIds = RequestHelper::getFieldWithDefault($request, 'checkIds', []);

    $sysChecksFolder = new SysChecksFolder($workspaceId);
    $fileDeletionReport = $sysChecksFolder->deleteSysCheckReports($checkIds);

    return $response->withJson($fileDeletionReport)->withStatus(207);
  }

  public static function getSysCheck(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $sysCheckName = $request->getAttribute('sys-check_name');

    $workspaceController = new Workspace($workspaceId);
    /** @var XMLFileSysCheck $xmlFile */
    $xmlFile = $workspaceController->loadFileById('SysCheck', $sysCheckName);

    return $response->withJson([
      'name' => $xmlFile->getId(),
      'label' => $xmlFile->getLabel(),
      'canSave' => $xmlFile->hasSaveKey(),
      'hasUnit' => $xmlFile->hasUnit(),
      'questions' => $xmlFile->getQuestions(),
      'customTexts' => (object) $xmlFile->getCustomTexts(),
      'skipNetwork' => $xmlFile->getSkipNetwork(),
      'downloadSpeed' => $xmlFile->getSpeedtestDownloadParams(),
      'uploadSpeed' => $xmlFile->getSpeedtestUploadParams(),
      'workspaceId' => $workspaceId
    ]);
  }

  public static function getSysCheckUnitAndPLayer(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $sysCheckName = $request->getAttribute('sys-check_name');

    $workspace = new Workspace($workspaceId);

    /** @var XMLFileSysCheck $sysCheck */
    $sysCheck = $workspace->loadFileById('SysCheck', $sysCheckName);

    $res = [
      'player_id' => '',
      'def' => '',
      'player' => ''
    ];

    if (!$sysCheck->hasUnit()) {
      return $response->withJson($res);
    }

    /** @var XMLFileUnit $unit */
    $unit = $workspace->loadFileById('Unit', $sysCheck->getUnitId());
    $unitRelations = $workspace->getFileRelations($unit);

    /** @var FileRelation $unitRelation */
    foreach ($unitRelations as $unitRelation) {

      switch ($unitRelation->getRelationshipType()) {
        case FileRelationshipType::isDefinedBy:

          $unitDefinitionFile = $workspace->getFileByName('Resource', $unitRelation->getTargetName());
          $res['def'] = $unitDefinitionFile->getContent();
          break;

        case FileRelationshipType::usesPlayer:

          $playerFile = $workspace->getFileByName('Resource', $unitRelation->getTargetName());
          $res['player'] = $playerFile->getContent();
          $res['player_id'] = $playerFile->getVeronaModuleId();
          break;
      }
    }

    if (!$res['def']) {
      $unitEmbeddedDefinition = $unit->getDefinition();
      if ($unitEmbeddedDefinition) {
        $res['def'] = $unitEmbeddedDefinition;
      }
    }

    return $response->withJson($res);
  }

  public static function putSysCheckReport(Request $request, Response $response): Response {
    $workspaceId = (int) $request->getAttribute('ws_id');
    $sysCheckName = $request->getAttribute('sys-check_name');

    $authToken = $request->getAttribute('AuthToken');
    $bodyContents = JSON::decode($request->getBody()->getContents());

    $sysChecksFolder = new SysChecksFolder($workspaceId);
    /** @var XMLFileSysCheck $sysCheck */
    $sysCheck = $sysChecksFolder->loadFileById('SysCheck', $sysCheckName);

    if ($authToken) {
      $session = self::sessionDAO()->getPersonSessionByToken($authToken->getToken());
      $bodyContents->title = $session->getLoginSession()->getLogin()->getName();
      $bodyContents->keyPhrase = '';
      $report = new SysCheckReport($bodyContents);
    } else {
      $report = new SysCheckReport($bodyContents);
      if (strlen((string) $report->keyPhrase) <= 0) {
        throw new HttpBadRequestException($request, "No key `$report->keyPhrase`");
      }

      if (strtoupper((string) $report->keyPhrase) !== strtoupper($sysCheck->getSaveKey())) {
        throw new HttpError("Wrong key `$report->keyPhrase`", 403);
      }
    }

    $report->checkId = $sysCheck->getId();
    $report->checkLabel = $sysCheck->getLabel();

    $sysChecksFolder->saveSysCheckReport($report);

    return $response->withStatus(201);
  }
}
