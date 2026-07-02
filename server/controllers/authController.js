const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { auth: firebaseAuth } = require('../config/firebase');
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

exports.googleLogin = async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: 'ID token is required' });
    }

    let decoded;
    try {
      decoded = await firebaseAuth.verifyIdToken(idToken);
    } catch (fbErr) {
      return res.status(401).json({ message: 'Invalid token', error: fbErr.message });
    }

    const { email, name, picture, sub } = decoded;
    const existingUser = await db.findOne('users', { email });

    if (!existingUser) {
      return res.status(200).json({
        exists: false,
        firebaseUser: {
          email,
          name: name || email.split('@')[0],
          googleId: sub,
          avatar: picture || null,
        },
      });
    }

    let user = existingUser;
    if (!user.googleId) {
      user = await db.update('users', user.id, { googleId: sub, avatar: picture || user.avatar });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ message: 'Your account is pending approval from admin.' });
    }
    if (user.status === 'rejected') {
      return res.status(403).json({ message: 'Your account has been rejected.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    const { password, ...userWithoutPassword } = user;
    res.status(200).json({
      exists: true,
      message: 'Google sign-in successful',
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ message: 'Google sign-in failed', error: error.message });
  }
};

exports.googleRegister = async (req, res) => {
  try {
    const { idToken, role } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: 'ID token is required' });
    }
    if (!role || !['donor', 'ngo'].includes(role)) {
      return res.status(400).json({ message: 'Role must be donor or ngo' });
    }

    let decoded;
    try {
      decoded = await firebaseAuth.verifyIdToken(idToken);
    } catch (fbErr) {
      return res.status(401).json({ message: 'Invalid token', error: fbErr.message });
    }

    const { email, name, picture, sub } = decoded;
    const existingUser = await db.findOne('users', { email });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const displayName = name || email.split('@')[0];
    const user = await db.create('users', {
      name: displayName,
      email,
      password: '',
      role,
      status: role === 'ngo' ? 'pending' : 'approved',
      avatar: picture || null,
      googleId: sub,
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Google register error:', error);
    res.status(500).json({ message: 'Account creation failed', error: error.message });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await db.findOne('users', { email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await db.create('users', {
      name,
      email,
      password: hashedPassword,
      role,
      status: role === 'ngo' ? 'pending' : 'approved',
    });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await db.findOne('users', { email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ message: 'Your account has been rejected.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    const { password: _, ...userWithoutPassword } = user;

    res.status(200).json({
      message: 'Login successful',
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const { password, ...userWithoutPassword } = req.user;
    res.status(200).json({ user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get user', error: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name && !email) {
      return res.status(400).json({ message: 'Nothing to update' });
    }
    if (email && email !== req.user.email) {
      const existing = await db.findOne('users', { email });
      if (existing) return res.status(400).json({ message: 'Email already in use' });
    }
    const updates = {};
    if (name) updates.name = name;
    if (email) updates.email = email;
    const updated = await db.update('users', req.userId, updates);
    const { password, ...userWithoutPassword } = updated;
    res.status(200).json({ message: 'Profile updated', user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update profile', error: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const user = await db.findById('users', req.userId);
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);
    await db.update('users', req.userId, { password: hashed });
    res.status(200).json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to change password', error: error.message });
  }
};
