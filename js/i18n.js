// Words, numbers and dates in Georgian (singular, Georgian units) and English.
const W = {
  ka: {
    title: 'საზოგადოებრივი ტრანსპორტი თბილისში', brand: 'თბილისის ტრანსპორტი',
    overview: 'მთავარი', trends: 'დინამიკა', patterns: 'რიტმი', data: 'მონაცემები',
    total: 'სულ', bus: 'ავტობუსი', metro: 'მეტრო', minibus: 'მიკროავტობუსი', cable: 'საბაგირო',
    totalS: 'სულ', busS: 'ავტ.', metroS: 'მეტრო', minibusS: 'მიკრო', cableS: 'საბაგ.',
    trips: 'მგზავრობა', latest: 'ბოლო დღე', toLatest: 'ბოლო დღეზე დაბრუნება', prevDay: 'წინა დღე', nextDay: 'შემდეგი დღე', pickDay: 'აირჩიე დღე',
    vsPrev: 'წინა დღესთან შედარებით', noCompare: 'შესადარებელი მონაცემი არ არის',
    split: 'განაწილება სახეობების მიხედვით', lastWeeks: 'დღეების მიხედვით', tapDay: 'დააჭირე სვეტს დღის სანახავად',
    avg28: 'ბოლო 4 კვირის საშუალო', perDay: 'დღეში', busiestWd: 'ყველაზე დატვირთული დღე', record: 'რეკორდული დღე', vs4: 'წინა 4 კვირასთან შედარებით', avgShort: 'საშუალოდ',
    r28: '4 კვირა', r91: '3 თვე', r182: '6 თვე', rall: 'სრულად', from: 'პერიოდის დასაწყისი', to: 'პერიოდის ბოლო', range: 'პერიოდი', gran: 'დაჯგუფება', mode: 'სახეობა',
    day: 'დღე', week: 'კვირა', month: 'თვე',
    average: 'საშუალოდ დღეში', highest: 'მაქსიმუმი', lowest: 'მინიმუმი', change: 'წინა პერიოდთან', recorded: 'აღრიცხული დღე', noPrior: 'წინა პერიოდი არასრულია',
    daily: 'დღის მაჩვენებელი', ma: '7 დღის საშუალო', weekend: 'შაბათ-კვირა', holiday: 'უქმე დღე', noData: 'მონაცემი არ არის',
    weekAvg: 'კვირის საშუალო დღეში', monthAvg: 'თვის საშუალო დღეში',
    side: 'სახეობები გვერდიგვერდ', ownScale: 'თითოეულს საკუთარი შკალა აქვს',
    byWeekday: 'კვირის დღეები', byWeekdayNote: 'საშუალო, უქმე დღეების გარეშე', byMonth: 'თვეები', byMonthNote: 'საშუალო დღეში',
    calendar: 'კალენდარი', less: 'ნაკლები', more: 'მეტი',
    standout: 'გამორჩეული დღეები', standoutNote: 'სხვაობა ჩვეულებრივ დღესთან', holidays: 'უქმე დღეები', others: 'სხვა დღეები', none: 'ასეთი დღე არ არის',
    table: 'ცხრილი', date: 'თარიღი', download: 'ჩამოტვირთვა', 
    frozen: 'წყარო არ განახლებულა', missing: 'არ აღრიცხულა', misdated: 'სხვა დღის მაჩვენებელი',
    method: 'მეთოდოლოგია',
    mSource: 'წყარო', mSourceT: 'თბილისის სატრანსპორტო კომპანიის მიერ გამოქვეყნებული ყოველდღიური მაჩვენებელი. უახლესი მონაცემი წინა დღისაა.',
    mCover: 'რას მოიცავს', mCoverT: 'ავტობუსი, მეტრო, მიკროავტობუსი და საბაგირო. ითვლება მგზავრობა და არა მგზავრი: ერთი ადამიანი დღეში რამდენჯერმე შეიძლება აღირიცხოს.',
    mUsual: 'ჩვეულებრივი დღე', mUsualT: 'დღე შედარებულია იმავე კვირის დღის ბოლო ოთხი ჩვეულებრივი მაჩვენებლის საშუალოსთან, უქმე დღეების გარეშე. პერიოდების შედარებისას კვირის ყველა დღეს თანაბარი წონა აქვს.',
    mOut: 'გამოტოვებული დღეები', mOutT: n => `${n.frozen} დღის განმავლობაში წყარო ერთსა და იმავე რიცხვს აჩვენებდა, ${n.missing} დღე არ აღრიცხულა, ${n.misdated} დღეს კი სხვა დღის მაჩვენებელი აქვს. ისინი ანალიზში არ შედის, ცხრილსა და CSV ფაილში კი მონიშნულია.`,
    mCite: 'ციტირება', cite: y => `თბილისის საზოგადოებრივი ტრანსპორტის ყოველდღიური დინამიკა. თბილისის სატრანსპორტო კომპანია, Z.axis (${y}).`,
    copy: 'კოპირება', copied: 'დაკოპირდა', share: 'გაზიარება', copyLink: 'ბმულის კოპირება', email: 'ელფოსტა',
    theme: 'ღია ან მუქი ფერები', lang: 'English', langShort: 'EN', nav: 'ნავიგაცია', year: 'წელი',
    loading: 'იტვირთება…', error: 'მონაცემები ვერ ჩაიტვირთა', retry: 'თავიდან ცდა', updated: 'ბოლო მონაცემი', skip: 'შიგთავსზე გადასვლა',
    vsShort: wd => ['ორშაბათთან', 'სამშაბათთან', 'ოთხშაბათთან', 'ხუთშაბათთან', 'პარასკევთან', 'შაბათთან', 'კვირასთან'][wd],
    vsUsual: wd => `ჩვეულებრივ ${['ორშაბათთან', 'სამშაბათთან', 'ოთხშაბათთან', 'ხუთშაბათთან', 'პარასკევთან', 'შაბათთან', 'კვირასთან'][wd]} შედარებით`,
    days: n => `${n} დღე`,
  },
  en: {
    title: 'Public transport in Tbilisi', brand: 'Tbilisi transport',
    overview: 'Overview', trends: 'Trends', patterns: 'Patterns', data: 'Data',
    total: 'Total', bus: 'Bus', metro: 'Metro', minibus: 'Minibus', cable: 'Cable car',
    totalS: 'Total', busS: 'Bus', metroS: 'Metro', minibusS: 'Mini', cableS: 'Cable',
    trips: 'trips', latest: 'Latest day', toLatest: 'Back to the latest day', prevDay: 'Previous day', nextDay: 'Next day', pickDay: 'Pick a day',
    vsPrev: 'vs the day before', noCompare: 'Nothing to compare with',
    split: 'Share by mode', lastWeeks: 'Day by day', tapDay: 'Tap a column to see that day',
    avg28: 'Last 4 weeks, average', perDay: 'a day', busiestWd: 'Busiest weekday', record: 'Record day', vs4: 'vs the 4 weeks before', avgShort: 'on average',
    r28: '4 weeks', r91: '3 months', r182: '6 months', rall: 'All', from: 'Period start', to: 'Period end', range: 'Period', gran: 'Group by', mode: 'Mode',
    day: 'Day', week: 'Week', month: 'Month',
    average: 'Average a day', highest: 'Highest', lowest: 'Lowest', change: 'vs previous period', recorded: 'days recorded', noPrior: 'Previous period is incomplete',
    daily: 'Daily', ma: '7-day average', weekend: 'Weekend', holiday: 'Public holiday', noData: 'No data',
    weekAvg: 'Weekly average a day', monthAvg: 'Monthly average a day',
    side: 'Modes side by side', ownScale: 'Each has its own scale',
    byWeekday: 'Days of the week', byWeekdayNote: 'Average, without public holidays', byMonth: 'Months', byMonthNote: 'Average a day',
    calendar: 'Calendar', less: 'Fewer', more: 'More',
    standout: 'Days that stood out', standoutNote: 'Difference from an ordinary day', holidays: 'Public holidays', others: 'Other days', none: 'No such days',
    table: 'Table', date: 'Date', download: 'Download',
    frozen: 'Source not updated', missing: 'Not recorded', misdated: "Another day's figure",
    method: 'Methodology',
    mSource: 'Source', mSourceT: 'Daily figures published by Tbilisi Transport Company. The newest figure is for the previous day.',
    mCover: 'What is counted', mCoverT: 'Buses, metro, minibuses and cable cars. These are trips, not people: one person can be counted several times a day.',
    mUsual: 'An ordinary day', mUsualT: 'A day is compared with the average of the last four ordinary days with the same weekday, leaving out public holidays. When periods are compared, every weekday carries equal weight.',
    mOut: 'Days left out', mOutT: n => `For ${n.frozen} days the source kept showing the same numbers, ${n.missing} days were not recorded, and ${n.misdated} holds another day's figure. They are left out of the analysis and marked in the table and the CSV file.`,
    mCite: 'Citation', cite: y => `Daily public transport ridership in Tbilisi. Tbilisi Transport Company, Z.axis (${y}).`,
    copy: 'Copy', copied: 'Copied', share: 'Share', copyLink: 'Copy link', email: 'Email',
    theme: 'Light or dark colours', lang: 'ქართული', langShort: 'ქა', nav: 'Navigation', year: 'Year',
    loading: 'Loading…', error: 'The data could not be loaded', retry: 'Try again', updated: 'Latest figure', skip: 'Skip to content',
    vsShort: wd => `vs ${WDS.en[wd]}`,
    vsUsual: wd => `vs an ordinary ${WD.en[wd]}`,
    days: n => `${n} ${n === 1 ? 'day' : 'days'}`,
  },
};
const WD = {
  ka: ['ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი', 'კვირა'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};
const WDS = { ka: ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვი'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
const WD1 = { ka: ['ო', 'ს', 'ო', 'ხ', 'პ', 'შ', 'კ'], en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] };
const MO = {
  ka: ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const MOS = {
  ka: ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
const HOLIDAYS = {
  newYear: ['ახალი წელი', 'New Year'], christmas: ['შობა', 'Orthodox Christmas'], epiphany: ['ნათლისღება', 'Epiphany'],
  mothers: ['დედის დღე', "Mother's Day"], womens: ['ქალთა საერთაშორისო დღე', "International Women's Day"],
  unity: ['ეროვნული ერთიანობის დღე', 'National Unity Day'], easter: ['აღდგომა', 'Orthodox Easter'],
  victory: ['ფაშიზმზე გამარჯვების დღე', 'Victory Day'], andrew: ['წმინდა ანდრიას დღე', "St Andrew's Day"],
  family: ['ოჯახის სიწმინდის დღე', 'Day of Family Purity'], independence: ['დამოუკიდებლობის დღე', 'Independence Day'],
  mariamoba: ['მარიამობა', 'Mariamoba'], svetitskhovloba: ['სვეტიცხოვლობა', 'Svetitskhovloba'], giorgoba: ['გიორგობა', 'Giorgoba'],
};

let lang = 'ka';
export const setLang = l => { lang = l === 'en' ? 'en' : 'ka'; };
export const getLang = () => lang;
export const t = (key, arg) => { const v = W[lang][key]; return typeof v === 'function' ? v(arg) : v ?? key; };
export const holidayName = h => HOLIDAYS[h][lang === 'ka' ? 0 : 1];
export const weekday = wd => WD[lang][wd];
export const weekdayShort = wd => WDS[lang][wd];
export const weekdayLetter = wd => WD1[lang][wd];
export const monthName = m => MO[lang][m];
export const monthShort = m => MOS[lang][m];

const dec = s => (lang === 'ka' ? s.replace('.', ',') : s);
export const n0 = v => (v === null || v === undefined ? '—' : String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, lang === 'ka' ? '\u00a0' : ','));
export function compact(v) {
  if (v === null || v === undefined) return '—';
  if (v >= 999500) return dec((v / 1e6).toFixed(2).replace(/\.?0+$/, '')) + (lang === 'ka' ? '\u00a0მლნ' : 'M');
  if (v >= 10000) return Math.round(v / 1000) + (lang === 'ka' ? '\u00a0ათ.' : 'K');
  return n0(v);
}
export const percent = v => dec(Math.abs(v).toFixed(1)) + '%';
export const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + percent(v);

const parts = tm => { const d = new Date(tm); return [d.getUTCDate(), d.getUTCMonth(), d.getUTCFullYear()]; };
export const dShort = tm => { const [d, m] = parts(tm); return `${d} ${monthShort(m)}`; };
export const dLong = tm => { const [d, m, y] = parts(tm); return `${d} ${monthName(m)} ${y}`; };
export const dMed = tm => { const [d, m, y] = parts(tm); return `${d} ${monthShort(m)} ${y}`; };
