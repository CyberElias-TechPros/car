import { handleNextRequest } from '../../../../lib/api-adapter.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Public uploaded media (/files/public/<media id>) — same handler as the Node server.
export const GET = handleNextRequest;
