"use client";

import { useMemo, useSyncExternalStore } from 'react';

const storageKey = 'favoriteProductIds';
const favoriteChangeEvent = 'favoriteProductIdsChanged';

function getSnapshot() {
  if (typeof window === 'undefined') return '[]';
  return window.localStorage.getItem(storageKey) || '[]';
}

function getServerSnapshot() {
  return '[]';
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(favoriteChangeEvent, onStoreChange);

  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(favoriteChangeEvent, onStoreChange);
  };
}

export function useFavoriteIds() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return useMemo(() => {
    try {
      return JSON.parse(snapshot) as number[];
    } catch {
      return [];
    }
  }, [snapshot]);
}

export function saveFavoriteIds(ids: number[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(ids));
  window.dispatchEvent(new Event(favoriteChangeEvent));
}
