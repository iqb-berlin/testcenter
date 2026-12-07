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

describe.skip('load player and check items', { testIsolation: true }, () => {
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
      const frame = 'iframe.unitHost';
      const radioId = 'mat-radio-0-input';
      getFromIframe(frame)
        .find(`label[for="${radioId}"]`)
        .click({ scrollBehavior: 'center' });

      getFromIframe(frame).find(`#${radioId}`).should('be.checked');
    });
});
