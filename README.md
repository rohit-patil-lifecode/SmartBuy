# SmartBuy — Multi-Platform Product Price Comparison

> **Search once. See the same products across platforms. Instantly know where each product is cheapest.**

SmartBuy is a high-performance cross-platform price comparison engine connecting to **Amazon India**, **Flipkart**, **Blinkit**, **Zepto**, **BigBasket**, and **Swiggy Instamart** through Model Context Protocol (MCP) commerce adapters.

---

## 🌟 Core Features

- **Multi-Platform Parallel Search**: Concurrently searches 6 major Indian commerce platforms in $< 200\text{ms}$.
- **Canonical Product Matching**: Groups identical items across platforms (by brand, model, size/volume, and variants).
- **Lowest Price & Best Price Highlight**: Automatically tags the cheapest platform with an animated `BEST PRICE` badge and shows total savings vs MRP.
- **100% Direct Product Detail URLs**: Every price card opens the exact item page directly on that platform (`/dp/{ASIN}`, `/p/itm...`, `/pd/...`).
- **Responsive Web & Mobile UI**: Desktop Comparison Table with sticky headers + Touch-friendly Mobile Cards.
- **Platform & Delivery Filtering**: Toggle specific platforms or filter for 10-minute Quick Commerce.
- **1-Click Share Comparison**: Copy formatted price comparison summaries and direct links to clipboard.
- **Production Hardened**: In-memory sliding-window rate limiting, security headers, health probes (`/health`, `/ready`), and containerization.

---

## 🛠️ Technology Stack

* **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Vite
* **Backend**: Node.js, Express / Fastify architecture, TypeScript
* **MCP Layer**: Base Commerce MCP Adapters (Amazon, Flipkart, Blinkit, Zepto, BigBasket, Swiggy Instamart)
* **DevOps**: Docker, Docker Compose

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js $\ge 20.x$
- npm $\ge 10.x$

### 2. Quick Local Setup
```bash
# Clone the repository
git clone https://github.com/rohit-patil-lifecode/SmartBuy.git
cd SmartBuy

# Install dependencies
npm install --prefix backend
npm install --prefix frontend

# Start backend server (Port 4000)
npm run dev --prefix backend

# Start frontend dev server (Port 3030)
npm run dev --prefix frontend
```

Open **[http://localhost:3030](http://localhost:3030)** in your browser.

---

## 🐳 Docker Deployment

Run the complete production stack in a single container:

```bash
docker-compose up --build -d
```

Check health:
```bash
curl http://localhost:4000/health
```

---

## 🧪 Automated Testing

Run the full backend test suite:
```bash
npm run test --prefix backend
```

---

## 📄 License
MIT License
