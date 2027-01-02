/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Writes the name of each package to a file when a process first loads it, both
// with `require` and `import`.
const fs = require('node:fs');
const {registerHooks} = require('node:module');
const path = require('node:path');
const {fileURLToPath} = require('node:url');

const jestPackages = path.resolve(__dirname, '../../packages') + path.sep;

const getPackageName = url => {
  if (!url.startsWith('file:')) {
    return undefined;
  }
  const file = fileURLToPath(url);
  const [, name] =
    /.*[/\\]node_modules[/\\]((?:@[^/\\]+[/\\])?[^/\\]+)/.exec(file) ?? [];
  if (name) {
    return name.replace('\\', '/');
  }
  return file.startsWith(jestPackages)
    ? `packages/${file.slice(jestPackages.length).split(path.sep)[0]}`
    : undefined;
};

const outputFile = path.join(
  process.env.PACKAGES_DIRECTORY,
  `${process.send ? 'worker' : 'main'}-${process.pid}`,
);
const packages = new Set();

registerHooks({
  load(url, context, nextLoad) {
    const name = getPackageName(url);
    if (name && !packages.has(name)) {
      packages.add(name);
      // Not when the process exits, because Jest can stop a worker before that.
      fs.appendFileSync(outputFile, `${name}\n`);
    }
    return nextLoad(url, context);
  },
});
