# SOLUTION.md

## Overview

This document describes the approach and trade-offs taken to address the issues outlined in the assessment.

---

## Backend

### 1. Refactor Blocking I/O (`src/routes/items.js`)

**Approach:**
Replaced `fs.readFileSync` and `fs.writeFileSync` with `fs.promises.readFile` and `fs.promises.writeFile`. All route handlers were converted to `async/await`.

**Trade-offs:**
- Async I/O allows the event loop to remain unblocked while reading/writing files, which is critical under concurrent requests.
- The trade-off is slightly more complex error handling, mitigated by wrapping all logic in `try/catch` blocks.

---

### 2. Stats Caching (`src/routes/stats.js`)

**Approach:**
Introduced an in-memory `cache` variable that stores the computed stats after the first request. `fs.watch` is used to invalidate the cache automatically whenever `items.json` changes (e.g. after a POST request adds a new item). Also integrated the previously unused `mean()` utility from `src/utils/stats.js`.

**Trade-offs:**
- In-memory caching is simple and fast but does not persist across server restarts.
- `fs.watch` can fire multiple events for a single file change on some OS/file systems (known Node.js behavior). This is acceptable here since the worst case is just a cache miss that triggers a recalculation.
- A more robust solution for production would use Redis or a dedicated caching layer.

---

### 3. Unit Tests (`src/__tests__/items.test.js`)

**Approach:**
Used Jest and Supertest to test all three routes (`GET /api/items`, `GET /api/items/:id`, `POST /api/items`). `fs.promises` was mocked using `jest.mock('fs')` to avoid actual file I/O during tests.

**Coverage:**
- Happy path for all routes
- Search and limit filtering
- 404 for missing item
- 500 for file read/write failures

---

## Frontend

### 1. Memory Leak Fix (`src/pages/Items.js`)

**Approach:**
Used the `AbortController` API to cancel in-flight fetch requests when the component unmounts. The `signal` is passed through `fetchItems()` down to the native `fetch()` call in `DataContext.js`. `AbortError` is caught and ignored since it is expected behavior on unmount.

**Trade-offs:**
- `AbortController` is the modern, idiomatic approach and is natively supported without extra dependencies.
- The original `active` flag pattern in the codebase would have prevented `setState` from being called but would not have cancelled the network request itself — wasting bandwidth.

---

### 2. Pagination & Server-side Search

**Approach:**
- **Backend:** `GET /api/items` now accepts `page`, `limit`, and `q` query parameters. Results are filtered first (if `q` is provided), then paginated. The response shape was updated to `{ data: [], meta: { total, page, limit, totalPages } }`.
- **Frontend:** `DataContext` was updated to accept and forward pagination/search params. `Items.js` manages `page` and `search` state, re-fetching when either changes.

**Trade-offs:**
- Server-side search ensures only relevant data is sent over the wire, which scales better than client-side filtering.
- The current implementation reads and filters the entire JSON file on every request. For large datasets, a database with indexed queries would be significantly more efficient.

---

### 3. Virtualization (`src/pages/Items.js`)

**Approach:**
Integrated `react-window` (`FixedSizeList`) to render only the visible rows in the viewport rather than all items at once.

**Trade-offs:**
- Virtualization has negligible benefit for small datasets (as seen in this assessment's sample data) but is essential for lists with hundreds or thousands of items to maintain smooth scrolling and low memory usage.
- `FixedSizeList` requires a fixed item height, which works well for uniform list rows. Variable-height content would require `VariableSizeList` instead.

---

### 4. UI/UX Polish (`src/pages/Items.js`)

**Improvements:**
- **Skeleton loading state** with shimmer animation while data is being fetched
- **Empty state** message when search returns no results
- **Accessibility** — `aria-label` attributes on interactive elements, `type="search"` on the search input
- **Visual polish** — consistent spacing, border radius, color palette, alternating row backgrounds, disabled state styling on pagination buttons