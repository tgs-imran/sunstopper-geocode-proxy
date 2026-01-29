import express from "express";
import { config } from "dotenv";
import { RateLimiterMemory } from "rate-limiter-flexible";
import NodeCache from "node-cache";

config();

const app = express();
app.set("trust proxy", 1); // Trust first proxy
const PORT = process.env.PORT || 8080;
const SHARED_SECRET = process.env.SHARED_SECRET || "";
const cache = new NodeCache({ stdTTL: 3600 }); // Cache for 1 hour

// 60 req/min per client IP
const limiter = new RateLimiterMemory({ points: 60, duration: 60 });
app.use(async (req, res, next) => {
	try {
		const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress;
		await limiter.consume(ip);
		next();
	} catch {
		res.status(429).json({ error: "Too many requests" });
	}
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/geocode", async (req, res) => {
	try {
		if (SHARED_SECRET) {
			const providedKey = req.query.key || req.headers["x-api-key"] || req.headers["authorization"];
			if (providedKey !== SHARED_SECRET) {
				return res.status(401).json({ error: "Unauthorized" });
			}
		}

		const address = (req.query.address || "").toString().trim();
		if (!address) return res.status(400).json({ error: "Missing address" });

		const apiKey = process.env.GEOCODE_API_KEY;
		if (!apiKey) return res.status(500).json({ error: "Server misconfigured" });

		const cacheKey = `geocode:${address}`;
		const cachedData = cache.get(cacheKey);
		if (cachedData) {
			return res.status(200).json(cachedData);
		}

		const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
		const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
		const data = await r.json();

		if (r.ok) {
			cache.set(cacheKey, data);
		}

		res.setHeader("Cache-Control", "no-store");
		res.status(200).json(data);
	} catch (e) {
		res.status(502).json({ error: "Upstream error", detail: String(e) });
	}
});

const server = app.listen(PORT, "0.0.0.0", () => {
	console.log(`Geocode proxy listening on 0.0.0.0:${PORT}`);
});

export default server;
