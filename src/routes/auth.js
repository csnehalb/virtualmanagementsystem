const express = require('express');
const { dataStore } = require('../models/dataStore');
const { 
  hashPassword, 
  comparePassword, 
  generateToken, 
  isValidEmail, 
  validatePassword, 
  sanitizeUser 
} = require('../utils/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }
    
    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }
    
    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet requirements.',
        errors: passwordValidation.errors
      });
    }
    
    // Check if user already exists
    const existingUser = dataStore.users.getByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists.'
      });
    }
    
    // Validate role
    const validRoles = ['attendee', 'organizer'];
    const userRole = role && validRoles.includes(role) ? role : 'attendee';
    
    // Hash password
    const hashedPassword = await hashPassword(password);
    
    // Create user
    const userData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: userRole
    };
    
    const user = dataStore.users.create(userData);
    
    // Generate JWT token
    const token = generateToken({ 
      userId: user.id, 
      email: user.email, 
      role: user.role 
    });
    
    // Return success response
    res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: {
        user: sanitizeUser(user),
        token
      }
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during registration.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticate a user
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }
    
    // Find user by email
    const user = dataStore.users.getByEmail(email.toLowerCase().trim());
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }
    
    // Compare passwords
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }
    
    // Generate JWT token
    const token = generateToken({ 
      userId: user.id, 
      email: user.email, 
      role: user.role 
    });
    
    // Return success response
    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        user: sanitizeUser(user),
        token
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during login.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/auth/profile
 * Get current user profile
 */
router.get('/profile', require('../middleware/auth').authenticate, (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully.',
      data: {
        user: sanitizeUser(req.user)
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * PUT /api/auth/profile
 * Update current user profile
 */
router.put('/profile', require('../middleware/auth').authenticate, async (req, res) => {
  try {
    const { name, email } = req.body;
    const updates = {};
    
    // Validate and add name if provided
    if (name) {
      updates.name = name.trim();
    }
    
    // Validate and add email if provided
    if (email) {
      if (!isValidEmail(email)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.'
        });
      }
      
      // Check if email is already taken by another user
      const existingUser = dataStore.users.getByEmail(email.toLowerCase().trim());
      if (existingUser && existingUser.id !== req.user.id) {
        return res.status(409).json({
          success: false,
          message: 'Email is already taken by another user.'
        });
      }
      
      updates.email = email.toLowerCase().trim();
    }
    
    // Update user
    const updatedUser = dataStore.users.update(req.user.id, updates);
    
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }
    
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: sanitizeUser(updatedUser)
      }
    });
    
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;