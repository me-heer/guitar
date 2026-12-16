// Sync server: keeps one copy of progress per sync code in Workers KV and merges in each browser's progress.
// POST /progress/<code> with the browser's progress returns the merged progress. GET returns it without changing it.
import { mergeProgress } from '../js/merge.js';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const reply = (body, status = 200) => new Response(body, { status, headers: { ...CORS, 'content-type': 'application/json' } });
const error = (message, status) => reply(JSON.stringify({ error: message }), status);

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const code = new URL(request.url).pathname.match(/^\/progress\/(\d{36})$/)?.[1];
    if (!code) return error('Not found', 404);
    const stored = await env.PROGRESS.get(code);
    if (request.method === 'GET') return stored ? reply(stored) : error('No progress is saved under that sync code.', 404);
    if (request.method !== 'POST') return error('Method not allowed', 405);

    const body = await request.text();
    if (body.length > 1_000_000) return error('Progress is too large to sync.', 413);
    let incoming;
    try { incoming = JSON.parse(body); } catch { return error('Not JSON', 400); }
    if (incoming?.version !== 1 || typeof incoming.days !== 'object') return error('That is not Guitar Coach progress.', 400);

    const merged = JSON.stringify(mergeProgress(stored ? JSON.parse(stored) : incoming, incoming));
    if (merged !== stored) await env.PROGRESS.put(code, merged);
    return reply(merged);
  },
};
