// Medicine management functions

let currentMedicine = null;

// Show add medicine modal
function showAddMedicineModal() {
    currentMedicine = null;
    const modalHtml = `
        <div class="modal fade" id="medicineModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Add New Medicine</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="medicineForm">
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="medicineName" class="form-label">Medicine Name *</label>
                                    <input type="text" class="form-control" id="medicineName" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label for="batchNumber" class="form-label">Batch Number *</label>
                                    <input type="text" class="form-control" id="batchNumber" required>
                                </div>
                            </div>
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="manufacturer" class="form-label">Manufacturer</label>
                                    <input type="text" class="form-control" id="manufacturer">
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label for="category" class="form-label">Category</label>
                                    <select class="form-control" id="category">
                                        <option value="">Select Category</option>
                                        <option value="Tablet">Tablet</option>
                                        <option value="Capsule">Capsule</option>
                                        <option value="Syrup">Syrup</option>
                                        <option value="Injection">Injection</option>
                                        <option value="Ointment">Ointment</option>
                                        <option value="Drops">Drops</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div class="row">
                                <div class="col-md-4 mb-3">
                                    <label for="stockQuantity" class="form-label">Stock Quantity *</label>
                                    <input type="number" class="form-control" id="stockQuantity" min="0" required>
                                </div>
                                <div class="col-md-4 mb-3">
                                    <label for="purchasePrice" class="form-label">Purchase Price *</label>
                                    <input type="number" class="form-control" id="purchasePrice" step="0.01" min="0" required>
                                </div>
                                <div class="col-md-4 mb-3">
                                    <label for="salePrice" class="form-label">Sale Price *</label>
                                    <input type="number" class="form-control" id="salePrice" step="0.01" min="0" required>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label for="expiryDate" class="form-label">Expiry Date *</label>
                                <input type="date" class="form-control" id="expiryDate" required>
                            </div>
                            <div class="mb-3">
                                <label for="description" class="form-label">Description</label>
                                <textarea class="form-control" id="description" rows="3"></textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveMedicine()">Save Medicine</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('medicineModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to page
    document.getElementById('modals-container').innerHTML = modalHtml;
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('medicineModal'));
    modal.show();
    
    // Set minimum date to today
    document.getElementById('expiryDate').min = new Date().toISOString().split('T')[0];
}

// Edit medicine
async function editMedicine(medicineId) {
    try {
        const medicine = await ipcRenderer.invoke('db-query', 
            'SELECT * FROM medicines WHERE id = ?', [medicineId]
        );
        
        if (medicine.length === 0) {
            showAlert('Medicine not found', 'danger');
            return;
        }
        
        currentMedicine = medicine[0];
        showAddMedicineModal();
        
        // Update modal title
        document.querySelector('#medicineModal .modal-title').textContent = 'Edit Medicine';
        
        // Fill form with existing data
        document.getElementById('medicineName').value = currentMedicine.name;
        document.getElementById('batchNumber').value = currentMedicine.batch_number;
        document.getElementById('manufacturer').value = currentMedicine.manufacturer || '';
        document.getElementById('category').value = currentMedicine.category || '';
        document.getElementById('stockQuantity').value = currentMedicine.stock_quantity;
        document.getElementById('purchasePrice').value = currentMedicine.purchase_price;
        document.getElementById('salePrice').value = currentMedicine.sale_price;
        document.getElementById('expiryDate').value = currentMedicine.expiry_date;
        document.getElementById('description').value = currentMedicine.description || '';
        
    } catch (error) {
        console.error('Error loading medicine for edit:', error);
        showAlert('Error loading medicine details', 'danger');
    }
}

// Save medicine (add or update)
async function saveMedicine() {
    try {
        const form = document.getElementById('medicineForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        
        const medicineData = {
            name: document.getElementById('medicineName').value.trim(),
            batch_number: document.getElementById('batchNumber').value.trim(),
            manufacturer: document.getElementById('manufacturer').value.trim(),
            category: document.getElementById('category').value,
            stock_quantity: parseInt(document.getElementById('stockQuantity').value),
            purchase_price: parseFloat(document.getElementById('purchasePrice').value),
            sale_price: parseFloat(document.getElementById('salePrice').value),
            expiry_date: document.getElementById('expiryDate').value,
            description: document.getElementById('description').value.trim()
        };
        
        // Validate expiry date
        const expiryDate = new Date(medicineData.expiry_date);
        const today = new Date();
        if (expiryDate <= today) {
            showAlert('Expiry date must be in the future', 'warning');
            return;
        }
        
        // Validate prices
        if (medicineData.sale_price <= medicineData.purchase_price) {
            showAlert('Sale price should be greater than purchase price', 'warning');
            return;
        }
        
        let result;
        if (currentMedicine) {
            // Update existing medicine
            result = await ipcRenderer.invoke('db-run', 
                `UPDATE medicines SET 
                    name = ?, batch_number = ?, manufacturer = ?, category = ?,
                    stock_quantity = ?, purchase_price = ?, sale_price = ?,
                    expiry_date = ?, description = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?`,
                [
                    medicineData.name, medicineData.batch_number, medicineData.manufacturer,
                    medicineData.category, medicineData.stock_quantity, medicineData.purchase_price,
                    medicineData.sale_price, medicineData.expiry_date, medicineData.description,
                    currentMedicine.id
                ]
            );
            
            // Log activity
            await ipcRenderer.invoke('db-run',
                'INSERT INTO activity_logs (action, details) VALUES (?, ?)',
                ['Medicine Updated', `Updated medicine: ${medicineData.name} (Batch: ${medicineData.batch_number})`]
            );
            
            showAlert('Medicine updated successfully!', 'success');
        } else {
            // Add new medicine
            result = await ipcRenderer.invoke('db-run', 
                `INSERT INTO medicines 
                (name, batch_number, manufacturer, category, stock_quantity, 
                 purchase_price, sale_price, expiry_date, description) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    medicineData.name, medicineData.batch_number, medicineData.manufacturer,
                    medicineData.category, medicineData.stock_quantity, medicineData.purchase_price,
                    medicineData.sale_price, medicineData.expiry_date, medicineData.description
                ]
            );
            
            // Log activity
            await ipcRenderer.invoke('db-run',
                'INSERT INTO activity_logs (action, details) VALUES (?, ?)',
                ['Medicine Added', `Added new medicine: ${medicineData.name} (Batch: ${medicineData.batch_number})`]
            );
            
            showAlert('Medicine added successfully!', 'success');
        }
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('medicineModal'));
        modal.hide();
        
        // Reload medicines
        await loadMedicines();
        
        // Update dashboard if we're on dashboard
        if (currentSection === 'dashboard') {
            loadDashboardData();
        }
        
    } catch (error) {
        console.error('Error saving medicine:', error);
        showAlert('Error saving medicine', 'danger');
    }
}

// Delete medicine
async function deleteMedicine(medicineId) {
    try {
        const medicine = await ipcRenderer.invoke('db-query', 
            'SELECT name, batch_number FROM medicines WHERE id = ?', [medicineId]
        );
        
        if (medicine.length === 0) {
            showAlert('Medicine not found', 'danger');
            return;
        }
        
        const confirmed = confirm(`Are you sure you want to delete "${medicine[0].name}" (Batch: ${medicine[0].batch_number})?`);
        if (!confirmed) return;
        
        // Check if medicine is used in any sales
        const salesCheck = await ipcRenderer.invoke('db-query',
            'SELECT COUNT(*) as count FROM sale_items WHERE medicine_id = ?', [medicineId]
        );
        
        if (salesCheck[0].count > 0) {
            showAlert('Cannot delete medicine that has been sold. Consider marking it as discontinued.', 'warning');
            return;
        }
        
        await ipcRenderer.invoke('db-run', 'DELETE FROM medicines WHERE id = ?', [medicineId]);
        
        // Log activity
        await ipcRenderer.invoke('db-run',
            'INSERT INTO activity_logs (action, details) VALUES (?, ?)',
            ['Medicine Deleted', `Deleted medicine: ${medicine[0].name} (Batch: ${medicine[0].batch_number})`]
        );
        
        showAlert('Medicine deleted successfully!', 'success');
        
        // Reload medicines
        await loadMedicines();
        
        // Update dashboard if we're on dashboard
        if (currentSection === 'dashboard') {
            loadDashboardData();
        }
        
    } catch (error) {
        console.error('Error deleting medicine:', error);
        showAlert('Error deleting medicine', 'danger');
    }
}

// Update stock quantity
async function updateStock(medicineId, newQuantity) {
    try {
        await ipcRenderer.invoke('db-run', 
            'UPDATE medicines SET stock_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [newQuantity, medicineId]
        );
        
        // Reload medicines
        await loadMedicines();
        
        // Update dashboard if we're on dashboard
        if (currentSection === 'dashboard') {
            loadDashboardData();
        }
        
    } catch (error) {
        console.error('Error updating stock:', error);
        throw error;
    }
}

// Search medicines
function searchMedicines() {
    const searchTerm = document.getElementById('medicineSearch').value.toLowerCase();
    const filteredMedicines = medicines.filter(medicine => 
        medicine.name.toLowerCase().includes(searchTerm) ||
        medicine.batch_number.toLowerCase().includes(searchTerm) ||
        (medicine.manufacturer && medicine.manufacturer.toLowerCase().includes(searchTerm))
    );
    
    // Temporarily update medicines array for rendering
    const originalMedicines = medicines;
    medicines = filteredMedicines;
    renderMedicinesTable();
    medicines = originalMedicines;
}
