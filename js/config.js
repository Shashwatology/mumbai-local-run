/* Local Rush — data: lines, stations, runners, tuning. */
(function (global) {
  'use strict';

  var LINES = {
    central: {
      id: 'central',
      nameDv: 'मध्य', nameEn: 'CENTRAL',
      fromDv: 'कल्याण', fromEn: 'KALYAN',
      toDv: 'मुंबई छ.जं.', toEn: 'CSMT',
      fare: 20,
      // Real Central main line order, Kalyan Jn → CSMT.
      stations: [
        ['कल्याण जं.', 'KALYAN JN'],
        ['ठाकुर्ली', 'THAKURLI'],
        ['डोंबिवली', 'DOMBIVLI'],
        ['कोपर', 'KOPAR'],
        ['दिवा जं.', 'DIVA JN'],
        ['मुंब्रा', 'MUMBRA'],
        ['कळवा', 'KALWA'],
        ['ठाणे', 'THANE'],
        ['मुलुंड', 'MULUND'],
        ['नाहूर', 'NAHUR'],
        ['भांडुप', 'BHANDUP'],
        ['कांजुरमार्ग', 'KANJURMARG'],
        ['विक्रोळी', 'VIKHROLI'],
        ['घाटकोपर', 'GHATKOPAR'],
        ['विद्याविहार', 'VIDYAVIHAR'],
        ['कुर्ला', 'KURLA'],
        ['सायन', 'SION'],
        ['माटुंगा', 'MATUNGA'],
        ['दादर', 'DADAR'],
        ['परळ', 'PAREL'],
        ['करी रोड', 'CURREY ROAD'],
        ['चिंचपोकळी', 'CHINCHPOKLI'],
        ['भायखळा', 'BYCULLA'],
        ['सँडहर्स्ट रोड', 'SANDHURST RD'],
        ['मशीद', 'MASJID'],
        ['मुंबई छ.जं.', 'CSMT']
      ],
      // far → near scenery bias
      scenery: ['mill', 'slum', 'tank', 'palm', 'block', 'mill', 'wire', 'block', 'slum', 'tower']
    },
    western: {
      id: 'western',
      nameDv: 'पश्चिम', nameEn: 'WESTERN',
      fromDv: 'विरार', fromEn: 'VIRAR',
      toDv: 'चर्चगेट', toEn: 'CHURCHGATE',
      fare: 25,
      stations: [
        ['विरार', 'VIRAR'],
        ['नालासोपारा', 'NALLASOPARA'],
        ['वसई रोड', 'VASAI ROAD'],
        ['नायगाव', 'NAIGAON'],
        ['भाईंदर', 'BHAYANDAR'],
        ['मीरा रोड', 'MIRA ROAD'],
        ['दहिसर', 'DAHISAR'],
        ['बोरिवली', 'BORIVALI'],
        ['कांदिवली', 'KANDIVALI'],
        ['मालाड', 'MALAD'],
        ['गोरेगाव', 'GOREGAON'],
        ['जोगेश्वरी', 'JOGESHWARI'],
        ['अंधेरी', 'ANDHERI'],
        ['विले पार्ले', 'VILE PARLE'],
        ['सांताक्रूझ', 'SANTACRUZ'],
        ['खार रोड', 'KHAR ROAD'],
        ['वांद्रे', 'BANDRA'],
        ['माहीम', 'MAHIM'],
        ['माटुंगा रोड', 'MATUNGA RD'],
        ['दादर', 'DADAR'],
        ['प्रभादेवी', 'PRABHADEVI'],
        ['लोअर परेल', 'LOWER PAREL'],
        ['महालक्ष्मी', 'MAHALAXMI'],
        ['मुंबई सेंट्रल', 'MUMBAI CENTRAL'],
        ['ग्रँट रोड', 'GRANT ROAD'],
        ['चर्नी रोड', 'CHARNI ROAD'],
        ['मरीन लाईन्स', 'MARINE LINES'],
        ['चर्चगेट', 'CHURCHGATE']
      ],
      scenery: ['tower', 'block', 'palm', 'sea', 'block', 'tower', 'palm', 'mill', 'block', 'sea']
    },
    harbour: {
      id: 'harbour',
      nameDv: 'हार्बर', nameEn: 'HARBOUR',
      fromDv: 'पनवेल', fromEn: 'PANVEL',
      toDv: 'मुंबई छ.जं.', toEn: 'CSMT',
      fare: 20,
      stations: [
        ['पनवेल', 'PANVEL'],
        ['खांदेश्वर', 'KHANDESHWAR'],
        ['मानसरोवर', 'MANSAROVAR'],
        ['खारघर', 'KHARGHAR'],
        ['बेलापूर', 'BELAPUR CBD'],
        ['सीवूड्स', 'SEAWOODS'],
        ['नेरूळ', 'NERUL'],
        ['जुईनगर', 'JUINAGAR'],
        ['सानपाडा', 'SANPADA'],
        ['वाशी', 'VASHI'],
        ['मानखुर्द', 'MANKHURD'],
        ['गोवंडी', 'GOVANDI'],
        ['चेंबूर', 'CHEMBUR'],
        ['टिळक नगर', 'TILAK NAGAR'],
        ['कुर्ला', 'KURLA'],
        ['चुनाभट्टी', 'CHUNABHATTI'],
        ['जी.टी.बी. नगर', 'GTB NAGAR'],
        ['वडाळा रोड', 'VADALA ROAD'],
        ['शिवडी', 'SEWRI'],
        ['कॉटन ग्रीन', 'COTTON GREEN'],
        ['रे रोड', 'REAY ROAD'],
        ['डॉकयार्ड रोड', 'DOCKYARD RD'],
        ['सँडहर्स्ट रोड', 'SANDHURST RD'],
        ['मशीद', 'MASJID'],
        ['मुंबई छ.जं.', 'CSMT']
      ],
      scenery: ['mangrove', 'refinery', 'block', 'creek', 'mangrove', 'block', 'refinery', 'creek', 'slum', 'block']
    }
  };

  var CHARACTERS = [
    {
      id: 'aarav', name: 'AARAV', role: 'कॉलेज',
      skin: '#8a5a3b', skinShade: '#6f4529',
      hair: '#141018', shirt: '#2f6f8f', shirtShade: '#22546d',
      pant: '#26303c', shoe: '#e8e2d4', accent: '#f0b64a',
      bag: '#7c3f2a', bagShade: '#5d2c1d', trail: 'bag', headphones: true
    },
    {
      id: 'meera', name: 'MEERA', role: 'ऑफिस',
      skin: '#a5714c', skinShade: '#8a5a38',
      hair: '#1b1216', shirt: '#b8452f', shirtShade: '#8f3222',
      pant: '#2b2f4a', shoe: '#2a2226', accent: '#f2d06b',
      bag: '#c9a227', bagShade: '#a4821a', trail: 'dupatta', headphones: false
    },
    {
      id: 'bunty', name: 'BUNTY', role: 'चहावाला',
      skin: '#7a4a2c', skinShade: '#5f3820',
      hair: '#0f0d10', shirt: '#d9d2c3', shirtShade: '#b7b0a2',
      pant: '#3d3a33', shoe: '#8c6a3f', accent: '#d9552f',
      bag: '#4a5a3a', bagShade: '#37452b', trail: 'towel', headphones: false
    }
  ];

  var TUNE = {
    laneX: 2.55,          // lane spacing in world units
    playerZ: 7.2,
    camHeight: 3.05,
    camSwayMax: 0.55,
    horizon: 0.40,        // fraction of canvas height
    focal: 0.46,          // × canvas width, adjusted for aspect
    startSpeed: 17,
    maxSpeed: 41,
    accel: 0.32,          // units/s per second
    gravity: 34,
    jumpV: 12.6,
    slideTime: 0.62,
    laneLerp: 9.5,
    stationEvery: 780,    // world units between stations
    playerHalfW: 0.42,
    playerH: 1.75,
    playerSlideH: 0.85
  };

  var PALETTES = {
    central: {
      sky: ['#0e1a29', '#2b4055', '#b8703c'],
      sun: '#ffd39a',
      far: '#22303f', near: '#15202b',
      ground: ['#241f19', '#0d0c0a'],
      ballast: '#463d33', rail: '#e2e9ee',
      fog: 'rgba(126,112,102,0.42)', tint: 'rgba(255,148,66,0.07)'
    },
    western: {
      sky: ['#0c1728', '#28384f', '#a4584e'],
      sun: '#ffbb84',
      far: '#233246', near: '#16202e',
      ground: ['#231f19', '#0c0b0a'],
      ballast: '#443b33', rail: '#e4eaef',
      fog: 'rgba(112,106,118,0.42)', tint: 'rgba(255,110,80,0.08)'
    },
    harbour: {
      sky: ['#0d1d22', '#2a4240', '#ac9058'],
      sun: '#ffe6ae',
      far: '#243634', near: '#172422',
      ground: ['#211f18', '#0b0b09'],
      ballast: '#423e30', rail: '#e0e7e2',
      fog: 'rgba(104,118,108,0.42)', tint: 'rgba(255,214,138,0.06)'
    }
  };

  var U = {
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    rand: function (a, b) { return a + Math.random() * (b - a); },
    pick: function (arr) { return arr[(Math.random() * arr.length) | 0]; },
    hash: function (n) {
      var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    },
    ease: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  };

  global.LR = { LINES: LINES, CHARACTERS: CHARACTERS, TUNE: TUNE, PALETTES: PALETTES, U: U };
})(window);
