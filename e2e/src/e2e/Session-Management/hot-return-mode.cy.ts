import {
  getTestUrls,
  deleteDownloadsFolder, disableSimplePlayersInternalDebounce,
  getResultFileRows,
  loginSuperAdmin,
  loginTestTaker,
  openWorkspace,
  probeBackendApi,
  resetBackendTestData, selectResultGroup,
  visitLoginPage
} from '../utils';

describe('Check hot-return mode functions', { testIsolation: true }, () => {
  // TODO Testfälle bzgl. Ticket #315 erstellen
  before(() => {
    deleteDownloadsFolder();
    resetBackendTestData();
    probeBackendApi();
  });
  beforeEach(() => {
    cy.intercept('GET', /\/test\/\d+\/unit\/CY-Unit\.Sample-101\/alias\/CY-Unit\.Sample-101$/)
      .as('loadUnit');
    cy.intercept('PUT', /\/test\/\d+\/unit\/CY-Unit\.Sample-101\/response$/)
      .as('saveResponse');
    visitLoginPage();
  });

  it('start first session', () => {
    disableSimplePlayersInternalDebounce();
    loginTestTaker('SM-7', '201');
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe1');
    cy.wait('@loadUnit').its('response.statusCode').should('eq', 200);
    // The exported report needs the player's persisted response.
    cy.wait('@saveResponse').its('response.statusCode').should('eq', 201);
  });

  it('continue the test with login from first session', () => {
    disableSimplePlayersInternalDebounce();
    loginTestTaker('SM-7', '201');
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe1');
  });

  it('start a second session', () => {
    disableSimplePlayersInternalDebounce();
    loginTestTaker('SM-8', '202');
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe1');
    cy.wait('@loadUnit').its('response.statusCode').should('eq', 200);
    // The exported report needs the player's persisted response.
    cy.wait('@saveResponse').its('response.statusCode').should('eq', 201);
  });

  it('continue the test with login from second session', () => {
    disableSimplePlayersInternalDebounce();
    loginTestTaker('SM-8', '202');
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe1');
  });

  it('generated responses file exist in workspace with saved session-login', () => {
    loginSuperAdmin();
    openWorkspace('workspace-card-sample_workspace', 1);
    cy.get('[data-cy="Ergebnisse/Antworten"]')
      .click();
    selectResultGroup('Hote-Modes');
    cy.intercept('GET', `${getTestUrls().backend}/workspace/1/report/response?*`).as('waitForDownload');
    cy.get('[data-cy="download-responses"]')
      .click();
    cy.wait('@waitForDownload');
    getResultFileRows('responses')
      .then(responses => {
        //checks if only two sessions were created
        expect(responses[1]).to.be.match(/\bSM-7\b/);
        expect(responses[2]).to.be.match(/\bSM-8\b/);
      });
  });
});
