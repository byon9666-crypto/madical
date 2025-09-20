const { ipcRenderer } = require('electron');

// Global variables
let currentSection = 'dashboard';
let medicines = [];
let sales = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    loadDashboardData();
});

// Initialize application
async function initializeApp() {
    try {
        // Load initial data
        await loadMedicines();
        await loadSales();
        
        // Set up event listeners
        setupEventListeners();
        
        // Show dashboard by default
        showSection('dashboard');
        
        console.log('Application initialized successfully');
    } catch (error) {
        console.error('Error initializing application:', error);
        showAlert('Error initializing application', 'danger');
    }
}

// Set up event listeners
function setupEventListeners() {
    // Listen for menu navigation
    ipcRenderer.on('navigate-to', (event, section) => {
        showSection(section);
    });
    
    // Listen for backup/restore menu actions
    ipcRenderer.on('menu-backup-database', () => {
        backupDatabase();
    });
    
    ipcRenderer.on('menu-restore-database', () => {
        restoreDatabase();
    });
}

// Show specific section
function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    const targetSection = document.getElementById(`${sectionName}-section`);
    if (targetSection) {
        targetSection.style.display = 'block';
        currentSection = sectionName;
        
        // Update navigation
        updateNavigation(sectionName);
        
        // Load section-specific data
        switch(sectionName) {
            case 'dashboard':
                loadDashboardData();
                break;
            case 'medicines':
                loadMedicines();
                break;
            case 'sales':
                loadSales();
                break;
            case 'reports':
                // Reports are loaded on demand
                break;
            case 'developer':
                loadActivityLogs();
                break;
        }
    }
}

// Update navigation active state
function updateNavigation(activeSection) {
    const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
    });
    
    // Find and activate the corresponding nav link
    const activeLink = document.querySelector(`[onclick="showSection('${activeSection}')"]`);
    if (activeLink) {
        activeLink.classList.add('active');
    }
}

// Load dashboard data
async function loadDashboardData() {
    try {
        // Load medicines count
        const medicinesResult = await ipcRenderer.invoke('db-query', 'SELECT COUNT(*) as count FROM medicines');
        document.getElementById('total-medicines').textContent = medicinesResult[0].count;
        
        // Load today's sales
        const today = new Date().toISOString().split('T')[0];
        const salesResult = await ipcRenderer.invoke('db-query', 
            'SELECT COALESCE(SUM(final_amount), 0) as total FROM sales WHERE DATE(sale_date) = ?', 
            [today]
        );
        document.getElementById('total-sales').textContent = '$' + salesResult[0].total.toFixed(2);
        
        // Load low stock count
        const lowStockResult = await ipcRenderer.invoke('db-query', 
            'SELECT COUNT(*) as count FROM medicines WHERE stock_quantity <= 10'
        );
        document.getElementById('low-stock-count').textContent = lowStockResult[0].count;
        
        // Load expiring medicines count (within 30 days)
        const expiringResult = await ipcRenderer.invoke('db-query', 
            'SELECT COUNT(*) as count FROM medicines WHERE DATE(expiry_date) <= DATE("now", "+30 days")'
        );
        document.getElementById('expiring-count').textContent = expiringResult[0].count;
        
        // Load low stock alerts
        await loadLowStockAlerts();
        
        // Load expiry alerts
        await loadExpiryAlerts();
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showAlert('Error loading dashboard data', 'danger');
    }
}

// Load low stock alerts
async function loadLowStockAlerts() {
    try {
        const lowStockMedicines = await ipcRenderer.invoke('db-query', 
            'SELECT name, stock_quantity FROM medicines WHERE stock_quantity <= 10 ORDER BY stock_quantity ASC LIMIT 5'
        );
        
        const lowStockList = document.getElementById('low-stock-list');
        if (lowStockMedicines.length === 0) {
            lowStockList.innerHTML = '<p class="text-muted">No low stock items</p>';
        } else {
            lowStockList.innerHTML = lowStockMedicines.map(medicine => 
                `<div class="alert alert-warning py-2 mb-2">
                    <strong>${medicine.name}</strong> - Stock: ${medicine.stock_quantity}
                </div>`
            ).join('');
        }
    } catch (error) {
        console.error('Error loading low stock alerts:', error);
    }
}

// Load expiry alerts
async function loadExpiryAlerts() {
    try {
        const expiringMedicines = await ipcRenderer.invoke('db-query', 
            'SELECT name, expiry_date FROM medicines WHERE DATE(expiry_date) <= DATE("now", "+30 days") ORDER BY expiry_date ASC LIMIT 5'
        );
        
        const expiryList = document.getElementById('expiry-list');
        if (expiringMedicines.length === 0) {
            expiryList.innerHTML = '<p class="text-muted">No expiring medicines</p>';
        } else {
            expiryList.innerHTML = expiringMedicines.map(medicine => 
                `<div class="alert alert-danger py-2 mb-2">
                    <strong>${medicine.name}</strong> - Expires: ${formatDate(medicine.expiry_date)}
                </div>`
            ).join('');
        }
    } catch (error) {
        console.error('Error loading expiry alerts:', error);
    }
}

// Load medicines
async function loadMedicines() {
    try {
        medicines = await ipcRenderer.invoke('db-query', 
            'SELECT * FROM medicines ORDER BY name ASC'
        );
        renderMedicinesTable();
    } catch (error) {
        console.error('Error loading medicines:', error);
        showAlert('Error loading medicines', 'danger');
    }
}

// Load sales
async function loadSales() {
    try {
        sales = await ipcRenderer.invoke('db-query', 
            'SELECT * FROM sales ORDER BY sale_date DESC LIMIT 50'
        );
        renderSalesTable();
    } catch (error) {
        console.error('Error loading sales:', error);
        showAlert('Error loading sales', 'danger');
    }
}

// Render medicines table
function renderMedicinesTable() {
    const tbody = document.getElementById('medicines-tbody');
    if (medicines.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No medicines found</td></tr>';
        return;
    }
    
    tbody.innerHTML = medicines.map(medicine => `
        <tr>
            <td>${medicine.name}</td>
            <td>${medicine.batch_number}</td>
            <td>
                <span class="badge ${medicine.stock_quantity <= 10 ? 'bg-danger' : 'bg-success'}">
                    ${medicine.stock_quantity}
                </span>
            </td>
            <td>$${medicine.purchase_price.toFixed(2)}</td>
            <td>$${medicine.sale_price.toFixed(2)}</td>
            <td>
                <span class="badge ${isExpiringSoon(medicine.expiry_date) ? 'bg-warning' : 'bg-info'}">
                    ${formatDate(medicine.expiry_date)}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-primary me-1" onclick="editMedicine(${medicine.id})">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteMedicine(${medicine.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Render sales table
function renderSalesTable() {
    const tbody = document.getElementById('sales-tbody');
    if (sales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No sales found</td></tr>';
        return;
    }
    
    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${sale.invoice_number}</td>
            <td>${sale.customer_name || 'Walk-in Customer'}</td>
            <td>$${sale.final_amount.toFixed(2)}</td>
            <td>${formatDateTime(sale.sale_date)}</td>
            <td>
                <button class="btn btn-sm btn-outline-info me-1" onclick="viewSaleDetails(${sale.id})">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-primary" onclick="printInvoice(${sale.id})">
                    <i class="bi bi-printer"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString();
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString();
}

function isExpiringSoon(expiryDate) {
    const expiry = new Date(expiryDate);
    const today = new Date();
    const thirtyDaysFromNow = new Date(today.getTime() + (30 * 24 * 60 * 60 * 1000));
    return expiry <= thirtyDaysFromNow;
}

// Show alert message
function showAlert(message, type = 'info') {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    // Create or get alerts container
    let alertsContainer = document.getElementById('alerts-container');
    if (!alertsContainer) {
        alertsContainer = document.createElement('div');
        alertsContainer.id = 'alerts-container';
        alertsContainer.className = 'position-fixed top-0 end-0 p-3';
        alertsContainer.style.zIndex = '9999';
        document.body.appendChild(alertsContainer);
    }
    
    alertsContainer.insertAdjacentHTML('beforeend', alertHtml);
    
    // Auto-remove alert after 5 seconds
    setTimeout(() => {
        const alerts = alertsContainer.querySelectorAll('.alert');
        if (alerts.length > 0) {
            alerts[0].remove();
        }
    }, 5000);
}

// Generate unique invoice number
function generateInvoiceNumber() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const time = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
    return `INV-${year}${month}${day}-${time}`;
}

// Database backup and restore functions
async function backupDatabase() {
    try {
        const result = await ipcRenderer.invoke('backup-database');
        if (result.success) {
            showAlert('Database backup created successfully!', 'success');
        } else {
            showAlert(result.message || 'Backup failed', 'danger');
        }
    } catch (error) {
        console.error('Backup error:', error);
        showAlert('Error creating backup', 'danger');
    }
}

async function restoreDatabase() {
    try {
        const confirmed = confirm('Are you sure you want to restore the database? This will overwrite all current data.');
        if (!confirmed) return;
        
        const result = await ipcRenderer.invoke('restore-database');
        if (result.success) {
            showAlert('Database restored successfully! Please restart the application.', 'success');
            // Reload the application data
            setTimeout(() => {
                location.reload();
            }, 2000);
        } else {
            showAlert(result.message || 'Restore failed', 'danger');
        }
    } catch (error) {
        console.error('Restore error:', error);
        showAlert('Error restoring database', 'danger');
    }
}
