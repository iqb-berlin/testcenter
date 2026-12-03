<?php
/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);

use Slim\Exception\HttpForbiddenException;
use Slim\Exception\HttpNotFoundException;
use Slim\Http\ServerRequest as Request;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Slim\Routing\RouteContext;

// Checks only the `group_name` of the path; a route must check test ids and the like against `groupNames` itself.
class IsGroupMonitor {
  function __invoke(Request $request, RequestHandler $handler): ResponseInterface {
    /** @var AuthToken $authToken */
    $authToken = $request->getAttribute('AuthToken');
    $routeContext = RouteContext::fromRequest($request);
    $route = $routeContext->getRoute();
    $params = $route->getArguments();

    if (isset($params['ws_id'])) {
      if ($authToken->getWorkspaceId() !== (int) $params['ws_id']) {
        throw new HttpNotFoundException($request, "Workspace `{$params['ws_id']}` not found.");
      }
      if ((int) $params['ws_id'] < 1) {
        throw new HttpNotFoundException($request, "No valid workspace: `{$params['ws_id']}`");
      }
    }

    $groupNames = match ($authToken->getMode()) {
      'monitor-group' => [$authToken->getGroup()],
      // not array_keys(): PHP turns numeric keys into integers
      'monitor-study' => array_map(
        static fn(Group $group): string => $group->name,
        array_values((new SessionDAO())->getGroups($authToken->getWorkspaceId()))
      ),
      default => throw new HttpForbiddenException($request, 'Access Denied: Not in Monitor Mode.')
    };

    if (array_key_exists('group_name', $params) and !in_array($params['group_name'], $groupNames, true)) {
      throw new HttpForbiddenException($request, "Access Denied for Group: `{$params['group_name']}`");
    }

    return $handler->handle($request->withAttribute('groupNames', $groupNames));
  }
}
