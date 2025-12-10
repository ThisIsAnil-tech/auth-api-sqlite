const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

// Helper function for error responses
const errorResponse = (res, statusCode, message) => {
    return res.status(statusCode).json({
        success: false,
        message
    });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return errorResponse(res, 400, 'User already exists with this email');
        }

        // Create user
        const user = await User.create({
            name,
            email,
            password,
            role: role || 'user'
        });

        // Generate token
        const token = generateToken(user.id, user.role);

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Registration error:', error);
        
        // Handle validation errors
        if (error.name === 'SequelizeValidationError') {
            const messages = error.errors.map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: messages
            });
        }

        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return errorResponse(res, 400, 'Please provide email and password');
        }

        // Check for user with password
        const user = await User.findOne({ 
            where: { email },
            attributes: { include: ['password'] }
        });

        if (!user) {
            return errorResponse(res, 401, 'Invalid credentials');
        }

        // Check if user is active
        if (!user.is_active) {
            return errorResponse(res, 401, 'Account is deactivated');
        }

        // Check if password matches
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return errorResponse(res, 401, 'Invalid credentials');
        }

        // Generate token
        const token = generateToken(user.id, user.role);

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Login error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id);
        
        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        res.json({
            success: true,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Get profile error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Update user details
// @route   PUT /api/auth/updatedetails
// @access  Private
exports.updateDetails = async (req, res) => {
    try {
        const { name, email } = req.body;
        
        // Check if email is being changed and if it already exists
        if (email && email !== req.user.email) {
            const existingUser = await User.findOne({ where: { email } });
            if (existingUser) {
                return errorResponse(res, 400, 'Email already in use');
            }
        }

        // Update user
        await req.user.update({
            name: name || req.user.name,
            email: email || req.user.email
        });

        res.json({
            success: true,
            message: 'Details updated successfully',
            user: req.user.toJSON()
        });
    } catch (error) {
        console.error('Update details error:', error);
        
        if (error.name === 'SequelizeValidationError') {
            const messages = error.errors.map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: messages
            });
        }
        
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Update password
// @route   PUT /api/auth/updatepassword
// @access  Private
exports.updatePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return errorResponse(res, 400, 'Please provide current and new password');
        }

        // Get user with password
        const user = await User.findByPk(req.user.id, {
            attributes: { include: ['password'] }
        });

        // Check current password
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
            return errorResponse(res, 401, 'Current password is incorrect');
        }

        // Update password
        user.password = newPassword;
        await user.save();

        // Generate new token
        const token = generateToken(user.id, user.role);

        res.json({
            success: true,
            message: 'Password updated successfully',
            token
        });
    } catch (error) {
        console.error('Update password error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Admin: Get all users
// @route   GET /api/auth/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            order: [['created_at', 'DESC']]
        });
        
        res.json({
            success: true,
            count: users.length,
            users: users.map(user => user.toJSON())
        });
    } catch (error) {
        console.error('Get all users error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Admin: Get single user
// @route   GET /api/auth/users/:id
// @access  Private/Admin
exports.getUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);

        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        res.json({
            success: true,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Get user error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Admin: Update user role
// @route   PUT /api/auth/users/:id/role
// @access  Private/Admin
exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        
        if (!['user', 'admin', 'moderator'].includes(role)) {
            return errorResponse(res, 400, 'Invalid role');
        }

        const user = await User.findByPk(req.params.id);
        
        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        // Prevent self-role change to non-admin
        if (user.id === req.user.id && role !== 'admin') {
            return errorResponse(res, 400, 'You cannot remove admin role from yourself');
        }

        await user.update({ role });

        res.json({
            success: true,
            message: 'User role updated successfully',
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Update role error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Admin: Delete user
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);

        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        // Prevent self-deletion
        if (user.id === req.user.id) {
            return errorResponse(res, 400, 'You cannot delete your own account');
        }

        await user.destroy();

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        errorResponse(res, 500, 'Server error');
    }
};

// @desc    Admin: Deactivate/Activate user
// @route   PUT /api/auth/users/:id/status
// @access  Private/Admin
exports.toggleUserStatus = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        
        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        // Prevent self-deactivation
        if (user.id === req.user.id) {
            return errorResponse(res, 400, 'You cannot deactivate your own account');
        }

        await user.update({ is_active: !user.is_active });

        res.json({
            success: true,
            message: `User ${user.is_active ? 'activated' : 'deactivated'} successfully`,
            user: user.toJSON()
        });
    } catch (error) {
        console.error('Toggle status error:', error);
        errorResponse(res, 500, 'Server error');
    }
};