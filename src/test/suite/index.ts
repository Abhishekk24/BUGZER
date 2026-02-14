import * as path from 'path';
import Mocha from 'mocha';
import { glob } from 'glob';

export function run(): Promise<void> {
  // Create the mocha test
  const mocha = new Mocha({
    ui: 'tdd',
    color: true
  });

  const testsRoot = path.resolve(__dirname, '..');

  return (async () => {
    try {
      // glob v10 uses promise-based API
      const files = await glob('**/**.test.js', { cwd: testsRoot });

      // Add files to the test suite
      files.forEach((f: string) => mocha.addFile(path.resolve(testsRoot, f)));

      // Run the mocha test
      return new Promise<void>((c, e) => {
        mocha.run((failures: number) => {
          if (failures > 0) {
            e(new Error(`${failures} tests failed.`));
          } else {
            c();
          }
        });
      });
    } catch (err) {
      console.error(err);
      return Promise.reject(err);
    }
  })();
}

