const STORAGE_KEY = "karma_inventory_v1";
const LOG_STORAGE_KEY = "karma_activity_logs_v1";
const STORE_SESSION_KEY = "karma_store_session";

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
        desc: "BPA-free 532ml infusion bottle with push-cap flavor release chamber."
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
        desc: "Lightweight everyday floral print pitcher-lid bottle with ergonomic grip."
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
        desc: "Double-wall vacuum insulated matte finish flask for 24-hour temperature lock."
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
        desc: "Leak-proof multi-compartment meal box with 4-side snap-lock lid."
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
        desc: "400ml borosilicate square glass tumbler with bamboo lid and reusable glass straw."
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
        desc: "Revolving modular airtight pantry jar organizer set for dry goods and spices."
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

function parsePrice(priceStr) {
    const num = Number(String(priceStr || "0").replace(/[^0-9.]/g, ""));
    return Number.isNaN(num) ? 0 : num;
}

function animateNumber(element, target, prefix = "") {
    if (!element) return;
    const duration = 500;
    const startTime = performance.now();

    function tick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * target);
        element.textContent = prefix ? `${prefix}${current.toLocaleString("en-IN")}` : String(current);
        if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
}

let toastTimer;
function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function compressImageFile(file, maxDim = 420) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("File read failed"));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error("Invalid image"));
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", 0.82));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function buildCardElement(item) {
    const stock = Number(item.stock);
    const link = document.createElement("a");
    link.href = item.page || `Bottles Fruit stock.html?id=${encodeURIComponent(item.id)}`;
    link.className = "product-card";
    link.dataset.id = item.id;
    link.dataset.name = item.name.toLowerCase();
    link.dataset.category = item.category.toLowerCase();
    link.dataset.stock = stock;

    const statusText = stock === 0 ? "Out of stock" : stock < 10 ? "Low stock" : "In stock";
    const statusClass = stock < 10 ? "status low" : "status";

    link.innerHTML = `
        <div class="product-visual">
            <span class="hover-badge">Manage Stock →</span>
            <img src="${item.image}" alt="${item.name}">
        </div>
        <div class="product-info">
            <div class="category">${item.category}</div>
            <div class="product-name">${item.name}</div>
            <div class="stock-line">
                <div class="stock-count"><strong class="count-num">${stock}</strong> <span>units available</span></div>
                <span class="${statusClass}">${statusText}</span>
            </div>
        </div>
    `;
    return link;
}

document.addEventListener("DOMContentLoaded", () => {
    const productGrid = document.getElementById("product-grid");
    const emptyState = document.getElementById("empty-state");
    const searchInput = document.getElementById("search");
    const stockFilter = document.getElementById("stock-filter");
    const sortFilter = document.getElementById("sort-filter");
    const categoryPills = document.querySelectorAll(".pill");
    const resetBtn = document.getElementById("reset-filters");

    // Store Session UI & Sign Out
    const userPill = document.getElementById("nav-user-pill");
    try {
        const session = JSON.parse(localStorage.getItem(STORE_SESSION_KEY) || "null");
        if (session && session.email && userPill) {
            userPill.textContent = `${session.email} · Sign Out`;
        }
    } catch {}

    if (userPill) {
        userPill.addEventListener("click", () => {
            localStorage.removeItem(STORE_SESSION_KEY);
            localStorage.removeItem("karma_current_user");
        });
    }

    function syncCustomCards() {
        const currentInv = getInventory();
        const existingIds = new Set(Array.from(document.querySelectorAll(".product-card")).map((c) => c.dataset.id));
        Object.values(currentInv).forEach((item) => {
            if (!existingIds.has(item.id)) {
                const newCard = buildCardElement(item);
                newCard.dataset.originalOrder = document.querySelectorAll(".product-card").length;
                productGrid.insertBefore(newCard, emptyState);
            }
        });
    }

    syncCustomCards();

    let activeCategory = "all";

    function syncCardsAndKPIs(animate = false) {
        syncCustomCards();
        const currentInv = getInventory();
        const cards = Array.from(document.querySelectorAll(".product-card"));

        let totalUnits = 0;
        let totalValuation = 0;
        let lowStockCount = 0;

        cards.forEach((card, index) => {
            if (card.dataset.originalOrder === undefined) {
                card.dataset.originalOrder = index;
            }
            const item = currentInv[card.dataset.id];
            if (!item) return;

            const stock = Number(item.stock);
            const unitPrice = parsePrice(item.price);
            card.dataset.stock = stock;

            totalUnits += stock;
            totalValuation += stock * unitPrice;
            if (stock < 10) lowStockCount += 1;

            const countEl = card.querySelector(".count-num");
            const statusEl = card.querySelector(".status");
            if (countEl) countEl.textContent = stock;

            if (statusEl) {
                if (stock === 0) {
                    statusEl.textContent = "Out of stock";
                    statusEl.classList.add("low");
                } else if (stock < 10) {
                    statusEl.textContent = "Low stock";
                    statusEl.classList.add("low");
                } else {
                    statusEl.textContent = "In stock";
                    statusEl.classList.remove("low");
                }
            }
        });

        const typesEl = document.getElementById("stat-types");
        const totalEl = document.getElementById("stat-total");
        const valEl = document.getElementById("stat-value");
        const lowEl = document.getElementById("stat-low");

        if (animate) {
            animateNumber(typesEl, cards.length);
            animateNumber(totalEl, totalUnits);
            animateNumber(valEl, totalValuation, "₹");
            animateNumber(lowEl, lowStockCount);
        } else {
            if (typesEl) typesEl.textContent = cards.length;
            if (totalEl) totalEl.textContent = totalUnits;
            if (valEl) valEl.textContent = `₹${totalValuation.toLocaleString("en-IN")}`;
            if (lowEl) lowEl.textContent = lowStockCount;
        }
    }

    function applyFiltersAndSort() {
        const cards = Array.from(document.querySelectorAll(".product-card"));
        const searchTerm = searchInput.value.trim().toLowerCase();
        const stockMode = stockFilter.value;
        const sortMode = sortFilter.value;

        const sortedCards = [...cards].sort((a, b) => {
            const stockA = Number(a.dataset.stock);
            const stockB = Number(b.dataset.stock);
            if (sortMode === "low-high") return stockA - stockB;
            if (sortMode === "high-low") return stockB - stockA;
            return Number(a.dataset.originalOrder) - Number(b.dataset.originalOrder);
        });

        let visibleCount = 0;

        sortedCards.forEach((card) => {
            productGrid.insertBefore(card, emptyState);
            const name = card.dataset.name;
            const category = card.dataset.category;
            const stock = Number(card.dataset.stock);

            const matchesSearch = name.includes(searchTerm);
            const matchesCategory = activeCategory === "all" || category === activeCategory;
            const matchesStock =
                stockMode === "all" ||
                (stockMode === "low" && stock < 10) ||
                (stockMode === "in" && stock >= 10);

            const isVisible = matchesSearch && matchesCategory && matchesStock;
            card.hidden = !isVisible;
            if (isVisible) visibleCount += 1;
        });

        emptyState.style.display = visibleCount === 0 ? "block" : "none";
    }

    syncCardsAndKPIs(true);

    // Real-time coordination listener when Warehouse updates stock in another tab
    window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) {
            syncCardsAndKPIs(false);
            applyFiltersAndSort();
            showToast("Inventory synced with Warehouse update");
        }
    });

    categoryPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            categoryPills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");
            activeCategory = pill.dataset.category;
            applyFiltersAndSort();
        });
    });

    searchInput.addEventListener("input", applyFiltersAndSort);
    stockFilter.addEventListener("change", applyFiltersAndSort);
    sortFilter.addEventListener("change", applyFiltersAndSort);

    resetBtn.addEventListener("click", () => {
        searchInput.value = "";
        stockFilter.value = "all";
        sortFilter.value = "default";
        activeCategory = "all";
        categoryPills.forEach((p) => p.classList.toggle("active", p.dataset.category === "all"));
        applyFiltersAndSort();
    });

    document.getElementById("export-csv-btn").addEventListener("click", () => {
        const currentInv = getInventory();
        const rows = [
            ["SKU", "Product Name", "Category", "Warehouse Zone", "Unit MRP (INR)", "Units In Stock", "Shelf Capacity", "Status"]
        ];

        Object.values(currentInv).forEach((item) => {
            const stock = Number(item.stock);
            const mrp = parsePrice(item.price);
            const status = stock === 0 ? "Out of stock" : stock < 10 ? "Low stock" : "In stock";
            rows.push([
                item.sku,
                `"${item.name.replace(/"/g, '""')}"`,
                item.category,
                item.zone || "Shelf A-1",
                mrp,
                stock,
                item.capacity,
                status
            ]);
        });

        const csvContent = rows.map((r) => r.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const dateTag = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `karma-inventory-${dateTag}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("Downloaded inventory CSV report");
    });

    // Modal & Image Upload Logic
    const modalBackdrop = document.getElementById("add-modal-backdrop");
    const addForm = document.getElementById("add-product-form");
    const presetSelect = document.getElementById("new-image");
    const fileInput = document.getElementById("new-image-file");
    const previewImg = document.getElementById("upload-preview");
    const uploadStatus = document.getElementById("upload-status");

    let uploadedDataUrl = "";

    presetSelect.addEventListener("change", () => {
        if (!uploadedDataUrl) {
            previewImg.src = presetSelect.value;
        }
    });

    fileInput.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
            uploadedDataUrl = "";
            previewImg.src = presetSelect.value;
            uploadStatus.textContent = "Pick an image from your device or use preset above.";
            return;
        }
        uploadStatus.textContent = "Optimizing image...";
        try {
            uploadedDataUrl = await compressImageFile(file);
            previewImg.src = uploadedDataUrl;
            uploadStatus.textContent = `Ready: ${file.name}`;
        } catch {
            uploadedDataUrl = "";
            uploadStatus.textContent = "Could not load image, using preset.";
        }
    });

    function openModal() {
        modalBackdrop.classList.add("open");
        modalBackdrop.setAttribute("aria-hidden", "false");
        document.getElementById("new-name").focus();
    }

    function closeModal() {
        modalBackdrop.classList.remove("open");
        modalBackdrop.setAttribute("aria-hidden", "true");
    }

    document.getElementById("open-add-modal").addEventListener("click", openModal);
    document.getElementById("close-add-modal").addEventListener("click", closeModal);
    document.getElementById("cancel-add-modal").addEventListener("click", closeModal);
    modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modalBackdrop.classList.contains("open")) closeModal();
    });

    addForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("new-name").value.trim();
        const category = document.getElementById("new-category").value;
        const priceNum = Math.max(1, Number(document.getElementById("new-price").value) || 299);
        const stock = Math.max(0, Math.min(999, Number(document.getElementById("new-stock").value) || 0));
        const capacity = Math.max(5, Math.min(999, Number(document.getElementById("new-capacity").value) || 50));
        const zone = document.getElementById("new-zone").value.trim() || "Shelf A-5";
        const finalImage = uploadedDataUrl || presetSelect.value;

        if (!name) return;

        const currentInv = getInventory();
        const countInCat = Object.values(currentInv).filter((i) => i.category === category).length + 1;
        const prefix = category === "Drinkware" ? "KE-DW-10" : "KE-FS-20";
        const id = `sku-${Date.now().toString(36)}`;

        const newItem = {
            id,
            sku: `${prefix}${countInCat}`,
            name,
            category,
            stock,
            capacity,
            price: `₹${priceNum}`,
            zone,
            image: finalImage,
            page: `Bottles Fruit stock.html?id=${encodeURIComponent(id)}`,
            desc: `${name} tracked in ${zone} with ${capacity}-unit shelf allocation.`
        };

        currentInv[id] = newItem;
        try {
            saveInventory(currentInv);
        } catch {
            showToast("Storage full! Try a smaller image file.");
            return;
        }

        try {
            const allLogs = JSON.parse(localStorage.getItem(LOG_STORAGE_KEY) || "{}");
            const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            allLogs[id] = [{ message: `[Store] New SKU registered → ${stock} units`, time }];
            localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(allLogs));
        } catch {}

        syncCardsAndKPIs(false);
        applyFiltersAndSort();

        addForm.reset();
        uploadedDataUrl = "";
        previewImg.src = presetSelect.value;
        uploadStatus.textContent = "Pick an image from your device or use preset above.";
        closeModal();
        showToast(`Added ${name} (${newItem.sku}) & synced to Warehouse`);
    });
});