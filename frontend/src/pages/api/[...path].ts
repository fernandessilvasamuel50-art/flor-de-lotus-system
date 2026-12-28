import type { NextApiRequest, NextApiResponse } from 'next';
import { createApi } from 'lotus-api';

export const config = { api: { bodyParser: false, externalResolver: true } };

let instance: ReturnType<typeof createApi> | undefined;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  // A visual preview reads only the public catalogue. Customer sessions and
  // appointments are handled on the clinic's canonical origin.
  if (process.env.VERCEL_ENV === 'preview' && (!process.env.DATABASE_URL || !process.env.JWT_SECRET)) {
    const path = req.query.path;
    if (req.method !== 'GET' || !Array.isArray(path) || path.length !== 1 || path[0] !== 'services') {
      res.status(404).end();
      return;
    }
    try {
      const catalogue = await fetch('https://sublimepes.agendaclinte.com.br/api/services', {
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      });
      if (!catalogue.ok) throw new Error('Catalogue unavailable');
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(await catalogue.json());
    } catch {
      res.status(503).json({ message: 'Não foi possível consultar os serviços.' });
    }
    return;
  }
  instance ??= createApi().catch((error) => {
    instance = undefined;
    throw error;
  });
  const api = await instance;
  req.url = req.url?.replace(/^\/api\//, '/');
  // Let Express parse the query string without Next's catch-all parameter.
  Reflect.deleteProperty(req, 'query');
  await new Promise<void>((resolve, reject) => {
    res.once('finish', resolve);
    res.once('close', resolve);
    res.once('error', reject);
    api(req, res);
  });
}
