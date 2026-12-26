import type { NextApiRequest, NextApiResponse } from 'next';
import { createApi } from 'lotus-api';

export const config = { api: { bodyParser: false, externalResolver: true } };

let instance: ReturnType<typeof createApi> | undefined;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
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
