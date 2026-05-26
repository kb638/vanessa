export type Session<T> = { service: T; startedAt: number };
const sessions = new Map<string, Session<any>>();
export const getSession   = (id: string) => sessions.get(id);
export const setSession   = (id: string, s: Session<any>) => sessions.set(id, s);
export const clearSession = (id: string) => sessions.delete(id);
