// src/routes/reporting.js
const router    = require('express').Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { verifyToken, requireRole } = require('../middleware/auth');
const reporting = require('../services/reportingService');

router.use(verifyToken);

router.get('/dashboard',      asyncHandler(async (req, res) => {
  res.json({ data: await reporting.getDashboardKPIs(req.user) });
}));

router.get('/by-state',       asyncHandler(async (req, res) => {
  res.json({ data: await reporting.getProspectsByState(req.user) });
}));

router.get('/weekly-trend',   asyncHandler(async (req, res) => {
  res.json({ data: await reporting.getWeeklyTrend() });
}));

router.get('/by-commercial',
  requireRole('ADMIN', 'MANAGER'),
  asyncHandler(async (req, res) => {
    res.json({ data: await reporting.getPerformanceByCommercial() });
  })
);

router.get('/sources',        asyncHandler(async (req, res) => {
  res.json({ data: await reporting.getSourceStats() });
}));

module.exports = router;
