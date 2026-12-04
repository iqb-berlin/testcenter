import {
  getTestUrls,
  cleanUp,
  disableSimplePlayersInternalDebounce,
  loginTestTaker,
  probeBackendApi,
  resetBackendTestData,
  visitLoginPage,
  getFromIframe,
  logout,
  loginSuperAdmin,
  openWorkspace,
  selectResultGroup, logoutAdmin, deleteDownloadsFolder
} from '../utils';

// TODO: Deaktiviert weil nur für die manuelle Ausführung gedacht
describe.skip('Check molecule results in responses', { testIsolation: false }, () => {
  before(() => {
    cleanUp();
    deleteDownloadsFolder();
    resetBackendTestData();
    probeBackendApi();
    visitLoginPage();
    disableSimplePlayersInternalDebounce();
    loginTestTaker('MolWdgt-1', '123');
  });

  it('add and save a atom', () => {
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe 1');
    getFromIframe('iframe.unitHost')
      .find('#mat-input-0')
      .should('be.visible')
      .type('Wasserstoff');
    getFromIframe('iframe.unitHost')
      .find('mat-icon:contains("hub")')
      .parent('button')
      .should('be.visible')
      .click();
    cy.get('.widget-window')
      .should('be.visible');
    getFromIframe('.widget-window iframe')
      .find('button[maticonbutton]:contains("H")')
      .click();
    getFromIframe('.widget-window iframe')
      .find('svg[appSvgCanvas]')
      .should('be.visible')
      .click();
    getFromIframe('.widget-window iframe')
      .find('button:contains("Speichern")')
      .click();
  });

  it('download responses', () => {
    cy.get('[data-cy="logo"]')
      .click();
    cy.get('[data-cy="dialog-confirm"]')
      .click();
    logout();
    visitLoginPage();
    loginSuperAdmin();
    openWorkspace('workspace-card-sample_workspace', 1);
    cy.get('[data-cy="Ergebnisse/Antworten"]')
      .click();
    selectResultGroup('Mol-Widget');
    cy.intercept('GET', `${getTestUrls().backend}/workspace/1/report/response?*`).as('waitForDownloadResponses');
    cy.get('[data-cy="download-responses"]')
      .click();
    cy.wait('@waitForDownloadResponses');
    logoutAdmin();
  });

  it('check responses', () => {
    cy.readFile(`${Cypress.config('downloadsFolder')}/iqb-testcenter-responses.csv`)
      .should('match', /elementNr[^:]*:\s*1(?=[,}])/);
  });
});


