import create from 'zustand';

export type WVEntity = {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  altitude: number;
  timestamp: number;
  metadata: Record<string, any>;
};

type State = {
  entities: Record<string, WVEntity>;
  setEntities: (arr: WVEntity[]) => void;
  clearEntities: () => void;
  getArray: () => WVEntity[];
  getById: (id: string) => WVEntity | undefined;
};

// Zustand typings can vary with local setup; cast to any to avoid TS import issues
type CreateState = (creator: (set: any, get: any) => State) => any;
const createStore = (create as unknown) as CreateState;
const useStore = createStore((set: any, get: any) => ({
  entities: {},
  setEntities: (arr: WVEntity[]) => {
    const map: Record<string, WVEntity> = { ...get().entities };
    for (const e of arr) {
      map[e.id] = e;
    }
    // limit to 500 by timestamp
    const all = Object.values(map).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 500);
    const limited: Record<string, WVEntity> = {};
    for (const e of all) limited[e.id] = e;
    set({ entities: limited });
  },
  clearEntities: () => set({ entities: {} }),
  getArray: () => Object.values(get().entities),
  getById: (id: string) => get().entities[id]
}));

export default useStore;
