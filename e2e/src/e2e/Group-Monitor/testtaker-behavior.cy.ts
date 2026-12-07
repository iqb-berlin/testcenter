import {
  getTestUrls,
  cleanUp,
  loginMonitor,
  loginTestTaker,
  probeBackendApi,
  resetBackendTestData,
  visitLoginPage,
  sendMonitorCommand, logout,
  waitForTestId
} from '../utils';

describe('Check testtaker behavior', { testIsolation: false }, () => {
  let testId: number;

  before(() => {
    cleanUp();
    resetBackendTestData();
    probeBackendApi();
    visitLoginPage();
    loginMonitor('GM-1', '');
  });

  it('testtaker login', () => {
    visitLoginPage();
    loginTestTaker('testtaker-a', '123');
    waitForTestId().then(id => {
      testId = id;
    });
    cy.get('[data-cy="unit-title"]')
      .contains('Startseite');
  });

  it('pause', () => {
    sendMonitorCommand({
      method: 'PUT',
      url: `${getTestUrls().backend}/monitor/command`,
      expectedStatus: 201,
      keyword: 'pause',
      args: [],
      testIds: [testId]
    })
    cy.contains('Der Test wurde kurz angehalten.');
  });

  it('resume', () => {
    sendMonitorCommand({
      method: 'PUT',
      url: `${getTestUrls().backend}/monitor/command`,
      expectedStatus: 201,
      keyword: 'resume',
      args: [],
      testIds: [testId]
    })
    cy.get('[data-cy="unit-title"]')
      .contains('Startseite');
  });

  it('go to', () => {
    sendMonitorCommand({
      method: 'PUT',
      url: `${getTestUrls().backend}/monitor/command`,
      expectedStatus: 201,
      keyword: 'goto',
      args: ["id","CY-Unit.Sample-102",""],
      testIds: [testId]
    })
    cy.get('[data-cy="unit-title"]')
      .contains('Aufgabe2');
  });

  it('terminate', () => {
    sendMonitorCommand({
      method: 'PUT',
      url: `${getTestUrls().backend}/monitor/command`,
      expectedStatus: 201,
      keyword: 'terminate',
      args: ["lock"],
      testIds: [testId]
    })
    cy.get('[data-cy="booklet-CY-BKLT_GM-1"]')
      .contains('Fertig');
  });

  it('unlock', () => {
    sendMonitorCommand({
      method: 'POST',
      url: `${getTestUrls().backend}/monitor/group/filter-profiles/tests/unlock`,
      expectedStatus: 200,
      keyword: '',
      args: [],
      testIds: [testId]
    });
    logout();
    cy.get('[formcontrolname="name"]')
      .should(`be.visible`);
    visitLoginPage();
    loginTestTaker('testtaker-a', '123');
  });
});