import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const newId = () => Math.random().toString(36).slice(2, 10);

export const useSuspectStore = create(
  persist(
    (set, get) => ({
      groups: [
        { id: 'default', name: 'Primary Suspects', items: [] },
      ],
      activeGroupId: 'default',

      createGroup: (name) => {
        const id = newId();
        set((s) => ({
          groups: [...s.groups, { id, name: name || `Group ${s.groups.length + 1}`, items: [] }],
          activeGroupId: id,
        }));
        return id;
      },
      renameGroup: (id, name) =>
        set((s) => ({ groups: s.groups.map((g) => (g.id === id ? { ...g, name } : g)) })),
      deleteGroup: (id) =>
        set((s) => {
          const groups = s.groups.filter((g) => g.id !== id);
          return {
            groups: groups.length ? groups : [{ id: 'default', name: 'Primary Suspects', items: [] }],
            activeGroupId: groups.length ? groups[0].id : 'default',
          };
        }),
      setActiveGroup: (id) => set({ activeGroupId: id }),

      addItem: (groupId, item) => {
        // item: { kind: 'phone'|'imei'|'cellid'|'imsi', value, label?, source?, addedAt }
        set((s) => ({
          groups: s.groups.map((g) => {
            if (g.id !== groupId) return g;
            const exists = g.items.some(
              (x) => x.kind === item.kind && x.value === item.value,
            );
            if (exists) return g;
            return {
              ...g,
              items: [...g.items, { ...item, addedAt: item.addedAt || new Date().toISOString() }],
            };
          }),
        }));
      },
      removeItem: (groupId, kind, value) =>
        set((s) => ({
          groups: s.groups.map((g) =>
            g.id === groupId
              ? { ...g, items: g.items.filter((x) => !(x.kind === kind && x.value === value)) }
              : g,
          ),
        })),

      compareWith: (groupId, candidates) => {
        // candidates: [{kind, value}]
        const g = get().groups.find((x) => x.id === groupId);
        if (!g) return [];
        const set1 = new Set(g.items.map((x) => `${x.kind}:${x.value}`));
        return candidates.filter((c) => set1.has(`${c.kind}:${c.value}`));
      },
    }),
    { name: 'cdr-suspects' },
  ),
);
