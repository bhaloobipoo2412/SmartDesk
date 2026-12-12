import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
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
} from '../controllers/workspaceController.js';

const router = Router();

router.post('/auth/session', switchSession);

router.get('/floor-plan', authenticateJWT, getFloorPlan);
router.post('/bookings', authenticateJWT, createBooking);
router.delete('/bookings/:bookingId', authenticateJWT, cancelBooking);

router.post('/qr/refresh/:bookingId', authenticateJWT, refreshQrToken);
router.post('/qr/verify', authenticateJWT, verifyQrCheckIn);
router.get('/qr/logs', authenticateJWT, getGateLogs);

router.get('/leaves', authenticateJWT, getLeaves);
router.post('/leaves', authenticateJWT, createLeave);
router.patch('/leaves/:leaveId/review', authenticateJWT, requireRole('admin'), reviewLeave);

router.get('/standups', authenticateJWT, getStandups);
router.post('/standups', authenticateJWT, createStandup);
router.post('/standups/ai-digest', authenticateJWT, generateStandupDigest);

router.get('/analytics', authenticateJWT, getAnalytics);

export default router;
