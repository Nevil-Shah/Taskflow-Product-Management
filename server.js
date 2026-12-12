const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT_DIR = __dirname;
const DB_PATH = path.join(ROOT_DIR, "database.json");

const DEFAULT_INVENTORY = {
    "fruit-infusion": {
        id: "fruit-infusion",
        sku: "KE-DW-101",
        name: "Karma Fruit Infusion Bottle",
        category: "Drinkware",
        stock: 24,
        capacity: 50,
        price: "₹499",
        zone: "Shelf A-1",
        image: "KW_3_Bottles_Fruit.webp",
        page: "Bottles Fruit stock.html",
        desc: "BPA-free 532ml infusion bottle with push-cap flavor release chamber for fresh fruit and probiotic hydration."
    },
    "flowery-bottle": {
        id: "flowery-bottle",
        sku: "KE-DW-102",
        name: "Flowery Water Bottle",
        category: "Drinkware",
        stock: 8,
        capacity: 40,
        price: "₹249",
        zone: "Shelf A-2",
        image: "61Y8g0qxEhL._SX466_.jpg",
        page: "Flower water bottles.html",
        desc: "Lightweight everyday floral print pitcher-lid bottle with ergonomic handle grip and easy-pour spout."
    },
    "steel-bottle": {
        id: "steel-bottle",
        sku: "KE-DW-103",
        name: "Stainless Steel Bottle",
        category: "Drinkware",
        stock: 32,
        capacity: 60,
        price: "₹699",
        zone: "Shelf A-3",
        image: "51s0gjf05cL._SX569_.jpg",
        page: "stainless steel bottle.html",
        desc: "Double-wall vacuum insulated matte pink stainless steel flask engineered for 24-hour temperature retention."
    },
    "lunch-box": {
        id: "lunch-box",
        sku: "KE-FS-201",
        name: "Lunch Box",
        category: "Food storage",
        stock: 18,
        capacity: 45,
        price: "₹399",
        zone: "Shelf B-1",
        image: "31F5Qh8rnsL.jpg",
        page: "lunch box.html",
        desc: "Leak-proof multi-compartment meal box with 4-side snap-lock lid and inner food-grade separator tray."
    },
    "travel-mug": {
        id: "travel-mug",
        sku: "KE-DW-104",
        name: "Travel Mug",
        category: "Drinkware",
        stock: 6,
        capacity: 35,
        price: "₹349",
        zone: "Shelf A-4",
        image: "square-mason-jar-400ml-400-1-potlid-original-imahqyd7exnbzbfh.webp",
        page: "travel mug.html",
        desc: "400ml borosilicate square glass tumbler with natural bamboo lid, handle, and reusable glass straw."
    },
    "storage-set": {
        id: "storage-set",
        sku: "KE-FS-202",
        name: "Storage Container Set",
        category: "Food storage",
        stock: 36,
        capacity: 60,
        price: "₹899",
        zone: "Shelf B-2",
        image: "614uD+sypML._SX569_.jpg",
        page: "storage container set.html",
        desc: "Revolving modular airtight pantry jar organizer set with stackable transparent canisters for dry goods."
    }
};

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
};

function createSeedDB() {
    return {
        inventory: JSON.parse(JSON.stringify(DEFAULT_INVENTORY)),
        logs: {},
        users: [
            { name: "Warehouse Admin", email: "user@karma.in", role: "Operations" }
        ]
    };
}

function readDB() {
    if (!fs.existsSync(DB_PATH)) {
        const seed = createSeedDB();
        fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
        return seed;
    }
    try {
        const raw = fs.readFileSync(DB_PATH, "utf8");
        const parsed = JSON.parse(raw);
        return {
            inventory: parsed.inventory || JSON.parse(JSON.stringify(DEFAULT_INVENTORY)),
            logs: parsed.logs || {},
            users: parsed.users || []
        };
    } catch {
        const seed = createSeedDB();
        fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
        return seed;
    }
}

function writeDB(data) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

function appendLog(db, productId, message) {
    const list = db.logs[productId] || [];
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    list.unshift({ message, time });
    db.logs[productId] = list.slice(0, 8);
}

function sendJSON(res, status, payload) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end(JSON.stringify(payload));
}

function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        let size = 0;
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > 6 * 1024 * 1024) {
                reject(new Error("Payload too large"));
                req.destroy();
                return;
            }
            body += chunk;
        });
        req.on("end", () => {
            if (!body) return resolve({});
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error("Invalid JSON"));
            }
        });
        req.on("error", reject);
    });
}

const server = http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type"
        });
        return res.end();
    }

    // API Routes
    if (pathname.startsWith("/api/")) {
        try {
            if (req.method === "GET" && pathname === "/api/health") {
                return sendJSON(res, 200, { ok: true, database: "database.json" });
            }

            if (req.method === "GET" && pathname === "/api/inventory") {
                const db = readDB();
                return sendJSON(res, 200, { inventory: db.inventory, logs: db.logs });
            }

            if (req.method === "POST" && pathname === "/api/inventory") {
                const body = await parseBody(req);
                const name = String(body.name || "").trim();
                if (!name) return sendJSON(res, 400, { error: "Product name is required" });

                const db = readDB();
                const category = body.category || "Drinkware";
                const countInCat = Object.values(db.inventory).filter((i) => i.category === category).length + 1;
                const prefix = category === "Drinkware" ? "KE-DW-10" : "KE-FS-20";
                const id = body.id || `sku-${Date.now().toString(36)}`;
                const stock = Math.max(0, Math.min(999, Number(body.stock) || 0));
                const capacity = Math.max(5, Math.min(999, Number(body.capacity) || 50));
                const priceNum = Math.max(1, Number(String(body.price || "299").replace(/[^0-9.]/g, "")) || 299);
                const zone = String(body.zone || "Shelf A-5").trim();

                const newItem = {
                    id,
                    sku: body.sku || `${prefix}${countInCat}`,
                    name,
                    category,
                    stock,
                    capacity,
                    price: `₹${priceNum}`,
                    zone,
                    image: body.image || "51s0gjf05cL._SX569_.jpg",
                    page: `Bottles Fruit stock.html?id=${encodeURIComponent(id)}`,
                    desc: body.desc || `${name} tracked in ${zone} with ${capacity}-unit shelf allocation.`
                };

                db.inventory[id] = newItem;
                appendLog(db, id, `New SKU registered -> ${stock} units`);
                writeDB(db);
                return sendJSON(res, 201, { item: newItem, inventory: db.inventory, logs: db.logs });
            }

            if (req.method === "POST" && pathname === "/api/inventory/restock-low") {
                const db = readDB();
                let count = 0;
                Object.values(db.inventory).forEach((item) => {
                    if (Number(item.stock) < 10) {
                        item.stock = Math.min(999, Number(item.stock) + 15);
                        appendLog(db, item.id, `Priority auto-restock +15 -> ${item.stock} units`);
                        count += 1;
                    }
                });
                writeDB(db);
                return sendJSON(res, 200, { restocked: count, inventory: db.inventory, logs: db.logs });
            }

            if (req.method === "POST" && pathname === "/api/inventory/reset") {
                const db = readDB();
                db.inventory = JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
                db.logs = {};
                writeDB(db);
                return sendJSON(res, 200, { inventory: db.inventory, logs: db.logs });
            }

            if (req.method === "PATCH" && pathname.startsWith("/api/inventory/")) {
                const id = pathname.replace("/api/inventory/", "");
                const db = readDB();
                const item = db.inventory[id];
                if (!item) return sendJSON(res, 404, { error: "SKU not found" });

                const body = await parseBody(req);
                const nextStock = Math.max(0, Math.min(999, Math.round(Number(body.stock))));
                if (Number.isNaN(nextStock)) return sendJSON(res, 400, { error: "Invalid stock value" });

                item.stock = nextStock;
                if (body.logMessage) {
                    appendLog(db, id, String(body.logMessage));
                }
                writeDB(db);
                return sendJSON(res, 200, { item, inventory: db.inventory, logs: db.logs });
            }

            if (req.method === "POST" && pathname === "/api/auth/login") {
                const body = await parseBody(req);
                const email = String(body.email || "").trim();
                if (!email) return sendJSON(res, 400, { error: "Email required" });

                const db = readDB();
                let user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
                if (!user) {
                    user = { name: email.split("@")[0], email, role: "Staff" };
                    db.users.push(user);
                    writeDB(db);
                }
                return sendJSON(res, 200, { ok: true, user });
            }

            if (req.method === "POST" && pathname === "/api/auth/signup") {
                const body = await parseBody(req);
                const name = String(body.name || "").trim() || "Staff Member";
                const email = String(body.email || "").trim();
                if (!email) return sendJSON(res, 400, { error: "Email required" });

                const db = readDB();
                const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
                const user = existing || { name, email, role: "Staff" };
                if (!existing) {
                    db.users.push(user);
                    writeDB(db);
                }
                return sendJSON(res, 201, { ok: true, user });
            }

            return sendJSON(res, 404, { error: "API route not found" });
        } catch (err) {
            return sendJSON(res, 500, { error: err.message || "Server error" });
        }
    }

    // Static File Server
    const relativePath = pathname === "/" ? "home page.html" : pathname.replace(/^\/+/, "");
    const safePath = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(ROOT_DIR, safePath);

    if (!filePath.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            return res.end("File not found");
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": contentType });
        fs.createReadStream(filePath).pipe(res);
    });
});

readDB();
server.listen(PORT, () => {
    console.log(`Karma Inventory Server running at http://localhost:${PORT}`);
});