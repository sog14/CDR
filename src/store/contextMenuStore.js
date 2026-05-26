import { create } from 'zustand';

export const useContextMenuStore = create((set) => ({
  open: false,
  x: 0,
  y: 0,
  payload: null, // { kind, value, row }
  show: ({ x, y, payload }) => set({ open: true, x, y, payload }),
  hide: () => set({ open: false, payload: null }),
}));
