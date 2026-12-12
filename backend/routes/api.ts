import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.ts';
import {
  cancelBooking,
  createBooking,
  createLeave,
  createStandup,
  generateStandupDigest,
  getAnalytics,
  getFloorPlan,
  getGateLogs,
  getLeaves,
  getStandups,
  refreshQrToken,
  reviewLeave,
  switchSession,
  verifyQrCheckIn,
} from '../controllers/workspaceController.ts';

const router = Router();

// Session & RBAC Persona Switcher
router.post('/auth/session', switchSession);

// Protected Workspace Endpoints
router.get('/floor-plan', authenticateJWT, getFloorPlan);
router.post('/bookings', authenticateJWT, createBooking);
router.delete('/bookings/:bookingId', authenticateJWT, cancelBooking);

// QR Entry & Gate Scanner Endpoints
router.post('/qr/refresh/:bookingId', authenticateJWT, refreshQrToken);
router.post('/qr/verify', authenticateJWT, verifyQrCheckIn);
router.get('/qr/logs', authenticateJWT, getGateLogs);

// Leave & Hybrid Schedule Tracker
router.get('/leaves', authenticateJWT, getLeaves);
router.post('/leaves', authenticateJWT, createLeave);
router.patch('/leaves/:leaveId/review', authenticateJWT, requireRole('admin'), reviewLeave);

// Daily Standup Feed & Gemini AI Executive Digest
router.get('/standups', authenticateJWT, getStandups);
router.post('/standups', authenticateJWT, createStandup);
router.post('/standups/ai-digest', authenticateJWT, generateStandupDigest);

// Executive Analytics
router.get('/analytics', authenticateJWT, getAnalytics);

export default router;
