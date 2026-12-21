import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'mongo/index': 'src/mongo/index.ts',
    'agui/index': 'src/agui/index.ts',
    'express/index': 'src/express/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: {
    compilerOptions: {
      ignoreDeprecations: '6.0',
    },
  },
  sourcemap: true,
  clean: true,
  target: 'node22',
  splitting: false,
  external: ['express', 'mongodb'],
});
