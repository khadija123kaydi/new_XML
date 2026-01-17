/**
 * ============================================
 * HOLIDAYS ROUTES
 * ============================================
 */

const express = require('express');
const router = express.Router();
const holidaysController = require('../controllers/holidaysController');

// Get all holidays (accessible to all users)
router.get('/', holidaysController.getAllHolidays);

// Get holiday by ID
router.get('/:id', holidaysController.getHolidayById);

// Create holiday (admin only - TODO: add auth)
router.post('/', holidaysController.createHoliday);

// Update holiday (admin only - TODO: add auth)
router.put('/:id', holidaysController.updateHoliday);

// Delete holiday (admin only - TODO: add auth)
router.delete('/:id', holidaysController.deleteHoliday);

module.exports = router;
