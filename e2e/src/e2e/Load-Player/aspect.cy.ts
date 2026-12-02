import {
  cleanUp,
  disableSimplePlayersInternalDebounce,
  getFromIframe,
  loginTestTaker,
  probeBackendApi,
  resetBackendTestData,

  visitLoginPage
} from '../utils';

// TODO: Kann experimentell zum lokalen Testen genutzt werden. Wird nicht Headless verwendet!

describe('load player and check items', { testIsolation: true }, () => {
  before(() => {
    cleanUp();
    resetBackendTestData();
    probeBackendApi();
    visitLoginPage();
    disableSimplePlayersInternalDebounce();
    loginTestTaker('aspect-1', '123');
  });

    it('Check items on startpage', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('#mat-radio-0-input')
        .click()
        .should('be.checked');
    });
});
