import {
  getTestUrls,
  cleanUp, clickCardButton,
  loginMonitor,
  loginTestTaker,
  logoutFromRunningTestWithConfirmation,
  probeBackendApi,
  resetBackendTestData,
  visitLoginPage,
  waitForTestId
} from '../utils';

describe('Check monitor functions', { testIsolation: false }, () => {
  let testId: number;

  before(() => {
    cleanUp();
    resetBackendTestData();
    probeBackendApi();
    visitLoginPage();
    // one test needs to be started for the group monitor to gain functionality
    loginTestTaker('testtaker-a', '123');
    waitForTestId().then(id => {
      testId = id;
    });
    logoutFromRunningTestWithConfirmation();
  });

  it('group-monitor login', () => {
    visitLoginPage();
    loginMonitor('GM-1', '');
    clickCardButton('gm-card-0');
    cy.contains('testtaker-a');
  });

  it('switch: control all', () => {
    cy.get('[data-cy="GM_control_all_tests"]')
      .click();
    cy.get('[data-cy="GM-tt-checkbox"]');
    cy.get('[data-cy="GM_control_all_tests"]')
      .click();
  });

  it('button: pause', () => {
    cy.intercept('PUT', `${getTestUrls().backend}/monitor/command`, req => {
      req.continue(res => {
        expect(req.body.testIds).to.include(testId);
        expect(req.body.keyword).to.equal('pause');
      });
    }).as('PauseCommand');
    cy.get('[data-cy="GM_pause_button"]')
      .click();
    cy.wait('@PauseCommand');
  });

  it('button: resume', () => {
    cy.intercept('PUT', `${getTestUrls().backend}/monitor/command`, req => {
      req.continue(res => {
        expect(req.body.testIds).to.include(testId);
        expect(req.body.keyword).to.equal('resume');
      });
    }).as('ResumeCommand');
    cy.get('[data-cy="GM_forward_button"]')
      .click();
    cy.wait('@ResumeCommand');
  });

  it('button: go to', () => {
    cy.get('[data-cy="gm-testlet-select"]')
      .click({ force: true });
    cy.intercept('PUT', `${getTestUrls().backend}/monitor/command`, req => {
      req.continue(res => {
        expect(req.body.testIds).to.include(testId);
        expect(req.body.arguments[1]).to.equal('CY-Unit.Sample-101');
        expect(req.body.keyword).to.equal('goto');
      });
    }).as('goToCommand');
    cy.get('[data-cy="GM_jump_button"]')
      .contains('Block 1')
      .click();
    cy.wait('@goToCommand');
  });

  it('button: test terminate', () => {
    cy.get('[data-cy="gm-testlet-select"]')
      .click({ force: true });
    cy.intercept('PUT', `${getTestUrls().backend}/monitor/command`, req => {
      req.continue(res => {
        expect(req.body.arguments[0]).to.equal('lock');
        expect(req.body.keyword).to.equal('terminate');
      });
    }).as('terminateCommand');
    cy.get('[data-cy="GM_end_button"]')
      .click();
    cy.get('[data-cy="dialog-title"]')
      .contains('Testdurchführung beenden');
    cy.get('[data-cy="dialog-confirm"]')
      .click();
    cy.wait('@terminateCommand');
    cy.contains('Testgruppen-Überwachung');
  });

  it('button: unlock', () => {
    clickCardButton('gm-card-0');
    // the toolbar renders before the session list arrives, so wait for a session to be there
    cy.contains('testtaker-a');
    cy.intercept('POST', `${getTestUrls().backend}/monitor/group/filter-profiles/tests/unlock`, req => {
      req.continue(res => {
        expect(req.body.testIds).to.include(testId);
      });
    }).as('unlockCommand');
    cy.get('[data-cy="GM_lock_button"]')
      .click();
    cy.wait('@unlockCommand');
  });
});
