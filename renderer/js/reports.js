// Reports management functions

// Generate sales report
async function generateSalesReport() {
    try {
        const startDate = document.getElementById('report-start-date').value;
        const endDate = document.getElementById('report-end-date').value;
        
        if (!startDate || !endDate) {
            showAlert('Please select both start and end dates', 'warning');
            return;
        }
        
        if (new Date(startDate) > new Date(endDate)) {
            showAlert('Start date cannot be after end date', 'warning');
            return;
        }
        
        // Get sales data
        const salesData = await ipcRenderer.invoke('db-query',
            `SELECT s.*, 
                    COUNT(si.id) as total_items,
                    SUM(si.quantity) as total_quantity
             FROM sales s
             LEFT JOIN sale_items si ON s.id = si.sale_id
             WHERE DATE(s.sale_date) BETWEEN ? AND ?
             GROUP BY s.id
             ORDER BY s.sale_date DESC`,
            [startDate, endDate]
        );
        
        // Get summary data
        const summaryData = await ipcRenderer.invoke('db-query',
            `SELECT 
                COUNT(*) as total_sales,
                COALESCE(SUM(final_amount), 0) as total_revenue,
                COALESCE(AVG(final_amount), 0) as average_sale,
                COALESCE(SUM(discount), 0) as total_discount
             FROM sales 
             WHERE DATE(sale_date) BETWEEN ? AND ?`,
            [startDate, endDate]
        );
        
        // Get top selling medicines
        const topMedicines = await ipcRenderer.invoke('db-query',
            `SELECT m.name, m.batch_number,
                    SUM(si.quantity) as total_sold,
                    SUM(si.total_price) as total_revenue
             FROM sale_items si
             JOIN medicines m ON si.medicine_id = m.id
             JOIN sales s ON si.sale_id = s.id
             WHERE DATE(s.sale_date) BETWEEN ? AND ?
             GROUP BY si.medicine_id
             ORDER BY total_sold DESC
             LIMIT 10`,
            [startDate, endDate]
        );
        
        const summary = summaryData[0];
        
        const reportHtml = `
            <div class="card">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h5 class="mb-0">Sales Report (${formatDate(startDate)} to ${formatDate(endDate)})</h5>
                    <button class="btn btn-sm btn-primary" onclick="printReport('sales')">
                        <i class="bi bi-printer"></i> Print Report
                    </button>
                </div>
                <div class="card-body" id="sales-report-content">
                    <!-- Summary Cards -->
                    <div class="row mb-4">
                        <div class="col-md-3">
                            <div class="card bg-primary text-white">
                                <div class="card-body text-center">
                                    <h4>${summary.total_sales}</h4>
                                    <p class="mb-0">Total Sales</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-success text-white">
                                <div class="card-body text-center">
                                    <h4>$${summary.total_revenue.toFixed(2)}</h4>
                                    <p class="mb-0">Total Revenue</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-info text-white">
                                <div class="card-body text-center">
                                    <h4>$${summary.average_sale.toFixed(2)}</h4>
                                    <p class="mb-0">Average Sale</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-warning text-white">
                                <div class="card-body text-center">
                                    <h4>$${summary.total_discount.toFixed(2)}</h4>
                                    <p class="mb-0">Total Discount</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Top Selling Medicines -->
                    <div class="row mb-4">
                        <div class="col-md-6">
                            <h6>Top Selling Medicines</h6>
                            <div class="table-responsive">
                                <table class="table table-sm">
                                    <thead>
                                        <tr>
                                            <th>Medicine</th>
                                            <th>Quantity Sold</th>
                                            <th>Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${topMedicines.map(med => `
                                            <tr>
                                                <td>${med.name} (${med.batch_number})</td>
                                                <td>${med.total_sold}</td>
                                                <td>$${med.total_revenue.toFixed(2)}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <h6>Sales by Payment Method</h6>
                            <div id="payment-method-chart">
                                <!-- Payment method breakdown will be added here -->
                            </div>
                        </div>
                    </div>
                    
                    <!-- Detailed Sales List -->
                    <h6>Detailed Sales List</h6>
                    <div class="table-responsive">
                        <table class="table table-striped table-sm">
                            <thead>
                                <tr>
                                    <th>Invoice #</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Items</th>
                                    <th>Quantity</th>
                                    <th>Amount</th>
                                    <th>Discount</th>
                                    <th>Final Amount</th>
                                    <th>Payment</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${salesData.map(sale => `
                                    <tr>
                                        <td>${sale.invoice_number}</td>
                                        <td>${formatDate(sale.sale_date)}</td>
                                        <td>${sale.customer_name || 'Walk-in'}</td>
                                        <td>${sale.total_items}</td>
                                        <td>${sale.total_quantity}</td>
                                        <td>$${sale.total_amount.toFixed(2)}</td>
                                        <td>$${sale.discount.toFixed(2)}</td>
                                        <td>$${sale.final_amount.toFixed(2)}</td>
                                        <td>${sale.payment_method}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('report-content').innerHTML = reportHtml;
        
        // Generate payment method breakdown
        generatePaymentMethodChart(startDate, endDate);
        
    } catch (error) {
        console.error('Error generating sales report:', error);
        showAlert('Error generating sales report', 'danger');
    }
}

// Generate payment method chart
async function generatePaymentMethodChart(startDate, endDate) {
    try {
        const paymentData = await ipcRenderer.invoke('db-query',
            `SELECT payment_method, 
                    COUNT(*) as count,
                    SUM(final_amount) as total_amount
             FROM sales 
             WHERE DATE(sale_date) BETWEEN ? AND ?
             GROUP BY payment_method
             ORDER BY total_amount DESC`,
            [startDate, endDate]
        );
        
        const chartHtml = `
            <div class="table-responsive">
                <table class="table table-sm">
                    <thead>
                        <tr>
                            <th>Payment Method</th>
                            <th>Count</th>
                            <th>Amount</th>
                            <th>Percentage</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${paymentData.map(payment => {
                            const totalRevenue = paymentData.reduce((sum, p) => sum + p.total_amount, 0);
                            const percentage = totalRevenue > 0 ? (payment.total_amount / totalRevenue * 100).toFixed(1) : 0;
                            return `
                                <tr>
                                    <td>${payment.payment_method}</td>
                                    <td>${payment.count}</td>
                                    <td>$${payment.total_amount.toFixed(2)}</td>
                                    <td>
                                        <div class="progress" style="height: 20px;">
                                            <div class="progress-bar" style="width: ${percentage}%">${percentage}%</div>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        document.getElementById('payment-method-chart').innerHTML = chartHtml;
        
    } catch (error) {
        console.error('Error generating payment method chart:', error);
    }
}

// Generate stock report
async function generateStockReport() {
    try {
        const stockData = await ipcRenderer.invoke('db-query',
            `SELECT id, name, batch_number, manufacturer, category,
                    stock_quantity, purchase_price, sale_price,
                    (stock_quantity * purchase_price) as stock_value,
                    expiry_date,
                    CASE 
                        WHEN stock_quantity <= 10 THEN 'Low Stock'
                        WHEN stock_quantity <= 50 THEN 'Medium Stock'
                        ELSE 'Good Stock'
                    END as stock_status
             FROM medicines 
             ORDER BY stock_quantity ASC`
        );
        
        const totalStockValue = stockData.reduce((sum, item) => sum + item.stock_value, 0);
        const lowStockCount = stockData.filter(item => item.stock_quantity <= 10).length;
        const totalMedicines = stockData.length;
        
        const reportHtml = `
            <div class="card">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h5 class="mb-0">Stock Report</h5>
                    <button class="btn btn-sm btn-primary" onclick="printReport('stock')">
                        <i class="bi bi-printer"></i> Print Report
                    </button>
                </div>
                <div class="card-body" id="stock-report-content">
                    <!-- Summary Cards -->
                    <div class="row mb-4">
                        <div class="col-md-3">
                            <div class="card bg-primary text-white">
                                <div class="card-body text-center">
                                    <h4>${totalMedicines}</h4>
                                    <p class="mb-0">Total Medicines</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-success text-white">
                                <div class="card-body text-center">
                                    <h4>$${totalStockValue.toFixed(2)}</h4>
                                    <p class="mb-0">Stock Value</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-warning text-white">
                                <div class="card-body text-center">
                                    <h4>${lowStockCount}</h4>
                                    <p class="mb-0">Low Stock Items</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-info text-white">
                                <div class="card-body text-center">
                                    <h4>${stockData.reduce((sum, item) => sum + item.stock_quantity, 0)}</h4>
                                    <p class="mb-0">Total Units</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Stock Details -->
                    <div class="table-responsive">
                        <table class="table table-striped table-sm">
                            <thead>
                                <tr>
                                    <th>Medicine</th>
                                    <th>Batch</th>
                                    <th>Category</th>
                                    <th>Stock</th>
                                    <th>Status</th>
                                    <th>Purchase Price</th>
                                    <th>Sale Price</th>
                                    <th>Stock Value</th>
                                    <th>Expiry Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${stockData.map(item => `
                                    <tr>
                                        <td>${item.name}</td>
                                        <td>${item.batch_number}</td>
                                        <td>${item.category || 'N/A'}</td>
                                        <td>
                                            <span class="badge ${item.stock_quantity <= 10 ? 'bg-danger' : item.stock_quantity <= 50 ? 'bg-warning' : 'bg-success'}">
                                                ${item.stock_quantity}
                                            </span>
                                        </td>
                                        <td>
                                            <span class="badge ${item.stock_status === 'Low Stock' ? 'bg-danger' : item.stock_status === 'Medium Stock' ? 'bg-warning' : 'bg-success'}">
                                                ${item.stock_status}
                                            </span>
                                        </td>
                                        <td>$${item.purchase_price.toFixed(2)}</td>
                                        <td>$${item.sale_price.toFixed(2)}</td>
                                        <td>$${item.stock_value.toFixed(2)}</td>
                                        <td>
                                            <span class="badge ${isExpiringSoon(item.expiry_date) ? 'bg-warning' : 'bg-info'}">
                                                ${formatDate(item.expiry_date)}
                                            </span>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('report-content').innerHTML = reportHtml;
        
    } catch (error) {
        console.error('Error generating stock report:', error);
        showAlert('Error generating stock report', 'danger');
    }
}

// Generate expiry report
async function generateExpiryReport() {
    try {
        const expiryData = await ipcRenderer.invoke('db-query',
            `SELECT id, name, batch_number, stock_quantity, 
                    purchase_price, sale_price, expiry_date,
                    (stock_quantity * purchase_price) as stock_value,
                    CASE 
                        WHEN DATE(expiry_date) <= DATE('now') THEN 'Expired'
                        WHEN DATE(expiry_date) <= DATE('now', '+7 days') THEN 'Expires This Week'
                        WHEN DATE(expiry_date) <= DATE('now', '+30 days') THEN 'Expires This Month'
                        WHEN DATE(expiry_date) <= DATE('now', '+90 days') THEN 'Expires in 3 Months'
                        ELSE 'Good'
                    END as expiry_status,
                    JULIANDAY(expiry_date) - JULIANDAY('now') as days_to_expiry
             FROM medicines 
             WHERE DATE(expiry_date) <= DATE('now', '+90 days')
             ORDER BY expiry_date ASC`
        );
        
        const expiredCount = expiryData.filter(item => item.expiry_status === 'Expired').length;
        const expiringThisWeek = expiryData.filter(item => item.expiry_status === 'Expires This Week').length;
        const expiringThisMonth = expiryData.filter(item => item.expiry_status === 'Expires This Month').length;
        const expiredValue = expiryData
            .filter(item => item.expiry_status === 'Expired')
            .reduce((sum, item) => sum + item.stock_value, 0);
        
        const reportHtml = `
            <div class="card">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <h5 class="mb-0">Expiry Report</h5>
                    <button class="btn btn-sm btn-primary" onclick="printReport('expiry')">
                        <i class="bi bi-printer"></i> Print Report
                    </button>
                </div>
                <div class="card-body" id="expiry-report-content">
                    <!-- Summary Cards -->
                    <div class="row mb-4">
                        <div class="col-md-3">
                            <div class="card bg-danger text-white">
                                <div class="card-body text-center">
                                    <h4>${expiredCount}</h4>
                                    <p class="mb-0">Expired</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-warning text-white">
                                <div class="card-body text-center">
                                    <h4>${expiringThisWeek}</h4>
                                    <p class="mb-0">Expires This Week</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-info text-white">
                                <div class="card-body text-center">
                                    <h4>${expiringThisMonth}</h4>
                                    <p class="mb-0">Expires This Month</p>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-3">
                            <div class="card bg-secondary text-white">
                                <div class="card-body text-center">
                                    <h4>$${expiredValue.toFixed(2)}</h4>
                                    <p class="mb-0">Expired Value</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Expiry Details -->
                    <div class="table-responsive">
                        <table class="table table-striped table-sm">
                            <thead>
                                <tr>
                                    <th>Medicine</th>
                                    <th>Batch</th>
                                    <th>Stock</th>
                                    <th>Expiry Date</th>
                                    <th>Days to Expiry</th>
                                    <th>Status</th>
                                    <th>Stock Value</th>
                                    <th>Action Needed</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${expiryData.map(item => {
                                    const daysToExpiry = Math.floor(item.days_to_expiry);
                                    let actionNeeded = '';
                                    
                                    if (item.expiry_status === 'Expired') {
                                        actionNeeded = 'Remove from stock';
                                    } else if (item.expiry_status === 'Expires This Week') {
                                        actionNeeded = 'Urgent sale/return';
                                    } else if (item.expiry_status === 'Expires This Month') {
                                        actionNeeded = 'Promote sale';
                                    } else {
                                        actionNeeded = 'Monitor';
                                    }
                                    
                                    return `
                                        <tr>
                                            <td>${item.name}</td>
                                            <td>${item.batch_number}</td>
                                            <td>${item.stock_quantity}</td>
                                            <td>${formatDate(item.expiry_date)}</td>
                                            <td>${daysToExpiry >= 0 ? daysToExpiry : 'Expired'}</td>
                                            <td>
                                                <span class="badge ${
                                                    item.expiry_status === 'Expired' ? 'bg-danger' :
                                                    item.expiry_status === 'Expires This Week' ? 'bg-warning' :
                                                    item.expiry_status === 'Expires This Month' ? 'bg-info' :
                                                    'bg-secondary'
                                                }">
                                                    ${item.expiry_status}
                                                </span>
                                            </td>
                                            <td>$${item.stock_value.toFixed(2)}</td>
                                            <td>
                                                <small class="text-muted">${actionNeeded}</small>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('report-content').innerHTML = reportHtml;
        
    } catch (error) {
        console.error('Error generating expiry report:', error);
        showAlert('Error generating expiry report', 'danger');
    }
}

// Print report
function printReport(reportType) {
    const reportContent = document.getElementById(`${reportType}-report-content`);
    if (!reportContent) {
        showAlert('No report content to print', 'warning');
        return;
    }
    
    const printWindow = window.open('', '_blank');
    const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
                th { background-color: #f2f2f2; }
                .card { border: 1px solid #ddd; margin-bottom: 20px; }
                .card-header { background-color: #f8f9fa; padding: 10px; font-weight: bold; }
                .card-body { padding: 15px; }
                .row { display: flex; flex-wrap: wrap; margin: -5px; }
                .col-md-3 { flex: 0 0 25%; padding: 5px; }
                .badge { padding: 2px 6px; border-radius: 3px; font-size: 10px; }
                .bg-primary { background-color: #007bff; color: white; }
                .bg-success { background-color: #28a745; color: white; }
                .bg-warning { background-color: #ffc107; color: black; }
                .bg-danger { background-color: #dc3545; color: white; }
                .bg-info { background-color: #17a2b8; color: white; }
                .bg-secondary { background-color: #6c757d; color: white; }
                @media print { 
                    .no-print { display: none; }
                    body { margin: 10px; }
                    .card { break-inside: avoid; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Pharmacy Management System</h1>
                <h2>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</h2>
                <p>Generated on: ${new Date().toLocaleString()}</p>
            </div>
            
            ${reportContent.innerHTML}
            
            <div class="no-print" style="text-align: center; margin-top: 20px;">
                <button onclick="window.print()">Print Report</button>
                <button onclick="window.close()">Close</button>
            </div>
        </body>
        </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
}

// Set default date range (last 30 days)
document.addEventListener('DOMContentLoaded', function() {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    
    const endDateInput = document.getElementById('report-end-date');
    const startDateInput = document.getElementById('report-start-date');
    
    if (endDateInput) endDateInput.value = endDate.toISOString().split('T')[0];
    if (startDateInput) startDateInput.value = startDate.toISOString().split('T')[0];
});
