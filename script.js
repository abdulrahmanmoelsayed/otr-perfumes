```javascript
"use strict";

/*
 * OTR Perfumes
 * Frontend demo — no backend or payment processing.
 *
 * Before accepting real orders:
 * 1. Set WHATSAPP_NUMBER to your business WhatsApp number.
 * 2. Use the international country code without + or spaces.
 *    Example format for Egypt: 201XXXXXXXXX
 */

const WHATSAPP_NUMBER = "";

const FREE_DELIVERY_THRESHOLD = 1500;
const DELIVERY_FEE = 60;
const MAX_QUANTITY = 99;

const products = [
    {
        id: 1,
        name: "عود ملكي",
        category: "men",
        categoryName: "عطر رجالي",
        price: 1250,
        oldPrice: 1450,
        rating: 4.9,
        reviews: 124,
        badge: "الأكثر مبيعًا",
        image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 2,
        name: "مسك أبيض",
        category: "women",
        categoryName: "عطر نسائي",
        price: 890,
        oldPrice: null,
        rating: 4.8,
        reviews: 86,
        badge: "اختيار مميز",
        image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 3,
        name: "عنبر ليلي",
        category: "unisex",
        categoryName: "عطر مشترك",
        price: 1100,
        oldPrice: null,
        rating: 4.7,
        reviews: 58,
        badge: "",
        image: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 4,
        name: "ورد شرقي",
        category: "women",
        categoryName: "عطر نسائي",
        price: 950,
        oldPrice: 1100,
        rating: 4.9,
        reviews: 73,
        badge: "عرض خاص",
        image: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 5,
        name: "خشب الصندل",
        category: "men",
        categoryName: "عطر رجالي",
        price: 1350,
        oldPrice: null,
        rating: 4.6,
        reviews: 41,
        badge: "جديد",
        image: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 6,
        name: "زهرة الفانيليا",
        category: "women",
        categoryName: "عطر نسائي",
        price: 990,
        oldPrice: null,
        rating: 4.8,
        reviews: 62,
        badge: "",
        image: "https://images.unsplash.com/photo-1590736969955-71cc94901144?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 7,
        name: "أمبر كلاسيك",
        category: "unisex",
        categoryName: "عطر مشترك",
        price: 1150,
        oldPrice: null,
        rating: 4.5,
        reviews: 29,
        badge: "",
        image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=650&q=85"
    },
    {
        id: 8,
        name: "ليذر نايت",
        category: "men",
        categoryName: "عطر رجالي",
        price: 1450,
        oldPrice: null,
        rating: 4.9,
        reviews: 91,
        badge: "",
        image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=650&q=85"
    }
];

// DOM elements

const $ = (selector) => document.querySelector(selector);

const productGrid = $("#productGrid");
const productTotal = $("#productTotal");
const searchInput = $("#searchInput");
const clearSearch = $("#clearSearch");
const sortSelect = $("#sortSelect");
const emptyMessage = $("#emptyMessage");

const cartDrawer = $("#cartDrawer");
const cartItems = $("#cartItems");
const cartCount = $("#cartCount");
const cartSubtotal = $("#cartSubtotal");
const deliveryCost = $("#deliveryCost");
const cartTotal = $("#cartTotal");
const deliveryProgress = $("#deliveryProgress");

const checkoutModal = $("#checkoutModal");
const checkoutForm = $("#checkoutForm");
const checkoutSummary = $("#checkoutSummary");
const checkoutError = $("#checkoutError");

const overlay = $("#overlay");
const toast = $("#toast");

let activeCategory = "all";
let favoritesOnly = false;
let cart = [];
let favorites = new Set();
let toastTimer;
let lastFocusedElement = null;

// Helpers

function formatPrice(amount) {
    return new Intl.NumberFormat("ar-EG", {
        maximumFractionDigits: 0
    }).format(amount) + " ج.م";
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getProduct(id) {
    return products.find(product => product.id === Number(id));
}

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);

        return value === null ? fallback : JSON.parse(value);
    } catch {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        showToast("تعذر حفظ التغييرات في المتصفح.");
        return false;
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("visible");
    }, 2600);
}

// Restore cart and favorites

function restoreCart() {
    const saved = readStorage("otrCart", []);

    if (!Array.isArray(saved)) {
        return [];
    }

    return saved
        .filter(item =>
            item &&
            Number.isInteger(item.id) &&
            getProduct(item.id) &&
            Number.isInteger(item.quantity) &&
            item.quantity >= 1 &&
            item.quantity <= MAX_QUANTITY
        )
        .map(item => ({
            id: item.id,
            quantity: item.quantity
        }));
}

function restoreFavorites() {
    const saved = readStorage("otrFavorites", []);

    if (!Array.isArray(saved)) {
        return new Set();
    }

    return new Set(
        saved.filter(id =>
            Number.isInteger(id) && Boolean(getProduct(id))
        )
    );
}

cart = restoreCart();
favorites = restoreFavorites();

// Product catalog

function getFilteredProducts() {
    const query = searchInput.value
        .trim()
        .toLocaleLowerCase("ar");

    let result = products.filter(product => {
        const matchesCategory =
            activeCategory === "all" ||
            (
                activeCategory === "sale"
                    ? product.oldPrice !== null
                    : product.category === activeCategory
            );

        const matchesFavorites =
            !favoritesOnly || favorites.has(product.id);

        const searchableText = [
            product.name,
            product.categoryName
        ].join(" ").toLocaleLowerCase("ar");

        const matchesSearch =
            !query || searchableText.includes(query);

        return matchesCategory &&
            matchesFavorites &&
            matchesSearch;
    });

    switch (sortSelect.value) {
        case "price-asc":
            result.sort((a, b) => a.price - b.price);
            break;

        case "price-desc":
            result.sort((a, b) => b.price - a.price);
            break;

        case "rating":
            result.sort((a, b) => b.rating - a.rating);
            break;

        case "name":
            result.sort((a, b) =>
                a.name.localeCompare(b.name, "ar")
            );
            break;

        default:
            // Preserve the featured product order.
            break;
    }

    return result;
}

function renderProducts() {
    const filtered = getFilteredProducts();

    productGrid.innerHTML = filtered.map(product => {
        const isFavorite = favorites.has(product.id);
        const onSale = product.oldPrice !== null;

        const badgeClass = onSale ? "sale" : "";

        return `
            <article class="product-card">
                <div class="product-image">
                    <img
                        src="${product.image}"
                        alt="${escapeHTML(product.name)}"
                        loading="lazy"
                        decoding="async"
                    >

                    ${product.badge ? `
                        <span class="product-badge ${badgeClass}">
                            ${escapeHTML(product.badge)}
                        </span>
                    ` : ""}

                    <button
                        class="favorite-button ${isFavorite ? "is-favorite" : ""}"
                        data-favorite="${product.id}"
                        aria-label="${isFavorite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}: ${escapeHTML(product.name)}"
                        aria-pressed="${isFavorite}"
                        type="button"
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M20.8 8.8c0 5.2-8.8 10.2-8.8 10.2S3.2 14 3.2 8.8A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.8 2.2Z"/>
                        </svg>
                    </button>

                    <button
                        class="add-button"
                        data-add="${product.id}"
                        type="button"
                    >
                        <span aria-hidden="true">+</span>
                        أضف إلى السلة
                    </button>
                </div>

                <div class="product-info">
                    <div class="product-info-top">
                        <div>
                            <h3>${escapeHTML(product.name)}</h3>
                            <span class="product-category">
                                ${escapeHTML(product.categoryName)}
                            </span>
                        </div>

                        <div class="product-rating" aria-label="التقييم ${product.rating} من 5">
                            ★ ${product.rating.toFixed(1)}
                            <span>(${product.reviews})</span>
                        </div>
                    </div>

                    <div class="product-price-row">
                        <span class="product-price">
                            ${formatPrice(product.price)}
                        </span>

                        ${onSale ? `
                            <span class="old-price">
                                ${formatPrice(product.oldPrice)}
                            </span>
                        ` : ""}
                    </div>
                </div>
            </article>
        `;
    }).join("");

    productTotal.textContent =
        `${new Intl.NumberFormat("ar-EG").format(filtered.length)} عطور`;

    emptyMessage.hidden = filtered.length !== 0;
    clearSearch.hidden = searchInput.value.length === 0;
}

function setActiveCategory(category) {
    activeCategory = category;
    favoritesOnly = false;

    $("#categoryFilters")
        .querySelectorAll("[data-category]")
        .forEach(button => {
            const active = button.dataset.category === category;

            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });

    renderProducts();
}

// Favorites

function saveFavorites() {
    writeStorage("otrFavorites", [...favorites]);
    $("#favoriteCount").textContent = favorites.size;
}

function toggleFavorite(id) {
    if (!getProduct(id)) {
        return;
    }

    if (favorites.has(id)) {
        favorites.delete(id);
        showToast("تمت إزالة العطر من المفضلة.");
    } else {
        favorites.add(id);
        showToast("تمت إضافة العطر إلى المفضلة.");
    }

    saveFavorites();
    renderProducts();
}

$("#favoritesToggle").addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;

    if (favoritesOnly) {
        activeCategory = "all";

        $("#categoryFilters")
            .querySelectorAll("[data-category]")
            .forEach(button => {
                const active = button.dataset.category === "all";

                button.classList.toggle("active", active);
                button.setAttribute("aria-pressed", String(active));
            });

        $("#products").scrollIntoView({ behavior: "smooth" });

        if (favorites.size === 0) {
            showToast("لم تضف أي عطور إلى المفضلة بعد.");
        }
    }

    renderProducts();
});

// Cart calculations

function getCartDetails() {
    const quantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const subtotal = cart.reduce((sum, item) => {
        const product = getProduct(item.id);

        return sum + (product ? product.price * item.quantity : 0);
    }, 0);

    const delivery = subtotal === 0
        ? 0
        : subtotal >= FREE_DELIVERY_THRESHOLD
            ? 0
            : DELIVERY_FEE;

    return {
        quantity,
        subtotal,
        delivery,
        total: subtotal + delivery
    };
}

function saveCart() {
    writeStorage("otrCart", cart);
}

function addToCart(id) {
    const product = getProduct(id);

    if (!product) {
        return;
    }

    const existing = cart.find(item => item.id === product.id);

    if (existing) {
        if (existing.quantity >= MAX_QUANTITY) {
            showToast("وصلت إلى الحد الأقصى للكمية.");
            return;
        }

        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            quantity: 1
        });
    }

    saveCart();
    renderCart();

    showToast(`تمت إضافة ${product.name} إلى السلة.`);
}

function changeQuantity(id, change) {
    const item = cart.find(item => item.id === Number(id));

    if (!item) {
        return;
    }

    const nextQuantity = item.quantity + change;

    if (nextQuantity > MAX_QUANTITY) {
        showToast("وصلت إلى الحد الأقصى للكمية.");
        return;
    }

    if (nextQuantity <= 0) {
        removeFromCart(id);
        return;
    }

    item.quantity = nextQuantity;

    saveCart();
    renderCart();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== Number(id));

    saveCart();
    renderCart();
    showToast("تم حذف العطر من السلة.");
}

function renderCart() {
    const details = getCartDetails();

    cartCount.textContent = details.quantity;
    cartSubtotal.textContent = formatPrice(details.subtotal);

    deliveryCost.textContent = details.subtotal === 0
        ? "—"
        : details.delivery === 0
            ? "مجاني"
            : formatPrice(details.delivery);

    cartTotal.textContent = formatPrice(details.total);

    $("#checkoutButton").disabled = cart.length === 0;

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="cart-empty">
                <p>سلتك فارغة حاليًا.</p>
                <p>اكتشف العطور واختر ما يناسبك.</p>
            </div>
        `;
    } else {
        cartItems.innerHTML = cart.map(item => {
            const product = getProduct(item.id);

            if (!product) {
                return "";
            }

            return `
                <article class="cart-item">
                    <img
                        src="${product.image}"
                        alt="${escapeHTML(product.name)}"
                    >

                    <div>
                        <h3>${escapeHTML(product.name)}</h3>

                        <p class="cart-item-price">
                            ${formatPrice(product.price)}
                        </p>

                        <div class="quantity-controls">
                            <button
                                type="button"
                                data-minus="${product.id}"
                                aria-label="تقليل كمية ${escapeHTML(product.name)}"
                            >−</button>

                            <span>${item.quantity}</span>

                            <button
                                type="button"
                                data-plus="${product.id}"
                                aria-label="زيادة كمية ${escapeHTML(product.name)}"
                            >+</button>
                        </div>
                    </div>

                    <button
                        class="remove-button"
                        type="button"
                        data-remove="${product.id}"
                        aria-label="حذف ${escapeHTML(product.name)}"
                    >×</button>
                </article>
            `;
        }).join("");
    }

    const remaining = Math.max(
        0,
        FREE_DELIVERY_THRESHOLD - details.subtotal
    );

    const progress = Math.min(
        100,
        (details.subtotal / FREE_DELIVERY_THRESHOLD) * 100
    );

    let progressText;

    if (details.subtotal === 0) {
        progressText =
            `أضف منتجات بقيمة ${formatPrice(FREE_DELIVERY_THRESHOLD)} لتحصل على توصيل مجاني.`;
    } else if (remaining > 0) {
        progressText =
            `أضف منتجات بقيمة ${formatPrice(remaining)} للحصول على توصيل مجاني.`;
    } else {
        progressText = "رائع! حصلت على توصيل مجاني.";
    }

    deliveryProgress.innerHTML = `
        <p>${progressText}</p>
        <div
            class="progress-track"
            role="progressbar"
            aria-label="التقدم نحو التوصيل المجاني"
            aria-valuemin="0"
            aria-valuemax="${FREE_DELIVERY_THRESHOLD}"
            aria-valuenow="${Math.min(details.subtotal, FREE_DELIVERY_THRESHOLD)}"
        >
            <div class="progress-bar" style="width: ${progress}%"></div>
        </div>
    `;

    if (checkoutModal.classList.contains("open")) {
        renderCheckoutSummary();
    }
}

// Overlay and modal controls

function updateOverlay() {
    const isOpen =
        cartDrawer.classList.contains("open") ||
        checkoutModal.classList.contains("open");

    overlay.classList.toggle("visible", isOpen);
    document.body.classList.toggle("no-scroll", isOpen);
}

function openCart() {
    lastFocusedElement = document.activeElement;

    closeCheckout(false);

    cartDrawer.classList.add("open");
    cartDrawer.removeAttribute("inert");
    cartDrawer.setAttribute("aria-hidden", "false");

    updateOverlay();
    $("#closeCart").focus();
}

function closeCart(restoreFocus = true) {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("inert", "");
    cartDrawer.setAttribute("aria-hidden", "true");

    updateOverlay();

    if (
        restoreFocus &&
        lastFocusedElement &&
        typeof lastFocusedElement.focus === "function"
    ) {
        lastFocusedElement.focus();
    }
}

function openCheckout() {
    if (cart.length === 0) {
        showToast("أضف عطرًا إلى السلة أولًا.");
        return;
    }

    closeCart(false);

    lastFocusedElement = $("#cartToggle");

    checkoutError.textContent = "";
    checkoutForm.reset();
    renderCheckoutSummary();

    checkoutModal.classList.add("open");
    checkoutModal.removeAttribute("inert");
    checkoutModal.setAttribute("aria-hidden", "false");

    updateOverlay();
    $("#customerName").focus();
}

function closeCheckout(restoreFocus = true) {
    checkoutModal.classList.remove("open");
    checkoutModal.setAttribute("inert", "");
    checkoutModal.setAttribute("aria-hidden", "true");

    updateOverlay();

    if (
        restoreFocus &&
        lastFocusedElement &&
        typeof lastFocusedElement.focus === "function"
    ) {
        lastFocusedElement.focus();
    }
}

function renderCheckoutSummary() {
    const details = getCartDetails();

    const lines = cart.map(item => {
        const product = getProduct(item.id);

        if (!product) {
            return "";
        }

        return `
            <p>
                ${escapeHTML(product.name)} × ${item.quantity}
                — ${formatPrice(product.price * item.quantity)}
            </p>
        `;
    }).join("");

    checkoutSummary.innerHTML = `
        ${lines}
        <p>قيمة المنتجات: ${formatPrice(details.subtotal)}</p>
        <p>التوصيل: ${details.delivery === 0 ? "مجاني" : formatPrice(details.delivery)}</p>
        <p><strong>الإجمالي: ${formatPrice(details.total)}</strong></p>
    `;
}

// Catalog event delegation

$("#categoryFilters").addEventListener("click", event => {
    const button = event.target.closest("[data-category]");

    if (!button) {
        return;
    }

    setActiveCategory(button.dataset.category);
});

productGrid.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add]");
    const favoriteButton = event.target.closest("[data-favorite]");

    if (addButton) {
        addToCart(Number(addButton.dataset.add));
    }

    if (favoriteButton) {
        toggleFavorite(Number(favoriteButton.dataset.favorite));
    }
});

searchInput.addEventListener("input", renderProducts);
sortSelect.addEventListener("change", renderProducts);

clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    renderProducts();
    searchInput.focus();
});

$("#resetFilters").addEventListener("click", () => {
    searchInput.value = "";
    sortSelect.value = "featured";
    favoritesOnly = false;
    setActiveCategory("all");
});

$("#searchToggle").addEventListener("click", () => {
    $("#products").scrollIntoView({ behavior: "smooth" });

    setTimeout(() => searchInput.focus(), 350);
});

// Cart event delegation

cartItems.addEventListener("click", event => {
    const plus = event.target.closest("[data-plus]");
    const minus = event.target.closest("[data-minus]");
    const remove = event.target.closest("[data-remove]");

    if (plus) {
        changeQuantity(plus.dataset.plus, 1);
    }

    if (minus) {
        changeQuantity(minus.dataset.minus, -1);
    }

    if (remove) {
        removeFromCart(remove.dataset.remove);
    }
});

$("#cartToggle").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", () => closeCart());
$("#checkoutButton").addEventListener("click", openCheckout);
$("#closeCheckout").addEventListener("click", () => closeCheckout());

overlay.addEventListener("click", () => {
    closeCheckout(false);
    closeCart();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeCheckout();
        closeCart();
        toast.classList.remove("visible");
    }
});

// Mobile navigation

const navLinks = $("#navLinks");
const menuToggle = $("#menuToggle");

menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
        "aria-label",
        isOpen ? "إغلاق القائمة" : "فتح القائمة"
    );
});

navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

// Demo newsletter form
// Connect this to an email marketing service for real subscriptions.

$("#newsletterForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = $("#newsletterEmail");
    const message = $("#newsletterMessage");

    if (!input.checkValidity()) {
        input.reportValidity();
        return;
    }

    message.textContent =
        "شكرًا لاهتمامك! هذا نموذج تجريبي، ولم يتم حفظ بريدك أو الاشتراك فعليًا.";

    input.value = "";
});

// Checkout validation and WhatsApp order preparation

checkoutForm.addEventListener("submit", event => {
    event.preventDefault();

    checkoutError.textContent = "";

    if (!checkoutForm.checkValidity()) {
        checkoutForm.reportValidity();
        return;
    }

    if (cart.length === 0) {
        checkoutError.textContent =
            "السلة فارغة. أضف عطرًا قبل متابعة الطلب.";
        return;
    }

    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {
        checkoutError.textContent =
            "لإرسال الطلب، أضف رقم واتساب المتجر في أعلى ملف script.js أولًا.";
        return;
    }

    const formData = new FormData(checkoutForm);

    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const address = String(formData.get("address") || "").trim();
    const notes = String(formData.get("notes") || "").trim();

    if (!name || !phone || !address) {
        checkoutError.textContent =
            "يرجى إكمال الاسم ورقم الهاتف وعنوان التوصيل.";
        return;
    }

    const details = getCartDetails();

    const orderLines = cart.map(item => {
        const product = getProduct(item.id);

        return product
            ? `- ${product.name} × ${item.quantity}: ${formatPrice(product.price * item.quantity)}`
            : "";
    }).filter(Boolean);

    const message = [
        "مرحبًا OTR Perfumes، أريد تأكيد الطلب التالي:",
        "",
        ...orderLines,
        "",
        `الاسم: ${name}`,
        `رقم الهاتف: ${phone}`,
        `العنوان: ${address}`,
        notes ? `ملاحظات: ${notes}` : "",
        "",
        `قيمة المنتجات: ${formatPrice(details.subtotal)}`,
        `التوصيل: ${details.delivery === 0 ? "مجاني" : formatPrice(details.delivery)}`,
        `الإجمالي: ${formatPrice(details.total)}`,
        "",
        "يرجى تأكيد توافر المنتجات وتفاصيل التوصيل."
    ].filter(Boolean).join("\n");

    const whatsappURL =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    const newWindow = window.open(
        whatsappURL,
        "_blank",
        "noopener,noreferrer"
    );

    if (!newWindow) {
        checkoutError.textContent =
            "تعذر فتح واتساب. تحقق من إعدادات النوافذ المنبثقة وحاول مرة أخرى.";
        return;
    }

    showToast("تم تجهيز رسالة الطلب في واتساب.");
});

// Initial render

saveFavorites();
renderProducts();
renderCart();
```

