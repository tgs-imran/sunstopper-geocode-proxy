import { jest } from '@jest/globals';
import request from "supertest";
import server from "../index.js";

// Mock the global fetch
global.fetch = jest.fn();

describe("Geocode Proxy", () => {
  afterAll(() => {
    server.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /health", () => {
    it("should return 200 and ok: true", async () => {
      const res = await request(server).get("/health");
      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual({ ok: true });
    });
  });

  describe("GET /geocode", () => {
    it("should return 400 if address is missing", async () => {
      const res = await request(server).get("/geocode");
      expect(res.statusCode).toEqual(400);
      expect(res.body.error).toEqual("Missing address");
    });

    it("should return 500 if GEOCODE_API_KEY is missing", async () => {
        const originalKey = process.env.GEOCODE_API_KEY;
        delete process.env.GEOCODE_API_KEY;

        const res = await request(server).get("/geocode?address=test");
        expect(res.statusCode).toEqual(500);
        expect(res.body.error).toEqual("Server misconfigured");

        process.env.GEOCODE_API_KEY = originalKey;
    });

    it("should return 200 and data on success", async () => {
        process.env.GEOCODE_API_KEY = "fake-key";
        const mockData = { results: [] };
        global.fetch.mockResolvedValue({
            ok: true,
            json: async () => mockData
        });

        const res = await request(server).get("/geocode?address=test");
        expect(res.statusCode).toEqual(200);
        expect(res.body).toEqual(mockData);
        expect(global.fetch).toHaveBeenCalledTimes(1);
        expect(global.fetch.mock.calls[0][1]).toHaveProperty("signal");
    });
  });
});
