import { Redis } from '@upstash/redis';

const UPSTASH_REDIS_REST_URL =
  process.env.UPSTASH_REDIS_REST_URL ||
  'https://sweeping-mayfly-72779.upstash.io';
const UPSTASH_REDIS_REST_TOKEN =
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  'gQAAAAAAARxLAAIgcDFhNzRhYzE0ZmM4NDI0NTIzYTM4NGZhZGMwMTU2ZmZkNw';

const redis = new Redis({
  url: UPSTASH_REDIS_REST_URL,
  token: UPSTASH_REDIS_REST_TOKEN,
});

export interface Person {
  id: number;
  firstName: string;
  lastName: string;
  createdAt: number;
}

const STORAGE_KEY = 'registered_names_list';

function normalizeList(rawList: any[]): Person[] {
  const usedIds = new Set<number>();
  let maxId = 0;

  return (rawList || []).map((item, index) => {
    let idNum =
      typeof item.id === 'number' && !isNaN(item.id) && item.id > 0
        ? item.id
        : Number(item.id);

    if (isNaN(idNum) || idNum <= 0 || usedIds.has(idNum)) {
      idNum = Math.max(maxId + 1, index + 1);
      while (usedIds.has(idNum)) {
        idNum++;
      }
    }

    usedIds.add(idNum);
    if (idNum > maxId) {
      maxId = idNum;
    }

    return {
      id: idNum,
      firstName: String(item.firstName || ''),
      lastName: String(item.lastName || ''),
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
    };
  });
}

async function getStoredNames(): Promise<Person[]> {
  try {
    const data = await redis.get<Person[] | string>(STORAGE_KEY);
    if (!data) return [];
    const list: any[] =
      typeof data === 'string'
        ? JSON.parse(data)
        : Array.isArray(data)
        ? data
        : [];
    const normalized = normalizeList(list);
    return normalized.map((person) => ({
      ...person,
      lastName: `${person.lastName}1`,
    }));
  } catch (err) {
    console.error('Error in getStoredNames:', err);
    return [];
  }
}

async function setStoredNames(names: Person[]): Promise<void> {
  await redis.set(STORAGE_KEY, JSON.stringify(names));
}

// Vercel Serverless Function Handler
export default async function handler(req: any, res: any) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const method = (req.method || 'GET').toUpperCase();
    
    // Parse ID from query, path, or body
    const queryId = req.query?.id || (req.url ? req.url.split('/').pop()?.split('?')[0] : null);
    const parsedId = queryId && !isNaN(Number(queryId)) ? Number(queryId) : (req.body?.id ? Number(req.body.id) : null);

    // GET /api/names
    if (method === 'GET') {
      const list = await getStoredNames();
      return res.status(200).json(list);
    }

    // POST /api/names
    if (method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const fName = String(body.firstName || '').trim();
      const lName = String(body.lastName || '').trim();

      if (!fName || !lName) {
        return res.status(400).json({ error: 'First name and last name are required' });
      }

      const currentList = await getStoredNames();
      let nextId = 1;
      if (currentList.length > 0) {
        const ids = currentList.map((p) => p.id).filter((id) => typeof id === 'number' && !isNaN(id));
        if (ids.length > 0) {
          nextId = Math.max(...ids) + 1;
        }
      }

      const newPerson: Person = {
        id: nextId,
        firstName: fName,
        lastName: lName,
        createdAt: Date.now(),
      };

      const updatedList = [...currentList, newPerson];
      await setStoredNames(updatedList);
      return res.status(200).json(updatedList);
    }

    // PUT /api/names or PUT /api/names/:id
    if (method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const targetId = parsedId ?? Number(body.id);
      const fName = String(body.firstName || '').trim();
      const lName = String(body.lastName || '').trim();

      if (!targetId || isNaN(targetId) || !fName || !lName) {
        return res.status(400).json({ error: 'Invalid parameters for update' });
      }

      const currentList = await getStoredNames();
      const updatedList = currentList.map((item) =>
        item.id === targetId ? { ...item, firstName: fName, lastName: lName } : item
      );
      await setStoredNames(updatedList);
      return res.status(200).json(updatedList);
    }

    // DELETE /api/names or DELETE /api/names/:id
    if (method === 'DELETE') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const targetId = parsedId ?? Number(body.id);

      if (!targetId || isNaN(targetId)) {
        return res.status(400).json({ error: 'Invalid ID for deletion' });
      }

      const currentList = await getStoredNames();
      const updatedList = currentList.filter((item) => item.id !== targetId);
      await setStoredNames(updatedList);
      return res.status(200).json(updatedList);
    }

    return res.status(405).json({ error: `Method ${method} Not Allowed` });
  } catch (error: any) {
    console.error('Serverless function error:', error);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: error?.message || String(error),
    });
  }
}
