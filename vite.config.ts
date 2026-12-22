import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: Object.fromEntries(
      [
        ['app', '@app'],
        ['components', '@components'],
        ['hooks', '@hooks'],
        ['model', '@model'],
        ['utils', '@utils'],
        ['api', '@api'],
        ['mocks', '@mocks'],
        ['scss', '@scss'],
        ['assets', '@assets'],
      ].map(([dir, alias]) => [alias, new URL(`./src/${dir}/`, import.meta.url).pathname]),
    ),
  },
  test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'], clearMocks: true },
});
