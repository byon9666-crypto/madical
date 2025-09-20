// Developer panel functions

// Load activity logs
async function loadActivityLogs() {
    try {
        const logs = await ipcRenderer.invoke('db-query',
            'SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 100'
        );
        
        const tbody = document.getElementById('activity-logs-tbody');
        if (logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No activity logs found</td></tr>';
            return;
        }
        
        tbody.innerHTML = logs.map(log => `
            <tr>
                <td>${formatDateTime(log.timestamp)}</td>
                <td>${log.action}</td>
                <td>${log.details || ''}</td>
                <td>
                    <span class="badge ${log.user_type === 'developer' ? 'bg-warning' : 'bg-primary'}">
                        ${log.user_type}
                    </span>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading activity logs:', error);
        showAlert('Error loading activity logs', 'danger');
    }
}

// Clear activity logs
async function clearActivityLogs() {
    try {
        const confirmed = confirm('Are you sure you want to clear all activity logs? This action cannot be undone.');
        if (!confirmed) return;
        
        await ipcRenderer.invoke('db-run', 'DELETE FROM activity_logs');
        
        // Log the clear action
        await ipcRenderer.invoke('db-run',
            'INSERT INTO activity_logs (action, details, user_type) VALUES (?, ?, ?)',
            ['Activity Logs Cleared', 'All activity logs were cleared by developer', 'developer']
        );
        
        showAlert('Activity logs cleared successfully', 'success');
        await loadActivityLogs();
        
    } catch (error) {
        console.error('Error clearing activity logs:', error);
        showAlert('Error clearing activity logs', 'danger');
    }
}

// Export activity logs
async function exportActivityLogs() {
    try {
        const logs = await ipcRenderer.invoke('db-query',
            'SELECT * FROM activity_logs ORDER BY timestamp DESC'
        );
        
        if (logs.length === 0) {
            showAlert('No activity logs to export', 'warning');
            return;
        }
        
        // Convert to CSV format
        const headers = ['Timestamp', 'Action', 'Details', 'User Type'];
        const csvContent = [
            headers.join(','),
            ...logs.map(log => [
                `"${log.timestamp}"`,
                `"${log.action}"`,
                `"${log.details || ''}"`,
                `"${log.user_type}"`
            ].join(','))
        ].join('\n');
        
        // Create and download file
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `activity-logs-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        // Log the export action
        await ipcRenderer.invoke('db-run',
            'INSERT INTO activity_logs (action, details, user_type) VALUES (?, ?, ?)',
            ['Activity Logs Exported', `Exported ${logs.length} activity logs to CSV`, 'developer']
        );
        
        showAlert('Activity logs exported successfully', 'success');
        
    } catch (error) {
        console.error('Error exporting activity logs:', error);
        showAlert('Error exporting activity logs', 'danger');
    }
}

// Database maintenance functions
async function optimizeDatabase() {
    try {
        showAlert('Optimizing database...', 'info');
        
        // Run VACUUM to optimize database
        await ipcRenderer.invoke('db-run', 'VACUUM');
        
        // Run ANALYZE to update statistics
        await ipcRenderer.invoke('db-run', 'ANALYZE');
        
        // Log the optimization
        await ipcRenderer.invoke('db-run',
            'INSERT INTO activity_logs (action, details, user_type) VALUES (?, ?, ?)',
            ['Database Optimized', 'Database vacuum and analyze completed', 'developer']
        );
        
        showAlert('Database optimized successfully', 'success');
        
    } catch (error) {
        console.error('Error optimizing database:', error);
        showAlert('Error optimizing database', 'danger');
    }
}

// Get database statistics
async function getDatabaseStats() {
    try {
        const stats = await Promise.all([
            ipcRenderer.invoke('db-query', 'SELECT COUNT(*) as count FROM medicines'),
            ipcRenderer.invoke('db-query', 'SELECT COUNT(*) as count FROM sales'),
            ipcRenderer.invoke('db-query', 'SELECT COUNT(*) as count FROM sale_items'),
            ipcRenderer.invoke('db-query', 'SELECT COUNT(*) as count FROM activity_logs'),
            ipcRenderer.invoke('db-query', 'SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()'),
        ]);
        
        const [medicines, sales, saleItems, logs, dbSize] = stats;
        
        const statsModalHtml = `
            <div class="modal fade" id="dbStatsModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Database Statistics</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="card mb-3">
                                        <div class="card-body text-center">
                                            <h4 class="text-primary">${medicines[0].count}</h4>
                                            <p class="mb-0">Medicines</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="card mb-3">
                                        <div class="card-body text-center">
                                            <h4 class="text-success">${sales[0].count}</h4>
                                            <p class="mb-0">Sales</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="card mb-3">
                                        <div class="card-body text-center">
                                            <h4 class="text-info">${saleItems[0].count}</h4>
                                            <p class="mb-0">Sale Items</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="card mb-3">
                                        <div class="card-body text-center">
                                            <h4 class="text-warning">${logs[0].count}</h4>
                                            <p class="mb-0">Activity Logs</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="card">
                                <div class="card-body">
                                    <h6>Database Information</h6>
                                    <p><strong>Database Size:</strong> ${formatBytes(dbSize[0].size)}</p>
                                    <p><strong>Last Backup:</strong> <span id="last-backup">Not available</span></p>
                                    <p><strong>Application Version:</strong> 1.0.0</p>
                                </div>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-primary" onclick="optimizeDatabase()">Optimize Database</button>
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if any
        const existingModal = document.getElementById('dbStatsModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to page
        document.getElementById('modals-container').insertAdjacentHTML('beforeend', statsModalHtml);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('dbStatsModal'));
        modal.show();
        
    } catch (error) {
        console.error('Error getting database stats:', error);
        showAlert('Error loading database statistics', 'danger');
    }
}

// Format bytes to human readable format
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// System information
function getSystemInfo() {
    const systemInfoModalHtml = `
        <div class="modal fade" id="systemInfoModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">System Information</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="card">
                            <div class="card-body">
                                <h6>Application Information</h6>
                                <p><strong>Name:</strong> Pharmacy Management System</p>
                                <p><strong>Version:</strong> 1.0.0</p>
                                <p><strong>Platform:</strong> ${navigator.platform}</p>
                                <p><strong>User Agent:</strong> ${navigator.userAgent}</p>
                                <p><strong>Screen Resolution:</strong> ${screen.width} x ${screen.height}</p>
                                <p><strong>Available Memory:</strong> ${navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'Not available'}</p>
                                <p><strong>Language:</strong> ${navigator.language}</p>
                                <p><strong>Online Status:</strong> ${navigator.onLine ? 'Online' : 'Offline'}</p>
                            </div>
                        </div>
                        
                        <div class="card mt-3">
                            <div class="card-body">
                                <h6>Database Information</h6>
                                <p><strong>Type:</strong> SQLite</p>
                                <p><strong>Location:</strong> User Data Directory</p>
                                <p><strong>Auto Backup:</strong> Manual</p>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('systemInfoModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to page
    document.getElementById('modals-container').insertAdjacentHTML('beforeend', systemInfoModalHtml);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('systemInfoModal'));
    modal.show();
}

// Error log management
async function viewErrorLogs() {
    try {
        const errorLogs = await ipcRenderer.invoke('db-query',
            'SELECT * FROM activity_logs WHERE action LIKE "%Error%" OR details LIKE "%error%" ORDER BY timestamp DESC LIMIT 50'
        );
        
        const errorModalHtml = `
            <div class="modal fade" id="errorLogsModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Error Logs</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="table-responsive">
                                <table class="table table-striped table-sm">
                                    <thead>
                                        <tr>
                                            <th>Timestamp</th>
                                            <th>Action</th>
                                            <th>Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${errorLogs.length === 0 ? 
                                            '<tr><td colspan="3" class="text-center text-muted">No error logs found</td></tr>' :
                                            errorLogs.map(log => `
                                                <tr>
                                                    <td>${formatDateTime(log.timestamp)}</td>
                                                    <td>${log.action}</td>
                                                    <td><small>${log.details || ''}</small></td>
                                                </tr>
                                            `).join('')
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if any
        const existingModal = document.getElementById('errorLogsModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to page
        document.getElementById('modals-container').insertAdjacentHTML('beforeend', errorModalHtml);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('errorLogsModal'));
        modal.show();
        
    } catch (error) {
        console.error('Error loading error logs:', error);
        showAlert('Error loading error logs', 'danger');
    }
}

// Add developer panel buttons to the developer section
document.addEventListener('DOMContentLoaded', function() {
    // Add additional buttons to developer section if it exists
    const developerSection = document.getElementById('developer-section');
    if (developerSection) {
        const additionalButtonsHtml = `
            <div class="row mt-3">
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-header">
                            <h5>System Tools</h5>
                        </div>
                        <div class="card-body">
                            <button class="btn btn-info btn-sm me-2 mb-2" onclick="getDatabaseStats()">
                                <i class="bi bi-bar-chart me-1"></i>Database Stats
                            </button>
                            <button class="btn btn-secondary btn-sm me-2 mb-2" onclick="getSystemInfo()">
                                <i class="bi bi-info-circle me-1"></i>System Info
                            </button>
                            <button class="btn btn-warning btn-sm me-2 mb-2" onclick="viewErrorLogs()">
                                <i class="bi bi-exclamation-triangle me-1"></i>Error Logs
                            </button>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-header">
                            <h5>Log Management</h5>
                        </div>
                        <div class="card-body">
                            <button class="btn btn-primary btn-sm me-2 mb-2" onclick="exportActivityLogs()">
                                <i class="bi bi-download me-1"></i>Export Logs
                            </button>
                            <button class="btn btn-danger btn-sm me-2 mb-2" onclick="clearActivityLogs()">
                                <i class="bi bi-trash me-1"></i>Clear Logs
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Insert the additional buttons after existing content
        developerSection.insertAdjacentHTML('beforeend', additionalButtonsHtml);
    }
});
