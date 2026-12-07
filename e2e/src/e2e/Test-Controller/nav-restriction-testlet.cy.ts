/* How its work: https://iqb-berlin.github.io/tba-info/intro/install/e2e.html section: Booklet-Config: */

import {
  disableSimplePlayersInternalDebounce,
  getFromIframe,
  gotoUnitFromMenu,
  loginTestTaker,
  probeBackendApi,
  resetBackendTestData,
  visitLoginPage
} from '../utils';

describe('check DenyNavigationOnIncomplete: response & presentation', { testIsolation: true }, () => {

  before(() => {
    resetBackendTestData();
    probeBackendApi();
  });

  describe('response & presentation = OFF', { testIsolation: true }, () => {

    beforeEach(() => {
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
      loginTestTaker('Test_Ctrl-18', '123');
    });

    // TODO remove: the denial logic is covered by test-controller.service.spec.ts, the
    // menu wiring by unit-menu.component.spec.ts
    it('presentation/response-complete: forward in unit-menu', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      gotoUnitFromMenu('Aufgabe2');
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
    });

    it('presentation/response-complete: logo', () => {
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="dialog-title"]')
        .contains('Test beenden')
      cy.get('[data-cy="dialog-content"]')
        .contains('zeitbeschränkten Bereich');
      cy.get('[data-cy="dialog-cancel"]')
        .click();
    });

    it('presentation/response-complete: forward/backward', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2')
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
    });
  });

  describe('response & presentation = ON ', { testIsolation: true }, () => {

    beforeEach(() => {
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
      loginTestTaker('Test_Ctrl-19', '123');
    });

    // TODO remove: the denial logic is covered by test-controller.service.spec.ts, the
    // menu wiring by unit-menu.component.spec.ts
    it('presentation-complete: forward in unit-menu', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      gotoUnitFromMenu('Aufgabe2');
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
    });

    it('presentation-complete: logo', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
    });

    it('presentation-complete: forward/backward', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      //wait for response complete
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt')
        .and('not.contain', 'bearbeitet');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      //wait for presentation-complete
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
    });

    it('responses-complete: forward/backward', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      //wait for presentation complete
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'bearbeitet')
        .and('not.contain', 'abgespielt');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="page-navigation-backward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      //wait for response complete
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2')
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
    });
  });

  describe('response & presentation = ALWAYS ', { testIsolation: true }, () => {

    beforeEach(() => {
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
    });

    // TODO remove: the denial logic is covered by test-controller.service.spec.ts, the
    // menu wiring by unit-menu.component.spec.ts
    it('presentation-complete: forward/backward in unit-menu', () => {
      loginTestTaker('Test_Ctrl-20a', '123');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1');
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      gotoUnitFromMenu('Aufgabe2');
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1');
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      //wait for presentation-complete
      cy.wait(1000);
      gotoUnitFromMenu('Aufgabe2');
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      gotoUnitFromMenu('Aufgabe1');
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt')
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2');
    });

    it('presentation-complete: logo', () => {
      loginTestTaker('Test_Ctrl-20a', '123');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
    });

    it('presentation-complete: forward/backward', () => {
      loginTestTaker('Test_Ctrl-20a', '123');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      //wait for presentation complete
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2');
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'abgespielt');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2');
    });

    it('responses-complete: forward/backward', () => {
      loginTestTaker('Test_Ctrl-20b', '123');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1')
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      //wait for response complete
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('not.exist');
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2')
      //todo: Wenn Ticket 1560 abgearbeitet, kann diese Zeit wieder entfernt werden.
      cy.wait(1000);
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="deny-navigation-message"]')
        .should('contain', 'bearbeitet');
      cy.get('[data-cy="close-deny-navigation-message"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe2');
    });
  });
});

