const STORAGE_KEY = "karma_inventory_v1";
const LOG_STORAGE_KEY = "karma_activity_logs_v1";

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
        desc: "Revolving modular airtight pantry jar organizer set with stackable transparent canisters for dry goods."
    }
};

function getInventory() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_INVENTORY));
        return structuredClone(DEFAULT_INVENTORY);
    }
    try {
        return { ...structuredClone(DEFAULT_INVENTORY), ...JSON.parse(saved) };
    } catch {
        return structuredClone(DEFAULT_INVENTORY);
    }
}

function saveInventory(inv) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
}

function getLogs(productId) {
    try {
        const allLogs = JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "{}");
        return allLogs[productId] || [];
    } catch {
        return [];
    }
}

function addLog(productId, message) {
    try {
        const allLogs = JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "{}");
        const list = allLogs[productId] || [];
        const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        list.unshift({ message, time });
        allLogs[productId] = list.slice(0, 5);
        localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(allLogs));
    } catch {
        // Ignore storage quota errors
    }
}

let toastTimer;
function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

document.addEventListener("DOMContentLoaded", () => {
    const productId = new URLSearchParams(window.location.search).get("id") || document.body.dataset.productId;
    const inventory = getInventory();
    const item = inventory[productId];
    if (!item) return;

    // Populate product details
    document.title = `${item.name} | Karma Enterprises`;
    document.getElementById("prod-category").textContent = item.category;
    document.getElementById("prod-sku").textContent = `SKU: ${item.sku}`;
    document.getElementById("prod-img").src = item.image;
    document.getElementById("prod-img").alt = item.name;
    document.getElementById("prod-price").textContent = item.price;
    document.getElementById("prod-capacity").textContent = `${item.capacity} units`;
    document.getElementById("prod-zone").textContent = item.zone || "Shelf A-5";
    document.getElementById("prod-title").textContent = item.name;
    document.getElementById("prod-desc").textContent = item.desc;

    const countEl = document.getElementById("prod-count");
    const statusEl = document.getElementById("prod-status");
    const fillEl = document.getElementById("progress-fill");
    const pctEl = document.getElementById("capacity-pct");
    const logListEl = document.getElementById("activity-list");
    const customInput = document.getElementById("custom-qty");

    function renderLogs() {
        const logs = getLogs(productId);
        if (logs.length === 0) {
            logListEl.innerHTML = `<li class="activity-item"><span>Initial warehouse audit synced</span><span class="activity-time">Baseline</span></li>`;
            return;
        }
        logListEl.innerHTML = logs
            .map((entry) => `<li class="activity-item"><span>${entry.message}</span><span class="activity-time">${entry.time}</span></li>`)
            .join("");
    }

    function renderStock() {
        const stock = Number(inventory[productId].stock);
        const cap = Number(inventory[productId].capacity);
        const pct = Math.min(Math.round((stock / cap) * 100), 100);

        countEl.textContent = stock;
        pctEl.textContent = `${pct}% of max shelf capacity`;
        fillEl.style.width = `${pct}%`;

        statusEl.classList.remove("low", "out");
        fillEl.classList.remove("low", "out");

        if (stock === 0) {
            statusEl.textContent = "Out of stock";
            statusEl.classList.add("out");
            fillEl.classList.add("out");
        } else if (stock < 10) {
            statusEl.textContent = "Low stock alert";
            statusEl.classList.add("low");
            fillEl.classList.add("low");
        } else {
            statusEl.textContent = "Healthy stock";
        }
    }

    function updateStock(newStock, actionLabel) {
        const clamped = Math.max(0, Math.min(999, Math.round(newStock)));
        inventory[productId].stock = clamped;
        saveInventory(inventory);
        addLog(productId, `${actionLabel} → ${clamped} units`);
        renderStock();
        renderLogs();
        showToast(`Updated: ${item.name} now has ${clamped} units`);
    }

    // Quick + / - buttons
    document.querySelectorAll(".qty-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const delta = Number(btn.dataset.delta);
            const current = Number(inventory[productId].stock);
            const label = delta > 0 ? `Restocked +${delta} units` : `Dispatched ${delta} units`;
            updateStock(current + delta, label);
        });
    });

    // Set exact count button
    document.getElementById("set-qty-btn").addEventListener("click", () => {
        const val = Number(customInput.value);
        if (customInput.value === "" || Number.isNaN(val) || val < 0) {
            showToast("Enter a valid stock number (0 or more)");
            return;
        }
        updateStock(val, `Manual count set to ${val}`);
        customInput.value = "";
    });

    // Reset default button (supports both baseline and custom SKUs)
    document.getElementById("reset-stock-btn").addEventListener("click", () => {
        const def = DEFAULT_INVENTORY[productId] ? DEFAULT_INVENTORY[productId].stock : 15;
        updateStock(def, `Reset to baseline (${def})`);
    });

    renderStock();
    renderLogs();
});