// Sales management functions

let currentSale = null;
let saleItems = [];

// Show new sale modal
function showNewSaleModal() {
    currentSale = null;
    saleItems = [];
    
    const modalHtml = `
        <div class="modal fade" id="saleModal" tabindex="-1">
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">New Sale</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="saleForm">
                            <div class="row mb-3">
                                <div class="col-md-4">
                                    <label for="invoiceNumber" class="form-label">Invoice Number</label>
                                    <input type="text" class="form-control" id="invoiceNumber" readonly>
                                </div>
                                <div class="col-md-4">
                                    <label for="customerName" class="form-label">Customer Name</label>
                                    <input type="text" class="form-control" id="customerName">
                                </div>
                                <div class="col-md-4">
                                    <label for="customerPhone" class="form-label">Customer Phone</label>
                                    <input type="tel" class="form-control" id="customerPhone">
                                </div>
                            </div>
                            
                            <div class="card mb-3">
                                <div class="card-header d-flex justify-content-between align-items-center">
                                    <h6 class="mb-0">Add Items</h6>
                                    <button type="button" class="btn btn-sm btn-primary" onclick="addSaleItem()">
                                        <i class="bi bi-plus"></i> Add Item
                                    </button>
                                </div>
                                <div class="card-body">
                                    <div class="table-responsive">
                                        <table class="table table-sm">
                                            <thead>
                                                <tr>
                                                    <th>Medicine</th>
                                                    <th>Available Stock</th>
                                                    <th>Quantity</th>
                                                    <th>Unit Price</th>
                                                    <th>Total</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody id="saleItemsTable">
                                                <tr>
                                                    <td colspan="6" class="text-center text-muted">No items added</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="row">
                                <div class="col-md-8">
                                    <div class="mb-3">
                                        <label for="paymentMethod" class="form-label">Payment Method</label>
                                        <select class="form-control" id="paymentMethod">
                                            <option value="Cash">Cash</option>
                                            <option value="Card">Card</option>
                                            <option value="UPI">UPI</option>
                                            <option value="Check">Check</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="card">
                                        <div class="card-body">
                                            <div class="d-flex justify-content-between mb-2">
                                                <span>Subtotal:</span>
                                                <span id="subtotal">$0.00</span>
                                            </div>
                                            <div class="d-flex justify-content-between mb-2">
                                                <span>Discount:</span>
                                                <input type="number" class="form-control form-control-sm" 
                                                       id="discount" value="0" step="0.01" min="0" 
                                                       onchange="calculateTotal()" style="width: 80px;">
                                            </div>
                                            <hr>
                                            <div class="d-flex justify-content-between">
                                                <strong>Total:</strong>
                                                <strong id="finalTotal">$0.00</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="completeSale()">Complete Sale</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('saleModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to page
    document.getElementById('modals-container').innerHTML = modalHtml;
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('saleModal'));
    modal.show();
    
    // Generate invoice number
    document.getElementById('invoiceNumber').value = generateInvoiceNumber();
}

// Add sale item
async function addSaleItem() {
    try {
        const availableMedicines = await ipcRenderer.invoke('db-query', 
            'SELECT id, name, batch_number, stock_quantity, sale_price FROM medicines WHERE stock_quantity > 0 ORDER BY name'
        );
        
        if (availableMedicines.length === 0) {
            showAlert('No medicines available in stock', 'warning');
            return;
        }
        
        const itemModalHtml = `
            <div class="modal fade" id="addItemModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Add Sale Item</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <label for="selectMedicine" class="form-label">Select Medicine</label>
                                <select class="form-control" id="selectMedicine" onchange="updateItemDetails()">
                                    <option value="">Choose medicine...</option>
                                    ${availableMedicines.map(med => 
                                        `<option value="${med.id}" data-stock="${med.stock_quantity}" data-price="${med.sale_price}">
                                            ${med.name} (Batch: ${med.batch_number}) - Stock: ${med.stock_quantity}
                                        </option>`
                                    ).join('')}
                                </select>
                            </div>
                            <div class="row">
                                <div class="col-md-4">
                                    <label for="itemQuantity" class="form-label">Quantity</label>
                                    <input type="number" class="form-control" id="itemQuantity" min="1" onchange="updateItemTotal()">
                                </div>
                                <div class="col-md-4">
                                    <label for="itemPrice" class="form-label">Unit Price</label>
                                    <input type="number" class="form-control" id="itemPrice" step="0.01" onchange="updateItemTotal()">
                                </div>
                                <div class="col-md-4">
                                    <label for="itemTotal" class="form-label">Total</label>
                                    <input type="number" class="form-control" id="itemTotal" readonly>
                                </div>
                            </div>
                            <div class="mt-2">
                                <small class="text-muted">Available Stock: <span id="availableStock">0</span></small>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" onclick="confirmAddItem()">Add Item</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Add item modal to page
        document.getElementById('modals-container').insertAdjacentHTML('beforeend', itemModalHtml);
        
        // Show item modal
        const itemModal = new bootstrap.Modal(document.getElementById('addItemModal'));
        itemModal.show();
        
    } catch (error) {
        console.error('Error loading medicines for sale:', error);
        showAlert('Error loading medicines', 'danger');
    }
}

// Update item details when medicine is selected
function updateItemDetails() {
    const select = document.getElementById('selectMedicine');
    const selectedOption = select.options[select.selectedIndex];
    
    if (selectedOption.value) {
        const stock = selectedOption.getAttribute('data-stock');
        const price = selectedOption.getAttribute('data-price');
        
        document.getElementById('availableStock').textContent = stock;
        document.getElementById('itemPrice').value = price;
        document.getElementById('itemQuantity').max = stock;
        document.getElementById('itemQuantity').value = 1;
        updateItemTotal();
    } else {
        document.getElementById('availableStock').textContent = '0';
        document.getElementById('itemPrice').value = '';
        document.getElementById('itemQuantity').value = '';
        document.getElementById('itemTotal').value = '';
    }
}

// Update item total
function updateItemTotal() {
    const quantity = parseFloat(document.getElementById('itemQuantity').value) || 0;
    const price = parseFloat(document.getElementById('itemPrice').value) || 0;
    const total = quantity * price;
    document.getElementById('itemTotal').value = total.toFixed(2);
}

// Confirm add item
function confirmAddItem() {
    const medicineId = document.getElementById('selectMedicine').value;
    const medicineName = document.getElementById('selectMedicine').options[document.getElementById('selectMedicine').selectedIndex].text;
    const quantity = parseInt(document.getElementById('itemQuantity').value);
    const price = parseFloat(document.getElementById('itemPrice').value);
    const availableStock = parseInt(document.getElementById('availableStock').textContent);
    
    if (!medicineId || !quantity || !price) {
        showAlert('Please fill all fields', 'warning');
        return;
    }
    
    if (quantity > availableStock) {
        showAlert('Quantity cannot exceed available stock', 'warning');
        return;
    }
    
    // Check if medicine already exists in sale items
    const existingItemIndex = saleItems.findIndex(item => item.medicineId === parseInt(medicineId));
    if (existingItemIndex !== -1) {
        // Update existing item
        saleItems[existingItemIndex].quantity += quantity;
        saleItems[existingItemIndex].total = saleItems[existingItemIndex].quantity * saleItems[existingItemIndex].price;
    } else {
        // Add new item
        saleItems.push({
            medicineId: parseInt(medicineId),
            medicineName: medicineName.split(' (Batch:')[0],
            quantity: quantity,
            price: price,
            total: quantity * price,
            availableStock: availableStock
        });
    }
    
    // Update sale items table
    updateSaleItemsTable();
    
    // Close item modal
    const itemModal = bootstrap.Modal.getInstance(document.getElementById('addItemModal'));
    itemModal.hide();
    
    // Remove item modal from DOM
    document.getElementById('addItemModal').remove();
}

// Update sale items table
function updateSaleItemsTable() {
    const tbody = document.getElementById('saleItemsTable');
    
    if (saleItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No items added</td></tr>';
    } else {
        tbody.innerHTML = saleItems.map((item, index) => `
            <tr>
                <td>${item.medicineName}</td>
                <td>${item.availableStock}</td>
                <td>
                    <input type="number" class="form-control form-control-sm" 
                           value="${item.quantity}" min="1" max="${item.availableStock}"
                           onchange="updateItemQuantity(${index}, this.value)" style="width: 80px;">
                </td>
                <td>$${item.price.toFixed(2)}</td>
                <td>$${item.total.toFixed(2)}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="removeSaleItem(${index})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    calculateTotal();
}

// Update item quantity
function updateItemQuantity(index, newQuantity) {
    const quantity = parseInt(newQuantity);
    if (quantity > 0 && quantity <= saleItems[index].availableStock) {
        saleItems[index].quantity = quantity;
        saleItems[index].total = quantity * saleItems[index].price;
        updateSaleItemsTable();
    }
}

// Remove sale item
function removeSaleItem(index) {
    saleItems.splice(index, 1);
    updateSaleItemsTable();
}

// Calculate total
function calculateTotal() {
    const subtotal = saleItems.reduce((sum, item) => sum + item.total, 0);
    const discount = parseFloat(document.getElementById('discount').value) || 0;
    const finalTotal = subtotal - discount;
    
    document.getElementById('subtotal').textContent = '$' + subtotal.toFixed(2);
    document.getElementById('finalTotal').textContent = '$' + finalTotal.toFixed(2);
}

// Complete sale
async function completeSale() {
    try {
        if (saleItems.length === 0) {
            showAlert('Please add at least one item to the sale', 'warning');
            return;
        }
        
        const invoiceNumber = document.getElementById('invoiceNumber').value;
        const customerName = document.getElementById('customerName').value.trim();
        const customerPhone = document.getElementById('customerPhone').value.trim();
        const paymentMethod = document.getElementById('paymentMethod').value;
        const discount = parseFloat(document.getElementById('discount').value) || 0;
        
        const subtotal = saleItems.reduce((sum, item) => sum + item.total, 0);
        const finalTotal = subtotal - discount;
        
        if (finalTotal <= 0) {
            showAlert('Final amount must be greater than zero', 'warning');
            return;
        }
        
        // Start transaction
        await ipcRenderer.invoke('db-run', 'BEGIN TRANSACTION');
        
        try {
            // Insert sale record
            const saleResult = await ipcRenderer.invoke('db-run',
                `INSERT INTO sales (invoice_number, customer_name, customer_phone, 
                 total_amount, discount, final_amount, payment_method) 
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [invoiceNumber, customerName, customerPhone, subtotal, discount, finalTotal, paymentMethod]
            );
            
            const saleId = saleResult.id;
            
            // Insert sale items and update stock
            for (const item of saleItems) {
                // Insert sale item
                await ipcRenderer.invoke('db-run',
                    'INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
                    [saleId, item.medicineId, item.quantity, item.price, item.total]
                );
                
                // Update medicine stock
                await ipcRenderer.invoke('db-run',
                    'UPDATE medicines SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    [item.quantity, item.medicineId]
                );
            }
            
            // Commit transaction
            await ipcRenderer.invoke('db-run', 'COMMIT');
            
            // Log activity
            await ipcRenderer.invoke('db-run',
                'INSERT INTO activity_logs (action, details) VALUES (?, ?)',
                ['Sale Completed', `Sale completed: ${invoiceNumber} - Amount: $${finalTotal.toFixed(2)}`]
            );
            
            showAlert('Sale completed successfully!', 'success');
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('saleModal'));
            modal.hide();
            
            // Reload sales and medicines
            await loadSales();
            await loadMedicines();
            
            // Update dashboard if we're on dashboard
            if (currentSection === 'dashboard') {
                loadDashboardData();
            }
            
            // Ask if user wants to print invoice
            if (confirm('Sale completed! Do you want to print the invoice?')) {
                printInvoice(saleId);
            }
            
        } catch (error) {
            // Rollback transaction
            await ipcRenderer.invoke('db-run', 'ROLLBACK');
            throw error;
        }
        
    } catch (error) {
        console.error('Error completing sale:', error);
        showAlert('Error completing sale', 'danger');
    }
}

// View sale details
async function viewSaleDetails(saleId) {
    try {
        const sale = await ipcRenderer.invoke('db-query',
            'SELECT * FROM sales WHERE id = ?', [saleId]
        );
        
        const saleItems = await ipcRenderer.invoke('db-query',
            `SELECT si.*, m.name as medicine_name, m.batch_number 
             FROM sale_items si 
             JOIN medicines m ON si.medicine_id = m.id 
             WHERE si.sale_id = ?`,
            [saleId]
        );
        
        if (sale.length === 0) {
            showAlert('Sale not found', 'danger');
            return;
        }
        
        const saleData = sale[0];
        
        const detailsModalHtml = `
            <div class="modal fade" id="saleDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Sale Details - ${saleData.invoice_number}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row mb-3">
                                <div class="col-md-6">
                                    <strong>Customer:</strong> ${saleData.customer_name || 'Walk-in Customer'}<br>
                                    <strong>Phone:</strong> ${saleData.customer_phone || 'N/A'}<br>
                                    <strong>Payment Method:</strong> ${saleData.payment_method}
                                </div>
                                <div class="col-md-6">
                                    <strong>Date:</strong> ${formatDateTime(saleData.sale_date)}<br>
                                    <strong>Invoice:</strong> ${saleData.invoice_number}
                                </div>
                            </div>
                            
                            <div class="table-responsive">
                                <table class="table table-striped">
                                    <thead>
                                        <tr>
                                            <th>Medicine</th>
                                            <th>Batch</th>
                                            <th>Quantity</th>
                                            <th>Unit Price</th>
                                            <th>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${saleItems.map(item => `
                                            <tr>
                                                <td>${item.medicine_name}</td>
                                                <td>${item.batch_number}</td>
                                                <td>${item.quantity}</td>
                                                <td>$${item.unit_price.toFixed(2)}</td>
                                                <td>$${item.total_price.toFixed(2)}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                            
                            <div class="row">
                                <div class="col-md-8"></div>
                                <div class="col-md-4">
                                    <div class="card">
                                        <div class="card-body">
                                            <div class="d-flex justify-content-between">
                                                <span>Subtotal:</span>
                                                <span>$${saleData.total_amount.toFixed(2)}</span>
                                            </div>
                                            <div class="d-flex justify-content-between">
                                                <span>Discount:</span>
                                                <span>$${saleData.discount.toFixed(2)}</span>
                                            </div>
                                            <hr>
                                            <div class="d-flex justify-content-between">
                                                <strong>Final Total:</strong>
                                                <strong>$${saleData.final_amount.toFixed(2)}</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                            <button type="button" class="btn btn-primary" onclick="printInvoice(${saleId})">Print Invoice</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if any
        const existingModal = document.getElementById('saleDetailsModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to page
        document.getElementById('modals-container').insertAdjacentHTML('beforeend', detailsModalHtml);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('saleDetailsModal'));
        modal.show();
        
    } catch (error) {
        console.error('Error loading sale details:', error);
        showAlert('Error loading sale details', 'danger');
    }
}

// Print invoice
async function printInvoice(saleId) {
    try {
        const sale = await ipcRenderer.invoke('db-query',
            'SELECT * FROM sales WHERE id = ?', [saleId]
        );
        
        const saleItems = await ipcRenderer.invoke('db-query',
            `SELECT si.*, m.name as medicine_name, m.batch_number 
             FROM sale_items si 
             JOIN medicines m ON si.medicine_id = m.id 
             WHERE si.sale_id = ?`,
            [saleId]
        );
        
        if (sale.length === 0) {
            showAlert('Sale not found', 'danger');
            return;
        }
        
        const saleData = sale[0];
        
        // Create print window
        const printWindow = window.open('', '_blank');
        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice - ${saleData.invoice_number}</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .invoice-details { margin-bottom: 20px; }
                    .customer-details { margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #f2f2f2; }
                    .total-section { text-align: right; margin-top: 20px; }
                    .total-table { width: 300px; margin-left: auto; }
                    @media print { .no-print { display: none; } }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Pharmacy Management System</h1>
                    <h2>INVOICE</h2>
                </div>
                
                <div class="invoice-details">
                    <strong>Invoice Number:</strong> ${saleData.invoice_number}<br>
                    <strong>Date:</strong> ${formatDateTime(saleData.sale_date)}<br>
                    <strong>Payment Method:</strong> ${saleData.payment_method}
                </div>
                
                <div class="customer-details">
                    <strong>Customer:</strong> ${saleData.customer_name || 'Walk-in Customer'}<br>
                    <strong>Phone:</strong> ${saleData.customer_phone || 'N/A'}
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th>Medicine</th>
                            <th>Batch</th>
                            <th>Quantity</th>
                            <th>Unit Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${saleItems.map(item => `
                            <tr>
                                <td>${item.medicine_name}</td>
                                <td>${item.batch_number}</td>
                                <td>${item.quantity}</td>
                                <td>$${item.unit_price.toFixed(2)}</td>
                                <td>$${item.total_price.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                
                <div class="total-section">
                    <table class="total-table">
                        <tr>
                            <td><strong>Subtotal:</strong></td>
                            <td><strong>$${saleData.total_amount.toFixed(2)}</strong></td>
                        </tr>
                        <tr>
                            <td><strong>Discount:</strong></td>
                            <td><strong>$${saleData.discount.toFixed(2)}</strong></td>
                        </tr>
                        <tr style="border-top: 2px solid #000;">
                            <td><strong>Final Total:</strong></td>
                            <td><strong>$${saleData.final_amount.toFixed(2)}</strong></td>
                        </tr>
                    </table>
                </div>
                
                <div style="text-align: center; margin-top: 40px;">
                    <p>Thank you for your business!</p>
                </div>
                
                <div class="no-print" style="text-align: center; margin-top: 20px;">
                    <button onclick="window.print()">Print Invoice</button>
                    <button onclick="window.close()">Close</button>
                </div>
            </body>
            </html>
        `;
        
        printWindow.document.write(printContent);
        printWindow.document.close();
        
    } catch (error) {
        console.error('Error printing invoice:', error);
        showAlert('Error printing invoice', 'danger');
    }
}
