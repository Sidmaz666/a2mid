import { openDB, IDBPDatabase } from 'idb';

export interface Project {
    id: string;
    name: string;
    date: number;
    notes: any[];
    bpm: number;
    duration: number;
    num_notes: number;
    audioUrl?: string;
    sourceFile?: string;
}

const DATABASE_NAME = 'a2mid-db';
const STORE_NAME = 'projects';

let dbPromise: Promise<IDBPDatabase<any>> | null = null;

const getDB = () => {
    if (typeof window === 'undefined') return null;
    if (!dbPromise) {
        dbPromise = openDB(DATABASE_NAME, 1, {
            upgrade(db) {
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                }
            },
        });
    }
    return dbPromise;
};

export const saveProject = async (project: Project) => {
    const db = await getDB();
    if (!db) return;
    await db.put(STORE_NAME, project);
};

export const getAllProjects = async (): Promise<Project[]> => {
    const db = await getDB();
    if (!db) return [];
    const projects = await db.getAll(STORE_NAME);
    return projects.sort((a, b) => b.date - a.date);
};

export const getProject = async (id: string): Promise<Project | undefined> => {
    const db = await getDB();
    if (!db) return undefined;
    return await db.get(STORE_NAME, id);
};

export const deleteProject = async (id: string) => {
    const db = await getDB();
    if (!db) return;
    await db.delete(STORE_NAME, id);
};
