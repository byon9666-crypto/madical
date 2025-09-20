// Script to download Bootstrap 5 and Bootstrap Icons locally
const https = require('https');
const fs = require('fs');
const path = require('path');

// Create directories
const assetsDir = path.join(__dirname, 'src', 'assets');
const cssDir = path.join(assetsDir, 'css');
const jsDir = path.join(assetsDir, 'js');
const iconsDir = path.join(assetsDir, 'icons');
const fontsDir = path.join(assetsDir, 'fonts');

[assetsDir, cssDir, jsDir, iconsDir, fontsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Download function
function downloadFile(url, destination) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(destination);
        https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log(`Downloaded: ${path.basename(destination)}`);
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(destination, () => {}); // Delete the file async
            reject(err);
        });
    });
}

// URLs for Bootstrap 5.3.0 and Bootstrap Icons
const downloads = [
    {
        url: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
        dest: path.join(cssDir, 'bootstrap.min.css')
    },
    {
        url: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js',
        dest: path.join(jsDir, 'bootstrap.bundle.min.js')
    },
    {
        url: 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css',
        dest: path.join(cssDir, 'bootstrap-icons.css')
    },
    // Bootstrap Icons font files
    {
        url: 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/fonts/bootstrap-icons.woff2',
        dest: path.join(fontsDir, 'bootstrap-icons.woff2')
    },
    {
        url: 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/fonts/bootstrap-icons.woff',
        dest: path.join(fontsDir, 'bootstrap-icons.woff')
    }
];

// Download all files
async function downloadAssets() {
  console.log('Downloading Bootstrap 5 and Bootstrap Icons...');
  
  try {
    for (const download of downloads) {
      await downloadFile(download.url, download.dest);
    }
    
    // Rewrite bootstrap-icons.css font paths to point to ../fonts
    const biCssPath = path.join(cssDir, 'bootstrap-icons.css');
    if (fs.existsSync(biCssPath)) {
      let css = fs.readFileSync(biCssPath, 'utf8');
      // Common patterns in BI CSS: url(fonts/...) or url(./fonts/...)
      css = css.replace(/url\((\.\/)?fonts\//g, 'url(../fonts/');
      fs.writeFileSync(biCssPath, css, 'utf8');
      console.log('Rewrote bootstrap-icons.css font URLs to ../fonts');
    }

    console.log('All assets downloaded successfully!');
    console.log('Bootstrap 5 and Bootstrap Icons are now available locally.');
    
  } catch (error) {
    console.error('Error downloading assets:', error);
  }
}

downloadAssets();
