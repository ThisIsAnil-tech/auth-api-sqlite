const { Sequelize } = require('sequelize');
const path = require('path');

// Create SQLite database connection
const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '..', '..', 'database', 'auth.db'),
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    define: {
        timestamps: true,
        underscored: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
});

const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ SQLite Database Connected Successfully');
        return true;
    } catch (error) {
        console.error('❌ Database Connection Error:', error.message);
        return false;
    }
};

const syncDatabase = async (force = false) => {
    try {
        await sequelize.sync({ force });
        console.log(`✅ Database synchronized ${force ? '(forced)' : ''}`);
        return true;
    } catch (error) {
        console.error('❌ Database Sync Error:', error.message);
        return false;
    }
};

module.exports = {
    sequelize,
    testConnection,
    syncDatabase
};