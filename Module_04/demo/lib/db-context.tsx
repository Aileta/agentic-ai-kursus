"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import initSqlJs from "sql.js";
import { Db } from "./db";
import { seed } from "./seed";

const Ctx = createContext<{ db: Db | null; rev: number; bump: () => void }>({ db: null, rev: 0, bump: () => {} });

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  const [rev, setRev] = useState(0);
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    initSqlJs({ locateFile: () => `${base}/sql/sql-wasm.wasm` }).then((SQL) => {
      const d = new Db(new SQL.Database());
      seed(d);
      setDb(d);
    });
  }, []);
  const bump = useCallback(() => setRev((r) => r + 1), []);
  return <Ctx.Provider value={{ db, rev, bump }}>{children}</Ctx.Provider>;
}

export const useDbState = () => useContext(Ctx);
