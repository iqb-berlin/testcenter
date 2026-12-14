import {
  forwardTo,
  getFromIframe, twoStepLogin,
  modifyPlayer,
  probeBackendApi,
  resetBackendTestData,
  visitLoginPage, clickCardButton
} from '../utils';

type ResponseContent = { id: string; value: unknown; status?: string };

type RawResponseRow = {
  unitname: string;
  laststate: string;
  responses: { content: string }[];
};

type ResponseRow = {
  unitname: string;
  laststate: unknown;
  responses: { content: ResponseContent[] }[];
};

const getResponses = (wsId = 1,
                      groups: string[] = ['sample_group']): Cypress.Chainable<ResponseRow[]> => cy
  .request<RawResponseRow[]>({
    url: `${Cypress.config().baseUrl}/api/workspace/${wsId}/report/response?dataIds=${groups.join('&')}`,
    method: 'GET',
    headers: { authToken: 'static:admin:super', testMode: 'integration' }
  })
  .then(response => {
    expect(response.status).to.equal(200);
    if (!Array.isArray(response.body)) throw new Error('invalid response');
    return response.body.map((row): ResponseRow => ({
      ...row,
      laststate: JSON.parse(row.laststate) as unknown,
      responses: row.responses.map(chunk => ({
        ...chunk,
        content: JSON.parse(chunk.content) as ResponseContent[]
      }))
    }));
  });

describe('Test Controller', { testIsolation: true }, () => {
  before(() => {
    resetBackendTestData();
    probeBackendApi();
  });

  beforeEach(() => {
    modifyPlayer([
      {
        replace: 'const overridePlayerSettings = (location.search);',
        with: 'const overridePlayerSettings = "?debounceStateMessages=0&debounceKeyboardEvents=0"'
      },
      {
        replace: 'window.vsp = { PlayerUI, Message, Pages, Log };',
        with:
          'window.vsp = { PlayerUI, Message, Pages, Log };' +
          'window.addEventListener(\'unload\', () => { Message.send._send(Message.send._createStateMsg(true)); });'
      }
    ]);
  });

  it('should not confuse response data if a last package was sent with window:unload', () => {
    visitLoginPage();
    twoStepLogin('test', 'user123');
    cy.get('[formcontrolname="code"]')
      .type('xxx');
    cy.get('[data-cy="continue"]')
      .click();
    cy.url().should('eq', `${Cypress.config().baseUrl}/#/r/starter`);
    clickCardButton('booklet-BOOKLET.SAMPLE-2');
    getFromIframe('iframe.unitHost')
      .find('#var1')
      .type('unit 1 - input');
    // eslint-disable-next-line cypress/no-unnecessary-waiting
    cy.wait(1000);
    forwardTo('Ⓐ Beginner Unit');
    getFromIframe('iframe.unitHost')
      .find('#var1')
      .type('unit 2 - input');
    // eslint-disable-next-line cypress/no-unnecessary-waiting
    cy.wait(1000);
    getFromIframe('iframe.unitHost')
      .find('#end-unit')
      .click();
    cy.get('[data-cy="dialog-title"]')
      .contains('Sicher, dass du den Test beenden möchtest?');
    cy.get('[data-cy="dialog-confirm"]')
      .click();
    // the responses are complete only once the test has ended
    cy.url().should('eq', `${Cypress.config().baseUrl}/#/r/starter`);
    // response outputs are ordered by groupname, loginname, code, unitname, originalUnitId (see AdminDAO)
    getResponses()
      .then(rows => {
        cy.log(`ROWS ${JSON.stringify(rows.map(row => row.responses))}`);
        expect(rows.length).to.equal(3);
        expect(rows[1].unitname).to.equal('beginner-unit');
        expect(rows[1].responses[0].content[0].id).to.equal('var1');
        expect(rows[1].responses[0].content[0].value).to.equal('unit 2 - input');
        expect(rows[2].unitname).to.equal('decision-unit');
        expect(rows[2].responses[0].content[0].id).to.equal('var1');
        expect(rows[2].responses[0].content[0].value).to.equal('unit 1 - input');
      });
  });
});
