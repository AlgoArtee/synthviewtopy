import { chromium as installedChromium } from '../node_modules/playwright/index.mjs';

const executablePath = process.env.PLAYWRIGHT_CHROME_EXECUTABLE;

export const chromium = {
  launch(options = {}) {
    return installedChromium.launch({
      ...options,
      // The full apartment can exceed SwiftShader's practical shader limits.
      // Opt in to native GPU verification without changing the bundled client.
      ...(process.env.PLAYWRIGHT_NATIVE_GPU === '1' ? {
        args: [...(options.args ?? []).filter(arg => !/^--use-(gl|angle)=/.test(arg)), '--enable-gpu', '--ignore-gpu-blocklist'],
      } : {}),
      ...(executablePath ? { executablePath } : {}),
    });
  },
};
