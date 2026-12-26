import { hashPassword, comparePassword, signToken } from '../utils/crypto.js';
import { storage, toSafeUser } from '../services/storageService.js';

export async function signup(req, res, next) {
  try {
    const { name, email, password, homeCity, travelStyle, interests } = req.validated;
    const existing = await storage.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await hashPassword(password);
    const user = await storage.createUser({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      homeCity: homeCity?.trim() || 'Bengaluru',
      travelStyle: travelStyle || 'Moderate',
      interests: Array.isArray(interests) && interests.length ? interests : ['Nature', 'Food'],
      bio: '',
    });
    const safeUser = toSafeUser(user);
    const token = signToken(safeUser);
    res.status(201).json({ user: safeUser, token });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.validated;
    const user = await storage.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const match = await comparePassword(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const safeUser = toSafeUser(user);
    const token = signToken(safeUser);
    res.json({ user: safeUser, token });
  } catch (err) {
    next(err);
  }
}

export async function demoLogin(req, res, next) {
  try {
    const user = await storage.findUserByEmail('demo@trippilot.ai');
    if (!user) {
      return res.status(404).json({ error: 'Demo account is only available when demo seed is loaded.' });
    }
    const safeUser = toSafeUser(user);
    const token = signToken(safeUser);
    res.json({ user: safeUser, token, demo: true });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res) {
  res.json({ user: req.user });
}

export async function updateProfile(req, res, next) {
  try {
    const { name, homeCity, travelStyle, interests, bio } = req.validated;
    const updated = await storage.updateUser(req.userId, {
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(homeCity !== undefined ? { homeCity: homeCity.trim() } : {}),
      ...(travelStyle !== undefined ? { travelStyle } : {}),
      ...(interests !== undefined ? { interests } : {}),
      ...(bio !== undefined ? { bio: bio.trim() } : {}),
    });
    res.json({ user: toSafeUser(updated) });
  } catch (err) {
    next(err);
  }
}
