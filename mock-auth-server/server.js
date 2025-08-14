const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Database = require('./database');

const app = express();
const PORT = process.env.PORT || 8001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-for-development';

// Initialize database
const db = new Database();

// Middleware
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'], // Next.js default ports
  credentials: true
}));
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// JWT middleware for protected routes
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Helper function to generate JWT
const generateToken = (user) => {
  return jwt.sign(
    {
      djangoUserId: user.id.toString(), // Convert to string to match Django format
      email: user.email,
      subscription_tier: user.subscription_tier,
      subscription_status: user.subscription_status
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Mock Django Auth Server running' });
});

// User registration
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password, first_name, last_name } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Check if user exists
    const existingUser = await db.findUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Create user
    const userData = {
      email,
      password,
      first_name: first_name || '',
      last_name: last_name || '',
      subscription_tier: 'free'
    };

    const user = await db.createUser(userData);
    const token = generateToken(user);

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        djangoUserId: user.id.toString(),
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        subscription_tier: user.subscription_tier,
        subscription_status: 'active'
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User login
app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isValidPassword = bcrypt.compareSync(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    await db.updateUserLogin(user.id);

    // Generate token
    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        djangoUserId: user.id.toString(),
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        subscription_tier: user.subscription_tier,
        subscription_status: user.subscription_status,
        current_cycle_credits_available: user.current_cycle_credits_available,
        current_cycle_credits_consumed: user.current_cycle_credits_consumed,
        lifetime_credits_used: user.lifetime_credits_used
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user profile (protected)
app.get('/auth/profile', authenticateToken, async (req, res) => {
  try {
    const user = await db.findUserById(parseInt(req.user.djangoUserId));
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      djangoUserId: user.id.toString(),
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      subscription_tier: user.subscription_tier,
      subscription_status: user.subscription_status,
      current_cycle_credits_available: user.current_cycle_credits_available,
      current_cycle_credits_consumed: user.current_cycle_credits_consumed,
      lifetime_credits_used: user.lifetime_credits_used,
      date_joined: user.date_joined,
      last_login: user.last_login
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Token validation endpoint (for Convex)
app.post('/auth/validate-token', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ error: 'Token required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get fresh user data from database
    const user = await db.findUserById(parseInt(decoded.djangoUserId));
    
    if (!user) {
      return res.status(404).json({
        valid: false,
        error: 'User not found'
      });
    }
    
    res.json({
      valid: true,
      user: {
        djangoUserId: user.id.toString(),
        email: user.email,
        subscription_tier: user.subscription_tier,
        subscription_status: user.subscription_status,
        credits_available: user.current_cycle_credits_available,
        credits_consumed: user.current_cycle_credits_consumed
      }
    });
  } catch (error) {
    res.status(401).json({
      valid: false,
      error: 'Invalid token'
    });
  }
});

// Update user credits (for billing simulation)
app.post('/auth/update-credits', authenticateToken, async (req, res) => {
  try {
    const { creditsConsumed } = req.body;
    
    if (typeof creditsConsumed !== 'number' || creditsConsumed <= 0) {
      return res.status(400).json({ error: 'Valid creditsConsumed amount required' });
    }

    await db.updateUserCredits(parseInt(req.user.djangoUserId), creditsConsumed);
    
    // Get updated user data
    const user = await db.findUserById(parseInt(req.user.djangoUserId));
    
    res.json({
      message: 'Credits updated successfully',
      current_cycle_credits_available: user.current_cycle_credits_available,
      current_cycle_credits_consumed: user.current_cycle_credits_consumed,
      lifetime_credits_used: user.lifetime_credits_used
    });
  } catch (error) {
    console.error('Update credits error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all users (for development/testing)
app.get('/auth/users', (req, res) => {
  res.json({
    message: 'Available test users',
    users: [
      { email: 'test@example.com', password: 'password123', tier: 'free' },
      { email: 'pro@example.com', password: 'password123', tier: 'pro' },
      { email: 'enterprise@example.com', password: 'password123', tier: 'enterprise' }
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Mock Django Auth Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Test users available at: http://localhost:${PORT}/auth/users`);
});