const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.NODE_ENV = 'test';

const app = require('../src/app');
const { sequelize, User, Listing, Booking, Review } = require('../src/models');

let dbAvailable = false;

test.before(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    dbAvailable = true;
  } catch (err) {
    console.warn(`Skipping live PostgreSQL integration tests: ${err.message}`);
  }
});

test.after(async () => {
  await sequelize.close();
});

test('Full Module 1 E2E CRUD + JWT Auth + Booking Overlap + Review Aggregation', async (t) => {
  if (!dbAvailable) {
    t.skip('PostgreSQL database is not reachable in this environment');
    return;
  }

  // 1. Register Host and Guest
  const hostReg = await request(app).post('/api/auth/register').send({
    name: 'Host Alice',
    email: 'alice@example.com',
    password: 'Password123!',
    role: 'host',
  });
  assert.equal(hostReg.statusCode, 201);
  const hostToken = hostReg.body.data.token;

  const guestReg = await request(app).post('/api/auth/register').send({
    name: 'Guest Bob',
    email: 'bob@example.com',
    password: 'Password123!',
    role: 'guest',
  });
  assert.equal(guestReg.statusCode, 201);
  const guestToken = guestReg.body.data.token;

  // 2. Guest cannot create a listing (403)
  const forbiddenCreate = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({
      title: 'Unauthorized Listing',
      description: 'Should be rejected for guest role',
      address: '1 Main St',
      city: 'Austin',
      country: 'USA',
      latitude: 30.2672,
      longitude: -97.7431,
      pricePerNight: 120,
    });
  assert.equal(forbiddenCreate.statusCode, 403);

  // 3. Host creates and updates a listing
  const listingRes = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${hostToken}`)
    .send({
      title: 'Austin Modern Bungalow',
      description: 'Quiet modern bungalow close to Zilker Park and cafes.',
      propertyType: 'house',
      address: '120 Barton Springs Rd',
      city: 'Austin',
      country: 'United States',
      latitude: 30.2638,
      longitude: -97.7564,
      pricePerNight: 150,
      maxGuests: 4,
      bedrooms: 2,
      bathrooms: 2,
      amenities: ['Wi-Fi', 'Kitchen', 'Parking'],
      images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800'],
    });
  assert.equal(listingRes.statusCode, 201);
  const listingId = listingRes.body.data.listing.id;

  const patchRes = await request(app)
    .patch(`/api/listings/${listingId}`)
    .set('Authorization', `Bearer ${hostToken}`)
    .send({ pricePerNight: 175 });
  assert.equal(patchRes.statusCode, 200);
  assert.equal(patchRes.body.data.listing.pricePerNight, 175);

  // 4. Guest books stay, overlapping booking fails with 409, adjacent checkout/checkin succeeds
  const bookingRes = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({
      listingId,
      checkIn: '2027-06-10',
      checkOut: '2027-06-14',
      guestsCount: 2,
    });
  assert.equal(bookingRes.statusCode, 201);
  assert.equal(bookingRes.body.data.booking.nights, 4);
  assert.equal(bookingRes.body.data.booking.totalPrice, 700);
  const bookingId = bookingRes.body.data.booking.id;

  const overlapRes = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({
      listingId,
      checkIn: '2027-06-12',
      checkOut: '2027-06-16',
      guestsCount: 2,
    });
  assert.equal(overlapRes.statusCode, 409);

  // Adjacent same-day checkout/checkin succeeds (2027-06-14 -> 2027-06-16)
  const adjacentRes = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({
      listingId,
      checkIn: '2027-06-14',
      checkOut: '2027-06-16',
      guestsCount: 2,
    });
  assert.equal(adjacentRes.statusCode, 201);

  // Past checkIn date is rejected
  const pastRes = await request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({
      listingId,
      checkIn: '2020-01-10',
      checkOut: '2020-01-12',
      guestsCount: 1,
    });
  assert.equal(pastRes.statusCode, 400);

  // Availability endpoint exposes both confirmed bookings
  const availRes = await request(app).get(`/api/bookings/availability/${listingId}`);
  assert.equal(availRes.statusCode, 200);
  assert.equal(availRes.body.data.bookedRanges.length, 2);

  // 5. Review blocked before completed stay, allowed once completed, aggregates listing rating
  const earlyReview = await request(app)
    .post('/api/reviews')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({ listingId, rating: 5, comment: 'Too early to review!' });
  assert.equal(earlyReview.statusCode, 403);

  const completeRes = await request(app)
    .patch(`/api/bookings/${bookingId}`)
    .set('Authorization', `Bearer ${hostToken}`)
    .send({ status: 'completed' });
  assert.equal(completeRes.statusCode, 200);

  const reviewRes = await request(app)
    .post('/api/reviews')
    .set('Authorization', `Bearer ${guestToken}`)
    .send({
      listingId,
      bookingId,
      rating: 5,
      comment: 'Amazing stay, super clean and accurate!',
    });
  assert.equal(reviewRes.statusCode, 201);
  assert.equal(reviewRes.body.data.listingRating.averageRating, 5);
  assert.equal(reviewRes.body.data.listingRating.reviewCount, 1);
});
