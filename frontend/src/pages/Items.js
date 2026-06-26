import React, { useEffect, useState, useCallback } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import { FixedSizeList } from 'react-window';

const ITEM_HEIGHT = 48;
const LIST_HEIGHT = 400;

function SkeletonRow({ style }) {
  return (
    <div style={{
      ...style,
      padding: '0 16px',
      display: 'flex',
      alignItems: 'center',
    }}>
      <div style={{
        height: 16,
        width: '60%',
        background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.2s infinite',
        borderRadius: 4,
      }} />
    </div>
  );
}

function Row({ index, style, data }) {
  const item = data[index];
  return (
    <div
      style={{
        ...style,
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        borderBottom: '1px solid #f0f0f0',
        background: index % 2 === 0 ? '#fff' : '#fafafa',
      }}
    >
      <Link
        to={'/items/' + item.id}
        style={{ textDecoration: 'none', color: '#1a73e8', fontWeight: 500 }}
      >
        {item.name}
      </Link>
    </div>
  );
}

function Items() {
  const { items, meta, fetchItems } = useData();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback((signal) => {
    setLoading(true);
    fetchItems(signal, { page, q: search, limit: 10 })
      .catch((err) => {
        if (err.name !== 'AbortError') console.error(err);
      })
      .finally(() => setLoading(false));
  }, [fetchItems, page, search]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const handleSearch = () => {
    setSearch(inputValue);
    setPage(1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div style={{ maxWidth: 720, margin: '32px auto', padding: '0 16px', fontFamily: 'sans-serif' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16, color: '#202124' }}>Items</h1>

      {/* Search */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="search"
          placeholder="Search items..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Search items"
          style={{
            flex: 1,
            padding: '8px 12px',
            border: '1px solid #dadce0',
            borderRadius: 6,
            fontSize: 14,
            outline: 'none',
          }}
        />
        <button
          onClick={handleSearch}
          aria-label="Submit search"
          style={{
            padding: '8px 20px',
            background: '#1a73e8',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Search
        </button>
      </div>

      {/* List */}
      <div style={{ border: '1px solid #dadce0', borderRadius: 8, overflow: 'hidden' }}>
        <style>{`
          @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>

        {loading ? (
          <FixedSizeList
            height={LIST_HEIGHT}
            itemCount={10}
            itemSize={ITEM_HEIGHT}
            width="100%"
          >
            {({ index, style }) => <SkeletonRow key={index} style={style} />}
          </FixedSizeList>
        ) : items.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: '#888' }}>
            No items found.
          </div>
        ) : (
          <FixedSizeList
            height={LIST_HEIGHT}
            itemCount={items.length}
            itemSize={ITEM_HEIGHT}
            itemData={items}
            width="100%"
          >
            {Row}
          </FixedSizeList>
        )}
      </div>

      {/* Pagination */}
      <div style={{ marginTop: 16, display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
        <button
          onClick={() => setPage(p => p - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          style={{
            padding: '6px 16px',
            border: '1px solid #dadce0',
            borderRadius: 6,
            background: page <= 1 ? '#f5f5f5' : '#fff',
            cursor: page <= 1 ? 'not-allowed' : 'pointer',
            color: page <= 1 ? '#aaa' : '#202124',
          }}
        >
          Prev
        </button>
        <span style={{ fontSize: 14, color: '#5f6368' }}>
          Page {meta.page} of {meta.totalPages}
        </span>
        <button
          onClick={() => setPage(p => p + 1)}
          disabled={page >= meta.totalPages}
          aria-label="Next page"
          style={{
            padding: '6px 16px',
            border: '1px solid #dadce0',
            borderRadius: 6,
            background: page >= meta.totalPages ? '#f5f5f5' : '#fff',
            cursor: page >= meta.totalPages ? 'not-allowed' : 'pointer',
            color: page >= meta.totalPages ? '#aaa' : '#202124',
          }}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default Items;