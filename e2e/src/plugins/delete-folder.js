/* eslint-disable no-console */
const fs = require('node:fs');

module.exports = function deleteFolder(folderName) {
  console.log('deleting folder %s', folderName);
  fs.rmSync(folderName, { recursive: true, force: true, maxRetries: 10 });
  return null;
};
