import fs from 'fs';
import path from 'path';

const CSV_PATH = path.resolve(process.cwd(), 'public/assets/aistudio/EAFC26-Men_7bb6e51a.csv');
const OUT_PATH = path.resolve(process.cwd(), 'public/data/database.json');

function parseCSVLine(line) {
  const res = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
    } else if (ch === ',' && !inQ) {
      res.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  res.push(cur);
  return res;
}

function posToGroup(pos) {
  if (pos === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos)) return 'DEF';
  if (['CDM', 'CM', 'CAM', 'LM', 'RM'].includes(pos)) return 'MID';
  return 'FWD';
}

function calcMarketValueM(ovr, age) {
  let base = Math.pow(Math.max(1, ovr - 52), 2.15) * 0.045;
  if (age <= 23) base *= 1.35;
  else if (age <= 27) base *= 1.15;
  else if (age >= 33) base *= 0.45;
  else if (age >= 30) base *= 0.72;
  return Math.max(0.2, Math.round(base * 10) / 10);
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const CLUB_PALETTES = [
  ['#C8102E', '#F6EB61'],
  ['#004170', '#DA291C'],
  ['#1B458F', '#D4AF37'],
  ['#DC052D', '#FFFFFF'],
  ['#00529F', '#FEBE10'],
  ['#A50044', '#004D98'],
  ['#6CABDD', '#1C2C5B'],
  ['#EF0107', '#FFFFFF'],
  ['#034694', '#DBA111'],
  ['#006633', '#FFFFFF'],
  ['#FDE100', '#000000'],
  ['#E30613', '#1D1D1B'],
  ['#800020', '#D4AF37'],
  ['#008C45', '#CD212A'],
  ['#241F20', '#D4AF37'],
];

function hashColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return CLUB_PALETTES[h % CLUB_PALETTES.length];
}

// 20 European + 2 CSV Asian leagues
const CSV_LEAGUE_CONFIG = [
  // Europe (20)
  { csvName: 'Premier League', id: 'eng-pl', nameAr: 'الدوري الإنجليزي الممتاز', countryAr: 'إنجلترا', continent: 'europe', tier: 1 },
  { csvName: 'LALIGA EA SPORTS', id: 'esp-laliga', nameAr: 'الدوري الإسباني (لا ليغا)', countryAr: 'إسبانيا', continent: 'europe', tier: 1 },
  { csvName: 'Serie A Enilive', id: 'ita-seriea', nameAr: 'الدوري الإيطالي (سيري آ)', countryAr: 'إيطاليا', continent: 'europe', tier: 1 },
  { csvName: 'Bundesliga', id: 'ger-bundesliga', nameAr: 'الدوري الألماني (بوندسليغا)', countryAr: 'ألمانيا', continent: 'europe', tier: 1 },
  { csvName: "Ligue 1 McDonald's", id: 'fra-ligue1', nameAr: 'الدوري الفرنسي (ليغ 1)', countryAr: 'فرنسا', continent: 'europe', tier: 1 },
  { csvName: 'Liga Portugal', id: 'por-liga', nameAr: 'الدوري البرتغالي الممتاز', countryAr: 'البرتغال', continent: 'europe', tier: 1 },
  { csvName: 'Eredivisie', id: 'ned-eredivisie', nameAr: 'الدوري الهولندي الممتاز', countryAr: 'هولندا', continent: 'europe', tier: 1 },
  { csvName: 'Trendyol Süper Lig', id: 'tur-superlig', nameAr: 'الدوري التركي الممتاز', countryAr: 'تركيا', continent: 'europe', tier: 1 },
  { csvName: '1A Pro League', id: 'bel-proleague', nameAr: 'الدوري البلجيكي الممتاز', countryAr: 'بلجيكا', continent: 'europe', tier: 2 },
  { csvName: 'Scottish Prem', id: 'sco-prem', nameAr: 'الدوري الإسكتلندي الممتاز', countryAr: 'إسكتلندا', continent: 'europe', tier: 2 },
  { csvName: 'Ö. Bundesliga', id: 'aut-bundesliga', nameAr: 'الدوري النمساوي الممتاز', countryAr: 'النمسا', continent: 'europe', tier: 2 },
  { csvName: 'Brack Super League', id: 'sui-superleague', nameAr: 'الدوري السويسري الممتاز', countryAr: 'سويسرا', continent: 'europe', tier: 2 },
  { csvName: '3F Superliga', id: 'den-superliga', nameAr: 'الدوري الدنماركي الممتاز', countryAr: 'الدنمارك', continent: 'europe', tier: 2 },
  { csvName: 'Eliteserien', id: 'nor-eliteserien', nameAr: 'الدوري النرويجي الممتاز', countryAr: 'النرويج', continent: 'europe', tier: 2 },
  { csvName: 'Allsvenskan', id: 'swe-allsvenskan', nameAr: 'الدوري السويدي الممتاز', countryAr: 'السويد', continent: 'europe', tier: 2 },
  { csvName: 'PKO BP Ekstraklasa', id: 'pol-ekstraklasa', nameAr: 'الدوري البولندي الممتاز', countryAr: 'بولندا', continent: 'europe', tier: 2 },
  { csvName: 'SUPERLIGA', id: 'rou-superliga', nameAr: 'الدوري الروماني الممتاز', countryAr: 'رومانيا', continent: 'europe', tier: 2 },
  { csvName: 'EFL Championship', id: 'eng-champ', nameAr: 'دوري التشامبيونشيب الإنجليزي', countryAr: 'إنجلترا', continent: 'europe', tier: 2 },
  { csvName: 'Bundesliga 2', id: 'ger-bundesliga2', nameAr: 'الدوري الألماني الدرجة الثانية', countryAr: 'ألمانيا', continent: 'europe', tier: 2 },
  { csvName: 'LALIGA HYPERMOTION', id: 'esp-laliga2', nameAr: 'الدوري الإسباني الدرجة الثانية', countryAr: 'إسبانيا', continent: 'europe', tier: 2 },
  // Asia from CSV (2 full + Al Ain from United Emirates League)
  { csvName: 'ROSHN Saudi League', id: 'ksa-roshn', nameAr: 'دوري روشن السعودي', countryAr: 'السعودية', continent: 'asia', tier: 1 },
  { csvName: 'K League 1', id: 'kor-kleague1', nameAr: 'الدوري الكوري الجنوبي (K1)', countryAr: 'كوريا الجنوبية', continent: 'asia', tier: 2 },
];

const ARABIC_CLUB_MAP = {
  'Real Madrid': 'ريال مدريد',
  'FC Barcelona': 'برشلونة',
  'Atlético de Madrid': 'أتلتيكو مدريد',
  'Athletic Club': 'أتلتيك بلباو',
  'Real Sociedad': 'ريال سوسيداد',
  'Villarreal CF': 'فياريال',
  'Real Betis': 'ريال بيتيس',
  'Sevilla FC': 'إشبيلية',
  'Valencia CF': 'فالنسيا',
  'Liverpool': 'ليفربول',
  'Manchester City': 'مانشستر سيتي',
  'Arsenal': 'أرسنال',
  'Chelsea': 'تشيلسي',
  'Man Utd': 'مانشستر يونايتد',
  'Tottenham Hotspur': 'توتنهام هوتسبير',
  'Newcastle Utd': 'نيوكاسل يونايتد',
  'Aston Villa': 'أستون فيلا',
  'Paris SG': 'باريس سان جيرمان',
  'Olympique de Marseille': 'أولمبيك مرسيليا',
  'AS Monaco': 'موناكو',
  'Olympique Lyonnais': 'أولمبيك ليون',
  'LOSC Lille': 'ليل',
  'FC Bayern München': 'بايرن ميونخ',
  'Borussia Dortmund': 'بوروسيا دورتموند',
  'Leverkusen': 'باير ليفركوزن',
  'RB Leipzig': 'آر بي لايبزيغ',
  'Lombardia FC': 'إنتر ميلان',
  'Milano FC': 'إيه سي ميلان',
  'Juventus': 'يوفنتوس',
  'SSC Napoli': 'نابولي',
  'AS Roma': 'روما',
  'Latium': 'لاتسيو',
  'Atalanta': 'أتالانتا',
  'Fiorentina': 'فيورنتينا',
  'SL Benfica': 'بنفيكا',
  'FC Porto': 'بورتو',
  'Sporting CP': 'سبورتينغ لشبونة',
  'Ajax': 'أياكس أمستردام',
  'PSV': 'آيندهوفن',
  'Feyenoord': 'فينورد',
  'Galatasaray': 'غلطة سراي',
  'Fenerbahçe': 'فنربخشة',
  'Beşiktaş': 'بشكتاش',
  'Celtic': 'سيلتيك',
  'Rangers': 'رينجرز',
  'Al Hilal': 'الهلال',
  'Al Nassr': 'النصر',
  'Al Ittihad': 'الاتحاد',
  'Al Ahli': 'الأهلي السعودي',
  'Al Qadsiah': 'القادسية',
  'Al Shabab': 'الشباب',
  'Al Ettifaq': 'الاتفاق',
  'Al Taawoun': 'التعاون',
  'Al Fateh': 'الفتح',
  'Al Fayha': 'الفيحاء',
  'Al Raed': 'الرائد',
  'Al Khaleej': 'الخليج',
  'Damac FC': 'ضمك',
  'Al Wehda': 'الوحدة',
  'Al Riyadh': 'الرياض',
  'Al Okhdood': 'الأخدود',
  'Al Orobah': 'العروبة',
  'Al Kholood': 'الخلود',
  'Al Ain FC': 'العين الإماراتي',
  'Ulsan HD': 'أولسان إتش دي',
  'Jeonbuk Hyundai Motors': 'جيونبوك هيونداي',
  'FC Seoul': 'إف سي سيول',
  'Pohang Steelers': 'بوهانغ ستيلرز',
};

function makeCustomPlayer(id, name, pos, ovr, age, nat, overrides = {}) {
  const g = posToGroup(pos);
  const base = ovr - 2;
  const pac = overrides.pac ?? (g === 'GK' ? ovr : Math.min(95, Math.max(45, base + ((id.charCodeAt(0) % 11) - 4))));
  const sho = overrides.sho ?? (g === 'FWD' ? ovr : g === 'MID' ? base - 4 : g === 'GK' ? ovr - 2 : base - 22);
  const pas = overrides.pas ?? (g === 'MID' ? ovr : base - 4);
  const dri = overrides.dri ?? (g === 'FWD' || g === 'MID' ? ovr - 1 : g === 'GK' ? ovr : base - 8);
  const def = overrides.def ?? (g === 'DEF' ? ovr : g === 'MID' ? base - 10 : 38);
  const phy = overrides.phy ?? Math.min(92, Math.max(55, base + 1));
  const valueM = calcMarketValueM(ovr, age);
  return {
    id,
    name,
    ovr,
    pos,
    posGroup: g,
    age,
    nat,
    pac,
    sho,
    pas,
    dri,
    def,
    phy,
    foot: 'Right',
    valueM,
    wageK: Math.max(2, Math.round(ovr * 1.1 - 55)),
  };
}

function buildClubSquad(clubId, nat, baseOvr, stars) {
  const squad = [];
  const usedPositions = new Set();
  stars.forEach((s, idx) => {
    squad.push(makeCustomPlayer(`${clubId}-p${idx + 1}`, s[0], s[1], s[2], s[3], s[4] || nat));
    usedPositions.add(s[1]);
  });

  // Auto-fill realistic squad template up to 18 players
  const template = [
    ['GK', -1], ['GK', -5],
    ['CB', -1], ['CB', -2], ['LB', -2], ['RB', -2], ['CB', -4],
    ['CDM', -1], ['CM', -1], ['CM', -3], ['CAM', -2], ['LM', -3], ['RM', -3],
    ['LW', -2], ['RW', -2], ['ST', -1], ['ST', -4], ['CM', -5],
  ];

  const firstNamesByNat = {
    Egypt: ['أحمد', 'محمد', 'عمر', 'كريم', 'يوسف', 'مصطفى', 'طارق', 'إبراهيم', 'حسام', 'محمود', 'خالد', 'رامي', 'زياد', 'مروان'],
    Morocco: ['أشرف', 'يوسف', 'سفيان', 'حكيم', 'أمين', 'بدر', 'أنس', 'زكريا', 'عزالدين', 'نايف', 'بلال', 'إلياس', 'مهدي', 'رضا'],
    Tunisia: ['ياسين', 'أنيس', 'إلياس', 'سيف', 'منتصر', 'عيسى', 'وجدي', 'فرجاني', 'علي', 'حمزة', 'بشير', 'نادر', 'فراس', 'حسام'],
    Algeria: ['رياض', 'يوسف', 'إسلام', 'سفيان', 'بغداد', 'عيسى', 'رامي', 'حسام', 'أمير', 'زين الدين', 'محمد', 'فارس', 'نبيل', 'إسماعيل'],
    'South Africa': ['Percy', 'Themba', 'Ronwen', 'Teboho', 'Lyle', 'Evidence', 'Aubrey', 'Khuliso', 'Sphephelo', 'Grant', 'Sipho', 'Thapelo'],
    UAE: ['علي', 'خلفان', 'سلطان', 'طحنون', 'خالد', 'يحيى', 'ماجد', 'حارب', 'عبدالله', 'فهد', 'كايو', 'فابيو'],
    Qatar: ['أكرم', 'المعز', 'حسن', 'بيدرو', 'طارق', 'همام', 'عبدالكريم', 'جاسم', 'مشعل', 'سعد', 'إسماعيل', 'يوسف'],
    Japan: ['Yuya', 'Hiroki', 'Takahiro', 'Kento', 'Shogo', 'Daichi', 'Ryo', 'Koji', 'Yuta', 'Keita', 'Shuhei', 'Ryota'],
  };
  const lastNamesByNat = {
    Egypt: ['فتحي', 'عادل', 'حمدي', 'توفيق', 'سالم', 'جابر', 'ربيع', 'شريف', 'محسن', 'كمال', 'نادر', 'صلاح', 'جمال', 'عبدالمنعم'],
    Morocco: ['عطية', 'رحيمي', 'أمرابط', 'الزنيتي', 'بانون', 'حريمات', 'زحزوح', 'داري', 'نصيري', 'تيسودالي', 'مليحي', 'خنوس'],
    Tunisia: ['مرياح', 'الطالبي', 'السخيري', 'العيدوني', 'بن رمضان', 'الجزيري', 'كشريدة', 'الجبالي', 'مساكني', 'بن سليمان', 'تقّا', 'شعلالي'],
    Algeria: ['بن ناصر', 'بلعيد', 'عطال', 'بن سبعيني', 'زرقان', 'عمورة', 'شعيبي', 'توقاي', 'غويري', 'محرز', 'مندي', 'قدور'],
    'South Africa': ['Tau', 'Zwane', 'Williams', 'Mokoena', 'Foster', 'Makgopa', 'Modiba', 'Mudau', 'Sithole', 'Kekana', 'Mvala', 'Rayners'],
    UAE: ['مبخوت', 'عيسى', 'الغساني', 'زعابي', 'حساني', 'جمال', 'إدريس', 'برمان', 'عبدالرحمن', 'البلوشي', 'سهيل', 'عباس'],
    Qatar: ['عفيف', 'علي', 'الهيدوس', 'سلمان', 'الراوي', 'برشم', 'ميغيل', 'حاتم', 'جابر', 'معين', 'مختار', 'أحمد'],
    Japan: ['Osako', 'Sakai', 'Sekine', 'Muto', 'Inagaki', 'Sasaki', 'Higashi', 'Yamada', 'Tanaka', 'Morishita', 'Watanabe', 'Ogawa'],
  };

  const fnList = firstNamesByNat[nat] || firstNamesByNat.Egypt;
  const lnList = lastNamesByNat[nat] || lastNamesByNat.Egypt;

  let tIdx = 0;
  while (squad.length < 18 && tIdx < template.length) {
    const [pos, delta] = template[tIdx];
    const existingCount = squad.filter((p) => p.pos === pos).length;
    const needed = pos === 'GK' ? 2 : pos === 'CB' || pos === 'CM' || pos === 'ST' ? 2 : 1;
    if (existingCount < needed || squad.length + (template.length - tIdx) <= 18) {
      const seed = clubId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + tIdx * 7;
      const name = `${fnList[seed % fnList.length]} ${lnList[(seed + tIdx * 3) % lnList.length]}`;
      const ovr = Math.max(60, Math.min(84, baseOvr + delta));
      const age = 19 + ((seed + tIdx * 5) % 14);
      squad.push(makeCustomPlayer(`${clubId}-auto${tIdx}`, name, pos, ovr, age, nat));
    }
    tIdx++;
  }

  return squad;
}

const CUSTOM_LEAGUES = [
  // 5 African Leagues
  {
    id: 'egy-pl',
    name: 'Egyptian Premier League',
    nameAr: 'الدوري المصري الممتاز',
    countryAr: 'مصر',
    continent: 'africa',
    tier: 1,
    nat: 'Egypt',
    clubs: [
      { id: 'egy-ahly', name: 'Al Ahly SC', nameAr: 'الأهلي المصري', short: 'AHL', baseOvr: 76, budget: 38, colors: ['#C8102E', '#D4AF37'], stars: [['محمد الشناوي', 'GK', 79, 36], ['إمام عاشور', 'CM', 78, 27], ['وسام أبو علي', 'ST', 78, 26, 'Palestine'], ['أشرف بنشرقي', 'LW', 77, 30, 'Morocco'], ['مروان عطية', 'CDM', 76, 26], ['ياسر إبراهيم', 'CB', 75, 31], ['أشرف داري', 'CB', 76, 25, 'Morocco'], ['حسين الشحات', 'RW', 76, 32], ['محمد هاني', 'RB', 74, 29]] },
      { id: 'egy-zamalek', name: 'Zamalek SC', nameAr: 'الزمالك', short: 'ZAM', baseOvr: 74, budget: 26, colors: ['#FFFFFF', '#C8102E'], stars: [['أحمد سيد زيزو', 'RW', 79, 29], ['عبدالله السعيد', 'CAM', 75, 39], ['حسام عبدالمجيد', 'CB', 74, 23], ['ناصر ماهر', 'CAM', 74, 27], ['نبيل عماد دونجا', 'CDM', 74, 28], ['محمد عواد', 'GK', 74, 32], ['سيف الدين الجزيري', 'ST', 74, 31, 'Tunisia']] },
      { id: 'egy-pyramids', name: 'Pyramids FC', nameAr: 'بيراميدز', short: 'PYR', baseOvr: 75, budget: 34, colors: ['#1D4ED8', '#D4AF37'], stars: [['إبراهيم عادل', 'LW', 77, 23], ['فيستون ماييلي', 'ST', 77, 30, 'DR Congo'], ['رمضان صبحي', 'LW', 76, 28], ['بلاتي توريه', 'CDM', 75, 30, 'Burkina Faso'], ['محمد الشيبي', 'RB', 76, 31, 'Morocco'], ['أحمد الشناوي', 'GK', 75, 33], ['مصطفى فتحي', 'RW', 75, 30]] },
      { id: 'egy-masry', name: 'Al Masry SC', nameAr: 'المصري البورسعيدي', short: 'MAS', baseOvr: 71, budget: 14, colors: ['#006633', '#FFFFFF'], stars: [['محمود جاد', 'GK', 73, 26], ['صلاح محسن', 'ST', 72, 26], ['فخر الدين بن يوسف', 'ST', 72, 33, 'Tunisia'], ['باهر المحمدي', 'CB', 72, 28]] },
      { id: 'egy-ceramica', name: 'Ceramica Cleopatra', nameAr: 'سيراميكا كليوباترا', short: 'CER', baseOvr: 71, budget: 15, colors: ['#991B1B', '#D4AF37'], stars: [['أحمد قندوسي', 'CM', 74, 25, 'Algeria'], ['محمود زلاكا', 'LW', 72, 25], ['محمد بسام', 'GK', 73, 34]] },
      { id: 'egy-modern', name: 'Modern Sport FC', nameAr: 'مودرن سبورت', short: 'MOD', baseOvr: 70, budget: 13, colors: ['#111827', '#E11D48'], stars: [['محمود جنش', 'GK', 72, 37], ['علي الفيل', 'CB', 71, 31], ['أحمد عاطف', 'ST', 72, 26]] },
      { id: 'egy-smouha', name: 'Smouha SC', nameAr: 'سموحة', short: 'SMO', baseOvr: 69, budget: 9, colors: ['#2563EB', '#FFFFFF'], stars: [['الهاني سليمان', 'GK', 71, 39], ['حسام حسن', 'ST', 72, 31]] },
      { id: 'egy-ittihad', name: 'Al Ittihad Alexandria', nameAr: 'الاتحاد السكندري', short: 'ITA', baseOvr: 69, budget: 10, colors: ['#15803D', '#FFFFFF'], stars: [['المهدي سليمان', 'GK', 72, 37], ['كريم الديب', 'LB', 70, 29]] },
      { id: 'egy-zed', name: 'ZED FC', nameAr: 'زد إف سي', short: 'ZED', baseOvr: 70, budget: 14, colors: ['#047857', '#F59E0B'], stars: [['شادي حسين', 'ST', 72, 31], ['علي لطفي', 'GK', 72, 35]] },
      { id: 'egy-ismaily', name: 'Ismaily SC', nameAr: 'الإسماعيلي', short: 'ISM', baseOvr: 68, budget: 8, colors: ['#EAB308', '#1D4ED8'], stars: [['عبدالرحمن مجدي', 'RW', 72, 27], ['نادر فرج', 'ST', 69, 23]] },
    ],
  },
  {
    id: 'mar-botola',
    name: 'Botola Pro Inwi',
    nameAr: 'البطولة المغربية الاحترافية',
    countryAr: 'المغرب',
    continent: 'africa',
    tier: 1,
    nat: 'Morocco',
    clubs: [
      { id: 'mar-wydad', name: 'Wydad AC', nameAr: 'الوداد الرياضي', short: 'WAC', baseOvr: 74, budget: 24, colors: ['#DC2626', '#FFFFFF'], stars: [['يوسف المطيع', 'GK', 74, 29], ['جمال حركاس', 'CB', 75, 29], ['كاسيوس مايلولا', 'ST', 74, 23, 'South Africa'], ['أسامة زمراوي', 'CM', 73, 22]] },
      { id: 'mar-raja', name: 'Raja CA', nameAr: 'الرجاء الرياضي', short: 'RCA', baseOvr: 74, budget: 23, colors: ['#15803D', '#FFFFFF'], stars: [['أنس الزنيتي', 'GK', 76, 36], ['يسري بوزوق', 'RW', 75, 28, 'Algeria'], ['محمد زريدة', 'CM', 74, 25], ['يوسف بلعمري', 'LB', 74, 26]] },
      { id: 'mar-far', name: 'AS FAR Rabat', nameAr: 'الجيش الملكي', short: 'FAR', baseOvr: 74, budget: 22, colors: ['#111827', '#DC2626'], stars: [['ربيع حريمات', 'CDM', 76, 30], ['أمين زحزوح', 'CAM', 75, 24], ['يوسف الفحلي', 'ST', 73, 27]] },
      { id: 'mar-berkane', name: 'RS Berkane', nameAr: 'نهضة بركان', short: 'RSB', baseOvr: 73, budget: 19, colors: ['#EA580C', '#111827'], stars: [['منير المحمدي', 'GK', 76, 35], ['ياسين البحيري', 'CM', 74, 30], ['يسوفو دايو', 'CB', 74, 33, 'Burkina Faso']] },
      { id: 'mar-fus', name: 'FUS Rabat', nameAr: 'الفتح الرياضي', short: 'FUS', baseOvr: 70, budget: 11, colors: ['#B91C1C', '#FFFFFF'], stars: [['أيوب القاسمي', 'CB', 71, 31], ['حمزة هنوري', 'ST', 72, 27]] },
      { id: 'mar-mas', name: 'MAS Fès', nameAr: 'المغرب الفاسي', short: 'MAS', baseOvr: 70, budget: 10, colors: ['#EAB308', '#111827'], stars: [['صلاح الدين شهاب', 'GK', 71, 31], ['أشرف هرماش', 'CDM', 70, 28]] },
      { id: 'mar-ocs', name: 'OC Safi', nameAr: 'أولمبيك آسفي', short: 'OCS', baseOvr: 69, budget: 9, colors: ['#1D4ED8', '#DC2626'], stars: [['عبدالله ديارا', 'ST', 71, 29], ['خالد كبيري علوي', 'GK', 70, 28]] },
      { id: 'mar-husa', name: 'HUSA Agadir', nameAr: 'حسنية أكادير', short: 'HUS', baseOvr: 68, budget: 8, colors: ['#DC2626', '#FFFFFF'], stars: [['جلال طاشطاش', 'CM', 70, 26], ['كريم باعدي', 'RB', 70, 28]] },
    ],
  },
  {
    id: 'tun-ligue1',
    name: 'Tunisian Ligue 1',
    nameAr: 'الرابطة التونسية المحترفة',
    countryAr: 'تونس',
    continent: 'africa',
    tier: 1,
    nat: 'Tunisia',
    clubs: [
      { id: 'tun-est', name: 'Espérance de Tunis', nameAr: 'الترجي الرياضي التونسي', short: 'EST', baseOvr: 74, budget: 25, colors: ['#DC2626', '#FACC15'], stars: [['أمان الله مميش', 'GK', 75, 20], ['ياسين مرياح', 'CB', 76, 31], ['يوسف البلايلي', 'LW', 77, 32, 'Algeria'], ['يان ساس', 'RW', 75, 27, 'Brazil'], ['حسام تقا', 'CM', 74, 24], ['محمد أمين توقاي', 'CB', 75, 24, 'Algeria']] },
      { id: 'tun-ca', name: 'Club Africain', nameAr: 'النادي الإفريقي', short: 'CA', baseOvr: 72, budget: 16, colors: ['#DC2626', '#FFFFFF'], stars: [['بسام الصرارفي', 'RW', 73, 27], ['معتز الزمزمي', 'CM', 72, 25], ['علي يوسف', 'CB', 72, 23, 'Libya']] },
      { id: 'tun-ess', name: 'Étoile du Sahel', nameAr: 'النجم الساحلي', short: 'ESS', baseOvr: 72, budget: 15, colors: ['#B91C1C', '#FFFFFF'], stars: [['فراس شواط', 'ST', 73, 28], ['أسامة عبيد', 'CAM', 72, 22]] },
      { id: 'tun-css', name: 'CS Sfaxien', nameAr: 'النادي الصفاقسي', short: 'CSS', baseOvr: 71, budget: 13, colors: ['#111827', '#FFFFFF'], stars: [['أيمن دحمان', 'GK', 74, 27], ['علاء غرام', 'CB', 72, 23]] },
      { id: 'tun-usmo', name: 'US Monastir', nameAr: 'الاتحاد المنستيري', short: 'USM', baseOvr: 71, budget: 12, colors: ['#1D4ED8', '#FFFFFF'], stars: [['أحمد الجفالي', 'RW', 72, 21], ['حازم مستوري', 'ST', 72, 27]] },
      { id: 'tun-st', name: 'Stade Tunisien', nameAr: 'الملعب التونسي', short: 'ST', baseOvr: 70, budget: 10, colors: ['#DC2626', '#15803D'], stars: [['سامي هلال', 'GK', 71, 36], ['بلال آيت مالك', 'CAM', 71, 28]] },
    ],
  },
  {
    id: 'alg-ligue1',
    name: 'Algerian Ligue 1',
    nameAr: 'الرابطة الجزائرية المحترفة',
    countryAr: 'الجزائر',
    continent: 'africa',
    tier: 1,
    nat: 'Algeria',
    clubs: [
      { id: 'alg-mca', name: 'MC Alger', nameAr: 'مولودية الجزائر', short: 'MCA', baseOvr: 73, budget: 22, colors: ['#15803D', '#DC2626'], stars: [['أيوب عبداللاوي', 'CB', 74, 31], ['أندي ديلور', 'ST', 76, 33], ['محمد بن خماسة', 'CDM', 73, 31], ['توفيق موساوي', 'GK', 73, 30]] },
      { id: 'alg-crb', name: 'CR Belouizdad', nameAr: 'شباب بلوزداد', short: 'CRB', baseOvr: 73, budget: 20, colors: ['#DC2626', '#FFFFFF'], stars: [['إسلام سليماني', 'ST', 75, 36], ['عبدالرحمن مزيان', 'LW', 74, 30], ['مصطفى زغبة', 'GK', 74, 34]] },
      { id: 'alg-usma', name: 'USM Alger', nameAr: 'اتحاد الجزائر', short: 'USMA', baseOvr: 72, budget: 18, colors: ['#B91C1C', '#111827'], stars: [['أدم عليلات', 'CB', 73, 25], ['حسام غشة', 'RW', 73, 29], ['أسامة بن بوط', 'GK', 74, 30]] },
      { id: 'alg-jsk', name: 'JS Kabylie', nameAr: 'شبيبة القبائل', short: 'JSK', baseOvr: 71, budget: 15, colors: ['#EAB308', '#15803D'], stars: [['رضوان بركان', 'ST', 72, 22], ['كسيلة بوعليا', 'RW', 72, 23]] },
      { id: 'alg-csc', name: 'CS Constantine', nameAr: 'شباب قسنطينة', short: 'CSC', baseOvr: 71, budget: 13, colors: ['#15803D', '#111827'], stars: [['إبراهيم ديب', 'CAM', 73, 31], ['زكريا بوحلفاية', 'GK', 72, 27]] },
      { id: 'alg-ess', name: 'ES Sétif', nameAr: 'وفاق سطيف', short: 'ESS', baseOvr: 70, budget: 11, colors: ['#111827', '#FFFFFF'], stars: [['أكرم جحنيط', 'CM', 71, 32], ['طارق بوسدر', 'GK', 70, 24]] },
    ],
  },
  {
    id: 'rsa-psl',
    name: 'South African Premiership',
    nameAr: 'دوري جنوب أفريقيا الممتاز',
    countryAr: 'جنوب أفريقيا',
    continent: 'africa',
    tier: 1,
    nat: 'South Africa',
    clubs: [
      { id: 'rsa-sundowns', name: 'Mamelodi Sundowns', nameAr: 'ماميلودي صن داونز', short: 'SUN', baseOvr: 75, budget: 28, colors: ['#FACC15', '#15803D'], stars: [['Ronwen Williams', 'GK', 78, 33], ['Teboho Mokoena', 'CDM', 78, 28], ['Lucas Ribeiro', 'RW', 77, 26, 'Brazil'], ['Marcelo Allende', 'CAM', 76, 25, 'Chile'], ['Iqraam Rayners', 'ST', 76, 29], ['Khuliso Mudau', 'RB', 75, 29]] },
      { id: 'rsa-pirates', name: 'Orlando Pirates', nameAr: 'أورلاندو بايرتس', short: 'ORL', baseOvr: 73, budget: 19, colors: ['#111827', '#FFFFFF'], stars: [['Relebohile Mofokeng', 'LW', 75, 20], ['Patrick Maswanganyi', 'CAM', 74, 26], ['Evidence Makgopa', 'ST', 73, 24], ['Sipho Chaine', 'GK', 73, 28]] },
      { id: 'rsa-chiefs', name: 'Kaizer Chiefs', nameAr: 'كايزر تشيفز', short: 'KC', baseOvr: 71, budget: 16, colors: ['#F59E0B', '#111827'], stars: [['Gaston Sirino', 'CAM', 73, 33, 'Uruguay'], ['Rushwin Dortley', 'CB', 72, 22]] },
      { id: 'rsa-stellenbosch', name: 'Stellenbosch FC', nameAr: 'ستيلينبوش', short: 'STE', baseOvr: 71, budget: 12, colors: ['#7F1D1D', '#D4AF37'], stars: [['Sage Stephens', 'GK', 72, 33], ['Devin Titus', 'RW', 72, 23]] },
      { id: 'rsa-supersport', name: 'SuperSport United', nameAr: 'سوبرسبورت يونايتد', short: 'SSU', baseOvr: 70, budget: 11, colors: ['#1D4ED8', '#FFFFFF'], stars: [['Ricardo Goss', 'GK', 71, 30], ['Bradley Grobler', 'ST', 72, 37]] },
      { id: 'rsa-ctcity', name: 'Cape Town City', nameAr: 'كيب تاون سيتي', short: 'CTC', baseOvr: 69, budget: 10, colors: ['#0284C7', '#FACC15'], stars: [['Darren Keet', 'GK', 71, 35], ['Jaedin Rhodes', 'CM', 70, 21]] },
    ],
  },
  // 3 Remaining Asian Leagues (ROSHN Saudi & K League 1 come directly from CSV!)
  {
    id: 'uae-adnoc',
    name: 'UAE Pro League',
    nameAr: 'دوري أدنوك الإماراتي',
    countryAr: 'الإمارات',
    continent: 'asia',
    tier: 1,
    nat: 'UAE',
    clubs: [
      // Al Ain will be merged from CSV if found!
      { id: 'uae-shabab', name: 'Shabab Al Ahli', nameAr: 'شباب الأهلي الإماراتي', short: 'SAA', baseOvr: 75, budget: 42, colors: ['#DC2626', '#111827'], stars: [['Sardar Azmoun', 'ST', 79, 30, 'Iran'], ['Federico Cartabia', 'RW', 76, 32, 'Argentina'], ['يحيى الغساني', 'LW', 74, 26], ['سعيد عزت اللهي', 'CDM', 75, 28, 'Iran']] },
      { id: 'uae-wasl', name: 'Al Wasl FC', nameAr: 'الوصل الإماراتي', short: 'WAS', baseOvr: 74, budget: 35, colors: ['#FACC15', '#111827'], stars: [['Fábio Lima', 'CAM', 77, 31], ['علي صالح', 'LW', 74, 25], ['Haris Seferovic', 'ST', 75, 33, 'Switzerland'], ['خالد السناني', 'GK', 72, 35]] },
      { id: 'uae-jazira', name: 'Al Jazira', nameAr: 'الجزيرة الإماراتي', short: 'JAZ', baseOvr: 74, budget: 36, colors: ['#111827', '#FFFFFF'], stars: [['Nabil Fekir', 'CAM', 80, 31, 'France'], ['محمد النني', 'CDM', 76, 32, 'Egypt'], ['Ramón Miérez', 'ST', 76, 27, 'Argentina'], ['علي خصيف', 'GK', 73, 37]] },
      { id: 'uae-wahda', name: 'Al Wahda FC', nameAr: 'الوحدة الإماراتي', short: 'WAH', baseOvr: 73, budget: 29, colors: ['#7F1D1D', '#FFFFFF'], stars: [['Omar Khribin', 'ST', 76, 31, 'Syria'], ['Facundo Kruspzky', 'CAM', 73, 22, 'Argentina'], ['لوكاس بيمنتا', 'CB', 74, 24, 'Brazil']] },
      { id: 'uae-sharjah', name: 'Sharjah FC', nameAr: 'الشارقة', short: 'SHA', baseOvr: 73, budget: 27, colors: ['#FFFFFF', '#DC2626'], stars: [['Caio Lucas', 'LW', 76, 30, 'Brazil'], ['عادل الحوسني', 'GK', 74, 35], ['شاهين عبدالرحمن', 'CB', 72, 32]] },
      { id: 'uae-nasr', name: 'Al Nasr SC', nameAr: 'النصر الإماراتي', short: 'NAS', baseOvr: 72, budget: 22, colors: ['#1D4ED8', '#FFFFFF'], stars: [['Manolo Gabbiadini', 'ST', 75, 33, 'Italy'], ['علي مبخوت', 'ST', 75, 34], ['أحمد شمبيه', 'GK', 72, 31]] },
    ],
  },
  {
    id: 'qat-qsl',
    name: 'Qatar Stars League',
    nameAr: 'دوري نجوم قطر',
    countryAr: 'قطر',
    continent: 'asia',
    tier: 1,
    nat: 'Qatar',
    clubs: [
      { id: 'qat-sadd', name: 'Al Sadd SC', nameAr: 'السد القطري', short: 'SAD', baseOvr: 76, budget: 48, colors: ['#111827', '#FFFFFF'], stars: [['أكرم عفيف', 'LW', 80, 28], ['حسن الهيدوس', 'RW', 75, 34], ['Claudinho', 'CAM', 79, 28, 'Brazil'], ['Guilherme Torres', 'CDM', 76, 33, 'Brazil'], ['مشعل برشم', 'GK', 75, 27], ['بيدرو ميغيل', 'RB', 74, 34]] },
      { id: 'qat-duhail', name: 'Al Duhail SC', nameAr: 'الدحيل', short: 'DUH', baseOvr: 75, budget: 45, colors: ['#DC2626', '#111827'], stars: [['Luis Alberto', 'CM', 80, 32, 'Spain'], ['Michael Olunga', 'ST', 77, 30, 'Kenya'], ['المعز علي', 'ST', 75, 28], ['Edmilson Junior', 'LW', 76, 30, 'Belgium'], ['بسام الراوي', 'CB', 73, 27]] },
      { id: 'qat-rayyan', name: 'Al Rayyan SC', nameAr: 'الريان', short: 'RAY', baseOvr: 74, budget: 38, colors: ['#DC2626', '#111827'], stars: [['Róger Guedes', 'LW', 78, 28, 'Brazil'], ['Trézéguet', 'LW', 77, 30, 'Egypt'], ['Julien De Sart', 'CM', 75, 30, 'Belgium'], ['David García', 'CB', 77, 31, 'Spain']] },
      { id: 'qat-gharafa', name: 'Al Gharafa SC', nameAr: 'الغرافة', short: 'GHA', baseOvr: 74, budget: 35, colors: ['#FACC15', '#1D4ED8'], stars: [['Joselu', 'ST', 80, 34, 'Spain'], ['Yacine Brahimi', 'LW', 78, 35, 'Algeria'], ['Rodrigo Moreno', 'RW', 77, 34, 'Spain'], ['Ferjani Sassi', 'CM', 75, 32, 'Tunisia']] },
      { id: 'qat-arabi', name: 'Al Arabi SC', nameAr: 'العربي القطري', short: 'ARA', baseOvr: 73, budget: 32, colors: ['#DC2626', '#FFFFFF'], stars: [['Marco Verratti', 'CM', 81, 32, 'Italy'], ['Abdou Diallo', 'CB', 76, 28, 'Senegal'], ['يوسف المساكني', 'CAM', 75, 34, 'Tunisia']] },
      { id: 'qat-wakrah', name: 'Al Wakrah SC', nameAr: 'الوكرة', short: 'WAK', baseOvr: 71, budget: 19, colors: ['#0284C7', '#FFFFFF'], stars: [['حمدي فتحي', 'CDM', 75, 30, 'Egypt'], ['Gelson Dala', 'ST', 74, 28, 'Angola']] },
    ],
  },
  {
    id: 'jpn-j1',
    name: 'J1 League',
    nameAr: 'الدوري الياباني الممتاز (J1)',
    countryAr: 'اليابان',
    continent: 'asia',
    tier: 2,
    nat: 'Japan',
    clubs: [
      { id: 'jpn-kobe', name: 'Vissel Kobe', nameAr: 'فيسيل كوبي', short: 'KOB', baseOvr: 74, budget: 24, colors: ['#881337', '#FFFFFF'], stars: [['Yuya Osako', 'ST', 76, 34], ['Yoshinori Muto', 'RW', 76, 32], ['Takahiro Ogihara', 'CDM', 74, 33], ['Gotoku Sakai', 'RB', 74, 33]] },
      { id: 'jpn-marinos', name: 'Yokohama F. Marinos', nameAr: 'يوكوهاما إف مارينوس', short: 'YFM', baseOvr: 74, budget: 23, colors: ['#1D4ED8', '#DC2626'], stars: [['Anderson Lopes', 'ST', 77, 31, 'Brazil'], ['Yan Matheus', 'RW', 75, 26, 'Brazil'], ['Élber', 'LW', 74, 32, 'Brazil']] },
      { id: 'jpn-hiroshima', name: 'Sanfrecce Hiroshima', nameAr: 'سانفريس هيروشيما', short: 'SAN', baseOvr: 73, budget: 20, colors: ['#5B21B6', '#FFFFFF'], stars: [['Tolgay Arslan', 'CAM', 75, 34, 'Germany'], ['Sho Sasaki', 'CB', 74, 35], ['Keisuke Osako', 'GK', 74, 25]] },
      { id: 'jpn-urawa', name: 'Urawa Red Diamonds', nameAr: 'أوراوا ريد دايموندز', short: 'URA', baseOvr: 73, budget: 22, colors: ['#DC2626', '#111827'], stars: [['Thiago Santana', 'ST', 75, 32, 'Brazil'], ['Ryoma Watanabe', 'CAM', 74, 28], ['Shusaku Nishikawa', 'GK', 74, 38]] },
      { id: 'jpn-kawasaki', name: 'Kawasaki Frontale', nameAr: 'كاواساكي فرونتال', short: 'KAW', baseOvr: 73, budget: 21, colors: ['#0284C7', '#111827'], stars: [['Marcinho', 'LW', 74, 29, 'Brazil'], ['Yasuto Wakizaka', 'CAM', 75, 29], ['Jung Sung-ryong', 'GK', 73, 40, 'Korea Republic']] },
      { id: 'jpn-kashima', name: 'Kashima Antlers', nameAr: 'كاشيما أنتلرز', short: 'KAS', baseOvr: 73, budget: 20, colors: ['#991B1B', '#1E3A8A'], stars: [['Yuma Suzuki', 'ST', 75, 28], ['Gaku Shibasaki', 'CM', 74, 32], ['Tomoki Hayakawa', 'GK', 73, 25]] },
      { id: 'jpn-gamba', name: 'Gamba Osaka', nameAr: 'غامبا أوساكا', short: 'GAM', baseOvr: 72, budget: 17, colors: ['#1E3A8A', '#111827'], stars: [['Takashi Usami', 'CAM', 75, 32], ['Masaaki Higashiguchi', 'GK', 73, 38]] },
      { id: 'jpn-tokyo', name: 'FC Tokyo', nameAr: 'إف سي طوكيو', short: 'TOK', baseOvr: 71, budget: 16, colors: ['#1D4ED8', '#DC2626'], stars: [['Yuto Nagatomo', 'LB', 73, 38], ['Teruhito Nakagawa', 'RW', 72, 32]] },
    ],
  },
];

function run() {
  const raw = fs.readFileSync(CSV_PATH, 'utf8');
  const lines = raw.split(/\r?\n/).filter(Boolean);
  const headers = parseCSVLine(lines[0]);

  const idx = {
    id: headers.indexOf('ID'),
    name: headers.indexOf('Name'),
    ovr: headers.indexOf('OVR'),
    pac: headers.indexOf('PAC'),
    sho: headers.indexOf('SHO'),
    pas: headers.indexOf('PAS'),
    dri: headers.indexOf('DRI'),
    def: headers.indexOf('DEF'),
    phy: headers.indexOf('PHY'),
    pos: headers.indexOf('Position'),
    foot: headers.indexOf('Preferred foot'),
    age: headers.indexOf('Age'),
    nat: headers.indexOf('Nation'),
    league: headers.indexOf('League'),
    team: headers.indexOf('Team'),
  };

  const targetCsvMap = new Map(CSV_LEAGUE_CONFIG.map((c) => [c.csvName, c]));
  const leagueTeams = new Map();
  let alAinPlayers = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const csvLeague = cols[idx.league];
    const teamName = cols[idx.team];
    if (!csvLeague || !teamName) continue;

    const ovr = parseInt(cols[idx.ovr], 10) || 65;
    const age = parseInt(cols[idx.age], 10) || 25;
    const pos = cols[idx.pos] || 'CM';
    const player = {
      id: cols[idx.id] || `csv-${i}`,
      name: cols[idx.name],
      ovr,
      pos,
      posGroup: posToGroup(pos),
      age,
      nat: cols[idx.nat] || 'International',
      pac: parseInt(cols[idx.pac], 10) || ovr,
      sho: parseInt(cols[idx.sho], 10) || ovr,
      pas: parseInt(cols[idx.pas], 10) || ovr,
      dri: parseInt(cols[idx.dri], 10) || ovr,
      def: parseInt(cols[idx.def], 10) || ovr,
      phy: parseInt(cols[idx.phy], 10) || ovr,
      foot: cols[idx.foot] || 'Right',
      valueM: calcMarketValueM(ovr, age),
      wageK: Math.max(2, Math.round(ovr * 1.25 - 60)),
    };

    if (csvLeague === 'United Emirates League' && teamName === 'Al Ain FC') {
      alAinPlayers.push(player);
      continue;
    }

    if (!targetCsvMap.has(csvLeague)) continue;
    if (!leagueTeams.has(csvLeague)) leagueTeams.set(csvLeague, new Map());
    const teamsMap = leagueTeams.get(csvLeague);
    if (!teamsMap.has(teamName)) teamsMap.set(teamName, []);
    teamsMap.get(teamName).push(player);
  }

  const finalLeagues = [];

  for (const cfg of CSV_LEAGUE_CONFIG) {
    const teamsMap = leagueTeams.get(cfg.csvName) || new Map();
    const clubs = [];
    for (const [teamName, allPlayers] of teamsMap.entries()) {
      const sorted = [...allPlayers].sort((a, b) => b.ovr - a.ovr);
      // Keep top 22 players ensuring GK coverage
      const gks = sorted.filter((p) => p.posGroup === 'GK').slice(0, 3);
      const outfield = sorted.filter((p) => p.posGroup !== 'GK').slice(0, 22 - gks.length);
      const players = [...outfield, ...gks].sort((a, b) => b.ovr - a.ovr);
      if (players.length < 11) continue;

      const top11 = players.slice(0, 11);
      const ovr = Math.round(top11.reduce((s, p) => s + p.ovr, 0) / top11.length);
      const fwds = players.filter((p) => p.posGroup === 'FWD').slice(0, 3);
      const mids = players.filter((p) => p.posGroup === 'MID').slice(0, 4);
      const defs = players.filter((p) => p.posGroup === 'DEF' || p.posGroup === 'GK').slice(0, 4);

      const att = fwds.length ? Math.round(fwds.reduce((s, p) => s + p.ovr, 0) / fwds.length) : ovr;
      const mid = mids.length ? Math.round(mids.reduce((s, p) => s + p.ovr, 0) / mids.length) : ovr;
      const def = defs.length ? Math.round(defs.reduce((s, p) => s + p.ovr, 0) / defs.length) : ovr;

      const tierMult = cfg.tier === 1 ? 1.0 : 0.48;
      const budgetM = Math.max(4, Math.round(Math.pow(Math.max(1, ovr - 58), 1.85) * 0.42 * tierMult));
      const [c1, c2] = hashColor(teamName);

      clubs.push({
        id: `${cfg.id}-${slugify(teamName)}`,
        name: teamName,
        nameAr: ARABIC_CLUB_MAP[teamName] || teamName,
        shortName: teamName.replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase() || 'CLB',
        leagueId: cfg.id,
        continent: cfg.continent,
        ovr,
        att,
        mid,
        def,
        budgetM,
        primaryColor: c1,
        secondaryColor: c2,
        players,
      });
    }

    clubs.sort((a, b) => b.ovr - a.ovr);
    finalLeagues.push({
      id: cfg.id,
      name: cfg.name,
      nameAr: cfg.nameAr,
      countryAr: cfg.countryAr,
      continent: cfg.continent,
      tier: cfg.tier,
      clubs,
    });
  }

  for (const cl of CUSTOM_LEAGUES) {
    const clubs = cl.clubs.map((c) => {
      const players = buildClubSquad(c.id, cl.nat, c.baseOvr, c.stars).sort((a, b) => b.ovr - a.ovr);
      const top11 = players.slice(0, 11);
      const ovr = Math.round(top11.reduce((s, p) => s + p.ovr, 0) / top11.length);
      const fwds = players.filter((p) => p.posGroup === 'FWD').slice(0, 3);
      const mids = players.filter((p) => p.posGroup === 'MID').slice(0, 4);
      const defs = players.filter((p) => p.posGroup === 'DEF' || p.posGroup === 'GK').slice(0, 4);
      return {
        id: c.id,
        name: c.name,
        nameAr: c.nameAr,
        shortName: c.short,
        leagueId: cl.id,
        continent: cl.continent,
        ovr,
        att: fwds.length ? Math.round(fwds.reduce((s, p) => s + p.ovr, 0) / fwds.length) : ovr,
        mid: mids.length ? Math.round(mids.reduce((s, p) => s + p.ovr, 0) / mids.length) : ovr,
        def: defs.length ? Math.round(defs.reduce((s, p) => s + p.ovr, 0) / defs.length) : ovr,
        budgetM: c.budget,
        primaryColor: c.colors[0],
        secondaryColor: c.colors[1],
        players,
      };
    });

    // Inject Al Ain FC from EAFC26 CSV into UAE Pro League!
    if (cl.id === 'uae-adnoc' && alAinPlayers.length > 0) {
      const players = [...alAinPlayers].sort((a, b) => b.ovr - a.ovr).slice(0, 20);
      const top11 = players.slice(0, 11);
      const ovr = Math.round(top11.reduce((s, p) => s + p.ovr, 0) / top11.length);
      clubs.unshift({
        id: 'uae-al-ain',
        name: 'Al Ain FC',
        nameAr: 'العين الإماراتي',
        shortName: 'AIN',
        leagueId: cl.id,
        continent: 'asia',
        ovr,
        att: ovr + 1,
        mid: ovr,
        def: ovr - 1,
        budgetM: 44,
        primaryColor: '#5B21B6',
        secondaryColor: '#D4AF37',
        players,
      });
    }

    clubs.sort((a, b) => b.ovr - a.ovr);
    finalLeagues.push({
      id: cl.id,
      name: cl.name,
      nameAr: cl.nameAr,
      countryAr: cl.countryAr,
      continent: cl.continent,
      tier: cl.tier,
      clubs,
    });
  }

  // Free agents / Transfer market superstars pool
  const freeAgents = [
    makeCustomPlayer('fa-1', 'Paul Pogba', 'CM', 81, 32, 'France'),
    makeCustomPlayer('fa-2', 'Sergio Ramos', 'CB', 82, 39, 'Spain'),
    makeCustomPlayer('fa-3', 'Memphis Depay', 'ST', 81, 31, 'Holland'),
    makeCustomPlayer('fa-4', 'Mario Balotelli', 'ST', 76, 34, 'Italy'),
    makeCustomPlayer('fa-5', 'Keylor Navas', 'GK', 81, 38, 'Costa Rica'),
    makeCustomPlayer('fa-6', 'Dele Alli', 'CAM', 76, 29, 'England'),
    makeCustomPlayer('fa-7', 'Miralem Pjanić', 'CM', 78, 35, 'Bosnia'),
    makeCustomPlayer('fa-8', 'Renato Sanches', 'CM', 77, 27, 'Portugal'),
  ];

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify({ leagues: finalLeagues, freeAgents }));

  const eu = finalLeagues.filter((l) => l.continent === 'europe').length;
  const af = finalLeagues.filter((l) => l.continent === 'africa').length;
  const as = finalLeagues.filter((l) => l.continent === 'asia').length;
  const totalClubs = finalLeagues.reduce((s, l) => s + l.clubs.length, 0);
  const totalPlayers = finalLeagues.reduce((s, l) => s + l.clubs.reduce((cs, c) => cs + c.players.length, 0), 0);
  console.log(`Generated database.json: ${finalLeagues.length} leagues (EU=${eu}, AF=${af}, AS=${as}), ${totalClubs} clubs, ${totalPlayers} players`);
}

run();
