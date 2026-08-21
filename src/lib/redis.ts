import { Redis } from '@upstash/redis';

export const redis = new Redis({
  url: 'https://sweeping-mayfly-72779.upstash.io',
  token: 'gQAAAAAAARxLAAIgcDFhNzRhYzE0ZmM4NDI0NTIzYTM4NGZhZGMwMTU2ZmZkNw',
});

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  createdAt: number;
}

const STORAGE_KEY = 'registered_names_list';

export async function fetchNames(): Promise<Person[]> {
  try {
    const data = await redis.get<Person[] | string>(STORAGE_KEY);
    if (!data) return [];
    if (typeof data === 'string') {
      return JSON.parse(data);
    }
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching names:', error);
    throw error;
  }
}

export async function saveNames(names: Person[]): Promise<void> {
  try {
    await redis.set(STORAGE_KEY, JSON.stringify(names));
  } catch (error) {
    console.error('Error saving names:', error);
    throw error;
  }
}

export async function addPerson(firstName: string, lastName: string): Promise<Person[]> {
  const currentList = await fetchNames();
  const newPerson: Person = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    createdAt: Date.now(),
  };
  const updatedList = [newPerson, ...currentList];
  await saveNames(updatedList);
  return updatedList;
}

export async function deletePerson(id: string): Promise<Person[]> {
  const currentList = await fetchNames();
  const updatedList = currentList.filter((item) => item.id !== id);
  await saveNames(updatedList);
  return updatedList;
}

export async function updatePerson(id: string, firstName: string, lastName: string): Promise<Person[]> {
  const currentList = await fetchNames();
  const updatedList = currentList.map((item) =>
    item.id === id
      ? { ...item, firstName: firstName.trim(), lastName: lastName.trim() }
      : item
  );
  await saveNames(updatedList);
  return updatedList;
}
