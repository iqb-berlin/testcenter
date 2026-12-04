import {
  getTestUrls,
  backwardsTo, cleanUp,
  deleteDownloadsFolder,
  disableSimplePlayersInternalDebounce,
  forwardTo,
  getFromIframe,
  getResultFileRows,
  loginSuperAdmin,
  loginTestTaker, logout,
  logoutAdmin,
  openWorkspace,
  probeBackendApi,
  resetBackendTestData, selectResultGroup,
  visitLoginPage
} from '../utils';

describe('check hot-restart: complete tests with different logins', { testIsolation: false }, () => {
  before(() => {
    cleanUp();
    deleteDownloadsFolder();
    resetBackendTestData();
    probeBackendApi();
  });

  describe('Login1', { testIsolation: false }, () => {
    before(() => {
      cleanUp();
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
      loginTestTaker('Test_Ctrl-7', '123');
    });

    after(() => {
      logout();
    });

    it('start a test without booklet selection', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
    });

    it('enter the block with incorrect password is not possible', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="code-input"]')
        .should('contain', '')
        .type('Hund');
      cy.get('[data-cy="continue"]')
        .click();
      cy.get('[data-cy="login-code-problem"]')
        .contains('Ups, falscher Code!');
    });

    it('enter the block with correct password', () => {
      cy.get('[data-cy="code-input"]')
        .clear()
        .type('Hase');
      cy.get('[data-cy="continue"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1');
      cy.get('.snackbar-time-started')
        .contains('Die Bearbeitungszeit für diesen Abschnitt hat begonnen: 1 min');
    });

    it('Complete all question-elements in Aufgabe 1', () => {
      //gotoPage(1);
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-Text-Aufg1-S2"]')
        .contains('Presentation complete');
      cy.get('[data-cy="page-navigation-backward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 2', () => {
      forwardTo('Aufgabe2');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg2"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg2"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 3', () => {
      forwardTo('Aufgabe3');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg3"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg3"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('leave the time restricted block forward without a message is not possible', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Aufgabenabschnitt verlassen?');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
    });

    it('navigate backwards: the last answer must be there', () => {
      backwardsTo('Aufgabe2');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg2"]')
        .should('be.checked');
      backwardsTo('Aufgabe1');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .should('be.checked');
    });

    it('leave the time restricted block in unit-menu without a message is not possible', () => {
      cy.get('[data-cy="unit-menu"]')
        .click();
      cy.get('[data-cy="endTest"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Sicher, dass du den Test beenden möchtest?');
      cy.get('[data-cy="dialog-content"]')
        .contains('zeitbeschränkten Bereich');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
      cy.get('.mat-drawer-backdrop')
        .click({force: true});
    });

    it('leave the time restricted block backward', () => {
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Aufgabenabschnitt verlassen?');
      cy.get('[data-cy="dialog-cancel"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
    });

    it('check the locked block', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Endseite');
    });

   it('leave the test via iqb-logo', () => {
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Sicher, dass du den Test beenden möchtest?')
        .should('be.visible');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
      cy.get('[data-cy="booklet-CY-BKLT_TC-4"]');
    });
  });

  describe('Login2', { testIsolation: false }, () => {
    before(() => {
      cleanUp();
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
      loginTestTaker('Test_Ctrl-7', '123');
    });

    after(() => {
      logout();
    });

    it('start a test without booklet selection', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
    });

    it('enter the block with correct password', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="code-input"]')
        .clear()
        .type('Hase');
      cy.get('[data-cy="continue"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1');
      cy.get('.snackbar-time-started')
        .contains('Die Bearbeitungszeit für diesen Abschnitt hat begonnen: 1 min');
    });

    it('Complete all question-elements in Aufgabe 1', () => {
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-Text-Aufg1-S2"]')
        .contains('Presentation complete');
      cy.get('[data-cy="page-navigation-backward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 2', () => {
      forwardTo('Aufgabe2');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio2-Aufg2"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio2-Aufg2"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 3', () => {
      forwardTo('Aufgabe3');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg3"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg3"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

   it('leave the block with nav-forward, check the locked block', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Aufgabenabschnitt verlassen?');
      cy.get('[data-cy="dialog-cancel"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Endseite');
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
    });

    it('leave the test via unit-menu', () => {
      cy.get('[data-cy="unit-menu"]')
        .click();
      cy.get('[data-cy="endTest"]')
        .click({force: true});
      cy.get('[data-cy="dialog-title"]')
        .contains('Sicher, dass du den Test beenden möchtest?');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
      cy.get('[data-cy="booklet-CY-BKLT_TC-4"]');
    });
  });

  describe('Login3', { testIsolation: false }, () => {
    before(() => {
      cleanUp();
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
      loginTestTaker('Test_Ctrl-8', '123');
    });

    after(() => {
      logout();
    });

    it('start a test without booklet selection', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
    });

    it('enter the block with correct password', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="code-input"]')
        .clear()
        .type('Hase');
      cy.get('[data-cy="continue"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1');
      cy.get('.snackbar-time-started')
        .contains('Die Bearbeitungszeit für diesen Abschnitt hat begonnen: 1 min');
    });

    it('Complete all question-elements in Aufgabe 1', () => {
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-Text-Aufg1-S2"]')
        .contains('Presentation complete');
      cy.get('[data-cy="page-navigation-backward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 2', () => {
      forwardTo('Aufgabe2');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio2-Aufg2"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio2-Aufg2"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 3', () => {
      forwardTo('Aufgabe3');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg3"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg3"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('leave the block with nav-backward, check the locked block', () => {
      backwardsTo('Aufgabe2');
      backwardsTo('Aufgabe1');
      cy.get('[data-cy="unit-navigation-backward"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Aufgabenabschnitt verlassen?');
      cy.get('[data-cy="dialog-cancel"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Endseite');
    });

    it('leave the test via iqb-logo', () => {
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Sicher, dass du den Test beenden möchtest?')
        .should('be.visible');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
      cy.get('[data-cy="booklet-CY-BKLT_TC-4"]');
    });
  });

describe('Login4', { testIsolation: false }, () => {
    before(() => {
      cleanUp();
      visitLoginPage();
      disableSimplePlayersInternalDebounce();
      loginTestTaker('Test_Ctrl-9', '123');
    });

    after(() => {
      logout();
    });

    it('start a test without booklet selection', () => {
      cy.get('[data-cy="unit-title"]')
        .contains('Startseite');
    });

    it('enter the block with correct password', () => {
      cy.get('[data-cy="unit-navigation-forward"]')
        .click();
      cy.get('[data-cy="code-input"]')
        .clear()
        .type('Hase');
      cy.get('[data-cy="continue"]')
        .click();
      cy.get('[data-cy="unit-title"]')
        .contains('Aufgabe1');
      cy.get('.snackbar-time-started')
        .contains('Die Bearbeitungszeit für diesen Abschnitt hat begonnen: 1 min');
    });

    it('Complete all question-elements in Aufgabe 1', () => {
      cy.get('[data-cy="page-navigation-forward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-Text-Aufg1-S2"]')
        .contains('Presentation complete');
      cy.get('[data-cy="page-navigation-backward"]')
        .click();
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg1"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg1"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 2', () => {
      forwardTo('Aufgabe2');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio2-Aufg2"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio2-Aufg2"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('Complete all question-elements in Aufgabe 3', () => {
      forwardTo('Aufgabe3');
      getFromIframe('iframe.unitHost')
        .find('[data-cy="TestController-radio1-Aufg3"]')
        .click({ scrollBehavior: 'center' });
      getFromIframe('iframe.unitHost').find('[data-cy="TestController-radio1-Aufg3"]').should('be.checked');
      // some time to ensure that the answer is saved
      cy.wait(1000);
    });

    it('leave the block with unit-menu, check the locked block', () => {
        cy.get('[data-cy="unit-menu"]')
          .click();
        cy.contains('Endseite')
          .click();
        cy.get('[data-cy="dialog-title"]')
          .contains('Aufgabenabschnitt verlassen?');
        cy.get('[data-cy="dialog-cancel"]')
          .click();
        cy.get('[data-cy="unit-title"]')
          .contains('Endseite');
        cy.get('[data-cy="unit-navigation-backward"]')
          .click();
        cy.get('[data-cy="unit-title"]')
          .contains('Startseite');
      });

    it('leave the test via iqb-logo', () => {
      cy.get('[data-cy="logo"]')
        .click();
      cy.get('[data-cy="dialog-title"]')
        .contains('Sicher, dass du den Test beenden möchtest?')
        .should('be.visible');
      cy.get('[data-cy="dialog-confirm"]')
        .click();
      cy.get('[data-cy="booklet-CY-BKLT_TC-4"]');
    });
  });

  describe('check responses and logs', { testIsolation: false }, () => {
    before(() => {
      cleanUp();
      visitLoginPage();
    });

    it('download a responses/log file with groupname: Hot-Restart', () => {
      loginSuperAdmin();
      openWorkspace('workspace-card-sample_workspace', 1);
      cy.get('[data-cy="Ergebnisse/Antworten"]')
        .click();
      selectResultGroup('Hot-Restart');
      cy.intercept('GET', `${getTestUrls().backend}/workspace/1/report/response?*`).as('waitForDownloadResponse');
      cy.get('[data-cy="download-responses"]')
        .click();
      cy.wait('@waitForDownloadResponse');
      selectResultGroup('Hot-Restart');
      cy.intercept('GET', `${getTestUrls().backend}/workspace/1/report/log?*`).as('waitForDownloadLogs');
      cy.get('[data-cy="download-logs"]')
        .click();
      cy.wait('@waitForDownloadLogs');
      logoutAdmin();
    });

    it('check responses from first login', () => {
      getResultFileRows('responses')
        .then(responses => {
          // metadata
          expect(responses[1]).to.be.match(/\bhot-restart\b/);
          expect(responses[1]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[1]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[1]).to.be.match(/\bCY-Unit.Sample-100\b/);
          expect(responses[2]).to.be.match(/\bhot-restart\b/);
          expect(responses[2]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[2]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[2]).to.be.match(/\bCY-Unit.Sample-101\b/);
          expect(responses[3]).to.be.match(/\bhot-restart\b/);
          expect(responses[3]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[3]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[3]).to.be.match(/\bCY-Unit.Sample-102\b/);
          expect(responses[4]).to.be.match(/\bhot-restart\b/);
          expect(responses[4]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[4]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[4]).to.be.match(/\bCY-Unit.Sample-103\b/);
          expect(responses[5]).to.be.match(/\bhot-restart\b/);
          expect(responses[5]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[5]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[5]).to.be.match(/\bCY-Unit.Sample-104\b/);
          // responses unit1-3
          expect(responses[2]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[3]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[4]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
        });
    });

    it('check responses from second login', () => {
      getResultFileRows('responses')
        .then(responses => {
          // metadata
          expect(responses[6]).to.be.match(/\bhot-restart\b/);
          expect(responses[6]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[6]).to.be.match(/\bva4dg-jc\b/);
          expect(responses[6]).to.be.match(/\bCY-Unit.Sample-100\b/);
          expect(responses[7]).to.be.match(/\bhot-restart\b/);
          expect(responses[7]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[7]).to.be.match(/\bva4dg-jc\b/);
          expect(responses[7]).to.be.match(/\bCY-Unit.Sample-101\b/);
          expect(responses[8]).to.be.match(/\bhot-restart\b/);
          expect(responses[8]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[8]).to.be.match(/\bva4dg-jc\b/);
          expect(responses[8]).to.be.match(/\bCY-Unit.Sample-102\b/);
          expect(responses[9]).to.be.match(/\bhot-restart\b/);
          expect(responses[9]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[9]).to.be.match(/\bva4dg-jc\b/);
          expect(responses[9]).to.be.match(/\bCY-Unit.Sample-103\b/);
          expect(responses[10]).to.be.match(/\bhot-restart\b/);
          expect(responses[10]).to.be.match(/\bTest_Ctrl-7\b/);
          expect(responses[10]).to.be.match(/\bva4dg-jc\b/);
          expect(responses[10]).to.be.match(/\bCY-Unit.Sample-104\b/);
          // responses unit1-3
          expect(responses[7]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[8]).to.be.match((/\bid"":""radio2"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[9]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
        });
    });

    it('check responses from third login', () => {
      getResultFileRows('responses')
        .then(responses => {
          // metadata
          // metadata
          expect(responses[11]).to.be.match(/\bhot-restart\b/);
          expect(responses[11]).to.be.match(/\bTest_Ctrl-8\b/);
          expect(responses[11]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[11]).to.be.match(/\bCY-Unit.Sample-100\b/);
          expect(responses[12]).to.be.match(/\bhot-restart\b/);
          expect(responses[12]).to.be.match(/\bTest_Ctrl-8\b/);
          expect(responses[12]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[12]).to.be.match(/\bCY-Unit.Sample-101\b/);
          expect(responses[13]).to.be.match(/\bhot-restart\b/);
          expect(responses[13]).to.be.match(/\bTest_Ctrl-8\b/);
          expect(responses[13]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[13]).to.be.match(/\bCY-Unit.Sample-102\b/);
          expect(responses[14]).to.be.match(/\bhot-restart\b/);
          expect(responses[14]).to.be.match(/\bTest_Ctrl-8\b/);
          expect(responses[14]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[14]).to.be.match(/\bCY-Unit.Sample-103\b/);
          expect(responses[15]).to.be.match(/\bhot-restart\b/);
          expect(responses[15]).to.be.match(/\bTest_Ctrl-8\b/);
          expect(responses[15]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[15]).to.be.match(/\bCY-Unit.Sample-104\b/);
          // responses unit1-3
          expect(responses[12]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[13]).to.be.match((/\bid"":""radio2"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[14]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
        });
    });

    it('check responses from fourth login', () => {
      getResultFileRows('responses')
        .then(responses => {
          // metadata
          // metadata
          expect(responses[16]).to.be.match(/\bhot-restart\b/);
          expect(responses[16]).to.be.match(/\bTest_Ctrl-9\b/);
          expect(responses[16]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[16]).to.be.match(/\bCY-Unit.Sample-100\b/);
          expect(responses[17]).to.be.match(/\bhot-restart\b/);
          expect(responses[17]).to.be.match(/\bTest_Ctrl-9\b/);
          expect(responses[17]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[17]).to.be.match(/\bCY-Unit.Sample-101\b/);
          expect(responses[18]).to.be.match(/\bhot-restart\b/);
          expect(responses[18]).to.be.match(/\bTest_Ctrl-9\b/);
          expect(responses[18]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[18]).to.be.match(/\bCY-Unit.Sample-102\b/);
          expect(responses[19]).to.be.match(/\bhot-restart\b/);
          expect(responses[19]).to.be.match(/\bTest_Ctrl-9\b/);
          expect(responses[19]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[19]).to.be.match(/\bCY-Unit.Sample-103\b/);
          expect(responses[20]).to.be.match(/\bhot-restart\b/);
          expect(responses[20]).to.be.match(/\bTest_Ctrl-9\b/);
          expect(responses[20]).to.be.match(/\bh5ki-bd\b/);
          expect(responses[20]).to.be.match(/\bCY-Unit.Sample-104\b/);
          // responses unit1-3
          expect(responses[17]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[18]).to.be.match((/\bid"":""radio2"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
          expect(responses[19]).to.be.match((/\bid"":""radio1"",""status"":""VALUE_CHANGED"",""value"":""true\b/));
        });
    });
  });
});

