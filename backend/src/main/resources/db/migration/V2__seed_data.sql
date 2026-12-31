-- PropFlow AI Phase 2 — Seed Data (Generated 1-to-1 from src/data/seedListings.ts & seedLeads.ts)
-- 14 Listings + 8 Leads (3 NEW, 2 CONTACTED, 2 SCHEDULED, 1 CLOSED => conversionRate = 37.5%)
-- NOTE: Demo sandbox users (buyer@propflow-ai.example / agent@propflow-ai.example) are seeded
--       at runtime by DemoUserSeeder using env-configured passwords (never hardcoded in SQL).

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-aus-001', 'Sunlit Craftsman with Private Backyard', '1428 Maple Creek Dr', 'Austin', 'TX', '78704', 625000.00, 3, 2.5, 1840, 6400, 2018, 'SINGLE_FAMILY', 'FOR_SALE', 45.00, 8400.00, 1920.00, 'Bright open-concept craftsman home in South Congress featuring white oak floors, a chef''s kitchen with quartz counters, dedicated home office nook, and a fenced backyard ideal for weekend entertaining.', '["backyard","garage","patio","home_office"]'::jsonb, '["/images/listings/ext-04.jpg","/images/listings/int-living-1.jpg","/images/listings/int-kitchen-1.jpg","/images/listings/int-bed-1.jpg"]'::jsonb, 30.2448, -97.7634, 42, 56, 'Hannah Brooks', 'Senior Buyer Specialist', 'hannah.brooks@propflow-ai.example', '+1-512-555-0148', '2026-12-18T15:30:00Z', '2026-12-18T15:30:00Z', '2026-12-18T15:30:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-aus-002', 'Skyline Condo with Rooftop Pool', '812 Rainey Vista Blvd #904', 'Austin', 'TX', '78701', 485000.00, 2, 2.0, 1280, NULL, 2022, 'CONDO', 'NEW_LISTING', 420.00, 6900.00, 980.00, 'Floor-to-ceiling glass residence minutes from Lady Bird Lake trails. Includes reserved EV-ready garage parking, resort-style rooftop pool deck, fitness studio, and sleek integrated appliances.', '["pool","garage","ev_charger"]'::jsonb, '["/images/listings/ext-12.jpg","/images/listings/int-living-4.jpg","/images/listings/int-kitchen-2.jpg","/images/listings/int-pool-1.jpg"]'::jsonb, 30.2612, -97.7395, 56, 48, 'Hannah Brooks', 'Senior Buyer Specialist', 'hannah.brooks@propflow-ai.example', '+1-512-555-0148', '2026-12-27T11:00:00Z', '2026-12-27T11:00:00Z', '2026-12-27T11:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-aus-003', 'Modern Pool Estate near Zilker Park', '2305 Barton Ridge Ln', 'Austin', 'TX', '78704', 940000.00, 4, 3.0, 2680, 8900, 2021, 'SINGLE_FAMILY', 'PRICE_REDUCED', 0.00, 12600.00, 2640.00, 'Architect-designed contemporary residence with heated saltwater pool, solar roof array, limestone fireplace, and seamless indoor-outdoor dining wall opening onto shaded live oak terraces.', '["pool","backyard","fireplace","solar_panels","garage"]'::jsonb, '["/images/listings/ext-05.jpg","/images/listings/int-pool-1.jpg","/images/listings/int-living-3.jpg","/images/listings/int-kitchen-2.jpg"]'::jsonb, 30.2512, -97.7818, 30, 60, 'Marcus Reed', 'Architectural Listing Advisor', 'marcus.reed@propflow-ai.example', '+1-512-555-0174', '2026-12-10T09:15:00Z', '2026-12-10T09:15:00Z', '2026-12-10T09:15:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-aus-004', 'Mueller Contemporary Corner Townhome', '4110 Berkman Commons Way', 'Austin', 'TX', '78723', 565000.00, 3, 2.5, 1720, 2450, 2020, 'TOWNHOUSE', 'FOR_SALE', 185.00, 7500.00, 1620.00, 'Low-maintenance end-unit townhome overlooking neighborhood greenbelt paths. Features dual-zone climate control, private upper terrace, bright study for remote work, and two-car EV garage.', '["garage","patio","home_office","ev_charger"]'::jsonb, '["/images/listings/ext-14.jpg","/images/listings/int-living-2.jpg","/images/listings/int-office-1.jpg","/images/listings/int-bed-2.jpg"]'::jsonb, 30.2965, -97.7052, 72, 32, 'Hannah Brooks', 'Senior Buyer Specialist', 'hannah.brooks@propflow-ai.example', '+1-512-555-0148', '2026-12-15T14:20:00Z', '2026-12-15T14:20:00Z', '2026-12-15T14:20:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-sea-001', 'Ballard Cedar Craftsman with Garden', '6418 NW 62nd St', 'Seattle', 'WA', '98107', 815000.00, 3, 2.5, 2040, 5100, 2016, 'SINGLE_FAMILY', 'NEW_LISTING', 0.00, 7800.00, 1580.00, 'Warm Pacific Northwest craftsmanship just blocks from Ballard cafes and parks. Cozy gas fireplace, custom fir cabinetry, fenced perennial garden, detached garage, and quiet upstairs office.', '["backyard","fireplace","garage","home_office"]'::jsonb, '["/images/listings/ext-01.jpg","/images/listings/int-living-2.jpg","/images/listings/int-kitchen-3.jpg","/images/listings/int-bed-3.jpg"]'::jsonb, 47.6687, -122.3847, 26, 28, 'Elena Navarro', 'Pacific NW Market Lead', 'elena.navarro@propflow-ai.example', '+1-206-555-0132', '2026-12-28T16:40:00Z', '2026-12-28T16:40:00Z', '2026-12-28T16:40:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-sea-002', 'Capitol Hill Loft-Style Condo', '1524 E Pine Crest Ct #308', 'Seattle', 'WA', '98122', 545000.00, 2, 1.5, 1120, NULL, 2019, 'CONDO', 'FOR_SALE', 390.00, 5400.00, 890.00, 'Airy corner unit with concrete accent walls, west-facing balcony, built-in workstation, and radiant floor heating. Walkable to transit, indie bookstores, and Volunteer Park.', '["patio","ev_charger","home_office"]'::jsonb, '["/images/listings/ext-06.jpg","/images/listings/int-living-1.jpg","/images/listings/int-office-1.jpg","/images/listings/int-bath-1.jpg"]'::jsonb, 47.6253, -122.3222, 64, 52, 'Elena Navarro', 'Pacific NW Market Lead', 'elena.navarro@propflow-ai.example', '+1-206-555-0132', '2026-12-19T10:10:00Z', '2026-12-19T10:10:00Z', '2026-12-19T10:10:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-sea-003', 'Solar-Ready Fremont View Townhouse', '3914 Albion Terrace N', 'Seattle', 'WA', '98103', 725000.00, 3, 2.5, 1690, 1950, 2023, 'TOWNHOUSE', 'PRICE_REDUCED', 95.00, 6950.00, 1410.00, 'Built-Green certified townhouse with panoramic rooftop deck overlooking Lake Union, high-efficiency heat pump, owned solar panels, waterfall island kitchen, and attached garage.', '["garage","patio","solar_panels"]'::jsonb, '["/images/listings/ext-07.jpg","/images/listings/int-kitchen-1.jpg","/images/listings/int-patio-1.jpg","/images/listings/int-bed-2.jpg"]'::jsonb, 47.6566, -122.3422, 50, 38, 'Elena Navarro', 'Pacific NW Market Lead', 'elena.navarro@propflow-ai.example', '+1-206-555-0132', '2026-12-12T18:00:00Z', '2026-12-12T18:00:00Z', '2026-12-12T18:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-sea-004', 'Queen Anne Restored Duplex Residence', '918 W Highland Overlook Ave', 'Seattle', 'WA', '98119', 1240000.00, 5, 4.0, 3260, 6800, 2014, 'MULTI_FAMILY', 'FOR_SALE', 0.00, 11800.00, 2450.00, 'Income-ready dual-unit Queen Anne residence with separate lower suite ideal for guests or rental yield. Both levels feature updated stone kitchens, fireplaces, and lush garden patios.', '["backyard","fireplace","garage","patio"]'::jsonb, '["/images/listings/ext-11.jpg","/images/listings/int-living-3.jpg","/images/listings/int-kitchen-3.jpg","/images/listings/int-bath-1.jpg"]'::jsonb, 47.6378, -122.3571, 40, 46, 'Marcus Reed', 'Architectural Listing Advisor', 'marcus.reed@propflow-ai.example', '+1-512-555-0174', '2026-12-08T13:20:00Z', '2026-12-08T13:20:00Z', '2026-12-08T13:20:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-den-001', 'Wash Park Brick Family Classic', '742 S Marion Parkway', 'Denver', 'CO', '80209', 785000.00, 4, 3.0, 2420, 6250, 2017, 'SINGLE_FAMILY', 'FOR_SALE', 0.00, 5200.00, 2150.00, 'Timeless brick home steps from Washington Park lakes and trails. Highlights include vaulted timber ceilings, wood-burning fireplace, oversized fenced backyard with pergola, and detached two-car garage.', '["backyard","fireplace","garage","patio"]'::jsonb, '["/images/listings/ext-09.jpg","/images/listings/int-living-3.jpg","/images/listings/int-kitchen-2.jpg","/images/listings/int-bed-1.jpg"]'::jsonb, 39.7015, -104.9698, 52, 64, 'Marcus Reed', 'Architectural Listing Advisor', 'marcus.reed@propflow-ai.example', '+1-512-555-0174', '2026-12-20T12:00:00Z', '2026-12-20T12:00:00Z', '2026-12-20T12:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-den-002', 'LoHi Mountain-View Modern Townhome', '2940 Tejon Ridge St', 'Denver', 'CO', '80211', 695000.00, 3, 3.0, 1920, 2100, 2022, 'TOWNHOUSE', 'NEW_LISTING', 165.00, 4800.00, 1740.00, 'Sun-drenched modern townhome with Front Range sunset views from a spacious roof terrace. Features dedicated work studio, EV charger wiring, white-oak stairs, and European appliances.', '["garage","patio","ev_charger","home_office"]'::jsonb, '["/images/listings/ext-02.jpg","/images/listings/int-living-4.jpg","/images/listings/int-office-1.jpg","/images/listings/int-kitchen-1.jpg"]'::jsonb, 39.7618, -105.0124, 34, 30, 'Marcus Reed', 'Architectural Listing Advisor', 'marcus.reed@propflow-ai.example', '+1-512-555-0174', '2026-12-26T09:30:00Z', '2026-12-26T09:30:00Z', '2026-12-26T09:30:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-den-003', 'Cherry Creek Terrace Condo Retreat', '260 Steele Gardens Blvd #510', 'Denver', 'CO', '80206', 615000.00, 2, 2.0, 1350, NULL, 2020, 'CONDO', 'PENDING', 465.00, 4200.00, 940.00, 'Quiet luxury condo with concierge entry, heated outdoor lap pool, cozy stone fireplace, and heated underground parking. Moments from Cherry Creek dining and galleries.', '["pool","garage","fireplace"]'::jsonb, '["/images/listings/ext-03.jpg","/images/listings/int-living-1.jpg","/images/listings/int-bath-1.jpg","/images/listings/int-pool-1.jpg"]'::jsonb, 39.7186, -104.9532, 68, 54, 'Hannah Brooks', 'Senior Buyer Specialist', 'hannah.brooks@propflow-ai.example', '+1-512-555-0148', '2026-12-04T15:00:00Z', '2026-12-04T15:00:00Z', '2026-12-04T15:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-ral-001', 'Five Points Porch Home with Yard', '1612 Glenwood Oaks Rd', 'Raleigh', 'NC', '27608', 540000.00, 3, 2.5, 1960, 7800, 2019, 'SINGLE_FAMILY', 'NEW_LISTING', 0.00, 4600.00, 1480.00, 'Classic Southern front-porch home surrounded by mature pines. Generous fenced backyard, sunlit dining area, upstairs home office, screened patio, and two-car rear-entry garage.', '["backyard","patio","garage","home_office"]'::jsonb, '["/images/listings/ext-13.jpg","/images/listings/int-living-2.jpg","/images/listings/int-kitchen-3.jpg","/images/listings/int-bed-3.jpg"]'::jsonb, 35.8032, -78.6442, 45, 48, 'Elena Navarro', 'Pacific NW Market Lead', 'elena.navarro@propflow-ai.example', '+1-206-555-0132', '2026-12-29T08:45:00Z', '2026-12-29T08:45:00Z', '2026-12-29T08:45:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-ral-002', 'North Hills Pool & Garden Residence', '4208 Lassiter Mill Pkwy', 'Raleigh', 'NC', '27609', 645000.00, 4, 3.0, 2510, 9400, 2017, 'SINGLE_FAMILY', 'PRICE_REDUCED', 65.00, 5500.00, 1690.00, 'Spacious family residence featuring a private backyard pool, vaulted hearth room with fireplace, remodeled granite kitchen, and effortless access to North Hills greenways.', '["pool","backyard","garage","fireplace"]'::jsonb, '["/images/listings/ext-08.jpg","/images/listings/int-pool-1.jpg","/images/listings/int-patio-1.jpg","/images/listings/int-bed-1.jpg"]'::jsonb, 35.8364, -78.6416, 54, 28, 'Hannah Brooks', 'Senior Buyer Specialist', 'hannah.brooks@propflow-ai.example', '+1-512-555-0148', '2026-12-14T17:10:00Z', '2026-12-14T17:10:00Z', '2026-12-14T17:10:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (
    id, title, address, city, state, zip_code, price, beds, baths, sqft, lot_size_sqft,
    year_built, property_type, status, hoa_fee_monthly, annual_property_tax, annual_insurance_estimate,
    description, amenities, images, lat, lng, map_x_percent, map_y_percent,
    agent_name, agent_title, agent_email, agent_phone, listed_at, created_at, updated_at
) VALUES (
    'lst-ral-003', 'Historic Oakwood Solar Townhouse', '518 N Bloodworth Terrace', 'Raleigh', 'NC', '27604', 435000.00, 2, 2.5, 1460, 2200, 2021, 'TOWNHOUSE', 'FOR_SALE', 140.00, 3850.00, 1210.00, 'Charming modern townhouse tucked near Oakwood parks and coffee roasters. Includes rooftop solar panels, sunny patio courtyard, bright flex office, and hardwood floors throughout.', '["patio","home_office","solar_panels"]'::jsonb, '["/images/listings/ext-10.jpg","/images/listings/int-living-1.jpg","/images/listings/int-kitchen-1.jpg","/images/listings/int-bed-2.jpg"]'::jsonb, 35.7852, -78.6311, 62, 64, 'Marcus Reed', 'Architectural Listing Advisor', 'marcus.reed@propflow-ai.example', '+1-512-555-0174', '2026-12-16T10:25:00Z', '2026-12-16T10:25:00Z', '2026-12-16T10:25:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-001', 'lst-aus-001', 'David Carter', 'david.carter@example.com', '+1-512-555-0192', '2027-01-05', 'AFTERNOON', 'Interested in viewing the backyard layout and garage width.', 'NEW', 'AI_SEARCH', '2-bedroom home under $650k with backyard', '2026-12-30T11:45:00Z', '2026-12-30T11:45:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-002', 'lst-sea-001', 'Priya Patel', 'priya.patel@example.com', '+1-206-555-0144', '2027-01-06', 'MORNING', 'Booked via PropFlow Assist after comparing Ballard price/sqft.', 'NEW', 'AI_CHATBOT', 'Schedule a tour for Ballard Cedar Craftsman', '2026-12-30T10:20:00Z', '2026-12-30T10:20:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-003', 'lst-aus-003', 'Lucas Meyer', 'lucas.meyer@example.com', '+1-512-555-0167', '2027-01-07', 'EVENING', 'Would like details on the solar system age and pool maintenance.', 'NEW', 'MAP_PIN', NULL, '2026-12-29T18:10:00Z', '2026-12-29T18:10:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-004', 'lst-den-001', 'Sofia Alvarez', 'sofia.alvarez@example.com', '+1-303-555-0129', '2027-01-04', 'MORNING', 'Relocating from Chicago in February. Flexible on closing date.', 'CONTACTED', 'AI_SEARCH', '4 bed house in Denver with backyard and fireplace', '2026-12-28T15:05:00Z', '2026-12-29T09:30:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-005', 'lst-ral-001', 'Ethan Brooks', 'ethan.brooks@example.com', '+1-919-555-0151', '2027-01-08', 'AFTERNOON', 'First-time buyer pre-approved with a local credit union.', 'CONTACTED', 'ORGANIC_SEARCH', NULL, '2026-12-27T14:15:00Z', '2026-12-28T11:00:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-006', 'lst-aus-002', 'Maya Lin', 'maya.lin@example.com', '+1-512-555-0118', '2027-01-03', 'AFTERNOON', 'Checking HOA coverage and EV stall dimensions during the tour.', 'SCHEDULED', 'AI_SEARCH', 'Austin condo under $550k with pool', '2026-12-25T16:50:00Z', '2026-12-27T10:15:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-007', 'lst-sea-003', 'Noah Williams', 'noah.williams@example.com', '+1-206-555-0188', '2027-01-02', 'MORNING', 'Referred by a colleague who bought in Wallingford last summer.', 'SCHEDULED', 'REFERRAL', NULL, '2026-12-23T12:40:00Z', '2026-12-26T16:20:00Z'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO leads (
    id, listing_id, buyer_name, buyer_email, buyer_phone, preferred_date, preferred_time_slot,
    message, status, source, ai_query_used, created_at, updated_at
) VALUES (
    'lead-008', 'lst-ral-002', 'Grace Kim', 'grace.kim@example.com', '+1-919-555-0173', '2026-12-20', 'EVENING', 'Offer accepted and scheduled for final walkthrough.', 'CLOSED', 'ORGANIC_SEARCH', NULL, '2026-12-18T09:10:00Z', '2026-12-24T17:45:00Z'
) ON CONFLICT (id) DO NOTHING;

