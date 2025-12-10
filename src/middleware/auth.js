const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header
            token = req.headers.authorization.split(' ')[1];

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from the token
            const user = await User.findByPk(decoded.id);
            
            if (!user || !user.is_active) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'User not found or account is inactive' 
                });
            }

            req.user = user;
            next();
        } catch (error) {
            console.error('Token verification error:', error.message);
            return res.status(401).json({ 
                success: false, 
                message: 'Not authorized' 
            });
        }
    }

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'Not authorized, no token provided' 
        });
    }
};

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE,
    });
};

module.exports = { protect, generateToken };