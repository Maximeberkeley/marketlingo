const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

// Newer Xcode releases ship a libc++ that no longer pulls <thread> in through other headers.
// React Native 0.81's HermesExecutorFactory.cpp uses std::thread and std::atomic without
// including them, so a local Xcode build fails in React-hermes with
//   "No member named 'thread' in namespace 'std'"
// plus a cascade of "expected" / shared_ptr / unique_ptr errors in the same file.
// This adds the two missing includes to the file in node_modules when the iOS project is
// generated (expo prebuild, locally and on EAS). Safe to run again; drop it once React Native
// includes <thread> there itself.
const MARKER = '// MarketLingo: include <thread> for newer Xcode';
const ANCHOR = '#include "HermesExecutorFactory.h"';

/** Returns the file's text with the includes added after its own header (once). */
function addThreadIncludes(source) {
  if (source.includes(MARKER)) return source;
  if (!source.includes(ANCHOR)) throw new Error('withHermesIncludesFix: HermesExecutorFactory.cpp changed; check the fix');
  return source.replace(ANCHOR, `${ANCHOR}\n\n${MARKER}\n#include <atomic>\n#include <thread>`);
}

function hermesExecutorFactoryPath(projectRoot) {
  const rn = path.dirname(require.resolve('react-native/package.json', { paths: [projectRoot] }));
  return path.join(rn, 'ReactCommon', 'hermes', 'executor', 'HermesExecutorFactory.cpp');
}

function withHermesIncludesFix(config) {
  return withDangerousMod(config, [
    'ios',
    async (nextConfig) => {
      const file = hermesExecutorFactoryPath(nextConfig.modRequest.projectRoot);
      if (fs.existsSync(file)) {
        const source = fs.readFileSync(file, 'utf8');
        const patched = addThreadIncludes(source);
        if (patched !== source) {
          fs.chmodSync(file, 0o644);
          fs.writeFileSync(file, patched);
        }
      }
      return nextConfig;
    },
  ]);
}

module.exports = withHermesIncludesFix;
module.exports.addThreadIncludes = addThreadIncludes;
module.exports.MARKER = MARKER;
