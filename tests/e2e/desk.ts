import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Where the copy lies that the editor’s tests write in, and where it is served. */
export const PORT = 5195, DESK = join(tmpdir(), 'offshore-edit-e2e');
