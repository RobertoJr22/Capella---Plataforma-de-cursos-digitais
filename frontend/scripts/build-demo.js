/** Gera build-demo/ com a API no mesmo endereço (/api), para o servidor de demonstração. */
const { spawnSync } = require('child_process');

const result = spawnSync(process.execPath, [require.resolve('react-scripts/scripts/build')], {
  stdio: 'inherit',
  env: { ...process.env, REACT_APP_API_URL: '/api', BUILD_PATH: 'build-demo', GENERATE_SOURCEMAP: 'false', INLINE_RUNTIME_CHUNK: 'false' },
});
process.exit(result.status ?? 1);
