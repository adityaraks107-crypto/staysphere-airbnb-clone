const express = require('express');
const listingController = require('../controllers/listingController');
const reviewController = require('../controllers/reviewController');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', listingController.getListings);
router.get('/host/mine', protect, requireRole('host', 'admin'), listingController.getMyListings);
router.get('/:id', listingController.getListingById);

router.post('/', protect, requireRole('host', 'admin'), listingController.createListing);
router.put('/:id', protect, requireRole('host', 'admin'), listingController.updateListing);
router.patch('/:id', protect, requireRole('host', 'admin'), listingController.updateListing);
router.delete('/:id', protect, requireRole('host', 'admin'), listingController.deleteListing);

// Nested listing review endpoints
router.get('/:listingId/reviews', reviewController.getReviews);
router.post('/:listingId/reviews', protect, reviewController.createReview);

module.exports = router;
