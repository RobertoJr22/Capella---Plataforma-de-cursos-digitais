/**
 * Build de produção sem mapas do código-fonte (não expõe o código original)
 * e sem scripts embutidos no HTML (permite uma política CSP estrita: script-src 'self').
 */
const { spawnSync } = require('child_process');

const result = spawnSync(process.execPath, [require.resolve('react-scripts/scripts/build')], {
  stdio: 'inherit',
  env: { GENERATE_SOURCEMAP: 'false', INLINE_RUNTIME_CHUNK: 'false', ...process.env },
});
process.exit(result.status ?? 1);
