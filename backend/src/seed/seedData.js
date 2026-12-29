const { connectDatabase, sequelize } = require('../config/database');
const { User, Listing, Booking, Review } = require('../models');
const { recalculateListingRating } = require('../controllers/reviewController');

const SAMPLE_LISTINGS = [
  {
    title: 'Sunlit Loft Overlooking Downtown Skyline',
    description:
      'Industrial-chic loft featuring floor-to-ceiling windows, high-speed fiber Wi-Fi, a chef kitchen, and private balcony views over the city skyline.',
    propertyType: 'loft',
    address: '412 Mercer Street',
    city: 'Seattle',
    country: 'United States',
    latitude: 47.6245,
    longitude: -122.3493,
    pricePerNight: 185,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1.5,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Air conditioning', 'Workspace', 'Balcony'],
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Oceanfront Cliffside Villa with Infinity Pool',
    description:
      'Private architectural villa perched above the Pacific coast with panoramic sunset views, heated infinity pool, outdoor dining terrace, and beach path access.',
    propertyType: 'villa',
    address: '19800 Pacific Coast Hwy',
    city: 'Malibu',
    country: 'United States',
    latitude: 34.0356,
    longitude: -118.6894,
    pricePerNight: 490,
    maxGuests: 6,
    bedrooms: 3,
    bathrooms: 3,
    amenities: ['Pool', 'Ocean view', 'Wi-Fi', 'Free parking', 'Kitchen', 'BBQ grill'],
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Cozy Cedar A-Frame Cabin in the Pines',
    description:
      'Tucked among old-growth pines near hiking trails, this warm cedar A-frame includes a wood-burning stove, cedar hot tub, and stargazing deck.',
    propertyType: 'cabin',
    address: '74 Timberline Ridge',
    city: 'Lake Tahoe',
    country: 'United States',
    latitude: 39.0968,
    longitude: -120.0324,
    pricePerNight: 230,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ['Hot tub', 'Fireplace', 'Wi-Fi', 'Free parking', 'Kitchen', 'Mountain view'],
    images: [
      'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Minimalist Garden Studio Near Historic Old Town',
    description:
      'Quiet courtyard studio steps from artisan cafes, boutique bookstores, and transit lines. Ideal for solo travelers or couples.',
    propertyType: 'studio',
    address: '28 Rue Saint-Denis',
    city: 'Montreal',
    country: 'Canada',
    latitude: 45.5142,
    longitude: -73.5625,
    pricePerNight: 115,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ['Wi-Fi', 'Patio', 'Coffee maker', 'Heating', 'Self check-in'],
    images: [
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Bright Victorian Townhouse with Private Courtyard',
    description:
      'Restored three-story family home featuring sunlit bay windows, gourmet kitchen, leafy backyard garden, and walkable access to parks.',
    propertyType: 'house',
    address: '815 Haight Street',
    city: 'San Francisco',
    country: 'United States',
    latitude: 37.7717,
    longitude: -122.4359,
    pricePerNight: 310,
    maxGuests: 6,
    bedrooms: 3,
    bathrooms: 2.5,
    amenities: ['Wi-Fi', 'Kitchen', 'Washer', 'Dryer', 'Garden', 'Workspace'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Canal-Side Heritage Apartment in Jordaan',
    description:
      'Charming top-floor apartment overlooking a quiet canal with exposed timber beams, modern bath, and complimentary bicycles.',
    propertyType: 'apartment',
    address: '142 Prinsengracht',
    city: 'Amsterdam',
    country: 'Netherlands',
    latitude: 52.3738,
    longitude: 4.8832,
    pricePerNight: 215,
    maxGuests: 3,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ['Wi-Fi', 'Kitchen', 'Bicycles', 'Canal view', 'Heating'],
    images: [
      'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Whitewashed Caldera Cave Villa in Oia',
    description:
      'Sculpted Cycladic cliffside residence featuring a heated plunge pool, private sunset terrace over the Aegean Sea, and daily breakfast service.',
    propertyType: 'villa',
    address: 'Nikolaou Nomikou 48',
    city: 'Santorini',
    country: 'Greece',
    latitude: 36.4618,
    longitude: 25.3753,
    pricePerNight: 540,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    amenities: ['Plunge pool', 'Sea view', 'Wi-Fi', 'Air conditioning', 'Terrace', 'Concierge'],
    images: [
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1602343168117-bb8ffe3e2e9f?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Bamboo Jungle Sanctuary Overlooking Rice Terraces',
    description:
      'Open-air eco-luxury villa crafted from sustainable bamboo with an infinity lap pool, outdoor rain shower, and private yoga pavilion.',
    propertyType: 'villa',
    address: 'Jalan Raya Tegallalang 18',
    city: 'Ubud',
    country: 'Indonesia',
    latitude: -8.4312,
    longitude: 115.2792,
    pricePerNight: 265,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    amenities: ['Infinity pool', 'Jungle view', 'Wi-Fi', 'Air conditioning', 'Breakfast', 'Yoga deck'],
    images: [
      'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Restored Machiya Cedar House in Higashiyama',
    description:
      'Authentic Kyoto wooden townhouse blending tatami sleeping quarters, a private mossy courtyard garden, and a deep cedar soaking tub.',
    propertyType: 'house',
    address: '309 Yasaka Kami-machi',
    city: 'Kyoto',
    country: 'Japan',
    latitude: 34.9987,
    longitude: 135.7805,
    pricePerNight: 295,
    maxGuests: 5,
    bedrooms: 2,
    bathrooms: 1.5,
    amenities: ['Soaking tub', 'Private garden', 'Wi-Fi', 'Kitchen', 'Washer', 'Tea room'],
    images: [
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540518614846-7ede433c4574?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Haussmannian Balcony Apartment in Le Marais',
    description:
      'Sun-filled Parisian flat with herringbone oak floors, wrought-iron balconies, marble fireplace, and gourmet bakeries downstairs.',
    propertyType: 'apartment',
    address: '19 Rue des Francs-Bourgeois',
    city: 'Paris',
    country: 'France',
    latitude: 48.8575,
    longitude: 2.3622,
    pricePerNight: 275,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ['Wi-Fi', 'Kitchen', 'Balcony', 'Washer', 'Elevator', 'Espresso bar'],
    images: [
      'https://images.unsplash.com/photo-1502672023488-70e25813eb80?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Ski-In Timber Chalet with Panoramic Alpine Deck',
    description:
      'Spacious mountain retreat featuring vaulted timber ceilings, stone hearth, heated ski locker room, and outdoor hot tub facing the peaks.',
    propertyType: 'cabin',
    address: '620 Snowmass Ridge',
    city: 'Aspen',
    country: 'United States',
    latitude: 39.1911,
    longitude: -106.8175,
    pricePerNight: 620,
    maxGuests: 8,
    bedrooms: 4,
    bathrooms: 3.5,
    amenities: ['Ski-in/Ski-out', 'Hot tub', 'Fireplace', 'Free parking', 'Kitchen', 'Sauna'],
    images: [
      'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Arts District Warehouse Loft with Rooftop Access',
    description:
      'High-ceiling creative loft with exposed brick, curated vinyl collection, dedicated ergonomic desk, and skyline rooftop lounge.',
    propertyType: 'loft',
    address: '725 Mateo Street',
    city: 'Los Angeles',
    country: 'United States',
    latitude: 34.0342,
    longitude: -118.2329,
    pricePerNight: 195,
    maxGuests: 3,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ['Wi-Fi', 'Workspace', 'Rooftop', 'Kitchen', 'Air conditioning', 'Gym'],
    images: [
      'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Nordic Glass Cabin Under Northern Lights',
    description:
      'Heated glass-roofed cabin in tranquil birch woods offering unobstructed aurora views, radiant floor heating, and private sauna.',
    propertyType: 'cabin',
    address: 'Thingvellir Trail 14',
    city: 'Reykjavik',
    country: 'Iceland',
    latitude: 64.1466,
    longitude: -21.9426,
    pricePerNight: 340,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ['Glass roof', 'Sauna', 'Wi-Fi', 'Free parking', 'Heating', 'Coffee maker'],
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    title: 'Bright Coastal Studio Steps from Palm Beach',
    description:
      'Breezy sunlit studio with surfboard storage, breezy shaded patio, kitchenette, and 2-minute walk to turquoise surf breaks.',
    propertyType: 'studio',
    address: '88 Avocado Street',
    city: 'Tulum',
    country: 'Mexico',
    latitude: 20.2114,
    longitude: -87.4654,
    pricePerNight: 95,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ['Beach access', 'Wi-Fi', 'Air conditioning', 'Patio', 'Bicycles'],
    images: [
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',
    ],
  },
];

async function seed({ closeConnection = true, reset = false } = {}) {
  const shouldReset = reset || (require.main === module && process.argv.includes('--reset'));
  await connectDatabase({ sync: true, alter: false });

  if (shouldReset) {
    await Review.destroy({ where: {} });
    await Booking.destroy({ where: {} });
    await Listing.destroy({ where: {} });
    await User.destroy({ where: {} });
  }

  const [host] = await User.findOrCreate({
    where: { email: 'host@airbnbclone.dev' },
    defaults: {
      name: 'Elena Vance (Host)',
      email: 'host@airbnbclone.dev',
      passwordHash: 'Password123!',
      role: 'host',
    },
  });

  const [guest] = await User.findOrCreate({
    where: { email: 'guest@airbnbclone.dev' },
    defaults: {
      name: 'Marcus Chen (Guest)',
      email: 'guest@airbnbclone.dev',
      passwordHash: 'Password123!',
      role: 'guest',
    },
  });

  const existingListings = await Listing.findAll({
    where: { hostId: host.id },
    order: [['createdAt', 'ASC']],
  });

  const existingTitles = new Set(existingListings.map((l) => l.title));
  const missingListings = SAMPLE_LISTINGS.filter((item) => !existingTitles.has(item.title));

  if (missingListings.length > 0) {
    await Listing.bulkCreate(
      missingListings.map((item) => ({ ...item, hostId: host.id })),
      { returning: true }
    );
  }

  const listings = await Listing.findAll({
    where: { hostId: host.id },
    order: [['createdAt', 'ASC']],
  });

  if (listings.length >= 3) {
    const existingBookings = await Booking.count({ where: { guestId: guest.id } });
    if (existingBookings === 0) {
      const completedBooking1 = await Booking.create({
        listingId: listings[0].id,
        guestId: guest.id,
        checkIn: '2026-01-10',
        checkOut: '2026-01-14',
        guestsCount: 2,
        nights: 4,
        totalPrice: Number(listings[0].pricePerNight) * 4,
        status: 'completed',
      });

      const completedBooking2 = await Booking.create({
        listingId: listings[1].id,
        guestId: guest.id,
        checkIn: '2026-02-05',
        checkOut: '2026-02-08',
        guestsCount: 4,
        nights: 3,
        totalPrice: Number(listings[1].pricePerNight) * 3,
        status: 'completed',
      });

      await Booking.create({
        listingId: listings[2].id,
        guestId: guest.id,
        checkIn: '2027-02-12',
        checkOut: '2027-02-15',
        guestsCount: 2,
        nights: 3,
        totalPrice: Number(listings[2].pricePerNight) * 3,
        status: 'confirmed',
      });

      await sequelize.transaction(async (transaction) => {
        await Review.create(
          {
            listingId: listings[0].id,
            bookingId: completedBooking1.id,
            authorId: guest.id,
            rating: 5,
            comment: 'Spotless loft with incredible skyline light and super responsive host.',
          },
          { transaction }
        );
        await recalculateListingRating(listings[0].id, transaction);

        await Review.create(
          {
            listingId: listings[1].id,
            bookingId: completedBooking2.id,
            authorId: guest.id,
            rating: 5,
            comment: 'Unforgettable oceanfront sunsets and heated infinity pool. Worth every dollar.',
          },
          { transaction }
        );
        await recalculateListingRating(listings[1].id, transaction);
      });
    }
  }

  console.log(`Seed completed successfully (${listings.length} listings available).`);
  console.log('Demo Host:  host@airbnbclone.dev / Password123!');
  console.log('Demo Guest: guest@airbnbclone.dev / Password123!');
  if (closeConnection) {
    await sequelize.close();
  }
}

if (require.main === module) {
  seed({ closeConnection: true }).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seed };
