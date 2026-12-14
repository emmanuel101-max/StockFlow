
// =====================================
// STOCKFLOW - INVENTORY MANAGEMENT SYSTEM
// =====================================

// 1. GET ELEMENTS
const $ = (id) => document.getElementById(id);

const productModal = $("product-modal");
const productForm = $("product-form");
const toast = $("toast");

// 2. LOAD DATA FROM LOCAL STORAGE
let products = JSON.parse(localStorage.getItem("stockflow_products")) || [];
let sales = JSON.parse(localStorage.getItem("stockflow_sales")) || [];

// Save data to Local Storage
function saveData() {
  localStorage.setItem("stockflow_products", JSON.stringify(products));
  localStorage.setItem("stockflow_sales", JSON.stringify(sales));
}

// Generate unique IDs
function generateId() {
  return Date.now().toString() + Math.random().toString(16).slice(2);
}

// Format Nigerian Naira
function formatMoney(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2
  }).format(amount);
}

// Prevent user-entered text from becoming HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// Display notification
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// 3. PRODUCT STATUS
function getStatus(product) {
  if (product.quantity === 0) {
    return { text: "Out of Stock", className: "out-stock" };
  }

  if (product.quantity <= product.threshold) {
    return { text: "Low Stock", className: "low-stock" };
  }

  return { text: "In Stock", className: "in-stock" };
}

// 4. NAVIGATION
function showPage(pageName) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.remove("active");
  });

  $(pageName + "-page").classList.add("active");

  document.querySelector(
    `[data-page="${pageName}"]`
  ).classList.add("active");

  const titles = {
    dashboard: "Dashboard",
    inventory: "Inventory",
    sales: "Sales Management"
  };

  $("page-title").textContent = titles[pageName];
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

// 5. OPEN AND CLOSE PRODUCT MODAL
function openModal(product = null) {
  productForm.reset();

  $("product-id").value = product ? product.id : "";
  $("modal-title").textContent = product ? "Edit Product" : "Add New Product";
  $("save-product-btn").textContent = product ? "Update Product" : "Save Product";

  $("product-name").value = product ? product.name : "";
  $("product-category").value = product ? product.category : "";
  $("product-price").value = product ? product.price : "";
  $("product-quantity").value = product ? product.quantity : "";
  $("product-threshold").value = product ? product.threshold : 5;

  productModal.classList.add("show");
}

function closeModal() {
  productModal.classList.remove("show");
}

$("top-add-btn").addEventListener("click", () => openModal());
$("inventory-add-btn").addEventListener("click", () => openModal());
$("close-modal").addEventListener("click", closeModal);

productModal.addEventListener("click", event => {
  if (event.target === productModal) closeModal();
});

// 6. ADD OR UPDATE PRODUCT
productForm.addEventListener("submit", event => {
  event.preventDefault();

  const id = $("product-id").value;
  const name = $("product-name").value.trim();
  const category = $("product-category").value;
  const price = Number($("product-price").value);
  const quantity = Number($("product-quantity").value);
  const threshold = Number($("product-threshold").value);

  if (!name || !category ||
      !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(quantity) || quantity < 0 ||
      !Number.isInteger(threshold) || threshold < 0) {
    showToast("Please enter valid product details.");
    return;
  }

  if (id) {
    const index = products.findIndex(product => product.id === id);

    if (index !== -1) {
      products[index] = {
        ...products[index],
        name,
        category,
        price,
        quantity,
        threshold
      };
    }

    showToast("Product updated successfully!");
  } else {
    products.unshift({
      id: generateId(),
      name,
      category,
      price,
      quantity,
      threshold,
      createdAt: new Date().toISOString()
    });

    showToast("Product added successfully!");
  }

  saveData();
  closeModal();
  renderApp();
});

// 7. EDIT PRODUCT
function editProduct(id) {
  const product = products.find(item => item.id === id);

  if (product) openModal(product);
}

// 8. DELETE PRODUCT
function deleteProduct(id) {
  const product = products.find(item => item.id === id);

  if (!product) return;

  const confirmed = confirm(`Delete "${product.name}" from inventory?`);

  if (!confirmed) return;

  products = products.filter(item => item.id !== id);

  saveData();
  renderApp();
  showToast("Product deleted successfully!");
}

// 9. DISPLAY INVENTORY TABLE
function renderInventory() {
  const table = $("inventory-table");
  const search = $("search-input").value.toLowerCase().trim();
  const category = $("category-filter").value;

  const filteredProducts = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(search);

    const matchesCategory =
      category === "all" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  table.innerHTML = filteredProducts.map(product => {
    const status = getStatus(product);

    return `
      <tr>
        <td>
          <div class="product-name">${escapeHTML(product.name)}</div>
        </td>
        <td>${escapeHTML(product.category)}</td>
        <td>${formatMoney(product.price)}</td>
        <td>${product.quantity}</td>
        <td>
          <span class="status ${status.className}">
            ${status.text}
          </span>
        </td>
        <td>
          <button class="action-btn"
            data-action="edit"
            data-id="${product.id}">Edit</button>

          <button class="action-btn delete-btn"
            data-action="delete"
            data-id="${product.id}">Delete</button>
        </td>
      </tr>
    `;
  }).join("");

  $("inventory-empty").style.display =
    filteredProducts.length ? "none" : "block";
}

$("search-input").addEventListener("input", renderInventory);
$("category-filter").addEventListener("change", renderInventory);

// Handle edit and delete buttons
$("inventory-table").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const id = button.dataset.id;

  if (button.dataset.action === "edit") {
    editProduct(id);
  }

  if (button.dataset.action === "delete") {
    deleteProduct(id);
  }
});

// 10. DASHBOARD STATISTICS
function renderDashboard() {
  const totalProducts = products.length;

  const totalUnits = products.reduce(
    (total, product) => total + product.quantity, 0
  );

  const lowStockProducts = products.filter(
    product => product.quantity <= product.threshold
  );

  const totalSales = sales.reduce(
    (total, sale) => total + sale.total, 0
  );

  $("total-products").textContent = totalProducts;
  $("total-units").textContent = totalUnits;
  $("low-stock").textContent = lowStockProducts.length;
  $("total-sales").textContent = formatMoney(totalSales);

  // Recent products
  const recentProducts = products.slice(0, 5);

  $("recent-products").innerHTML = recentProducts.map(product => {
    const status = getStatus(product);

    return `
      <tr>
        <td><span class="product-name">${escapeHTML(product.name)}</span></td>
        <td>${formatMoney(product.price)}</td>
        <td>${product.quantity}</td>
        <td>
          <span class="status ${status.className}">
            ${status.text}
          </span>
        </td>
      </tr>
    `;
  }).join("");

  $("recent-empty").style.display =
    recentProducts.length ? "none" : "block";

  // Low stock alerts
  $("alert-count").textContent = lowStockProducts.length;

  $("alert-list").innerHTML = lowStockProducts.slice(0, 6).map(product => `
    <div class="alert-item">
      <div>
        <strong>${escapeHTML(product.name)}</strong>
        <small>${escapeHTML(product.category)}</small>
      </div>
      <span class="alert-qty">${product.quantity} left</span>
    </div>
  `).join("");

  $("alerts-empty").style.display =
    lowStockProducts.length ? "none" : "block";
}

// 11. SALES PRODUCT OPTIONS
function renderSaleProducts() {
  const select = $("sale-product");
  const previousValue = select.value;

  const availableProducts = products.filter(
    product => product.quantity > 0
  );

  select.innerHTML = `
    <option value="">Choose a product</option>
    ${availableProducts.map(product => `
      <option value="${product.id}">
        ${escapeHTML(product.name)} (${product.quantity} available)
      </option>
    `).join("")}
  `;

  if (availableProducts.some(product => product.id === previousValue)) {
    select.value = previousValue;
  }

  updateSalePreview();
}

// 12. CALCULATE SALE TOTAL
function updateSalePreview() {
  const productId = $("sale-product").value;
  const quantity = Number($("sale-quantity").value);

  const product = products.find(item => item.id === productId);

  if (!product || !Number.isInteger(quantity) || quantity < 1) {
    $("sale-total").textContent = formatMoney(0);
    return;
  }

  $("sale-total").textContent =
    formatMoney(product.price * quantity);
}

$("sale-product").addEventListener("change", updateSalePreview);
$("sale-quantity").addEventListener("input", updateSalePreview);

// 13. RECORD A SALE
$("record-sale-btn").addEventListener("click", () => {
  const productId = $("sale-product").value;
  const quantity = Number($("sale-quantity").value);

  const product = products.find(item => item.id === productId);

  if (!product) {
    showToast("Please select a product.");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    showToast("Enter a valid quantity.");
    return;
  }

  if (quantity > product.quantity) {
    showToast("Not enough stock available!");
    return;
  }

  const total = product.price * quantity;

  // Reduce available stock
  product.quantity -= quantity;

  // Save transaction
  sales.unshift({
    id: generateId(),
    productId: product.id,
    productName: product.name,
    quantity,
    total,
    date: new Date().toISOString()
  });

  saveData();

  $("sale-quantity").value = 1;

  renderApp();

  showToast("Sale recorded successfully!");
});

// 14. DISPLAY SALES HISTORY
function renderSales() {
  $("sales-table").innerHTML = sales.map(sale => {
    const date = new Date(sale.date).toLocaleString();

    return `
      <tr>
        <td>
          <span class="product-name">
            ${escapeHTML(sale.productName)}
          </span>
        </td>
        <td>${sale.quantity}</td>
        <td>${formatMoney(sale.total)}</td>
        <td>${escapeHTML(date)}</td>
      </tr>
    `;
  }).join("");

  $("sales-empty").style.display =
    sales.length ? "none" : "block";
}

// 15. RENDER EVERYTHING
function renderApp() {
  renderDashboard();
  renderInventory();
  renderSaleProducts();
  renderSales();
}

// 16. SHOW TODAY'S DATE
$("today-date").textContent =
  new Date().toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

// 17. START APPLICATION
renderApp();
