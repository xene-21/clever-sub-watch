import { Router } from 'express';
import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const LOGIN_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];
const GMAIL_SCOPES = [
  ...LOGIN_SCOPES,
  'https://www.googleapis.com/auth/gmail.readonly',
];

const serverPort = process.env.PORT || '3000';

function googleRedirectUri() {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  if (process.env.NODE_ENV === 'production') {
    return 'https://subpilot.nibravalabs.com/api/auth/google/callback';
  }
  return `http://localhost:${serverPort}/api/auth/google/callback`;
}

const LIVE_SITE = 'https://subpilot.nibravalabs.com';
// This preview deployment was deleted. Vercel answers every path with DEPLOYMENT_NOT_FOUND.
const RETIRED_SITES = ['https://clever-sub-watch-h0rlgpw40-subpilot.vercel.app'];

function frontendUrl() {
  const configured = process.env.FRONTEND_URL?.replace(/\/$/, '');
  if (configured && !RETIRED_SITES.includes(configured)) return configured;
  if (process.env.NODE_ENV === 'production') return LIVE_SITE;
  return 'http://localhost:8080';
}

function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    googleRedirectUri()
  );
}

const ALLOWED_CUSTOM_PROTOCOLS = new Set(['subpilot:', 'subpilotf:', 'exp:', 'exps:']);

function isAllowedRedirectUri(raw: string): boolean {
  if (!raw || raw.length > 512) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.username || parsed.password) return false;
    const protocol = parsed.protocol.toLowerCase();

    if (ALLOWED_CUSTOM_PROTOCOLS.has(protocol)) {
      return true;
    }
    if (protocol === 'https:') {
      return parsed.origin === LIVE_SITE || parsed.origin === frontendUrl();
    }
    if (protocol === 'http:') {
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    }
    return false;
  } catch {
    return false;
  }
}

function appendQueryParams(baseUrl: string, params: Record<string, string>): string {
  const query = new URLSearchParams(params).toString();
  if (!query) return baseUrl;
  const hashIndex = baseUrl.indexOf('#');
  const withoutHash = hashIndex === -1 ? baseUrl : baseUrl.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : baseUrl.slice(hashIndex);
  const separator = withoutHash.includes('?') ? '&' : '?';
  return `${withoutHash}${separator}${query}${hash}`;
}

interface GmailConnectState {
  userId: string;
  redirectUri?: string;
}

function resolveGmailConnectState(passedState: string): GmailConnectState {
  try {
    const decoded = jwt.verify(passedState, JWT_SECRET) as {
      kind?: unknown;
      userId?: unknown;
      redirectUri?: unknown;
    };
    if (decoded?.kind === 'gmail_connect' && typeof decoded.userId === 'string') {
      const safeRedirect =
        typeof decoded.redirectUri === 'string' && isAllowedRedirectUri(decoded.redirectUri)
          ? decoded.redirectUri
          : undefined;
      return { userId: decoded.userId, redirectUri: safeRedirect };
    }
  } catch {
    // Web flow uses raw userId as state
  }
  return { userId: passedState };
}

interface GoogleLoginState {
  isLogin: boolean;
  redirectUri?: string;
}

function resolveGoogleLoginState(passedState: string): GoogleLoginState {
  if (passedState === 'login') {
    return { isLogin: true };
  }
  try {
    const decoded = jwt.verify(passedState, JWT_SECRET) as {
      kind?: unknown;
      redirectUri?: unknown;
    };
    if (decoded?.kind === 'google_login') {
      const safeRedirect =
        typeof decoded.redirectUri === 'string' && isAllowedRedirectUri(decoded.redirectUri)
          ? decoded.redirectUri
          : undefined;
      return { isLogin: true, redirectUri: safeRedirect };
    }
  } catch {
    // Not a signed login state
  }
  return { isLogin: false };
}

// 1. Get Auth URL (Called by frontend Connect Bank page & mobile app)
router.get('/url', requireAuth, (req: any, res) => {
  if (!googleConfigured()) {
    return res.status(500).json({ error: 'Google sign-in is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server/.env.' });
  }

  const rawRedirectUri =
    typeof req.query.redirectUri === 'string' ? req.query.redirectUri.trim() : '';

  if (rawRedirectUri && !isAllowedRedirectUri(rawRedirectUri)) {
    return res.status(400).json({ error: 'Invalid redirect URI.' });
  }

  const state = rawRedirectUri
    ? jwt.sign(
        { kind: 'gmail_connect', userId: req.userId, redirectUri: rawRedirectUri },
        JWT_SECRET,
        { expiresIn: '15m' }
      )
    : req.userId;

  const url = createOAuthClient().generateAuthUrl({
    access_type: 'offline',
    scope: GMAIL_SCOPES,
    include_granted_scopes: true,
    prompt: 'consent',
    state,
  });
  res.json({ url });
});

// 1b. Get Auth URL for Login/Signup (Called by web Login/Signup & mobile app)
router.get('/login-url', (req, res) => {
  if (!googleConfigured()) {
    return res.status(500).json({ error: 'Google sign-in is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server/.env.' });
  }

  const rawRedirectUri =
    typeof req.query.redirectUri === 'string' ? req.query.redirectUri.trim() : '';

  if (rawRedirectUri && !isAllowedRedirectUri(rawRedirectUri)) {
    return res.status(400).json({ error: 'Invalid redirect URI.' });
  }

  const state = rawRedirectUri
    ? jwt.sign(
        { kind: 'google_login', redirectUri: rawRedirectUri },
        JWT_SECRET,
        { expiresIn: '15m' }
      )
    : 'login';

  const url = createOAuthClient().generateAuthUrl({
    access_type: 'offline',
    scope: LOGIN_SCOPES,
    prompt: 'select_account',
    state,
  });
  res.json({ url });
});

// 2. OAuth Callback
router.get('/callback', async (req, res) => {
  const { code, state, error: oauthError } = req.query;
  const passedState = typeof state === 'string' ? state : '';
  const pendingLoginState = passedState
    ? resolveGoogleLoginState(passedState)
    : { isLogin: false };
  const pendingConnectState =
    passedState && !pendingLoginState.isLogin ? resolveGmailConnectState(passedState) : null;

  if (oauthError) {
    if (pendingLoginState.isLogin && pendingLoginState.redirectUri) {
      return res.redirect(
        appendQueryParams(pendingLoginState.redirectUri, {
          auth: 'error',
          error: String(oauthError),
        })
      );
    }
    if (pendingConnectState?.redirectUri) {
      return res.redirect(
        appendQueryParams(pendingConnectState.redirectUri, {
          gmail: 'error',
          error: String(oauthError),
        })
      );
    }
  }

  if (!code || !passedState) {
    return res.status(400).send('Missing code or state');
  }

  try {
    const oauth2Client = createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code as string);
    oauth2Client.setCredentials(tokens);

    // Get user email & profile
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    const appUrl = frontendUrl();

    if (pendingLoginState.isLogin) {
      // --- LOGIN / SIGNUP FLOW ---
      const email = userInfo.data.email;
      if (!email) {
        if (pendingLoginState.redirectUri) {
          return res.redirect(
            appendQueryParams(pendingLoginState.redirectUri, { auth: 'error' })
          );
        }
        return res.status(400).send('Google account did not return an email address');
      }

      let user = await prisma.user.findUnique({ where: { email } });

      if (!user) {
        // Create user
        user = await prisma.user.create({
          data: {
            email,
            name: userInfo.data.name || 'Google User',
            passwordHash: 'oauth_user', // placeholder for oauth users
            googleAccessToken: tokens.access_token ?? null,
            googleRefreshToken: tokens.refresh_token ?? null,
            googleEmail: email
          }
        });
      } else {
        // Update tokens for existing user — never overwrite with null
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            ...(tokens.access_token && { googleAccessToken: tokens.access_token }),
            ...(tokens.refresh_token && { googleRefreshToken: tokens.refresh_token }),
            googleEmail: email
          }
        });
      }

      if (pendingLoginState.redirectUri) {
        // Redirect with a short-lived single-purpose code so the mobile app swaps it for a Bearer JWT
        const exchangeCode = jwt.sign(
          { kind: 'mobile_auth_exchange', userId: user.id },
          JWT_SECRET,
          { expiresIn: '2m' }
        );
        return res.redirect(
          appendQueryParams(pendingLoginState.redirectUri, { code: exchangeCode })
        );
      }

      // Log web users in via cookie
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      return res.redirect(`${appUrl}/dashboard`);
    } else {
      // --- CONNECT GMAIL TO EXISTING ACCOUNT FLOW ---
      const { userId, redirectUri } = resolveGmailConnectState(passedState);
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(tokens.access_token && { googleAccessToken: tokens.access_token }),
          ...(tokens.refresh_token && { googleRefreshToken: tokens.refresh_token }),
          googleEmail: userInfo.data.email
        }
      });
      const targetUrl = redirectUri
        ? appendQueryParams(redirectUri, { gmail: 'success' })
        : `${appUrl}/dashboard/connect?gmail=success`;
      return res.redirect(targetUrl);
    }
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    if (pendingLoginState.isLogin && pendingLoginState.redirectUri) {
      return res.redirect(
        appendQueryParams(pendingLoginState.redirectUri, { auth: 'error' })
      );
    }
    if (pendingConnectState?.redirectUri) {
      return res.redirect(
        appendQueryParams(pendingConnectState.redirectUri, { gmail: 'error' })
      );
    }
    res.status(500).send('Authentication failed');
  }
});

// 2b. Exchange short-lived mobile auth code for Bearer token & user profile
router.post('/exchange', async (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  if (!code) {
    return res.status(400).json({ error: 'Missing auth exchange code' });
  }

  try {
    const decoded = jwt.verify(code, JWT_SECRET) as { kind?: unknown; userId?: unknown };
    if (decoded?.kind !== 'mobile_auth_exchange' || typeof decoded.userId !== 'string') {
      return res.status(401).json({ error: 'Invalid auth exchange code' });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch {
    return res.status(401).json({ error: 'Invalid or expired auth exchange code' });
  }
});

// 3. Status Check
router.get('/status', requireAuth, async (req: any, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId }
  });
  
  if (!user || !user.googleRefreshToken) {
    return res.json({ connected: false });
  }

  res.json({ 
    connected: true, 
    email: user.googleEmail 
  });
});

import { scanUserEmails } from '../lib/gmailScanner';

// 4. Disconnect
router.post('/disconnect', requireAuth, async (req: any, res) => {
  const deleteSubs = req.body?.deleteSubscriptions !== false && req.query?.deleteSubscriptions !== 'false';
  if (deleteSubs) {
    await prisma.subscription.deleteMany({
      where: {
        userId: req.userId,
        detectionSource: 'email',
      },
    });
  }

  await prisma.user.update({
    where: { id: req.userId },
    data: {
      googleAccessToken: null,
      googleRefreshToken: null,
      googleEmail: null,
    },
  });
  res.json({ success: true });
});

// 5. Sync Emails
router.post('/sync', requireAuth, async (req: any, res) => {
  try {
    const detectedCount = await scanUserEmails(req.userId);
    res.json({ success: true, detected: detectedCount });
  } catch (error: any) {
    console.error('Gmail sync error:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to sync emails',
      code: error.code || 'UNKNOWN_ERROR'
    });
  }
});

export default router;
