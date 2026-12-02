/* eslint-disable no-param-reassign, max-len */
// eslint-disable-next-line import/no-unresolved
const dreddHooks = require('hooks');
const fs = require('fs');
const { Readable } = require('stream');
const Multipart = require('../../node_modules/multi-part');

const skipAfterFirstFail = true; // change this to debug
let errorOccurred = false;

const sampledataDir = fs.realpathSync(`${__dirname}/../../sampledata`);

const changeAuthToken = (transaction, newAuthTokenData) => {
  if (typeof transaction.request.headers.AuthToken === 'undefined') {
    return;
  }

  let authToken = '';
  const tokenType = transaction.request.headers.AuthToken.split(':')[0];

  switch (tokenType) {
    case 'a':
      authToken = newAuthTokenData.adminToken;
      break;
    case 'p':
      authToken = newAuthTokenData.personToken;
      break;
    case 'l':
      authToken = newAuthTokenData.loginToken;
      break;
    case 'g':
      authToken = newAuthTokenData.groupMonitorToken;
      break;
    case 'm':
      authToken = newAuthTokenData.groupMonitorToken;
      break;
    case 's':
      authToken = newAuthTokenData.studyMonitorToken;
      break;
    default:
  }

  transaction.request.headers.AuthToken = authToken;
};

const changeBody = (transaction, changeMap) => {
  if (!transaction.request.body) {
    return;
  }

  const body = JSON.parse(transaction.request.body);

  Object.keys(changeMap).forEach(key => {
    if (typeof body[key] !== 'undefined') {
      body[key] = changeMap[key];
    }
  });

  transaction.request.body = JSON.stringify(body);
};

const deleteBodyKeys = (transaction, keys) => {
  if (!transaction.request.body) {
    return;
  }

  const body = JSON.parse(transaction.request.body);

  keys.forEach(key => { delete body[key]; });

  transaction.request.body = JSON.stringify(body);
};

const changeUri = (transaction, changeMap) => {
  Object.keys(changeMap).forEach(key => {
    // eslint-disable-next-line no-param-reassign
    transaction.request.uri = transaction.request.uri.replace(key, changeMap[key]);
    // eslint-disable-next-line no-param-reassign
    transaction.fullPath = transaction.fullPath.replace(key, changeMap[key]);
  });
};

const beforeEach = async (transaction, done) => {
  try {
    // skip everything after first failed test
    if (errorOccurred && skipAfterFirstFail) {
      // eslint-disable-next-line no-param-reassign
      transaction.skip = true;
      return done();
    }

    // use virtual environment
    transaction.request.headers.TestMode = 'api';

    // start debugging session
    transaction.request.uri += '?XDEBUG_SESSION_START=IDEA';

    // inject login credentials if necessary
    switch (transaction.expected.statusCode) {
      case '200':
      case '201':
      case '205':
      case '207':
      case '413':
        changeAuthToken(transaction, {
          adminToken: 'static:admin:super',
          loginToken: 'static:login:test',
          personToken: 'static:person:sample_group_test_xxx',
          groupMonitorToken: 'static:person:sample_group_test-group-monitor_',
          studyMonitorToken: 'static:person:study_group_test-study-monitor_'
        });
        break;
      case '400':
        changeBody(transaction, {
          password: '__totally_invalid_password__',
          code: '__invalid_code__',
          signature: '__invalid_signature__'
        });
        // The re-authentication ("confirm your own password") endpoints return 400 when the
        // password field is missing entirely, not just wrong - so simulate that by removing it,
        // rather than by corrupting its value like changeBody above (a wrong-but-present password
        // is a 403, not a 400). Deleting a key that isn't present on a given transaction is a no-op,
        // so this is safe to apply to every 400 case, not just these endpoints.
        deleteBodyKeys(transaction, ['p', 'oldPassword']);
        changeAuthToken(transaction, {
          loginToken: 'static:login:test',
          adminToken: 'static:admin:super'
        });
        break;
      case '401':
        changeAuthToken(transaction, {});
        break;
      case '403':
        changeAuthToken(transaction, {
          adminToken: '__invalid_token__',
          loginToken: '__invalid_token__',
          personToken: '__invalid_token__',
          groupMonitorToken: '__invalid_token__',
          studyMonitorToken: '__invalid_token__'
        });
        changeUri(transaction, {
          '/static%3Agroup%3Asample_group/': '/__invalid_token__/'
        });
        break;
      case '404':
        changeAuthToken(transaction, {
          adminToken: 'static:admin:super',
          loginToken: 'static:login:test',
          personToken: 'static:person:sample_group_test_xxx',
          groupMonitorToken: 'static:person:sample_group_test-group-monitor_',
          studyMonitorToken: 'static:person:study_group_test-study-monitor_'
        });
        changeUri(transaction, {
          '/workspace/1': '/workspace/13',
          '/test/1/connection-lost': '/test/13/connection-lost',
          '/SAMPLE_UNITCONTENTS.HTM': '/not-existing-unit'
        });
        break;
      case '409':
        changeAuthToken(transaction, {
          adminToken: 'static:admin:super'
        });
        break;
      case '410':
        changeAuthToken(transaction, {
          adminToken: 'static:admin:expired_user',
          loginToken: 'static:login:test-expired',
          personToken: 'static:person:expired_group_test-expired_xxx',
          groupMonitorToken: 'static:person:expired_group_expired-group-monitor_',
          studyMonitorToken: 'static:person:expired_group_expired-study-monitor_'
        });
        break;
      default:
        transaction.skip = true;
        return done();
    }

    // Ask for exactly what the spec promises to answer with, media-type parameters included, so
    // that a value like `text/csv;charset=utf-8` is exercised the way a client would send it
    if (transaction.expected.headers['Content-Type']) {
      // eslint-disable-next-line no-param-reassign
      transaction.request.headers.Accept = transaction.expected.headers['Content-Type'];
    }
  } catch (e) {
    transaction.fail = e;
  }

  return done();
};

const beforeEachValidation = async (transaction, done) => {
  // nginx an apache use different spellings for this - so normalize
  ['content-type', 'Content-Type']
    .forEach(spellingVariant => {
      if (transaction.real.headers[spellingVariant]) {
        transaction.real.headers[spellingVariant] = transaction.real.headers[spellingVariant].toLowerCase().replace('; ', ';');
      }
    });
  done();
};

const attachUploadFile = async (transaction, done) => {
  try {
    const form = new Multipart();
    form.append('fileforvo', fs.createReadStream(`${sampledataDir}/Unit.xml`, 'utf-8'), { filename: 'SAMPLE_UNIT.XML' });
    // multi-part v4 dropped v3's synchronous `stream()` in favour of the async `buffer()`, which
    // generates the multipart body and returns it in one go. Dredd wants the request body as a
    // string, so the buffer is decoded here.
    transaction.request.body = (await form.buffer()).toString();
    transaction.request.headers['Content-Type'] = form.getHeaders()['content-type'];
  } catch (e) {
    transaction.fail = e;
  }
  done();
};

const addInvalidUploadFile = async (transaction, done) => {
  try {
    const form = new Multipart();
    form.append('fileforvo', fs.createReadStream(`${sampledataDir}/Unit.xml`, 'utf-8'), { filename: 'SAMPLE_UNIT.XML' });
    transaction.request.body = (await form.buffer())
      .toString()
      .replace('<Unit', '<Invalid')
      .replace('</Unit', '</Invalid');
    transaction.request.headers['Content-Type'] = form.getHeaders()['content-type'];
  } catch (e) {
    transaction.fail = e;
  }
  done();
};

const addHugeFile = async (transaction, done) => {
  try {
    const form = new Multipart();
    const tooBigContent = Readable.from(['x'.repeat(1024)]);
    form.append('MAX_FILE_SIZE', '512');
    form.append('fileforvo', tooBigContent, { filename: 'HUGE_FILE.XML' });
    transaction.request.body = (await form.buffer()).toString();
    transaction.request.headers['Content-Type'] = form.getHeaders()['content-type'];
  } catch (e) {
    transaction.fail = e;
  }
  done();
};

const addResourceToExpectation = async (transaction, done) => {
  transaction.expected.body = fs.readFileSync(`${sampledataDir}/SAMPLE_UNITCONTENTS.HTM`).toString();
  done();
};

const addBookletToExpectation = async (transaction, done) => {
  transaction.expected.body = fs.readFileSync(`${sampledataDir}/Booklet.xml`).toString();
  done();
};

const attachBOM = async (transaction, done) => {
  transaction.expected.body = `\uFEFF${transaction.expected.body}`;
  done();
};

const attachUploadImage = async (transaction, done) => {
  try {
    const form = new Multipart();
    form.append('attachment', Readable.from(['image data']), { filename: 'image.png' });
    form.append('type', 'image');
    transaction.request.body = (await form.buffer()).toString();
    transaction.request.headers['Content-Type'] = form.getHeaders()['content-type'];
  } catch (e) {
    transaction.fail = e;
  }
  done();
};

const replaceBody = body => async (transaction, done) => {
  transaction.request.body = JSON.stringify(body);
  done();
};

const skipTransaction = async (transaction, done) => {
  transaction.skip = true;
  done();
};

const finishAfterError = (transaction, done) => {
  // die after first failure
  if (transaction.results.valid === false) {
    errorOccurred = true;
  }
  done();
};

dreddHooks.beforeEach(beforeEach);
dreddHooks.beforeEachValidation(beforeEachValidation);
dreddHooks.before('specs > /monitor/profile/{profile_id} > Get a monitor profile > 200 > application/json', (transaction, done) => {
  transaction.request.headers.AuthToken = 'static:person:sample_group_test-group-monitor-2_';
  done();
});
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 201 > application/json', attachUploadFile);
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 207 > application/json', addInvalidUploadFile);
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 401', attachUploadFile);
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 403', attachUploadFile);
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 404', attachUploadFile);
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 410', attachUploadFile);
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 413', addHugeFile);
dreddHooks.beforeValidation('specs > /file/{group_token}/{+path} > get file by path > 200 > text/html;charset=utf-8', addResourceToExpectation);
dreddHooks.beforeValidation('/file/{group_token}/{+path} > get file by path > 200 > text/html;charset=utf-8', addResourceToExpectation);
dreddHooks.beforeValidation('specs > /workspace/{ws_id}/report/log > get report of logs > 200 > text/csv;charset=utf-8', attachBOM);
dreddHooks.beforeValidation('specs > /workspace/{ws_id}/report/response > get report of item responses > 200 > text/csv;charset=utf-8', attachBOM);
dreddHooks.beforeValidation('specs > /workspace/{ws_id}/report/review > get report of item reviews > 200 > text/csv;charset=utf-8', attachBOM);
dreddHooks.beforeValidation('specs > /reviews/export > get all reviews of a person > 200 > text/csv;charset=utf-8', attachBOM);
dreddHooks.beforeValidation('specs > /booklet/{booklet_name} > get a booklet > 200 > application/xml', addBookletToExpectation);
dreddHooks.before('specs > /attachment/{attachment_id}/file > upload a new attachment-file > 201', attachUploadImage);
dreddHooks.before('specs > /attachment/{attachment_id}/file > upload a new attachment-file > 401', attachUploadImage);
dreddHooks.before('specs > /attachment/{attachment_id}/file > upload a new attachment-file > 403', attachUploadImage);
dreddHooks.before('specs > /attachment/{attachment_id}/file > upload a new attachment-file > 404', attachUploadImage);
dreddHooks.before('specs > /attachment/{attachment_id}/file > upload a new attachment-file > 410', attachUploadImage);
// A name taken by an existing workspace or user provokes the conflict, an empty body the missing-parameter error.
// `sample_workspace`, `second_workspace` and `super` are created by TestEnvironment::createTestData.
dreddHooks.before('specs > /workspace > add a workspace > 400', replaceBody({}));
dreddHooks.before('specs > /workspace > add a workspace > 409', replaceBody({ name: 'sample_workspace' }));
dreddHooks.before('specs > /workspace/{ws_id} > rename a workspace > 400', replaceBody({}));
dreddHooks.before('specs > /workspace/{ws_id} > rename a workspace > 409', replaceBody({ name: 'second_workspace' }));
dreddHooks.before('specs > /user > add a user > 400', replaceBody({}));
dreddHooks.before('specs > /user > add a user > 409', replaceBody({ n: 'super', p: 'a_valid_password_1234' }));
dreddHooks.before('specs > /user/{user_id}/password > change user-password > 400', replaceBody({}));
// These 409 need a workspace that another upload or deletion holds a lock on. Each api-test request builds its
// own virtual filesystem, so a lock written by another request is never visible here.
dreddHooks.before('specs > /workspace/{ws_id}/file > upload file > 409', skipTransaction);
dreddHooks.before('specs > /workspace/{ws_id}/files > delete files > 409', skipTransaction);
// The api tests store files in the filesystem; only S3 storage redirects (covered by `make test-backend-s3`).
dreddHooks.before('specs > /file/{group_token}/{+path} > get file by path > 302', skipTransaction);
// Writing reviews needs a login in a mode that can review, but the sample test and its reviews belong to `test`
// (run-hot-return), whose token every success case uses.
dreddHooks.before('specs > /test/{test_id}/unit/{unit_name}/review > add review to unit > 201', skipTransaction);
dreddHooks.before('specs > /test/{test_id}/review > add review to booklet > 201', skipTransaction);
dreddHooks.before('specs > /test/{test_id}/unit/{unit_name}/review/{review_id} > update a unit review > 200', skipTransaction);
dreddHooks.before('specs > /test/{test_id}/review/{review_id} > update a booklet review > 200', skipTransaction);
// The CSV contains the report file's modification date, which is the time the test files were copied. The sys-check
// feature is going to be removed, so the CSV variant is not worth a workaround.
dreddHooks.before('specs > /workspace/{ws_id}/report/sys-check > get report of system checks > 200 > text/csv;charset=utf-8', skipTransaction);
// The test data contains no asset, and a successful upload needs a real image. Dredd does not support
// `additionalProperties` and expects the example's slots in the answer.
dreddHooks.before('specs > /asset-assignments > get the assets of the user interface\'s slots > 200 > application/json', skipTransaction);
dreddHooks.before('specs > /assets > upload an asset > 200 > application/json', skipTransaction);
dreddHooks.before('specs > /assets/{id} > delete an asset > 200 > application/json', skipTransaction);
dreddHooks.before('specs > /asset-assignments > assign assets to slots > 200 > application/json', skipTransaction);
dreddHooks.before('specs > /monitor/command > send command > 404', replaceBody({
  keyword: 'MY-COMMAND', arguments: [], timestamp: 1597906980, testIds: [9999]
}));
dreddHooks.before('specs > /monitor/group/{group_name}/tests/unlock > unlock a bunch of tests > 404', replaceBody({ testIds: [9999] }));
dreddHooks.before('specs > /monitor/group/{group_name}/tests/lock > Lock a bunch of tests > 404', replaceBody({ testIds: [9999] }));
dreddHooks.afterEach(finishAfterError);
