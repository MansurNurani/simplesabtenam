export interface Person {
  id: number;
  firstName: string;
  lastName: string;
  createdAt: number;
}

export async function fetchNames(): Promise<Person[]> {
  const response = await fetch('/api/names');
  if (!response.ok) {
    throw new Error(`Failed to fetch names: ${response.statusText}`);
  }
  return response.json();
}

export async function addPerson(firstName: string, lastName: string): Promise<Person[]> {
  const response = await fetch('/api/names', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ firstName, lastName }),
  });
  if (!response.ok) {
    throw new Error(`Failed to add person: ${response.statusText}`);
  }
  return response.json();
}

export async function deletePerson(id: number): Promise<Person[]> {
  const response = await fetch(`/api/names/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Failed to delete person: ${response.statusText}`);
  }
  return response.json();
}

export async function updatePerson(id: number, firstName: string, lastName: string): Promise<Person[]> {
  const response = await fetch(`/api/names/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ firstName, lastName }),
  });
  if (!response.ok) {
    throw new Error(`Failed to update person: ${response.statusText}`);
  }
  return response.json();
}
