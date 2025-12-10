const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Setting up SQLite Authentication API...');

// Create necessary directories
const dirs = ['database', 'src', 'src/config', 'src/middleware', 'src/models', 'src/controllers', 'src/routes'];
dirs.forEach(dir => {
    const dirPath = path.join(__dirname, dir);
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        console.log(`✅ Created directory: ${dir}`);
    }
});

// Create .env file if it doesn't exist
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
    const crypto = require('crypto');
    const envContent = `PORT=5000
JWT_SECRET=${crypto.randomBytes(64).toString('hex')}
JWT_EXPIRE=24h
NODE_ENV=development
FORCE_SYNC=false`;

    fs.writeFileSync(envPath, envContent);
    console.log('✅ Created .env file with random JWT_SECRET');
}

console.log('\n📦 Installing dependencies...');
try {
    execSync('npm install', { stdio: 'inherit' });
} catch (error) {
    console.log('⚠️  Failed to install dependencies automatically');
    console.log('👉 Please run: npm install');
}

console.log('\n🚀 Setup complete!');
console.log('👉 Run: npm run dev');
console.log('👉 Test: http://localhost:5000/api/health');
console.log('👉 API Docs: http://localhost:5000/api');
console.log('\n👥 Default login credentials:');
console.log('   Admin: admin@example.com / admin123');
console.log('   User:  user@example.com  / user123');