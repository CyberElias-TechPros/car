import { handleNextRequest } from '../../../../lib/api-adapter.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// All /api/v1/* routes (REST API + Paystack/Flutterwave webhooks + internal cron)
// are handled by the same business logic as the Node server (lib/api-handler.js).
export const GET = handleNextRequest;
export const POST = handleNextRequest;
export const PUT = handleNextRequest;
export const PATCH = handleNextRequest;
export const DELETE = handleNextRequest;
