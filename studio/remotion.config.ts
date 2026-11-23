import { Config } from '@remotion/cli/config';
import fs from 'node:fs';
import path from 'node:path';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('angle');
// 严格锁定 concurrency=2，保护 16G 物理内存与 RTX 4060
Config.setConcurrency(2);

const localBrowserCandidates = [
  path.resolve(process.cwd(), '..', '.remotion', 'chrome-headless-shell', 'win64', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
  path.resolve(process.cwd(), '.remotion', 'chrome-headless-shell', 'win64', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
];

for (const candidate of localBrowserCandidates) {
  if (fs.existsSync(candidate)) {
    Config.setBrowserExecutable(candidate);
    break;
  }
}
