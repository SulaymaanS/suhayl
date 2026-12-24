import { config } from 'zod';

// The security policy of the site forbids the code that zod would otherwise generate.
// Imported first by main.tsx: the setting must come before the first schema.
config({ jitless: true });
