const request = require('supertest');
const express = require('express');
const path = require('path');

// Mock fs.promises before requiring the router
jest.mock('fs', () => {
  const actual = jest.requireActual('fs');
  return {
    ...actual,
    promises: {
      readFile: jest.fn(),
      writeFile: jest.fn(),
    },
    watch: jest.fn(),
  };
});

const fs = require('fs');
const itemsRouter = require('../routes/items');

// Setup express app for testing
const app = express();
app.use(express.json());
app.use('/api/items', itemsRouter);
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message });
});

// Sample mock data
const mockItems = [
  { id: 1, name: 'Apple', price: 1.5, category: 'Fruit' },
  { id: 2, name: 'Banana', price: 0.75, category: 'Fruit' },
  { id: 3, name: 'Carrot', price: 0.5, category: 'Vegetable' },
];

describe('GET /api/items', () => {
    beforeEach(() => {
      fs.promises.readFile.mockResolvedValue(JSON.stringify(mockItems));
    });
  
    afterEach(() => {
      jest.clearAllMocks();
    });
  
    test('returns all items', async () => {
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(3);
    });
  
    test('filters items by search query q', async () => {
      const res = await request(app).get('/api/items?q=apple');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Apple');
    });
  
    test('limits results with limit param', async () => {
      const res = await request(app).get('/api/items?limit=2');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });
  
    test('returns empty array when no items match query', async () => {
      const res = await request(app).get('/api/items?q=xyz');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });
  
    test('returns 500 when file read fails', async () => {
      fs.promises.readFile.mockRejectedValue(new Error('File not found'));
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(500);
      expect(res.body.error).toBe('File not found');
    });
  });

describe('GET /api/items/:id', () => {
  beforeEach(() => {
    fs.promises.readFile.mockResolvedValue(JSON.stringify(mockItems));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('returns item by id', async () => {
    const res = await request(app).get('/api/items/1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Apple');
  });

  test('returns 404 when item not found', async () => {
    const res = await request(app).get('/api/items/999');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Item not found');
  });

  test('returns 500 when file read fails', async () => {
    fs.promises.readFile.mockRejectedValue(new Error('File not found'));
    const res = await request(app).get('/api/items/1');
    expect(res.status).toBe(500);
  });
});

describe('POST /api/items', () => {
  beforeEach(() => {
    fs.promises.readFile.mockResolvedValue(JSON.stringify(mockItems));
    fs.promises.writeFile.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('creates a new item and returns 201', async () => {
    const newItem = { name: 'Durian', price: 5.0, category: 'Fruit' };
    const res = await request(app).post('/api/items').send(newItem);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Durian');
    expect(res.body.id).toBeDefined();
  });

  test('calls writeFile after creating item', async () => {
    const newItem = { name: 'Durian', price: 5.0, category: 'Fruit' };
    await request(app).post('/api/items').send(newItem);
    expect(fs.promises.writeFile).toHaveBeenCalledTimes(1);
  });

  test('returns 500 when write fails', async () => {
    fs.promises.writeFile.mockRejectedValue(new Error('Write error'));
    const newItem = { name: 'Durian', price: 5.0, category: 'Fruit' };
    const res = await request(app).post('/api/items').send(newItem);
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Write error');
  });
});