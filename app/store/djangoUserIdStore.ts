import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DjangoUserIdState {
  djangoUserId: string | null;
  setDjangoUserId: (id: string | null) => void;
  clearDjangoUserId: () => void;
}

export const useDjangoUserId = create<DjangoUserIdState>()(
  persist(
    (set) => ({
      djangoUserId: null,
      setDjangoUserId: (id) => set({ djangoUserId: id }),
      clearDjangoUserId: () => set({ djangoUserId: null }),
    }),
    {
      name: 'django-user-id-storage',
    }
  )
);