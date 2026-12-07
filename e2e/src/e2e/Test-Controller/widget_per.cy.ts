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
describe.skip('Check periodic widget results in responses', { testIsolation: false }, () => {
  before(() => {
    cleanUp();
    deleteDownloadsFolder();
    resetBackendTestData();
    probeBackendApi();
    visitLoginPage();
    disableSimplePlayersInternalDebounce();
    loginTestTaker('PerWdgt-1', '123');
  });

  it('add and save a atom', () => {
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe 1');
    getFromIframe('iframe.unitHost')
      .find('#mat-input-0')
      .should('be.visible')
      .type('Wasserstoff');
    getFromIframe('iframe.unitHost')
      .find('mat-icon:contains("grid_on")')
      .parent('button')
      .should('be.visible')
      .click();
    cy.get('.widget-window')
      .should('be.visible');
    getFromIframe('.widget-window iframe')
      .find('button:contains("Wasserstoff")')
      .should('be.visible')
      .click();
    getFromIframe('.widget-window iframe')
      .find('button:contains("Speichern")')
      .should('be.visible')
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
    selectResultGroup('Per-Widget');
    cy.intercept('GET', `${getTestUrls().backend}/workspace/1/report/response?*`).as('waitForDownloadResponses');
    cy.get('[data-cy="download-responses"]')
      .click();
    cy.wait('@waitForDownloadResponses');
    logoutAdmin();
  });

  it('check responses', () => {
    cy.readFile(`${Cypress.config('downloadsFolder')}/iqb-testcenter-responses.csv`)
      .then((content) => {
        // 1. Escaping rückgängig machen:
        //    CSV-Ebene: "" -> "   und danach JSON-Ebene: \" -> "
        const unescaped = content
          .replace(/""/g, '"')
          .replace(/\\"/g, '"');
        // 2. Alle flachen Objekte {...} herausziehen, z. B.
        //    {"id":"widget-periodic-table_1","status":"VALUE_CHANGED","value":"H"}
        const objects = unescaped.match(/\{[^{}]*\}/g) || [];
        // 3. Nur Objekte nehmen, deren id das Widget ist, und daraus den value lesen
        const values = objects
          .filter((o) => /"id":"widget-periodic-table_1"/.test(o))
          .map((o) => (o.match(/"value":"([^"]*)"/) || [])[1]);
        expect(values, 'Einträge für widget-periodic-table_1').to.not.be.empty;
        expect(values).to.include('H');
      });
  });
});


