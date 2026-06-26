import React, { createContext, useCallback, useContext, useState } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const fetchItems = useCallback(async (signal, { page = 1, limit = 10, q = '' } = {}) => {
    const params = new URLSearchParams({ page, limit });
    if (q) params.append('q', q);

    const res = await fetch(`/api/items?${params.toString()}`, { signal });
    const json = await res.json();
    setItems(json.data);
    setMeta(json.meta);
  }, []);

  return (
    <DataContext.Provider value={{ items, meta, fetchItems }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);