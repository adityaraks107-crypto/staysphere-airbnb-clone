const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-unit-tests-123456';

const app = require('../src/app');
const {
  parseDateOnly,
  calculateNights,
  datesOverlap,
  buildOverlapWhere,
} = require('../src/utils/bookingUtils');
const { signToken, requireRole } = require('../src/middleware/auth');

test('bookingUtils: calculateNights computes exact night count and rejects invalid ranges', () => {
  assert.equal(calculateNights('2027-05-01', '2027-05-05'), 4);
  assert.throws(() => calculateNights('2027-05-05', '2027-05-05'), /at least 1 day/);
  assert.throws(() => calculateNights('2027-05-06', '2027-05-05'), /at least 1 day/);
  assert.throws(() => parseDateOnly('2027-02-30', 'checkIn'), /not a valid calendar date/);
});

test('bookingUtils: datesOverlap allows same-day checkout/checkin and catches overlaps', () => {
  assert.equal(datesOverlap('2027-05-01', '2027-05-05', '2027-05-05', '2027-05-08'), false);
  assert.equal(datesOverlap('2027-05-01', '2027-05-05', '2027-05-04', '2027-05-08'), true);
  assert.equal(datesOverlap('2027-05-02', '2027-05-03', '2027-05-01', '2027-05-05'), true);

  const where = buildOverlapWhere('listing-1', '2027-05-01', '2027-05-05');
  assert.equal(where.listingId, 'listing-1');
});

test('auth middleware: signToken and requireRole enforce permissions', () => {
  const token = signToken({ id: 'user-1', role: 'guest' });
  assert.ok(typeof token === 'string' && token.split('.').length === 3);

  const hostOnly = requireRole('host', 'admin');
  let capturedErr = null;
  hostOnly({ user: { id: 'user-1', role: 'guest' } }, {}, (err) => {
    capturedErr = err;
  });
  assert.equal(capturedErr.statusCode, 403);

  let passed = false;
  hostOnly({ user: { id: 'user-2', role: 'host' } }, {}, (err) => {
    passed = !err;
  });
  assert.equal(passed, true);
});

test('HTTP endpoints: health check, 404 handler, and protected route auth gates work', async () => {
  const healthRes = await request(app).get('/api/health');
  assert.equal(healthRes.statusCode, 200);
  assert.equal(healthRes.body.status, 'success');

  const notFoundRes = await request(app).get('/api/nonexistent');
  assert.equal(notFoundRes.statusCode, 404);

  const createListingRes = await request(app).post('/api/listings').send({ title: 'Test' });
  assert.equal(createListingRes.statusCode, 401);

  const getBookingsRes = await request(app).get('/api/bookings');
  assert.equal(getBookingsRes.statusCode, 401);

  const createBookingRes = await request(app).post('/api/bookings').send({});
  assert.equal(createBookingRes.statusCode, 401);

  const createReviewRes = await request(app).post('/api/reviews').send({});
  assert.equal(createReviewRes.statusCode, 401);
});
