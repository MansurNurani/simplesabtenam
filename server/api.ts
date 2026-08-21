import express, { Request, Response } from 'express';
import { Redis } from '@upstash/redis';
import dotenv from 'dotenv';

dotenv.config();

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

  return rawList.map((item, index) => {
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
}

async function setStoredNames(names: Person[]): Promise<void> {
  await redis.set(STORAGE_KEY, JSON.stringify(names));
}

export const apiRouter = express.Router();
apiRouter.use(express.json());

// GET /api/names
apiRouter.get('/names', async (_req: Request, res: Response) => {
  try {
    const list = await getStoredNames();
    res.json(list);
  } catch (error) {
    console.error('Error fetching names:', error);
    res.status(500).json({ error: 'Failed to fetch names' });
  }
});

// POST /api/names
apiRouter.post('/names', async (req: Request, res: Response) => {
  try {
    const { firstName, lastName } = req.body;
    const fName = String(firstName || '').trim();
    const lName = String(lastName || '').trim();

    if (!fName || !lName) {
      return res
        .status(400)
        .json({ error: 'First name and last name are required' });
    }

    const currentList = await getStoredNames();
    let nextId = 1;
    if (currentList.length > 0) {
      const ids = currentList
        .map((p) => p.id)
        .filter((id) => typeof id === 'number' && !isNaN(id));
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
    res.json(updatedList);
  } catch (error) {
    console.error('Error adding person:', error);
    res.status(500).json({ error: 'Failed to save name' });
  }
});

// PUT /api/names/:id
apiRouter.put('/names/:id', async (req: Request, res: Response) => {
  try {
    const targetId = Number(req.params.id);
    const { firstName, lastName } = req.body;
    const fName = String(firstName || '').trim();
    const lName = String(lastName || '').trim();

    if (isNaN(targetId) || !fName || !lName) {
      return res.status(400).json({ error: 'Invalid parameters' });
    }

    const currentList = await getStoredNames();
    const updatedList = currentList.map((item) =>
      item.id === targetId
        ? { ...item, firstName: fName, lastName: lName }
        : item
    );
    await setStoredNames(updatedList);
    res.json(updatedList);
  } catch (error) {
    console.error('Error updating person:', error);
    res.status(500).json({ error: 'Failed to update name' });
  }
});

// DELETE /api/names/:id
apiRouter.delete('/names/:id', async (req: Request, res: Response) => {
  try {
    const targetId = Number(req.params.id);
    if (isNaN(targetId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const currentList = await getStoredNames();
    const updatedList = currentList.filter((item) => item.id !== targetId);
    await setStoredNames(updatedList);
    res.json(updatedList);
  } catch (error) {
    console.error('Error deleting person:', error);
    res.status(500).json({ error: 'Failed to delete name' });
  }
});
