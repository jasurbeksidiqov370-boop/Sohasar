// Namuna hikoyalar: saytda hali kam hikoya bo‘lganda bosh sahifa bo‘sh ko‘rinmasligi uchun.
// Haqiqiy hikoyalar 8 tadan oshganda namunalar o‘zi yo‘qoladi.
export const DEMO_THRESHOLD = 8

export const CH_TITLES = ['Boshlanish', 'Kutilmagan xat', 'Yo‘l', 'Sir ochiladi', 'Qaror', 'Xayrlashuv']

const POOL = [
  'Tong sekin yorishib kelardi. Ko‘cha hali bo‘m-bo‘sh, faqat nonvoyxonadan taralayotgan iliq hid shamolga aralashib ketardi.',
  '— Kech qolding, — dedi buvisi eshikni ochib. — Choy sovib qoldi.',
  '— Kechirasiz, — dedi u past ovozda. — Yo‘lda bir g‘alati ish bo‘ldi.',
  'U bir zum to‘xtab, atrofga qaradi. Hamma narsa odatdagidek edi, lekin yuragining tub-tubida nimadir o‘zgargandek tuyulardi.',
  'Oradan bir necha kun o‘tdi. Shahar o‘z hayoti bilan yashar, odamlar esa har kungi tashvishlari bilan band edi.',
  'Qo‘lidagi xatni yana bir bor o‘qidi. Qo‘l yozuvi tanish edi, ammo bu xatni kim yozganini hali ham eslay olmasdi.',
  'Derazadan tushayotgan oy nuri xonaning yarmini kumushrang qilib qo‘ygan edi.',
  '— Sen to‘g‘ri aytding, — dedi u nihoyat. — Endi ortga yo‘l yo‘q.',
]

const RAW = [
  [1, 'Uyqusiz shahar', 'Dilnoza Rahimova', 'Detektiv', '16+', 4.7, 1854, '2026-07-02', 6, ['sir', 'tergov', 'shahar'], 'Shahar uxlamaganda',
    'Kechalari uxlamaydigan shaharda bir qator g‘alati voqealar yuz beradi. Yosh jurnalist Sarvinoz har bir voqea ortida bitta ismni topadi, ammo bu ism o‘n yil oldin yo‘qolgan.\n\nHaqiqatni izlab u eski mahallalar, yopilgan kutubxona va unutilgan arxivlar orqali o‘tadi. Har bir javob yangi savol tug‘diradi.'],
  [2, 'Oltin vodiy sirlari', 'Akmal Yusupov', 'Tarixiy', '12+', 4.5, 932, '2026-06-18', 5, ['tarix', 'sarguzasht', 'karvon'], 'Ipak yo‘li hikoyalari',
    'Ipak yo‘lidagi karvon yo‘lboshchisining o‘g‘li otasi qoldirgan xaritani topadi. Xaritada ko‘rsatilgan vodiyga yetib borish uchun u uchta sinovdan o‘tishi kerak.\n\nHikoya asrlar oldingi bozorlar, qal’alar va cho‘l yo‘llari bo‘ylab olib boradi.'],
  [3, 'Yulduzlar ortidagi xat', 'Madina Karimova', 'Ilmiy fantastika', '12+', 4.8, 2210, '2026-07-10', 6, ['kosmos', 'kelajak', 'do‘stlik'], 'Yulduzlar ortidan kelgan so‘z',
    '2189-yilda kosmik stansiya radiosiga Yerdan bir xat keladi. Xat jo‘natilgan sana esa hali kelmagan.\n\nStansiya xodimlari xat sirini ochishga urinadilar va o‘z qarorlari kelajakni o‘zgartirishini anglab yetadilar.'],
  [4, 'Bahor kelganda', 'Gulnora Ergasheva', 'Romantika', '16+', 4.4, 1478, '2026-05-30', 5, ['sevgi', 'oila', 'kichik shahar'], 'Qishloqqa qaytish',
    'Toshkentdan qishloqqa qaytgan Zarina uzoq yillar ko‘rmagan bolalik do‘sti bilan uchrashadi. Eski yaralar, aytilmay qolgan so‘zlar va yangi umidlar.\n\nSokin, iliq hikoya: sevgi ba’zan eng oddiy joyda kutib turadi.'],
  [5, 'Soyalar qo‘riqchisi', 'Jasur Tursunov', 'Fantastika', '16+', 4.6, 1760, '2026-07-21', 6, ['sehr', 'jang', 'qadimiy kuch'], 'Qo‘riqchi va qorong‘ulik',
    'Har bir odamning soyasi bor, ammo Elyor soyasi unga bo‘ysunmaydi. Bir kuni soya o‘zi gapira boshlaydi.\n\nUlar birga qadimiy ordenning yo‘qolgan sirini ochishlari va yaqinlashayotgan zulmatning oldini olishlari kerak.'],
  [6, 'Oxirgi poyezd', 'Sevinch Olimova', 'Qo‘rqinchli', '18+', 4.2, 640, '2026-04-12', 4, ['sirli', 'tun', 'yo‘l'], 'Tungi reys',
    'Yarim tunda bekatda yolg‘iz qolgan talaba jadvalda yo‘q poyezdga chiqadi. Vagonlarda esa hech kim yo‘q, faqat eshitilmas pichirlash.\n\nPoyezd to‘xtamaydi. Tong esa hamon kelmaydi.'],
  [7, 'Maktab ortidagi ko‘cha', 'Behruz Normatov', 'O‘smirlar', '12+', 4.3, 1105, '2026-06-02', 5, ['maktab', 'do‘stlik', 'o‘sish'], 'Mahalla bolalari',
    'Sakkizinchi sinf o‘quvchisi Isfandiyor har kuni maktabdan uyga bir xil yo‘l bilan qaytadi. Bu yilgina u yo‘lni o‘zgartirishga qaror qiladi.\n\nYangi ko‘chada uni yangi do‘stlar va yangi muammolar kutadi.'],
  [8, 'Kulgi bilan choy', 'Nigora Saidova', 'Komediya', '6+', 4.5, 870, '2026-07-15', 5, ['oila', 'kulgi', 'kundalik hayot'], 'Choyxona hikoyalari',
    'Katta oilada har bir uchrashuv kichik tomosha. Opa kelinni sinaydi, amaki maslahat beradi, buvi esa hammasini biladi.\n\nBir piyola choy atrofida to‘planib, har kuni kulishni o‘rganamiz.'],
  [9, 'Sokin daryo', 'Shahlo Mirzayeva', 'Drama', '16+', 4.6, 1320, '2026-03-08', 6, ['oila', 'yo‘qotish', 'kechirim'], 'Daryo bo‘yida',
    'Otasining vafotidan so‘ng uch aka-uka bolalik uyiga yig‘iladi. Bir hovlida ular yillar davomida aytilmagan gaplarga duch keladi.\n\nKechirim osonmi? Hikoya bunga javob izlaydi.'],
  [10, 'Samarqand tunlari', 'Otabek Qodirov', 'Tarixiy', '12+', 4.7, 1695, '2026-07-28', 5, ['Samarqand', 'rasadxona', 'ilm'], 'Registon va yulduzlar',
    'Yosh rassom shogirdi rasadxonada ishlayotgan olimning sirli yozuvlarini ko‘chirib beradi. Bir kecha ularning orasidan bitta varaq yo‘qoladi.\n\nHikoya ilm, san’at va do‘stlik haqida.'],
]

export const DEMO = RAW.map(([n, title, author, genre, age, rating, votes, date, chapters, tags, alt, blurb]) => ({
  id: `demo-${n}`, demo: true, title, author_name: author, author_username: null, author_id: null,
  genre, age, rating, votes, created_at: date, updated_at: date, cover_url: null,
  chapters, tags, alt_title: alt, blurb,
}))

export const isDemoId = (id) => /^demo-\d+$/.test(id || '')
export const demoById = (id) => DEMO.find((s) => s.id === id)
export const demoChapterId = (storyId, n) => `${storyId}-c${n}`
export const parseDemoChapter = (id) => {
  const m = /^(demo-\d+)-c(\d+)$/.exec(id || '')
  return m ? { storyId: m[1], n: Number(m[2]) } : null
}
export const demoChapterList = (s) =>
  Array.from({ length: s.chapters }, (_, i) => ({
    id: demoChapterId(s.id, i + 1), position: i + 1, title: `${i + 1}-bob. ${CH_TITLES[i % CH_TITLES.length]}`, created_at: s.created_at,
  }))
export const demoText = (s, n) => {
  const seed = Number(s.id.replace('demo-', ''))
  return Array.from({ length: 6 }, (_, k) => POOL[(seed + n * 3 + k) % POOL.length])
}
export const DEMO_COMMENTS = [
  { id: 'd1', body: 'Juda yoqdi, davomini intizorlik bilan kutaman!', name: 'Malika', created_at: '2026-07-30' },
  { id: 'd2', body: 'Boshlanishi zo‘r chiqibdi. Muallifga omad.', name: 'Jasur', created_at: '2026-07-29' },
]
