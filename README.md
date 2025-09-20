# Pharmacy Management System

A comprehensive desktop application for managing pharmacy operations, built with Electron.js and SQLite.

## Features

### User Section (Pharmacy Owner)
- **Medicine Management**: Add, update, and delete medicines with batch tracking
- **Inventory Control**: Real-time stock monitoring with low stock alerts
- **Sales Management**: Generate bills and invoices with customer details
- **Expiry Alerts**: Automatic notifications for medicines nearing expiry
- **Reports**: Daily/Monthly sales reports and stock analysis
- **Modern UI**: Clean, responsive interface using Bootstrap 5

### Developer Section
- **Database Management**: Backup and restore functionality
- **Activity Logs**: Comprehensive logging of all system activities
- **System Information**: Database statistics and system details
- **Error Tracking**: Dedicated error log management

## Technology Stack

- **Frontend**: HTML5, CSS3, Bootstrap 5, JavaScript
- **Backend**: Node.js, Electron.js
- **Database**: SQLite (lightweight and portable)
- **Icons**: Bootstrap Icons (included locally)

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm (Node Package Manager)

### Setup Instructions

1. **Clone or extract the project**
   ```bash
   cd pharmacy-management
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Download Bootstrap assets (first time only)**
   ```bash
   node download-assets.js
   ```

4. **Run the application in development mode**
   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

6. **Create Windows installer**
   ```bash
   npm run build-win
   ```

## Building the Installer

To create a Windows installer (.exe):

1. **Install dependencies** (if not already done)
   ```bash
   npm install
   ```

2. **Download assets** (if not already done)
   ```bash
   node download-assets.js
   ```

3. **Build the installer**
   ```bash
   npm run build-win
   ```

The installer will be created in the `dist` folder as `Pharmacy Management System Setup.exe`.

## Application Structure

```
pharmacy-management/
├── src/
│   ├── main.js                 # Main Electron process
│   ├── database/
│   │   └── database.js         # SQLite database management
│   ├── renderer/
│   │   ├── index.html          # Main application window
│   │   └── js/
│   │       ├── app.js          # Main application logic
│   │       ├── medicines.js    # Medicine management
│   │       ├── sales.js        # Sales management
│   │       ├── reports.js      # Reports generation
│   │       └── developer.js    # Developer panel
│   └── assets/
│       ├── css/                # Stylesheets (Bootstrap + custom)
│       ├── js/                 # JavaScript libraries
│       └── icons/              # Application icons
├── package.json                # Project configuration
├── download-assets.js          # Asset download script
└── README.md                   # This file
```

## Database Schema

The application uses SQLite with the following main tables:

- **medicines**: Medicine inventory with batch tracking
- **sales**: Sales transactions
- **sale_items**: Individual items in each sale
- **activity_logs**: System activity logging
- **settings**: Application configuration

## Features Overview

### Dashboard
- Real-time statistics (total medicines, daily sales, low stock alerts)
- Quick access to expiring medicines
- Visual indicators for stock levels

### Medicine Management
- Add new medicines with complete details
- Batch number tracking
- Expiry date monitoring
- Stock quantity management
- Purchase and sale price tracking

### Sales System
- Create new sales with multiple items
- Customer information tracking
- Multiple payment methods
- Automatic stock deduction
- Invoice generation and printing

### Reporting
- Sales reports with date range filtering
- Stock level reports
- Expiry reports with action recommendations
- Export capabilities

### Developer Tools
- Database backup and restore
- Activity log management
- System statistics
- Error log tracking
- Database optimization tools

## Security Features

- Local database storage (no internet required)
- Automatic activity logging
- Data backup and restore capabilities
- Error tracking and monitoring

## Offline Operation

The application is designed to work completely offline:
- All assets (Bootstrap, icons) are included locally
- SQLite database is stored locally
- No internet connection required after installation

## Support

For technical support or feature requests, please contact the developer.

## License

This software is licensed for use by the pharmacy owner. All rights reserved.

## Version History

- **v1.0.0**: Initial release with core functionality
  - Medicine management
  - Sales processing
  - Basic reporting
  - Developer tools
  - Offline operation
