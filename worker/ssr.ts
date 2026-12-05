// Worker entry: the reservation API (index.ts) plus server-rendered pages.
import { handle } from '@astrojs/cloudflare/handler';
import headersFile from '../public/_headers?raw';
import api from './index.ts';

// public/_headers only covers static files, so rendered pages get the same headers here.
const security = headersFile
  .split('\n')
  .filter((line) => /^\s+\S+:/.test(line))
  .map((line) => {
    const at = line.indexOf(':');
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()] as const;
  });

export default {
  async fetch(req: Request, env: Parameters<typeof api.fetch>[1], context: unknown): Promise<Response> {
    if (new URL(req.url).pathname === '/api/reservations') return api.fetch(req, env);
    const rendered = await handle(req as never, env as never, context as never);
    const response = new Response(rendered.body, rendered);
    for (const [name, value] of security) response.headers.set(name, value);
    return response;
  },
};
