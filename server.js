require('dotenv').config();
const app = require('./src/app');
const { testConnection, syncDatabase } = require('./src/config/database');
const User = require('./src/models/User');

// Initialize database
const initializeDatabase = async () => {
    console.log('🚀 Initializing SQLite Database...');
    
    // Test connection
    const isConnected = await testConnection();
    if (!isConnected) {
        console.log('❌ Failed to connect to database');
        return;
    }
    
    // Sync database (force: true will drop tables on restart - use only in dev)
    const forceSync = process.env.NODE_ENV === 'development' && process.env.FORCE_SYNC === 'true';
    await syncDatabase(forceSync);
    
    // Create admin user if doesn't exist
    try {
        const adminExists = await User.findOne({ where: { email: 'admin@example.com' } });
        if (!adminExists) {
            const adminUser = await User.create({
                name: 'Administrator',
                email: 'admin@example.com',
                password: 'admin123',
                role: 'admin'
            });
            console.log('✅ Admin user created:', adminUser.email);
        }
        
        // Create test user
        const testUserExists = await User.findOne({ where: { email: 'user@example.com' } });
        if (!testUserExists) {
            const testUser = await User.create({
                name: 'Test User',
                email: 'user@example.com',
                password: 'user123',
                role: 'user'
            });
            console.log('✅ Test user created:', testUser.email);
        }
        
        console.log('📊 Total users:', await User.count());
    } catch (error) {
        console.error('Error creating default users:', error.message);
    }
};

// Start server
const startServer = async () => {
    await initializeDatabase();
    
    const PORT = process.env.PORT || 5000;
    
    const server = app.listen(PORT, () => {
        console.log(`✅ Server running on port ${PORT}`);
        console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? 'Set' : 'Not set'}`);
        console.log('📚 API Documentation: http://localhost:5000/api');
        console.log('❤️  Health Check: http://localhost:5000/api/health');
        console.log('\n👥 Default Users:');
        console.log('   Admin: admin@example.com / admin123');
        console.log('   User:  user@example.com  / user123');
    });
    
    // Graceful shutdown
    const shutdown = async () => {
        console.log('\n🔄 Shutting down gracefully...');
        server.close(() => {
            console.log('👋 Server stopped');
            process.exit(0);
        });
        
        setTimeout(() => {
            console.log('⏰ Forcing shutdown...');
            process.exit(1);
        }, 10000);
    };
    
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    
    process.on('unhandledRejection', (err, promise) => {
        console.log(`❌ Unhandled Rejection at: ${promise}, reason: ${err.message}`);
    });
};

startServer().catch(error => {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
});