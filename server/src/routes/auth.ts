import { Router } from 'express';
import crypto from 'crypto';
import { AuthRequest, extractAuthToken, verifySessionToken } from '../middleware/auth';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { generateOtpCode, hashOtpCode, sendOtpEmail } from '../lib/emailOtp';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

// Signup
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });

    // Create token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    // Set cookie
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax', // 'none' required for cross-origin (Vercel → Render)
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    // Set cookie
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax', // 'none' required for cross-origin (Vercel → Render)
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      message: 'Logged in successfully',
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

type OtpPurpose = 'login' | 'signup' | 'reset';

function parseOtpPurpose(raw: unknown): OtpPurpose {
  if (raw === 'signup' || raw === 'reset') return raw;
  return 'login';
}

// Send Email OTP via Resend
router.post('/otp/send', async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const purpose = parseOtpPurpose(req.body?.purpose);

    if (!EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (purpose === 'signup') {
      const existing = await prisma.user.findUnique({ where: { email: rawEmail } });
      if (existing) {
        return res.status(409).json({ error: 'Email already in use' });
      }
    }

    // Cooldown: prevent spamming OTP requests within 45 seconds
    const recent = await prisma.otpCode.findFirst({
      where: {
        email: rawEmail,
        purpose,
        createdAt: { gt: new Date(Date.now() - 45 * 1000) },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (recent) {
      return res.status(429).json({ error: 'Please wait a moment before requesting another code.' });
    }

    if (purpose === 'reset') {
      const existing = await prisma.user.findUnique({ where: { email: rawEmail } });
      if (!existing) {
        // Avoid exposing whether an email is registered on password reset requests.
        return res.json({ message: 'If an account exists, a verification code has been sent.', expiresInSeconds: 600 });
      }
    }

    const code = generateOtpCode();
    const codeHash = hashOtpCode(rawEmail, code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpCode.deleteMany({ where: { email: rawEmail, purpose } });
    await prisma.otpCode.create({
      data: { email: rawEmail, codeHash, purpose, expiresAt },
    });

    await sendOtpEmail(rawEmail, code);

    res.json({ message: 'Verification code sent.', expiresInSeconds: 600 });
  } catch (error) {
    console.error('OTP send error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to send verification code',
    });
  }
});

// Verify Email OTP and issue session token
router.post('/otp/verify', async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const purpose = parseOtpPurpose(req.body?.purpose);

    if (!EMAIL_REGEX.test(rawEmail) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Enter a valid email and 6-digit code.' });
    }

    if ((purpose === 'signup' || purpose === 'reset') && password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const record = await prisma.otpCode.findFirst({
      where: { email: rawEmail, purpose },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Code expired or invalid. Please request a new one.' });
    }

    if (record.attempts >= 5) {
      await prisma.otpCode.delete({ where: { id: record.id } });
      return res.status(429).json({ error: 'Too many incorrect attempts. Please request a new code.' });
    }

    const expectedHash = hashOtpCode(rawEmail, code);
    const valid = crypto.timingSafeEqual(
      Buffer.from(record.codeHash, 'hex'),
      Buffer.from(expectedHash, 'hex')
    );

    if (!valid) {
      await prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return res.status(401).json({ error: 'Incorrect verification code.' });
    }

    await prisma.otpCode.deleteMany({ where: { email: rawEmail, purpose } });

    let user = await prisma.user.findUnique({ where: { email: rawEmail } });

    if (purpose === 'signup') {
      if (user) {
        return res.status(409).json({ error: 'Email already in use' });
      }
      const displayName = name || rawEmail.split('@')[0];
      const passwordHash = await bcrypt.hash(password, 10);
      user = await prisma.user.create({
        data: {
          name: displayName,
          email: rawEmail,
          passwordHash,
          emailVerifiedAt: new Date(),
        },
      });
    } else if (purpose === 'reset') {
      if (!user) {
        return res.status(404).json({ error: 'Account not found' });
      }
      const passwordHash = await bcrypt.hash(password, 10);
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
      });
    } else if (!user) {
      const displayName = name || rawEmail.split('@')[0];
      const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      user = await prisma.user.create({
        data: {
          name: displayName,
          email: rawEmail,
          passwordHash: randomPasswordHash,
          emailVerifiedAt: new Date(),
        },
      });
    } else if (!user.emailVerifiedAt) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: 'Verified successfully',
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error('OTP verify error:', error);
    res.status(500).json({ error: 'Failed to verify code' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  });
  res.json({ message: 'Logged out successfully' });
});

// Delete account — permanently removes the user and all associated data via cascade
router.delete('/account', async (req: AuthRequest, res) => {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const decoded = verifySessionToken(token);

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Deleting the user cascades to: Subscription, PlaidItem, ChatSession → ChatMessage
    await prisma.user.delete({ where: { id: decoded.userId } });

    // Clear the session cookie
    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie('token', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
    });

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// Update current user profile (name, email, password)
router.patch('/me', async (req: AuthRequest, res) => {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const decoded = verifySessionToken(token);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { name, email, currentPassword, newPassword } = req.body;
    const updateData: { name?: string; email?: string; passwordHash?: string } = {};

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ error: 'Name cannot be empty' });
      updateData.name = name.trim();
    }

    if (email !== undefined) {
      if (!email.trim()) return res.status(400).json({ error: 'Email cannot be empty' });
      // Check uniqueness if email changed
      if (email.toLowerCase() !== user.email.toLowerCase()) {
        const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
        if (existing) return res.status(409).json({ error: 'Email already in use' });
      }
      updateData.email = email.toLowerCase();
    }

    if (newPassword !== undefined) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to set a new password' });
      }
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters' });
      }
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const updated = await prisma.user.update({
      where: { id: decoded.userId },
      data: updateData,
    });

    res.json({ user: { id: updated.id, name: updated.name, email: updated.email } });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Get current user (me)
router.get('/me', async (req: AuthRequest, res) => {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const decoded = verifySessionToken(token);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
