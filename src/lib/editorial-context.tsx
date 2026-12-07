import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  type Editorial, emptyEditorial, loadLocalEditorial, loadServerEditorial, mergeEditorial,
} from './editorial';

const Ctx = createContext<{ editorial: Editorial; ready: boolean; reload: () => void }>({
  editorial: emptyEditorial(), ready: false, reload: () => {},
});

export function EditorialProvider({ children }: { children: ReactNode }) {
  const [editorial, setEditorial] = useState<Editorial>(() => mergeEditorial(null, loadLocalEditorial()));
  const [ready, setReady] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    loadServerEditorial().then(server => {
      if (!alive) return;
      setEditorial(mergeEditorial(server, loadLocalEditorial()));
      setReady(true);
    });
    return () => { alive = false; };
  }, [nonce]);

  return (
    <Ctx.Provider value={{ editorial, ready, reload: () => setNonce(n => n + 1) }}>
      {children}
    </Ctx.Provider>
  );
}

export const useEditorial = () => useContext(Ctx);
