# Geocode Proxy

A simple Express.js proxy for the Google Maps Geocoding API with rate limiting and caching.

## Features

- **Rate Limiting**: Limits requests to 60 per minute per IP address.
- **Caching**: Caches geocoding results for 1 hour to reduce API calls.
- **Security**: Supports authentication via Shared Secret (Query Param or Header) and configured to run behind a proxy.

## Prerequisites

- Node.js (v18 or higher recommended)
- Google Maps Geocoding API Key

## Installation

1. Clone the repository.
2. Install dependencies:

```bash
npm install
```

## Configuration

Create a `.env` file in the root directory or set environment variables:

| Variable          | Description                                      | Default |
|-------------------|--------------------------------------------------|---------|
| `PORT`            | The port the server listens on                   | `8080`  |
| `SHARED_SECRET`   | A secret key for client authentication           | `""`    |
| `GEOCODE_API_KEY` | Your Google Maps Geocoding API Key (Required)    |         |

## Usage

Start the server:

```bash
npm start
```

### Endpoints

#### `GET /health`

Returns the health status of the service.

**Response:**
```json
{ "ok": true }
```

#### `GET /geocode`

Proxy to Google Geocoding API.

**Query Parameters:**
- `address`: The address to geocode (required).
- `key`: The `SHARED_SECRET` (if configured).

**Headers:**
- `X-API-KEY` or `Authorization`: The `SHARED_SECRET` (alternative to query param).

**Example:**
```bash
curl "http://localhost:8080/geocode?address=1600+Amphitheatre+Parkway,+Mountain+View,+CA" \
  -H "X-API-KEY: your_shared_secret"
```
