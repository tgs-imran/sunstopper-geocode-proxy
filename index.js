import express from "express";
import fetch from "node-fetch";
import { config } from "dotenv";
import { RateLimiterMemory } from "rate-limiter-flexible";

config();

const app = express();
const PORT = process.env.PORT || 8080;
const SHARED_SECRET = process.env.SHARED_SECRET || "";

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
		if (SHARED_SECRET && req.query.key !== SHARED_SECRET) {
			return res.status(401).json({ error: "Unauthorized" });
		}

		const address = (req.query.address || "").toString().trim();
		if (!address) return res.status(400).json({ error: "Missing address" });

		const apiKey = process.env.GEOCODE_API_KEY;
		if (!apiKey) return res.status(500).json({ error: "Server misconfigured" });

		const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
		const r = await fetch(url, { timeout: 10000 });
		const data = await r.json();

		res.setHeader("Cache-Control", "no-store");
		res.status(200).json(data);
	} catch (e) {
		res.status(502).json({ error: "Upstream error", detail: String(e) });
	}
});

app.listen(PORT, "0.0.0.0", () => {
	console.log(`Geocode proxy listening on 0.0.0.0:${PORT}`);
});
