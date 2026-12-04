import { cp, mkdir, rm } from 'node:fs/promises';

const dest = 'dist/server';
await rm(dest, { recursive: true, force: true });
await mkdir(dest + '/rdfz-runtime', { recursive: true });
await cp('server', dest, { recursive: true });
await cp('rdfz-runtime/server.cjs', dest + '/rdfz-runtime/server.cjs');
