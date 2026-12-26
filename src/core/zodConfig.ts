import { z } from 'zod';

// Zod compiles parsers with `new Function` when it can. The hosting Content-Security-Policy forbids it,
// and even probing for it is reported. Import this before any schema is built.
z.config({ jitless: true });
