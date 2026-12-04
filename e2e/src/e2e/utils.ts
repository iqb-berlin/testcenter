import Chainable = Cypress.Chainable;

export const getTestUrls = () => Cypress.expose('urls') as { backend: string; fileServer: string };

export const cleanUp = (): Chainable => {
  cy.clearCookies();
  cy.clearLocalStorage();
  cy.clearAllSessionStorage();
  return cy.visit('about:blank');
};

export const sendMonitorCommand = ({
  method = 'PUT',
  url = 'http://localhost/api/monitor/command',
  expectedStatus = 201,
  keyword = '',
  args = [],
  testIds = [],
  authToken = 'static:person:filter-profiles_GM-1_'
} = {}) => cy.request({
  method,
  url,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    AuthToken: authToken,
    TestMode: 'integration'
  },
  body: {
    keyword: keyword,
    arguments: args,
    timestamp: Date.now() / 1000,
    testIds: testIds.map(id => Number(id))
  }
}).then(response => {
  if (expectedStatus !== null) {
    expect(response.status).to.eq(expectedStatus);
  }
  return response;
});

export const waitForTestId = (): Chainable<number> => cy.wait<unknown, string>('@testId').then(({ response }) => {
  const testId = Number(response?.body);
  if (!Number.isSafeInteger(testId) || testId <= 0) {
    throw new Error('PUT /test did not return a valid test ID');
  }
  return testId;
});

export const deleteDownloadsFolder = () => {
  const downloadsFolder = Cypress.config('downloadsFolder');
  cy.task('deleteFolder', downloadsFolder);
};

export const visitLoginPage = () => {
  const loginUrl = `${Cypress.config().baseUrl}/#/r/login/?testMode=true`;
  cy.visit(loginUrl);
  cy.get('[data-cy="login-user"]')
    .should('be.visible');
  cy.get('[formcontrolname="name"]')
    .should('be.visible');
  cy.contains('Testmode!').should('be.visible');
  cy.url().should('include', '/#/r/login');
  cy.url().should('include', 'testMode=true');
  cy.log('✅ Test-Mode ist gesetzt.');
};

export const visitLoginPageWithProdDb = () => {
  cy.visit(`${Cypress.config().baseUrl}/#/r/login/`);
};

export const probeBackendApi = () => {
  cy.intercept('GET', `${getTestUrls().backend}/system/config`)
    .as('waitForConfig');
  cy.visit(Cypress.config('baseUrl'));
  cy.wait('@waitForConfig', { timeout: 30000 })
    .its('response.statusCode')
    .should('eq', 200);
};

export const resetBackendTestData = () => {
  cy.log('🔄 Setze Backend-Daten zurück');
  cy.request({
    url: `${getTestUrls().backend}/version`,
    headers: { TestMode: 'prepare-integration' }
  })
    .its('status')
    .should('eq', 200)
    .then(() => cy.log('✅ Version-Endpoint erfolgreich'));

  cy.request({
    url: `${getTestUrls().backend}/flush-broadcasting-service`,
    headers: { TestMode: 'integration' }
  })
    .its('status')
    .should('eq', 200)
    .then(() => cy.log('✅ Broadcaster geflushed'));
};

export const disableSimplePlayersInternalDebounce = (): Chainable => modifyPlayer([{
  replace: 'const overridePlayerSettings = (location.search);',
  with: 'const overridePlayerSettings = "?debounceStateMessages=0&debounceKeyboardEvents=0"'
}]);

export const modifyPlayer = (rules: { replace: string | RegExp, with: string }[]): Chainable => {
  cy.intercept(
    {
      url: new RegExp(
        `${getTestUrls().fileServer}/file/static:group:[^\\/]+/ws_1/Resource/verona-player-simple-6.0.html`
      )
    },
    req => {
      req.headers.TestMode = 'integration';
      req.reply(res => {
        rules.forEach(rule => {
          res.body = res.body.replace(rule.replace, rule.with);
        });
      });
    }
  );
  return cy.wrap(null);
};

export const oneStepLogin = (username: string, password = '') => {
  const nameInput = '[formcontrolname="name"]';
  const passwordInput = '[formcontrolname="pw"]';

  cy.get(nameInput)
    .clear();
  cy.get(nameInput)
    .type(username);
  if (password) {
    cy.get(passwordInput)
      .should('be.visible')
      .and('be.enabled')
      .and('have.value', '')
      .type(password);
  }
  cy.get('[data-cy="login-admin"]')
    .click();
};

export const twoStepLogin = (username: string, password = '') => {
  cy.get('[formcontrolname="name"]')
    .should('be.visible')
    .clear()
    .type(username);
  cy.get('[data-cy="login-user"]')
    .click();

  if (password) {
    cy.get('[formcontrolname="pw"]')
      .should('be.visible')
      .clear()
      .type(password);
    cy.get('[data-cy="login-user"]')
      .click();
  }
};

export const logoutAdmin = () => cy.url()
  .then(url => {
    if (!url.includes('/#/r/login')) {
      cy.get('[data-cy="logo"]')
        .click();
      cy.url()
        .should('eq', `${Cypress.config().baseUrl}/#/r/starter`);
      logout();
    }
    cy.get('[data-cy="login-admin-form"]');
  });

export const logoutFromRunningTestWithConfirmation = (): Chainable => {
  const baseUrl = Cypress.config().baseUrl;
  const backendUrl = getTestUrls().backend;

  cy.intercept('DELETE', `${backendUrl}/session`).as('waitForDeleteSession');

  return cy.url().then(url => {
    const isOnStarterPage = url === `${baseUrl}/#/r/starter`;

    if (!isOnStarterPage) {
      cy.intercept('GET', `${backendUrl}/session`).as('waitForGetSession');
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Sicher, dass du den Test beenden möchtest?')
        .should('be.visible');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
      cy.wait('@waitForGetSession');
    }
    cy.url().should('eq', `${baseUrl}/#/r/starter`);
    cy.contains('Übersicht').should('be.visible');
    logout();
    cy.wait('@waitForDeleteSession');
    cy.get('[data-cy="login-admin-form"]');
  });
};

export const logoutFromTestNoConfirmation = (): Chainable => {
  const baseUrl = Cypress.config().baseUrl;
  const backendUrl = getTestUrls().backend;

  cy.intercept('DELETE', `${backendUrl}/session`).as('waitForDeleteSession');

  return cy.url().then(url => {
    const isOnStarterPage = url === `${baseUrl}/#/r/starter`;

    if (!isOnStarterPage) {
      cy.get('[data-cy="logo"]')
        .click();
    }
    cy.url().should('eq', `${baseUrl}/#/r/starter`);
    cy.contains('Übersicht').should('be.visible');
    cy.get('[data-cy="account-button"]')
      .click();
    cy.get('[data-cy="logout-button"]')
      .click();
    cy.get('[data-cy="dialog-confirm"]')
      .click();
    cy.wait('@waitForDeleteSession');
    cy.get('[data-cy="login-admin-form"]')
      .should('be.visible');
  });
};

export const clickCardButton = (element: string, cardLabel?: string, buttonText?: string) => {
  if (!cardLabel && !buttonText) {
    return cy.get(`[data-cy^="${element}"]`)
      .find('button')
      .click();
  }

  if (!buttonText) {
    return cy.contains(`[data-cy^="${element}"]`, cardLabel)
      .find('button')
      .click();
  }

  if (!cardLabel) {
    return cy.get(`[data-cy^="${element}"]`)
      .find('button')
      .should('contain.text', buttonText)
      .click();
  }

  return cy.contains(`[data-cy^="${element}"]`, cardLabel)
    .find('button')
    .should('contain.text', buttonText)
    .click();
};

// Opens the unit menu and navigates to the unit with the given label. The menu is a mat-sidenav
// whose backdrop can end up over the entry between Cypress' actionability check and the click; the
// click then closes the menu instead of navigating, leaving the test waiting for something that
// never happens. Dispatching on the entry itself takes the hit-test out of the picture.
export const gotoUnitFromMenu = (unitLabel: string): Chainable => {
  cy.get('[data-cy="unit-menu"]')
    .click();
  return cy.get(`[data-cy="unit-menu-unitbutton-${unitLabel}"]`)
    .should('be.visible')
    .click({ force: true });
};

export const openWorkspace = (workspaceName: string, workspaceNumber: number) => {
  clickCardButton(workspaceName);
  cy.url().should('eq', `${Cypress.config().baseUrl}/#/admin/${workspaceNumber}/files`);
};

export const loginSuperAdmin = () => {
  cy.visit(`${Cypress.config().baseUrl}/#/r/admin-login`);
  cy.wait(1); // seems to be unreliable without
  cy.intercept('PUT', `${getTestUrls().backend}/session/admin`).as('waitForPutSession');
  cy.intercept('GET', `${getTestUrls().backend}/session`).as('waitForGetSession');
  oneStepLogin('super', 'user123');
  cy.wait(['@waitForPutSession', '@waitForGetSession']);
  cy.url().should('eq', `${Cypress.config().baseUrl}/#/r/starter`);
  checkUserName('super');
};

export const loginWorkspaceAdmin = (username: string, password: string) => {
  cy.visit(`${Cypress.config().baseUrl}/#/r/admin-login`);
  cy.intercept('PUT', `${getTestUrls().backend}/session/admin`).as('waitForPutSession');
  cy.intercept('GET', `${getTestUrls().backend}/session`).as('waitForGetSession');
  oneStepLogin(username, password);
  cy.wait(['@waitForPutSession', '@waitForGetSession']);
  cy.url().should('eq', `${Cypress.config().baseUrl}/#/r/starter`);
};

export const loginTestTaker =
  (name: string, password: string): void => {
    cy.intercept('PUT', `${getTestUrls().backend}/test`).as('testId');
    cy.intercept(new RegExp(`${getTestUrls().backend}/test/\\d+/commands`)).as('commands');
    twoStepLogin(name, password);
    cy.wait(['@commands']);
  };

export const loginMonitor =
  (name: string, password: string): void => {
    twoStepLogin(name, password);
    cy.url().should('eq', `${Cypress.config().baseUrl}/#/r/starter`);
    cy.get('[data-cy="account-button"]')
      .should('be.visible');
  };

export const clickSuperadminSettings = () => {
  cy.get('[data-cy="goto-superadmin-settings"]')
    .click();
  cy.url().should('eq', `${Cypress.config().baseUrl}/#/superadmin/users`);
};

export const addWorkspaceAdmin = (username: string, password: string) => {
  cy.get('[data-cy="superadmin-tabs:users"]')
    .click();
  cy.get('[data-cy="add-user"]')
    .click();
  cy.get('[formcontrolname="name"]')
    .type(username);
  cy.get('[formcontrolname="pw"]')
    // password < 7 characters
    .type('123456')
    .get('[type="submit"]')
    .should('be.disabled');
  cy.get('[formcontrolname="pw"]')
    .clear()
    .type(password);
  cy.intercept('PUT', `${getTestUrls().backend}/user`).as('waitForNewUser');
  cy.get('[type="submit"]')
    .click();
  cy.wait('@waitForNewUser');
};

export const deleteFilesSampleWorkspace = () => {
  cy.get('[data-cy="files-checkAll-Testtakers"]')
    .click();
  cy.get('[data-cy="files-checkAll-Booklet"]')
    .click();
  cy.get('[data-cy="files-checkAll-SysCheck"]')
    .click();
  cy.get('[data-cy="files-checkAll-Resource"]')
    .click();
  cy.get('[data-cy="files-checkAll-Unit"]')
    .click();
  cy.get('[data-cy="delete-files"]')
    .click();
  cy.get('[data-cy="dialog-title"]')
    .contains('Löschen von Dateien');
  cy.get('[data-cy="dialog-confirm"]')
    .contains('Löschen')
    .click();
  cy.contains('erfolgreich gelöscht.');
  cy.contains('mat-panel-title', 'Teilnehmerlisten')
    .should('not.exist');
  cy.contains('mat-panel-title', 'Testhefte')
    .should('not.exist');
  cy.contains('mat-panel-title', 'System-Check-Definitionen')
    .should('not.exist');
  cy.contains('mat-panel-title', 'Ressourcen')
    .should('not.exist');
};

export const deleteTesttakersFiles = (workspace: number) => {
  if (workspace === 1) {
    cy.get('[data-cy="files-checkbox-SAMPLE_TESTTAKERS.XML"]')
      .click();
  }
  if (workspace === 2) {
    cy.get('[data-cy="files-checkbox-SAMPLE_TESTTAKERS.XML"]')
      .click();
  }
  cy.get('[data-cy="delete-files"]')
    .click();
  cy.get('[data-cy="dialog-title"]')
    .contains('Löschen von Dateien');
  cy.get('[data-cy="dialog-confirm"]')
    .contains('Löschen')
    .click();
  cy.contains('erfolgreich gelöscht.');
  cy.contains('erfolgreich gelöscht.', { timeout: 10000 })
    .should('not.exist');
};

export const useTestDBSetDate = (timestamp: string) => {
  cy.intercept(new RegExp(`${getTestUrls().backend}/.*`), req => {
    req.headers.TestClock = timestamp;
    req.headers.TestMode = 'integration';
  }).as('testClock');
};

export const getResultFileRows = (fileType: 'responses' | 'reviews' | 'logs'): Chainable<Array<string>> => {
  const regex = /[\\]/g;

  const splitCSVFile = str => str.split('\n')
    .map(row => row.replaceAll(regex, ''));

  if (fileType === 'responses') {
    return cy.readFile(`${Cypress.config('downloadsFolder')}/iqb-testcenter-responses.csv`)
      .then(splitCSVFile);
  }
  if (fileType === 'reviews') {
    return cy.readFile(`${Cypress.config('downloadsFolder')}/iqb-testcenter-reviews.csv`)
      .then(splitCSVFile);
  }
  return cy.readFile(`${Cypress.config('downloadsFolder')}/iqb-testcenter-logs.csv`)
    .then(splitCSVFile);
};

export const selectResultGroup = (groupLabel: string): void => {
  cy.contains('mat-row', groupLabel)
    .within(() => {
      cy.get('mat-checkbox')
        .click();
    });
};

export const convertResultsSeperatedArrays = (fileType: 'responses' | 'reviews' | 'logs'): Chainable<Array<Array<string>>> => {
  const splitCsvID = str => str.split('\n')
    .map(row => row.split(';').map(cell => cell.replace(/^"/, '').replace(/"$/, '')));

  if (fileType === 'responses') {
    return cy.readFile(`${Cypress.config('downloadsFolder')}/iqb-testcenter-responses.csv`)
      .then(splitCsvID);
  }
  if (fileType === 'reviews') {
    return cy.readFile(`${Cypress.config('downloadsFolder')}/testcenter-reviews.csv`)
      .then(splitCsvID);
  }
  throw new Error(`Unknown filetype: ${fileType}`);
};

export const getFromIframe = (selector: string): Chainable<JQuery<HTMLElement>> => {
  cy.get(selector)
    .its('0.contentDocument.body')
    .should('not.be.empty')
    .then(cy.wrap)
    .as('iframeBody');
  return cy.get('@iframeBody');
};

export const forwardTo = (expectedLabel: string) => {
  cy.get('[data-cy="unit-navigation-forward"]')
    .click();
  cy.get('[data-cy="unit-title"]')
    .contains(new RegExp(`^${expectedLabel}$`));
};

export const backwardsTo = (expectedLabel: string) => {
  cy.get('[data-cy="unit-navigation-backward"]')
    .click();
  cy.get('[data-cy="unit-title"]')
    .contains(new RegExp(`^${expectedLabel}$`));
};

export const gotoPage = (pageIndex: number) => {
  cy.get(`[data-cy="page-navigation-${pageIndex}"]`)
    .click();
  cy.get(`[data-cy="page-navigation-${pageIndex}"]`)
    .should('have.class', 'selected-value');
};

export const readBlockTime = (): Chainable => cy.get('[data-cy="time-value"]')
  .invoke('text')
  .then(currTimeStr => {
    const currBlockTimeStr = currTimeStr.replace(/.*0:/, '');
    return +currBlockTimeStr;
  });

export const selectFromDropdown = (dropdownLabel: string, optionName: string) => {
  cy.contains('mat-form-field', dropdownLabel).find('mat-select').click();
  cy.get('.cdk-overlay-container').contains(optionName).click();
};

export const reload = () => cy.url()
  .then(url => cy.visit(url.includes('?testMode=true') ? url : `${url}?testMode=true`));

//not currently in use
export const expectUnitMenuToBe = (expectations: string[]) => cy.get('[data-cy*="unit-nav-item"]')
  .each((item, index) => cy.wrap(item).should('have.attr', 'data-cy', `unit-nav-item:${expectations[index]}`));

export const logout = () => {
  cy.get('[data-cy="account-button"]').click();
  cy.get('[data-cy="logout-button"]').click();
  cy.get('[data-cy="dialog-confirm"]').click();
  cy.get('[data-cy="login-admin-form"]')
    .should('be.visible');
};

export const checkUserName = (name: string) => {
  cy.get('[data-cy="account-button"]').click();
  cy.contains(name);
  cy.get('body').type('{esc}');
};
