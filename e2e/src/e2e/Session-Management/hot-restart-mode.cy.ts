import {
  getTestUrls,
  convertResultsSeperatedArrays,
  deleteDownloadsFolder, disableSimplePlayersInternalDebounce,
  loginSuperAdmin,
  loginTestTaker,
  openWorkspace,
  probeBackendApi,
  resetBackendTestData, selectResultGroup,
  visitLoginPage

} from '../utils';

let idHres1;
let idHres2;

describe('check hot-restart-mode functions', { testIsolation: true }, () => {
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
    loginTestTaker('SM-9', '203');
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe1');
    cy.wait('@loadUnit').its('response.statusCode').should('eq', 200);
    // The exported report needs the player's persisted response.
    cy.wait('@saveResponse').its('response.statusCode').should('eq', 201);
  });

  it('start a second session', () => {
    disableSimplePlayersInternalDebounce();
    loginTestTaker('SM-9', '203');
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe1');
    cy.wait('@loadUnit').its('response.statusCode').should('eq', 200);
    // The exported report needs the player's persisted response.
    cy.wait('@saveResponse').its('response.statusCode').should('eq', 201);
  });

  it('generated response file exist in workspace with different ID/Code for each session', () => {
    loginSuperAdmin();
    openWorkspace('workspace-card-sample_workspace', 1);
    cy.get('[data-cy="Ergebnisse/Antworten"]')
      .click();
    selectResultGroup('Hote-Modes');
    cy.intercept('GET', `${getTestUrls().backend}/workspace/1/report/response?*`).as('waitForDownload');
    cy.get('[data-cy="download-responses"]')
      .click();
    cy.wait('@waitForDownload');
    convertResultsSeperatedArrays('responses')
      .then(LoginID => {
        idHres1 = LoginID[1][2];
        idHres2 = LoginID[2][2];
        expect(idHres1).to.not.equal(idHres2);
      });
  });
});
