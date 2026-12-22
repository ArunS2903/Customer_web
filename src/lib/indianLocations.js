/**
 * Curated prefix-searchable location catalog for instant, real-time suggestions.
 *
 * Regions:
 *   - 'ramanathapuram': verified inside Ramanathapuram District (highest priority for From).
 *   - 'tamil_nadu': cities, districts, towns, airports & landmarks across Tamil Nadu.
 *   - 'india': major cities, capitals, towns & travel hubs across all of India.
 *
 * Every entry carries numeric coordinates so it can be committed immediately
 * without a second geocoding round trip. Remote Nominatim / Google Places
 * results are merged and re-ranked using the same region + prefix rules.
 *
 * Tuple format for compactness:
 *   [name, subtitle, lat, lng, region, priority, aliases?]
 *
 * `priority` (lower = more prominent):
 *   1 = district HQ / metro / major city / major temple / airport
 *   2 = major town / railway station / bus stand / tourist hub
 *   3 = smaller town / village / locality
 */

const RAMANATHAPURAM_ENTRIES = [
  // "Ram..." locations within Ramanathapuram District (top priority for "Ram")
  ['Ramanathapuram', 'Ramanathapuram District, Tamil Nadu', 9.3652354, 78.8343193, 'ramanathapuram', 1, ['Ramnad', 'Ramanad', 'RMD']],
  ['Ramanathapuram New Bus Stand', 'Ramanathapuram District, Tamil Nadu', 9.3688, 78.8285, 'ramanathapuram', 1, ['Ramnad New Bus Stand']],
  ['Ramanathapuram Railway Station', 'Ramanathapuram District, Tamil Nadu', 9.3635, 78.8364, 'ramanathapuram', 1, ['Ramnad Railway Station']],
  ['Ramanathapuram Old Bus Stand', 'Ramanathapuram District, Tamil Nadu', 9.3647, 78.8371, 'ramanathapuram', 2, ['Ramnad Old Bus Stand']],
  ['Ramanathapuram Collectorate', 'Ramanathapuram District, Tamil Nadu', 9.3738, 78.8178, 'ramanathapuram', 2, ['Ramnad Collectorate']],
  ['Ramanathapuram Government Medical College Hospital', 'Ramanathapuram District, Tamil Nadu', 9.3712, 78.8195, 'ramanathapuram', 2, ['Ramnad GH', 'Ramanathapuram GH']],
  ['Ramanathapuram Palace', 'Ramanathapuram District, Tamil Nadu', 9.3696, 78.8359, 'ramanathapuram', 2, ['Ramnad Palace', 'Ramalinga Vilas']],
  ['Ramanathapuram Bazaar', 'Ramanathapuram District, Tamil Nadu', 9.3663, 78.8356, 'ramanathapuram', 2],
  ['Rameswaram', 'Ramanathapuram District, Tamil Nadu', 9.2876, 79.3129, 'ramanathapuram', 1, ['Rameshwaram', 'RMM']],
  ['Rameswaram Temple', 'Ramanathaswamy Temple, Ramanathapuram District, Tamil Nadu', 9.2881, 79.3174, 'ramanathapuram', 1, ['Ramanathaswamy Temple', 'Rameshwaram Temple']],
  ['Rameswaram Bus Stand', 'Ramanathapuram District, Tamil Nadu', 9.2880, 79.3075, 'ramanathapuram', 2, ['Rameshwaram Bus Stand']],
  ['Rameswaram Railway Station', 'Ramanathapuram District, Tamil Nadu', 9.2875, 79.3095, 'ramanathapuram', 2, ['Rameshwaram Railway Station']],

  // Other towns, taluks, landmarks & villages in Ramanathapuram District
  ['Abiramam', 'Ramanathapuram District, Tamil Nadu', 9.4836, 78.4452, 'ramanathapuram', 2],
  ['Alagankulam', 'Ramanathapuram District, Tamil Nadu', 9.3490, 78.9690, 'ramanathapuram', 3],
  ['Ariyaman Beach', 'Ramanathapuram District, Tamil Nadu', 9.2856, 79.0510, 'ramanathapuram', 2],
  ['Athiyuthu', 'Ramanathapuram District, Tamil Nadu', 9.3924, 78.7985, 'ramanathapuram', 3],
  ['Bharathi Nagar', 'Ramanathapuram District, Tamil Nadu', 9.3730, 78.8235, 'ramanathapuram', 2],
  ['Bogalur', 'Ramanathapuram District, Tamil Nadu', 9.4610, 78.6470, 'ramanathapuram', 2],
  ['Chatrakudi', 'Ramanathapuram District, Tamil Nadu', 9.4890, 78.6360, 'ramanathapuram', 3],
  ['Devipattinam', 'Ramanathapuram District, Tamil Nadu', 9.4793, 78.8942, 'ramanathapuram', 1, ['Navapashanam']],
  ['Dhanushkodi', 'Ramanathapuram District, Tamil Nadu', 9.1795, 79.4150, 'ramanathapuram', 1],
  ['Emaneswaram', 'Paramakudi, Ramanathapuram District, Tamil Nadu', 9.5467, 78.5825, 'ramanathapuram', 2],
  ['Erwadi', 'Ramanathapuram District, Tamil Nadu', 9.2080, 78.7235, 'ramanathapuram', 1, ['Ervadi', 'Erwadi Dargah']],
  ['Kadaladi', 'Ramanathapuram District, Tamil Nadu', 9.1930, 78.4810, 'ramanathapuram', 1],
  ['Kamuthi', 'Ramanathapuram District, Tamil Nadu', 9.4068, 78.3665, 'ramanathapuram', 1, ['Kamudhi']],
  ['Kanjirankudi', 'Ramanathapuram District, Tamil Nadu', 9.4576, 78.5342, 'ramanathapuram', 3],
  ['Kenikarai', 'Ramanathapuram District, Tamil Nadu', 9.3702, 78.8290, 'ramanathapuram', 2],
  ['Kilakarai', 'Ramanathapuram District, Tamil Nadu', 9.2333, 78.7833, 'ramanathapuram', 1, ['Keelakarai']],
  ['Kunthukal', 'Ramanathapuram District, Tamil Nadu', 9.2775, 79.2225, 'ramanathapuram', 3],
  ['Mandapam', 'Ramanathapuram District, Tamil Nadu', 9.2770, 79.1240, 'ramanathapuram', 1],
  ['Mandapam Camp', 'Ramanathapuram District, Tamil Nadu', 9.2800, 79.1390, 'ramanathapuram', 2],
  ['Mudukulathur', 'Ramanathapuram District, Tamil Nadu', 9.3389, 78.5131, 'ramanathapuram', 1, ['Muthukulathur']],
  ['Nainarkoil', 'Ramanathapuram District, Tamil Nadu', 9.5240, 78.6720, 'ramanathapuram', 2],
  ['Oriyur', 'Ramanathapuram District, Tamil Nadu', 9.8110, 78.9020, 'ramanathapuram', 2],
  ['Pamban', 'Ramanathapuram District, Tamil Nadu', 9.2797, 79.2089, 'ramanathapuram', 1, ['Pamban Bridge']],
  ['Panaikulam', 'Ramanathapuram District, Tamil Nadu', 9.3540, 78.9180, 'ramanathapuram', 3],
  ['Paramakudi', 'Ramanathapuram District, Tamil Nadu', 9.5450, 78.5900, 'ramanathapuram', 1, ['PMK']],
  ['Paramakudi Bus Stand', 'Ramanathapuram District, Tamil Nadu', 9.5425, 78.5920, 'ramanathapuram', 2],
  ['Paramakudi Railway Station', 'Ramanathapuram District, Tamil Nadu', 9.5411, 78.5897, 'ramanathapuram', 2],
  ['Parthibanur', 'Ramanathapuram District, Tamil Nadu', 9.5856, 78.4546, 'ramanathapuram', 2],
  ['Peraiyur', 'Kamuthi, Ramanathapuram District, Tamil Nadu', 9.3210, 78.4190, 'ramanathapuram', 3],
  ['Perunali', 'Ramanathapuram District, Tamil Nadu', 9.2760, 78.3810, 'ramanathapuram', 3],
  ['Pudumadam', 'Ramanathapuram District, Tamil Nadu', 9.2770, 78.9938, 'ramanathapuram', 2],
  ['R.S. Mangalam', 'Ramanathapuram District, Tamil Nadu', 9.6000, 78.8833, 'ramanathapuram', 1, ['Rajasingamangalam', 'RS Mangalam']],
  ['Regunathapuram', 'Ramanathapuram District, Tamil Nadu', 9.3075, 78.8940, 'ramanathapuram', 3],
  ['Sakkarakottai', 'Ramanathapuram District, Tamil Nadu', 9.3568, 78.8170, 'ramanathapuram', 2],
  ['Sayalkudi', 'Ramanathapuram District, Tamil Nadu', 9.1520, 78.4580, 'ramanathapuram', 1],
  ['Sethukarai', 'Ramanathapuram District, Tamil Nadu', 9.2470, 78.8310, 'ramanathapuram', 3],
  ['Sikkal', 'Ramanathapuram District, Tamil Nadu', 9.2225, 78.6435, 'ramanathapuram', 2],
  ['Thangachimadam', 'Ramanathapuram District, Tamil Nadu', 9.2865, 79.2570, 'ramanathapuram', 2],
  ['Thiruppullani', 'Ramanathapuram District, Tamil Nadu', 9.2865, 78.8220, 'ramanathapuram', 2, ['Tiruppullani']],
  ['Thiruvadanai', 'Ramanathapuram District, Tamil Nadu', 9.7760, 78.9100, 'ramanathapuram', 1, ['Tiruvadanai']],
  ['Thondi', 'Ramanathapuram District, Tamil Nadu', 9.7440, 79.0170, 'ramanathapuram', 1],
  ['Uchipuli', 'Ramanathapuram District, Tamil Nadu', 9.2990, 79.0350, 'ramanathapuram', 2],
  ['Valinokkam', 'Ramanathapuram District, Tamil Nadu', 9.1650, 78.6360, 'ramanathapuram', 2],
  ['Vethalai', 'Ramanathapuram District, Tamil Nadu', 9.2775, 79.1000, 'ramanathapuram', 3],
];

const TAMIL_NADU_ENTRIES = [
  // Chennai & surrounding
  ['Chennai', 'Tamil Nadu', 13.0827, 80.2707, 'tamil_nadu', 1, ['Madras', 'MAA']],
  ['Chennai Airport', 'Meenambakkam, Chennai, Tamil Nadu', 12.9941, 80.1709, 'tamil_nadu', 1, ['MAA', 'Meenambakkam Airport']],
  ['Chennai Central Railway Station', 'Chennai, Tamil Nadu', 13.0827, 80.2755, 'tamil_nadu', 1, ['MAS', 'MGR Central']],
  ['Chennai Egmore', 'Chennai, Tamil Nadu', 13.0732, 80.2609, 'tamil_nadu', 2],
  ['Chennai Koyambedu (CMBT)', 'Chennai, Tamil Nadu', 13.0694, 80.2055, 'tamil_nadu', 2, ['CMBT', 'Koyambedu']],
  ['Chennai T. Nagar', 'Chennai, Tamil Nadu', 13.0418, 80.2341, 'tamil_nadu', 2, ['T Nagar']],
  ['Chennai Adyar', 'Chennai, Tamil Nadu', 13.0012, 80.2565, 'tamil_nadu', 2],
  ['Chennai Anna Nagar', 'Chennai, Tamil Nadu', 13.0850, 80.2101, 'tamil_nadu', 2],
  ['Chennai Guindy', 'Chennai, Tamil Nadu', 13.0067, 80.2206, 'tamil_nadu', 2],
  ['Chennai Velachery', 'Chennai, Tamil Nadu', 12.9815, 80.2180, 'tamil_nadu', 2],
  ['Chengalpattu', 'Tamil Nadu', 12.6921, 79.9760, 'tamil_nadu', 1],
  ['Cheyyar', 'Tiruvannamalai District, Tamil Nadu', 12.6606, 79.5419, 'tamil_nadu', 2],
  ['Chennimalai', 'Erode District, Tamil Nadu', 11.1695, 77.6064, 'tamil_nadu', 2],
  ['Cheranmahadevi', 'Tirunelveli District, Tamil Nadu', 8.6869, 77.5624, 'tamil_nadu', 2],
  ['Chettinad', 'Sivaganga District, Tamil Nadu', 10.1715, 78.7916, 'tamil_nadu', 2],
  ['Chidambaram', 'Cuddalore District, Tamil Nadu', 11.3992, 79.6935, 'tamil_nadu', 1],
  ['Coimbatore', 'Tamil Nadu', 11.0168, 76.9558, 'tamil_nadu', 1, ['Kovai', 'CJB']],
  ['Coimbatore Airport', 'Peelamedu, Coimbatore, Tamil Nadu', 11.0300, 77.0434, 'tamil_nadu', 1, ['CJB']],
  ['Coimbatore Junction', 'Coimbatore, Tamil Nadu', 10.9974, 76.9665, 'tamil_nadu', 2],
  ['Coonoor', 'Nilgiris District, Tamil Nadu', 11.3530, 76.7959, 'tamil_nadu', 2],
  ['Courtallam', 'Tenkasi District, Tamil Nadu', 8.9341, 77.2698, 'tamil_nadu', 2, ['Kutralam']],
  ['Cuddalore', 'Tamil Nadu', 11.7480, 79.7714, 'tamil_nadu', 1],

  // Madurai & South TN
  ['Madurai', 'Tamil Nadu', 9.9252, 78.1198, 'tamil_nadu', 1, ['IXM', 'MDU']],
  ['Madurai Airport', 'Madurai, Tamil Nadu', 9.8345, 78.0934, 'tamil_nadu', 1, ['IXM']],
  ['Madurai Junction', 'Madurai, Tamil Nadu', 9.9195, 78.1100, 'tamil_nadu', 1, ['MDU']],
  ['Madurai Mattuthavani (MGR Bus Stand)', 'Madurai, Tamil Nadu', 9.9465, 78.1566, 'tamil_nadu', 2, ['Mattuthavani']],
  ['Madurai Meenakshi Amman Temple', 'Madurai, Tamil Nadu', 9.9195, 78.1193, 'tamil_nadu', 1, ['Meenakshi Temple']],
  ['Madurai Periyar Bus Stand', 'Madurai, Tamil Nadu', 9.9154, 78.1109, 'tamil_nadu', 2],
  ['Madurantakam', 'Chengalpattu District, Tamil Nadu', 12.5094, 79.8851, 'tamil_nadu', 2],
  ['Madhavaram', 'Chennai, Tamil Nadu', 13.1488, 80.2306, 'tamil_nadu', 2],
  ['Madukkarai', 'Coimbatore District, Tamil Nadu', 10.9038, 76.9600, 'tamil_nadu', 2],
  ['Madathukulam', 'Tiruppur District, Tamil Nadu', 10.5625, 77.3489, 'tamil_nadu', 3],

  // A
  ['Alangulam', 'Tenkasi District, Tamil Nadu', 8.8672, 77.4981, 'tamil_nadu', 3],
  ['Ambasamudram', 'Tirunelveli District, Tamil Nadu', 8.7097, 77.4547, 'tamil_nadu', 2],
  ['Ambur', 'Tirupathur District, Tamil Nadu', 12.7905, 78.7166, 'tamil_nadu', 2],
  ['Andipatti', 'Theni District, Tamil Nadu', 10.0014, 77.6197, 'tamil_nadu', 2],
  ['Arakkonam', 'Ranipet District, Tamil Nadu', 13.0844, 79.6704, 'tamil_nadu', 2],
  ['Arani', 'Tiruvannamalai District, Tamil Nadu', 12.6694, 79.2856, 'tamil_nadu', 2],
  ['Arcot', 'Ranipet District, Tamil Nadu', 12.9056, 79.3193, 'tamil_nadu', 2],
  ['Ariyalur', 'Tamil Nadu', 11.1401, 79.0786, 'tamil_nadu', 1],
  ['Aruppukottai', 'Virudhunagar District, Tamil Nadu', 9.5092, 78.0956, 'tamil_nadu', 2],
  ['Attur', 'Salem District, Tamil Nadu', 11.5944, 78.5997, 'tamil_nadu', 2],
  ['Avadi', 'Chennai, Tamil Nadu', 13.1147, 80.1018, 'tamil_nadu', 2],
  ['Avinashi', 'Tiruppur District, Tamil Nadu', 11.1924, 77.2683, 'tamil_nadu', 2],

  // B
  ['Banavaram', 'Ranipet District, Tamil Nadu', 12.9825, 79.5125, 'tamil_nadu', 3],
  ['Bargur', 'Krishnagiri District, Tamil Nadu', 12.5364, 78.3611, 'tamil_nadu', 2],
  ['Batlagundu', 'Dindigul District, Tamil Nadu', 10.1636, 77.7610, 'tamil_nadu', 2],
  ['Bhavani', 'Erode District, Tamil Nadu', 11.4455, 77.6820, 'tamil_nadu', 2],
  ['Bodinayakanur', 'Theni District, Tamil Nadu', 10.0108, 77.3497, 'tamil_nadu', 2],

  // D
  ['Devakottai', 'Sivaganga District, Tamil Nadu', 9.9465, 78.8208, 'tamil_nadu', 2],
  ['Dharapuram', 'Tiruppur District, Tamil Nadu', 10.7383, 77.5322, 'tamil_nadu', 2],
  ['Dharmapuri', 'Tamil Nadu', 12.1211, 78.1582, 'tamil_nadu', 1],
  ['Dindigul', 'Tamil Nadu', 10.3624, 77.9695, 'tamil_nadu', 1],

  // E
  ['Erode', 'Tamil Nadu', 11.3410, 77.7172, 'tamil_nadu', 1],

  // G
  ['Gobichettipalayam', 'Erode District, Tamil Nadu', 11.4549, 77.4366, 'tamil_nadu', 2],
  ['Gudalur', 'Nilgiris District, Tamil Nadu', 11.5030, 76.4912, 'tamil_nadu', 2],
  ['Gudiyatham', 'Vellore District, Tamil Nadu', 12.9445, 78.8732, 'tamil_nadu', 2],
  ['Gummidipoondi', 'Tiruvallur District, Tamil Nadu', 13.4063, 80.1144, 'tamil_nadu', 2],

  // H
  ['Harur', 'Dharmapuri District, Tamil Nadu', 12.0491, 78.4810, 'tamil_nadu', 2],
  ['Hogenakkal', 'Dharmapuri District, Tamil Nadu', 12.1182, 77.7779, 'tamil_nadu', 2],
  ['Hosur', 'Krishnagiri District, Tamil Nadu', 12.7409, 77.8253, 'tamil_nadu', 1],

  // I
  ['Idappadi', 'Salem District, Tamil Nadu', 11.5844, 77.8400, 'tamil_nadu', 2],
  ['Ilayangudi', 'Sivaganga District, Tamil Nadu', 9.6317, 78.6247, 'tamil_nadu', 2],

  // J
  ['Jayankondam', 'Ariyalur District, Tamil Nadu', 11.2130, 79.3660, 'tamil_nadu', 2],

  // K
  ['Kallakurichi', 'Tamil Nadu', 11.7384, 78.9639, 'tamil_nadu', 1],
  ['Kanchipuram', 'Tamil Nadu', 12.8342, 79.7036, 'tamil_nadu', 1, ['Kancheepuram']],
  ['Kanyakumari', 'Tamil Nadu', 8.0883, 77.5385, 'tamil_nadu', 1, ['Kanniyakumari', 'Cape Comorin']],
  ['Karaikudi', 'Sivaganga District, Tamil Nadu', 10.0731, 78.7802, 'tamil_nadu', 1],
  ['Karur', 'Tamil Nadu', 10.9601, 78.0766, 'tamil_nadu', 1],
  ['Kodaikanal', 'Dindigul District, Tamil Nadu', 10.2381, 77.4892, 'tamil_nadu', 1],
  ['Kotagiri', 'Nilgiris District, Tamil Nadu', 11.4214, 76.8617, 'tamil_nadu', 2],
  ['Kovilpatti', 'Thoothukudi District, Tamil Nadu', 9.1731, 77.8689, 'tamil_nadu', 2],
  ['Krishnagiri', 'Tamil Nadu', 12.5186, 78.2137, 'tamil_nadu', 1],
  ['Kulithalai', 'Karur District, Tamil Nadu', 10.9333, 78.4167, 'tamil_nadu', 2],
  ['Kumbakonam', 'Thanjavur District, Tamil Nadu', 10.9617, 79.3881, 'tamil_nadu', 1],

  // L
  ['Lalgudi', 'Tiruchirappalli District, Tamil Nadu', 10.8764, 78.8200, 'tamil_nadu', 2],

  // M
  ['Mahabalipuram', 'Chengalpattu District, Tamil Nadu', 12.6208, 80.1945, 'tamil_nadu', 1, ['Mamallapuram']],
  ['Manamadurai', 'Sivaganga District, Tamil Nadu', 9.6967, 78.4558, 'tamil_nadu', 2],
  ['Manapparai', 'Tiruchirappalli District, Tamil Nadu', 10.6075, 78.4256, 'tamil_nadu', 2],
  ['Mannargudi', 'Tiruvarur District, Tamil Nadu', 10.6660, 79.4508, 'tamil_nadu', 2],
  ['Maraimalai Nagar', 'Chengalpattu District, Tamil Nadu', 12.7931, 80.0252, 'tamil_nadu', 2],
  ['Marthandam', 'Kanyakumari District, Tamil Nadu', 8.3086, 77.2242, 'tamil_nadu', 2],
  ['Mayiladuthurai', 'Tamil Nadu', 11.1018, 79.6524, 'tamil_nadu', 1],
  ['Melur', 'Madurai District, Tamil Nadu', 10.0315, 78.3389, 'tamil_nadu', 2],
  ['Mettupalayam', 'Coimbatore District, Tamil Nadu', 11.2997, 76.9350, 'tamil_nadu', 2],
  ['Mettur', 'Salem District, Tamil Nadu', 11.7863, 77.8008, 'tamil_nadu', 2],

  // N
  ['Nagapattinam', 'Tamil Nadu', 10.7672, 79.8449, 'tamil_nadu', 1],
  ['Nagercoil', 'Kanyakumari District, Tamil Nadu', 8.1833, 77.4119, 'tamil_nadu', 1],
  ['Namakkal', 'Tamil Nadu', 11.2189, 78.1674, 'tamil_nadu', 1],
  ['Neyveli', 'Cuddalore District, Tamil Nadu', 11.5390, 79.4794, 'tamil_nadu', 2],

  // O
  ['Oddanchatram', 'Dindigul District, Tamil Nadu', 10.4836, 77.7524, 'tamil_nadu', 2],
  ['Ooty', 'Nilgiris District, Tamil Nadu', 11.4102, 76.6950, 'tamil_nadu', 1, ['Udhagamandalam', 'Udagamandalam', 'Nilgiris']],

  // P
  ['Palani', 'Dindigul District, Tamil Nadu', 10.4500, 77.5161, 'tamil_nadu', 1],
  ['Palladam', 'Tiruppur District, Tamil Nadu', 10.9927, 77.2869, 'tamil_nadu', 2],
  ['Pallavaram', 'Chennai, Tamil Nadu', 12.9675, 80.1491, 'tamil_nadu', 2],
  ['Panruti', 'Cuddalore District, Tamil Nadu', 11.7745, 79.5529, 'tamil_nadu', 2],
  ['Pattukkottai', 'Thanjavur District, Tamil Nadu', 10.4239, 79.3193, 'tamil_nadu', 2],
  ['Perambalur', 'Tamil Nadu', 11.2342, 78.8820, 'tamil_nadu', 1],
  ['Periyakulam', 'Theni District, Tamil Nadu', 10.1235, 77.5476, 'tamil_nadu', 2],
  ['Perundurai', 'Erode District, Tamil Nadu', 11.2756, 77.5831, 'tamil_nadu', 2],
  ['Pollachi', 'Coimbatore District, Tamil Nadu', 10.6587, 77.0082, 'tamil_nadu', 1],
  ['Poonamallee', 'Chennai, Tamil Nadu', 13.0473, 80.0945, 'tamil_nadu', 2],
  ['Pudukkottai', 'Tamil Nadu', 10.3833, 78.8001, 'tamil_nadu', 1],

  // R (non-Ramanathapuram District places in TN, shown BELOW Ramanathapuram on From)
  ['Rajapalayam', 'Virudhunagar District, Tamil Nadu', 9.4519, 77.5540, 'tamil_nadu', 1],
  ['Ramanathapuram (Coimbatore)', 'Coimbatore, Tamil Nadu', 10.9983, 76.9936, 'tamil_nadu', 3],
  ['Ramapuram', 'Chennai, Tamil Nadu', 13.0318, 80.1818, 'tamil_nadu', 2],
  ['Ranipet', 'Tamil Nadu', 12.9224, 79.3330, 'tamil_nadu', 1],
  ['Rasipuram', 'Namakkal District, Tamil Nadu', 11.4608, 78.1869, 'tamil_nadu', 2],

  // S
  ['Salem', 'Tamil Nadu', 11.6643, 78.1460, 'tamil_nadu', 1],
  ['Sankarankovil', 'Tenkasi District, Tamil Nadu', 9.1726, 77.5422, 'tamil_nadu', 2],
  ['Sattur', 'Virudhunagar District, Tamil Nadu', 9.3540, 77.9219, 'tamil_nadu', 2],
  ['Sholinganallur', 'OMR, Chennai, Tamil Nadu', 12.9010, 80.2279, 'tamil_nadu', 2, ['OMR']],
  ['Sirkazhi', 'Mayiladuthurai District, Tamil Nadu', 11.2414, 79.7366, 'tamil_nadu', 2],
  ['Sivaganga', 'Tamil Nadu', 9.8433, 78.4809, 'tamil_nadu', 1, ['Sivagangai']],
  ['Sivakasi', 'Virudhunagar District, Tamil Nadu', 9.4533, 77.8024, 'tamil_nadu', 1],
  ['Sriperumbudur', 'Kanchipuram District, Tamil Nadu', 12.9675, 79.9419, 'tamil_nadu', 2],
  ['Srirangam', 'Tiruchirappalli District, Tamil Nadu', 10.8625, 78.6897, 'tamil_nadu', 1],
  ['Srivaikuntam', 'Thoothukudi District, Tamil Nadu', 8.6311, 77.9101, 'tamil_nadu', 2],

  // T
  ['Tambaram', 'Chennai, Tamil Nadu', 12.9249, 80.1000, 'tamil_nadu', 1],
  ['Tenkasi', 'Tamil Nadu', 8.9594, 77.3161, 'tamil_nadu', 1],
  ['Thanjavur', 'Tamil Nadu', 10.7870, 79.1378, 'tamil_nadu', 1, ['Tanjore']],
  ['Theni', 'Tamil Nadu', 10.0104, 77.4768, 'tamil_nadu', 1],
  ['Thoothukudi', 'Tamil Nadu', 8.7642, 78.1348, 'tamil_nadu', 1, ['Tuticorin', 'TCR']],
  ['Thoothukudi Airport', 'Thoothukudi, Tamil Nadu', 8.7242, 78.0259, 'tamil_nadu', 2, ['Tuticorin Airport']],
  ['Tindivanam', 'Villupuram District, Tamil Nadu', 12.2300, 79.6500, 'tamil_nadu', 2],
  ['Tiruchendur', 'Thoothukudi District, Tamil Nadu', 8.4945, 78.1297, 'tamil_nadu', 1, ['Thiruchendur']],
  ['Tiruchengode', 'Namakkal District, Tamil Nadu', 11.3790, 77.8944, 'tamil_nadu', 2],
  ['Tiruchirappalli', 'Tamil Nadu', 10.7905, 78.7047, 'tamil_nadu', 1, ['Trichy', 'TRZ', 'Thiruchirappalli']],
  ['Tiruchirappalli Airport', 'Tiruchirappalli, Tamil Nadu', 10.7654, 78.7097, 'tamil_nadu', 1, ['Trichy Airport', 'TRZ']],
  ['Tirunelveli', 'Tamil Nadu', 8.7139, 77.7567, 'tamil_nadu', 1, ['Nellai', 'Thirunelveli']],
  ['Tirupathur', 'Tamil Nadu', 12.4966, 78.5729, 'tamil_nadu', 1],
  ['Tiruppur', 'Tamil Nadu', 11.1085, 77.3411, 'tamil_nadu', 1, ['Tirupur']],
  ['Tiruttani', 'Tiruvallur District, Tamil Nadu', 13.1778, 79.6167, 'tamil_nadu', 2],
  ['Tiruvallur', 'Tamil Nadu', 13.1438, 79.9089, 'tamil_nadu', 1],
  ['Tiruvannamalai', 'Tamil Nadu', 12.2253, 79.0747, 'tamil_nadu', 1, ['Thiruvannamalai']],
  ['Tiruvarur', 'Tamil Nadu', 10.7725, 79.6368, 'tamil_nadu', 1, ['Thiruvarur']],

  // U-Y
  ['Udumalpet', 'Tiruppur District, Tamil Nadu', 10.5881, 77.2478, 'tamil_nadu', 2],
  ['Ulundurpet', 'Kallakurichi District, Tamil Nadu', 11.6908, 79.2917, 'tamil_nadu', 2],
  ['Usilampatti', 'Madurai District, Tamil Nadu', 9.9675, 77.7885, 'tamil_nadu', 2],
  ['Valparai', 'Coimbatore District, Tamil Nadu', 10.3269, 76.9554, 'tamil_nadu', 2],
  ['Vandavasi', 'Tiruvannamalai District, Tamil Nadu', 12.5020, 79.6042, 'tamil_nadu', 2],
  ['Vaniyambadi', 'Tirupathur District, Tamil Nadu', 12.6819, 78.6203, 'tamil_nadu', 2],
  ['Vedaranyam', 'Nagapattinam District, Tamil Nadu', 10.3710, 79.8505, 'tamil_nadu', 2],
  ['Velankanni', 'Nagapattinam District, Tamil Nadu', 10.6819, 79.8437, 'tamil_nadu', 1],
  ['Vellore', 'Tamil Nadu', 12.9165, 79.1325, 'tamil_nadu', 1],
  ['Villupuram', 'Tamil Nadu', 11.9401, 79.4861, 'tamil_nadu', 1, ['Viluppuram']],
  ['Virudhunagar', 'Tamil Nadu', 9.5680, 77.9624, 'tamil_nadu', 1],
  ['Yercaud', 'Salem District, Tamil Nadu', 11.7753, 78.2093, 'tamil_nadu', 2],
];

const INDIA_ENTRIES = [
  // Karnataka
  ['Bengaluru', 'Karnataka, India', 12.9716, 77.5946, 'india', 1, ['Bangalore', 'BLR']],
  ['Bengaluru Airport', 'Devanahalli, Bengaluru, Karnataka, India', 13.1986, 77.7066, 'india', 1, ['Bangalore Airport', 'Kempegowda International Airport', 'BLR']],
  ['Bandipur', 'Karnataka, India', 11.6664, 76.6285, 'india', 2],
  ['Belagavi', 'Karnataka, India', 15.8497, 74.4977, 'india', 2, ['Belgaum']],
  ['Ballari', 'Karnataka, India', 15.1394, 76.9214, 'india', 2, ['Bellary']],
  ['Chikkamagaluru', 'Karnataka, India', 13.3153, 75.7754, 'india', 2, ['Chikmagalur']],
  ['Davanagere', 'Karnataka, India', 14.4644, 75.9218, 'india', 2],
  ['Hampi', 'Karnataka, India', 15.3350, 76.4600, 'india', 2],
  ['Hassan', 'Karnataka, India', 13.0033, 76.1004, 'india', 2],
  ['Hubballi', 'Karnataka, India', 15.3647, 75.1240, 'india', 2, ['Hubli']],
  ['Kalaburagi', 'Karnataka, India', 17.3297, 76.8343, 'india', 2, ['Gulbarga']],
  ['Madikeri', 'Kodagu (Coorg), Karnataka, India', 12.4244, 75.7382, 'india', 2, ['Coorg', 'Mercara']],
  ['Mangaluru', 'Karnataka, India', 12.9141, 74.8560, 'india', 1, ['Mangalore', 'IXE']],
  ['Manipal', 'Udupi, Karnataka, India', 13.3525, 74.7868, 'india', 2],
  ['Mysuru', 'Karnataka, India', 12.2958, 76.6394, 'india', 1, ['Mysore']],
  ['Shivamogga', 'Karnataka, India', 13.9299, 75.5681, 'india', 2, ['Shimoga']],
  ['Tumakuru', 'Karnataka, India', 13.3379, 77.1173, 'india', 2, ['Tumkur']],
  ['Udupi', 'Karnataka, India', 13.3409, 74.7421, 'india', 2],

  // Kerala
  ['Alappuzha', 'Kerala, India', 9.4981, 76.3388, 'india', 2, ['Alleppey']],
  ['Chengannur', 'Kerala, India', 9.3183, 76.6156, 'india', 2],
  ['Ernakulam', 'Kochi, Kerala, India', 9.9816, 76.2999, 'india', 1],
  ['Guruvayur', 'Thrissur, Kerala, India', 10.5940, 76.0369, 'india', 2],
  ['Kannur', 'Kerala, India', 11.8745, 75.3704, 'india', 2],
  ['Kasaragod', 'Kerala, India', 12.4996, 74.9869, 'india', 2],
  ['Kochi', 'Kerala, India', 9.9312, 76.2673, 'india', 1, ['Cochin', 'COK']],
  ['Kochi Airport', 'Nedumbassery, Kochi, Kerala, India', 10.1520, 76.4019, 'india', 1, ['Cochin Airport', 'COK']],
  ['Kollam', 'Kerala, India', 8.8932, 76.6141, 'india', 2, ['Quilon']],
  ['Kottayam', 'Kerala, India', 9.5916, 76.5222, 'india', 2],
  ['Kovalam', 'Thiruvananthapuram, Kerala, India', 8.4004, 76.9787, 'india', 2],
  ['Kozhikode', 'Kerala, India', 11.2588, 75.7804, 'india', 1, ['Calicut', 'CCJ']],
  ['Kumarakom', 'Kottayam, Kerala, India', 9.6175, 76.4301, 'india', 2],
  ['Malappuram', 'Kerala, India', 11.0510, 76.0711, 'india', 2],
  ['Munnar', 'Idukki, Kerala, India', 10.0889, 77.0595, 'india', 1],
  ['Palakkad', 'Kerala, India', 10.7867, 76.6548, 'india', 1, ['Palghat']],
  ['Pathanamthitta', 'Kerala, India', 9.2648, 76.7870, 'india', 2],
  ['Sabarimala', 'Pathanamthitta, Kerala, India', 9.4337, 77.0815, 'india', 1],
  ['Thekkady', 'Idukki, Kerala, India', 9.6031, 77.1615, 'india', 2],
  ['Thiruvananthapuram', 'Kerala, India', 8.5241, 76.9366, 'india', 1, ['Trivandrum', 'TRV']],
  ['Thrissur', 'Kerala, India', 10.5276, 76.2144, 'india', 1, ['Trichur']],
  ['Varkala', 'Thiruvananthapuram, Kerala, India', 8.7379, 76.7163, 'india', 2],
  ['Wayanad', 'Kerala, India', 11.6854, 76.1320, 'india', 2],

  // Puducherry
  ['Auroville', 'Puducherry, India', 12.0070, 79.8107, 'india', 2],
  ['Karaikal', 'Puducherry, India', 10.9254, 79.8380, 'india', 2],
  ['Puducherry', 'Puducherry, India', 11.9416, 79.8083, 'india', 1, ['Pondicherry', 'Pondy']],

  // Andhra Pradesh & Telangana
  ['Amaravati', 'Andhra Pradesh, India', 16.5131, 80.5165, 'india', 2],
  ['Anantapur', 'Andhra Pradesh, India', 14.6819, 77.6006, 'india', 2],
  ['Chittoor', 'Andhra Pradesh, India', 13.2172, 79.1003, 'india', 2],
  ['Eluru', 'Andhra Pradesh, India', 16.7107, 81.0952, 'india', 2],
  ['Guntur', 'Andhra Pradesh, India', 16.3067, 80.4365, 'india', 1],
  ['Hyderabad', 'Telangana, India', 17.3850, 78.4867, 'india', 1, ['HYD']],
  ['Hyderabad Airport', 'Shamshabad, Hyderabad, Telangana, India', 17.2403, 78.4294, 'india', 1, ['HYD', 'Rajiv Gandhi Airport']],
  ['Kadapa', 'Andhra Pradesh, India', 14.4673, 78.8242, 'india', 2],
  ['Kakinada', 'Andhra Pradesh, India', 16.9891, 82.2475, 'india', 2],
  ['Karimnagar', 'Telangana, India', 18.4386, 79.1288, 'india', 2],
  ['Khammam', 'Telangana, India', 17.2473, 80.1514, 'india', 2],
  ['Kurnool', 'Andhra Pradesh, India', 15.8281, 78.0373, 'india', 2],
  ['Nellore', 'Andhra Pradesh, India', 14.4426, 79.9865, 'india', 1],
  ['Nizamabad', 'Telangana, India', 18.6725, 78.0941, 'india', 2],
  ['Ongole', 'Andhra Pradesh, India', 15.5057, 80.0499, 'india', 2],
  ['Rajahmundry', 'Andhra Pradesh, India', 17.0005, 81.8040, 'india', 2],
  ['Ramagundam', 'Telangana, India', 18.7557, 79.4740, 'india', 2],
  ['Secunderabad', 'Telangana, India', 17.4399, 78.4983, 'india', 2],
  ['Srikakulam', 'Andhra Pradesh, India', 18.2949, 83.8938, 'india', 2],
  ['Tirumala', 'Tirupati, Andhra Pradesh, India', 13.6833, 79.3472, 'india', 1],
  ['Tirupati', 'Andhra Pradesh, India', 13.6288, 79.4192, 'india', 1, ['TIR']],
  ['Vijayawada', 'Andhra Pradesh, India', 16.5062, 80.6480, 'india', 1],
  ['Visakhapatnam', 'Andhra Pradesh, India', 17.6868, 83.2185, 'india', 1, ['Vizag', 'VTZ']],
  ['Warangal', 'Telangana, India', 17.9689, 79.5941, 'india', 2],

  // Maharashtra & Goa
  ['Aurangabad', 'Maharashtra, India', 19.8762, 75.3433, 'india', 2, ['Chhatrapati Sambhajinagar']],
  ['Bandra', 'Mumbai, Maharashtra, India', 19.0596, 72.8295, 'india', 2],
  ['Goa (Panaji)', 'Goa, India', 15.4909, 73.8278, 'india', 1, ['Panaji', 'Panjim', 'GOI']],
  ['Kolhapur', 'Maharashtra, India', 16.7050, 74.2433, 'india', 2],
  ['Lonavala', 'Maharashtra, India', 18.7546, 73.4062, 'india', 2],
  ['Madgaon', 'Goa, India', 15.2832, 73.9862, 'india', 2, ['Margao']],
  ['Mahabaleshwar', 'Maharashtra, India', 17.9307, 73.6477, 'india', 2],
  ['Mumbai', 'Maharashtra, India', 19.0760, 72.8777, 'india', 1, ['Bombay', 'BOM']],
  ['Mumbai Airport', 'Sahar, Mumbai, Maharashtra, India', 19.0896, 72.8656, 'india', 1, ['BOM']],
  ['Nagpur', 'Maharashtra, India', 21.1458, 79.0882, 'india', 1],
  ['Nashik', 'Maharashtra, India', 19.9975, 73.7898, 'india', 1],
  ['Navi Mumbai', 'Maharashtra, India', 19.0330, 73.0297, 'india', 2],
  ['Pune', 'Maharashtra, India', 18.5204, 73.8567, 'india', 1, ['PNQ']],
  ['Shirdi', 'Maharashtra, India', 19.7645, 74.4762, 'india', 1],
  ['Solapur', 'Maharashtra, India', 17.6599, 75.9064, 'india', 2],
  ['Thane', 'Maharashtra, India', 19.2183, 72.9781, 'india', 2],
  ['Vasco da Gama', 'Goa, India', 15.3982, 73.8113, 'india', 2],

  // Delhi NCR, North & Central India
  ['Agra', 'Uttar Pradesh, India', 27.1767, 78.0081, 'india', 1],
  ['Ajmer', 'Rajasthan, India', 26.4499, 74.6399, 'india', 2],
  ['Aligarh', 'Uttar Pradesh, India', 27.8974, 78.0880, 'india', 2],
  ['Amritsar', 'Punjab, India', 31.6340, 74.8723, 'india', 1],
  ['Ayodhya', 'Uttar Pradesh, India', 26.7922, 82.1998, 'india', 1],
  ['Banswara', 'Rajasthan, India', 23.5461, 74.4350, 'india', 3],
  ['Bhopal', 'Madhya Pradesh, India', 23.2599, 77.4126, 'india', 1],
  ['Bikaner', 'Rajasthan, India', 28.0229, 73.3119, 'india', 2],
  ['Chandigarh', 'Chandigarh, India', 30.7333, 76.7794, 'india', 1],
  ['Dehradun', 'Uttarakhand, India', 30.3165, 78.0322, 'india', 1],
  ['Delhi', 'Delhi, India', 28.7041, 77.1025, 'india', 1, ['New Delhi', 'DEL']],
  ['New Delhi', 'Delhi, India', 28.6139, 77.2090, 'india', 1, ['Delhi', 'DEL']],
  ['Dharamshala', 'Himachal Pradesh, India', 32.2190, 76.3234, 'india', 2],
  ['Faridabad', 'Haryana, India', 28.4089, 77.3178, 'india', 2],
  ['Ghaziabad', 'Uttar Pradesh, India', 28.6692, 77.4538, 'india', 2],
  ['Gorakhpur', 'Uttar Pradesh, India', 26.7606, 83.3732, 'india', 2],
  ['Gurugram', 'Haryana, India', 28.4595, 77.0266, 'india', 1, ['Gurgaon']],
  ['Gwalior', 'Madhya Pradesh, India', 26.2183, 78.1828, 'india', 2],
  ['Haridwar', 'Uttarakhand, India', 29.9457, 78.1642, 'india', 1],
  ['Indore', 'Madhya Pradesh, India', 22.7196, 75.8577, 'india', 1],
  ['Jabalpur', 'Madhya Pradesh, India', 23.1815, 79.9864, 'india', 2],
  ['Jaipur', 'Rajasthan, India', 26.9124, 75.7873, 'india', 1],
  ['Jaisalmer', 'Rajasthan, India', 26.9157, 70.9083, 'india', 2],
  ['Jalandhar', 'Punjab, India', 31.3260, 75.5762, 'india', 2],
  ['Jammu', 'Jammu & Kashmir, India', 32.7266, 74.8570, 'india', 2],
  ['Jhansi', 'Uttar Pradesh, India', 25.4484, 78.5685, 'india', 2],
  ['Jodhpur', 'Rajasthan, India', 26.2389, 73.0243, 'india', 1],
  ['Kanpur', 'Uttar Pradesh, India', 26.4499, 80.3319, 'india', 1],
  ['Katra', 'Jammu & Kashmir, India', 32.9916, 74.9318, 'india', 2, ['Vaishno Devi']],
  ['Kota', 'Rajasthan, India', 25.2138, 75.8648, 'india', 2],
  ['Leh', 'Ladakh, India', 34.1526, 77.5771, 'india', 2],
  ['Lucknow', 'Uttar Pradesh, India', 26.8467, 80.9462, 'india', 1],
  ['Ludhiana', 'Punjab, India', 30.9010, 75.8573, 'india', 2],
  ['Manali', 'Himachal Pradesh, India', 32.2432, 77.1892, 'india', 2],
  ['Mathura', 'Uttar Pradesh, India', 27.4924, 77.6737, 'india', 2],
  ['Meerut', 'Uttar Pradesh, India', 28.9845, 77.7064, 'india', 2],
  ['Nainital', 'Uttarakhand, India', 29.3919, 79.4542, 'india', 2],
  ['Noida', 'Uttar Pradesh, India', 28.5355, 77.3910, 'india', 1],
  ['Patiala', 'Punjab, India', 30.3398, 76.3869, 'india', 2],
  ['Prayagraj', 'Uttar Pradesh, India', 25.4358, 81.8463, 'india', 1, ['Allahabad']],
  ['Pushkar', 'Rajasthan, India', 26.4897, 74.5511, 'india', 2],
  ['Rampur', 'Uttar Pradesh, India', 28.7983, 79.0220, 'india', 3],
  ['Rishikesh', 'Uttarakhand, India', 30.0869, 78.2676, 'india', 2],
  ['Shimla', 'Himachal Pradesh, India', 31.1048, 77.1734, 'india', 1],
  ['Srinagar', 'Jammu & Kashmir, India', 34.0837, 74.7973, 'india', 1],
  ['Udaipur', 'Rajasthan, India', 24.5854, 73.7125, 'india', 1],
  ['Ujjain', 'Madhya Pradesh, India', 23.1765, 75.7885, 'india', 2],
  ['Varanasi', 'Uttar Pradesh, India', 25.3176, 82.9739, 'india', 1, ['Banaras', 'Kashi']],

  // Gujarat
  ['Ahmedabad', 'Gujarat, India', 23.0225, 72.5714, 'india', 1, ['AMD']],
  ['Bhavnagar', 'Gujarat, India', 21.7645, 72.1519, 'india', 2],
  ['Bhuj', 'Gujarat, India', 23.2420, 69.6669, 'india', 2],
  ['Dwarka', 'Gujarat, India', 22.2442, 68.9685, 'india', 2],
  ['Gandhinagar', 'Gujarat, India', 23.2156, 72.6369, 'india', 2],
  ['Jamnagar', 'Gujarat, India', 22.4707, 70.0577, 'india', 2],
  ['Rajkot', 'Gujarat, India', 22.3039, 70.8022, 'india', 2],
  ['Somnath', 'Gujarat, India', 20.8880, 70.4012, 'india', 2],
  ['Surat', 'Gujarat, India', 21.1702, 72.8311, 'india', 1],
  ['Vadodara', 'Gujarat, India', 22.3072, 73.1812, 'india', 1, ['Baroda']],

  // East & Northeast India
  ['Agartala', 'Tripura, India', 23.8315, 91.2868, 'india', 2],
  ['Aizawl', 'Mizoram, India', 23.7271, 92.7176, 'india', 2],
  ['Asansol', 'West Bengal, India', 23.6739, 86.9524, 'india', 2],
  ['Bankura', 'West Bengal, India', 23.2324, 87.0716, 'india', 3],
  ['Bhubaneswar', 'Odisha, India', 20.2961, 85.8245, 'india', 1],
  ['Bilaspur', 'Chhattisgarh, India', 22.0797, 82.1409, 'india', 2],
  ['Bodh Gaya', 'Bihar, India', 24.6961, 84.9870, 'india', 2],
  ['Cherrapunji', 'Meghalaya, India', 25.2702, 91.7323, 'india', 2],
  ['Cuttack', 'Odisha, India', 20.4625, 85.8830, 'india', 2],
  ['Darjeeling', 'West Bengal, India', 27.0410, 88.2663, 'india', 2],
  ['Dhanbad', 'Jharkhand, India', 23.7957, 86.4304, 'india', 2],
  ['Dibrugarh', 'Assam, India', 27.4728, 94.9120, 'india', 2],
  ['Durgapur', 'West Bengal, India', 23.5204, 87.3119, 'india', 2],
  ['Gangtok', 'Sikkim, India', 27.3389, 88.6065, 'india', 2],
  ['Gaya', 'Bihar, India', 24.7914, 85.0002, 'india', 2],
  ['Guwahati', 'Assam, India', 26.1445, 91.7362, 'india', 1],
  ['Howrah', 'West Bengal, India', 22.5958, 88.2636, 'india', 2],
  ['Imphal', 'Manipur, India', 24.8170, 93.9368, 'india', 2],
  ['Itanagar', 'Arunachal Pradesh, India', 27.0844, 93.6053, 'india', 2],
  ['Jamshedpur', 'Jharkhand, India', 22.8046, 86.2029, 'india', 2],
  ['Kohima', 'Nagaland, India', 25.6751, 94.1086, 'india', 2],
  ['Kolkata', 'West Bengal, India', 22.5726, 88.3639, 'india', 1, ['Calcutta', 'CCU']],
  ['Madhubani', 'Bihar, India', 26.3537, 86.0715, 'india', 3],
  ['Muzaffarpur', 'Bihar, India', 26.1209, 85.3647, 'india', 2],
  ['Patna', 'Bihar, India', 25.5941, 85.1376, 'india', 1],
  ['Port Blair', 'Andaman & Nicobar Islands, India', 11.6234, 92.7265, 'india', 2],
  ['Puri', 'Odisha, India', 19.8135, 85.8312, 'india', 2],
  ['Raipur', 'Chhattisgarh, India', 21.2514, 81.6296, 'india', 1],
  ['Ramgarh', 'Jharkhand, India', 23.6305, 85.5150, 'india', 3],
  ['Ranchi', 'Jharkhand, India', 23.3441, 85.3096, 'india', 1],
  ['Rourkela', 'Odisha, India', 22.2604, 84.8536, 'india', 2],
  ['Shillong', 'Meghalaya, India', 25.5788, 91.8933, 'india', 2],
  ['Siliguri', 'West Bengal, India', 26.7271, 88.3953, 'india', 2],
];

function hydrate([name, subtitle, latitude, longitude, region, priority, aliases = []]) {
  return {
    placeId: `local:${region}:${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: name,
    subtitle,
    description: `${name}, ${subtitle}`,
    region,
    priority,
    aliases,
    titleLower: name.toLowerCase(),
    aliasesLower: aliases.map((alias) => alias.toLowerCase()),
    place: {
      address: `${name}, ${subtitle}`,
      latitude,
      longitude,
    },
  };
}

export const INDIAN_LOCATIONS = [
  ...RAMANATHAPURAM_ENTRIES,
  ...TAMIL_NADU_ENTRIES,
  ...INDIA_ENTRIES,
].map(hydrate);

export function normalizeQuery(query) {
  return String(query || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Scores how closely `title` (and optional `aliases`) matches a query prefix.
 * Lower score is better; returns `null` when it should not match strict prefix search.
 *
 *   0 = exact title match
 *   1 = title starts with query
 *   2 = alias exact match or starts with query
 */
export function strictPrefixMatchScore(queryLower, title, aliases = []) {
  if (!queryLower) return null;
  const titleLower = String(title || '').trim().toLowerCase();
  if (titleLower === queryLower) return 0;
  if (titleLower.startsWith(queryLower)) return 1;

  for (const alias of aliases) {
    const aliasLower = String(alias || '').trim().toLowerCase();
    if (aliasLower === queryLower || aliasLower.startsWith(queryLower)) return 2;
  }

  return null;
}

/**
 * Broader match score used when ranking remote (Nominatim / Google Places) hits
 * alongside local catalog hits.
 *
 *   0 = exact title match
 *   1 = title starts with query
 *   2 = alias starts with query
 *   3 = a word in title starts with query
 *   4 = title/description contains query
 */
export function rankMatchScore(queryLower, title, aliases = [], description = '') {
  const strict = strictPrefixMatchScore(queryLower, title, aliases);
  if (strict !== null) return strict;

  const titleLower = String(title || '').trim().toLowerCase();
  const words = titleLower.split(/[\s,()/\-.]+/).filter(Boolean);
  if (words.some((word) => word.startsWith(queryLower))) return 3;
  if (titleLower.includes(queryLower)) return 4;
  if (String(description || '').toLowerCase().includes(queryLower)) return 5;
  return 6;
}

/**
 * Numeric priority rank for a region based on search mode.
 *
 * - mode === 'pickup' (From Location):
 *     Ramanathapuram District (0) -> Tamil Nadu (1) -> India (2)
 * - mode === 'destination' (To Location):
 *     Tamil Nadu incl. Ramanathapuram (0) -> India (1)
 */
export function regionRank(region, mode = 'destination') {
  if (mode === 'pickup') {
    if (region === 'ramanathapuram') return 0;
    if (region === 'tamil_nadu') return 1;
    return 2;
  }
  if (region === 'ramanathapuram' || region === 'tamil_nadu') return 0;
  return 1;
}

/**
 * Instant, real-time strict prefix search over the curated local catalog.
 *
 * Always prioritizes:
 *   - From (`mode: 'pickup'`): Ramanathapuram District first, then Tamil Nadu, then India.
 *   - To (`mode: 'destination'`): Tamil Nadu first (including Ramanathapuram), then India.
 */
export function searchLocalLocations(query, { mode = 'destination', limit = 25 } = {}) {
  const queryLower = normalizeQuery(query);
  if (!queryLower) return [];

  const scored = [];
  for (const entry of INDIAN_LOCATIONS) {
    const matchScore = strictPrefixMatchScore(queryLower, entry.titleLower, entry.aliasesLower);
    if (matchScore === null) continue;
    scored.push({
      entry,
      rRank: regionRank(entry.region, mode),
      matchScore,
    });
  }

  scored.sort((a, b) => {
    if (a.rRank !== b.rRank) return a.rRank - b.rRank;
    if (a.matchScore !== b.matchScore) return a.matchScore - b.matchScore;
    if (a.entry.priority !== b.entry.priority) return a.entry.priority - b.entry.priority;
    return a.entry.title.localeCompare(b.entry.title);
  });

  return scored.slice(0, limit).map(({ entry }) => ({
    placeId: entry.placeId,
    title: entry.title,
    subtitle: entry.subtitle,
    description: entry.description,
    region: entry.region,
    priority: entry.priority,
    aliases: entry.aliases,
    place: entry.place,
  }));
}

/**
 * Classifies an arbitrary suggestion (e.g. from Nominatim or Google Places)
 * into 'ramanathapuram' | 'tamil_nadu' | 'india' using polygon check + address text.
 */
export function classifyRegion({ latitude, longitude, text = '', addressDetails = null }, isInRamnadFn) {
  const textLower = String(text || '').toLowerCase();
  const district = String(addressDetails?.state_district || addressDetails?.county || '').toLowerCase();
  const state = String(addressDetails?.state || '').toLowerCase();

  const hasCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
  if (hasCoords && typeof isInRamnadFn === 'function' && isInRamnadFn({ latitude, longitude })) {
    return 'ramanathapuram';
  }
  if (
    (district.includes('ramanathapuram') || district.includes('ramnad')) &&
    (!state || state.includes('tamil nadu'))
  ) {
    return 'ramanathapuram';
  }
  if (state.includes('tamil nadu') || textLower.includes('tamil nadu')) {
    return 'tamil_nadu';
  }
  return 'india';
}

/**
 * Merges and ranks local + remote suggestions according to region priority and
 * prefix matching, removing duplicates.
 */
export function mergeAndRankSuggestions(query, localItems, remoteItems, { mode = 'destination', limit = 25 } = {}) {
  const queryLower = normalizeQuery(query);
  const seen = new Set();
  const combined = [];

  function addItem(item, isLocal) {
    if (!item || !item.title) return;
    const normTitle = item.title.trim().toLowerCase();
    const normSubtitleHead = String(item.subtitle || '').split(',')[0].trim().toLowerCase();
    const dedupeKey = `${normTitle}|${item.region}|${normSubtitleHead}`;
    // Also skip exact title + region duplicates from remote when local already has a crisp entry.
    const titleRegionKey = `${normTitle}|${item.region}`;
    if (seen.has(dedupeKey) || (!isLocal && seen.has(titleRegionKey))) return;

    seen.add(dedupeKey);
    if (isLocal) seen.add(titleRegionKey);

    combined.push({
      item,
      rRank: regionRank(item.region || 'india', mode),
      matchScore: rankMatchScore(queryLower, item.title, item.aliases || [], item.description || item.subtitle),
      localBoost: isLocal ? 0 : 1,
      priority: Number.isFinite(item.priority) ? item.priority : 4,
    });
  }

  for (const item of localItems || []) addItem(item, true);
  for (const item of remoteItems || []) addItem(item, false);

  combined.sort((a, b) => {
    if (a.rRank !== b.rRank) return a.rRank - b.rRank;
    if (a.matchScore !== b.matchScore) return a.matchScore - b.matchScore;
    if (a.localBoost !== b.localBoost) return a.localBoost - b.localBoost;
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.item.title.localeCompare(b.item.title);
  });

  return combined.slice(0, limit).map((entry) => entry.item);
}
