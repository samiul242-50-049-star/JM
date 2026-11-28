-- ============================================================================
-- File: seed/01_districts.sql
-- Purpose: Idempotently seed all 64 administrative districts of Bangladesh
--          across all 8 divisions for JusticeHammer-BD.
-- Author: [Your Name / DIU ID]
-- ============================================================================

-- Business rule: All 64 districts of Bangladesh must exist as reference rows.
-- ON CONFLICT (district_code) DO UPDATE makes re-running setup safe without
-- erasing existing data or breaking foreign keys on users/cases.
INSERT INTO districts (district_code, name_en, division_en)
VALUES
    -- Barishal Division (6)
    ('BD-BAR-BRG', 'Barguna',         'Barishal'),
    ('BD-BAR-BSL', 'Barishal',        'Barishal'),
    ('BD-BAR-BHL', 'Bhola',           'Barishal'),
    ('BD-BAR-JHL', 'Jhalokati',       'Barishal'),
    ('BD-BAR-PTK', 'Patuakhali',      'Barishal'),
    ('BD-BAR-PRP', 'Pirojpur',        'Barishal'),

    -- Chattogram Division (11)
    ('BD-CTG-BND', 'Bandarban',       'Chattogram'),
    ('BD-CTG-BBR', 'Brahmanbaria',    'Chattogram'),
    ('BD-CTG-CNP', 'Chandpur',        'Chattogram'),
    ('BD-CTG-CTG', 'Chattogram',      'Chattogram'),
    ('BD-CTG-CXB', 'Cox''s Bazar',    'Chattogram'),
    ('BD-CTG-CML', 'Cumilla',         'Chattogram'),
    ('BD-CTG-FEN', 'Feni',            'Chattogram'),
    ('BD-CTG-KHG', 'Khagrachhari',    'Chattogram'),
    ('BD-CTG-LKS', 'Lakshmipur',      'Chattogram'),
    ('BD-CTG-NOK', 'Noakhali',        'Chattogram'),
    ('BD-CTG-RNG', 'Rangamati',       'Chattogram'),

    -- Dhaka Division (13)
    ('BD-DHK-DHK', 'Dhaka',           'Dhaka'),
    ('BD-DHK-FRD', 'Faridpur',        'Dhaka'),
    ('BD-DHK-GZP', 'Gazipur',         'Dhaka'),
    ('BD-DHK-GPG', 'Gopalganj',       'Dhaka'),
    ('BD-DHK-KSR', 'Kishoreganj',     'Dhaka'),
    ('BD-DHK-MDR', 'Madaripur',       'Dhaka'),
    ('BD-DHK-MNK', 'Manikganj',       'Dhaka'),
    ('BD-DHK-MNS', 'Munshiganj',      'Dhaka'),
    ('BD-DHK-NRG', 'Narayanganj',     'Dhaka'),
    ('BD-DHK-NRS', 'Narsingdi',       'Dhaka'),
    ('BD-DHK-RJB', 'Rajbari',         'Dhaka'),
    ('BD-DHK-SHR', 'Shariatpur',      'Dhaka'),
    ('BD-DHK-TNG', 'Tangail',         'Dhaka'),

    -- Khulna Division (10)
    ('BD-KHL-BGR', 'Bagerhat',        'Khulna'),
    ('BD-KHL-CHD', 'Chuadanga',       'Khulna'),
    ('BD-KHL-JSR', 'Jashore',         'Khulna'),
    ('BD-KHL-JHN', 'Jhenaidah',       'Khulna'),
    ('BD-KHL-KHL', 'Khulna',          'Khulna'),
    ('BD-KHL-KST', 'Kushtia',         'Khulna'),
    ('BD-KHL-MGR', 'Magura',          'Khulna'),
    ('BD-KHL-MHR', 'Meherpur',        'Khulna'),
    ('BD-KHL-NRL', 'Narail',          'Khulna'),
    ('BD-KHL-STK', 'Satkhira',        'Khulna'),

    -- Mymensingh Division (4)
    ('BD-MYM-JML', 'Jamalpur',        'Mymensingh'),
    ('BD-MYM-MYM', 'Mymensingh',      'Mymensingh'),
    ('BD-MYM-NTR', 'Netrokona',       'Mymensingh'),
    ('BD-MYM-SHR', 'Sherpur',         'Mymensingh'),

    -- Rajshahi Division (8)
    ('BD-RAJ-BGR', 'Bogura',          'Rajshahi'),
    ('BD-RAJ-CPN', 'Chapainawabganj', 'Rajshahi'),
    ('BD-RAJ-JPR', 'Joypurhat',       'Rajshahi'),
    ('BD-RAJ-NOG', 'Naogaon',         'Rajshahi'),
    ('BD-RAJ-NTR', 'Natore',          'Rajshahi'),
    ('BD-RAJ-PBN', 'Pabna',           'Rajshahi'),
    ('BD-RAJ-RAJ', 'Rajshahi',        'Rajshahi'),
    ('BD-RAJ-SRJ', 'Sirajganj',       'Rajshahi'),

    -- Rangpur Division (8)
    ('BD-RNG-DNJ', 'Dinajpur',        'Rangpur'),
    ('BD-RNG-GBN', 'Gaibandha',       'Rangpur'),
    ('BD-RNG-KRG', 'Kurigram',        'Rangpur'),
    ('BD-RNG-LLM', 'Lalmonirhat',     'Rangpur'),
    ('BD-RNG-NLP', 'Nilphamari',      'Rangpur'),
    ('BD-RNG-PNC', 'Panchagarh',      'Rangpur'),
    ('BD-RNG-RNG', 'Rangpur',         'Rangpur'),
    ('BD-RNG-THK', 'Thakurgaon',      'Rangpur'),

    -- Sylhet Division (4)
    ('BD-SYL-HBG', 'Habiganj',        'Sylhet'),
    ('BD-SYL-MLB', 'Moulvibazar',     'Sylhet'),
    ('BD-SYL-SNM', 'Sunamganj',       'Sylhet'),
    ('BD-SYL-SYL', 'Sylhet',          'Sylhet')
ON CONFLICT (district_code) DO UPDATE
SET
    name_en         = EXCLUDED.name_en,
    division_en     = EXCLUDED.division_en,
    last_updated_on = NOW();

-- Refresh district statistics materialized view so all 64 districts appear immediately.
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_district_stats;
