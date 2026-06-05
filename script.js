const quotes = [
  {
    text: "İlim öğrenmek, her Müslümana farzdır.",
    source: "Hadis-i Şerif"
  },
  {
    text: "Disiplin, hedefinle bugünkü davranışın arasındaki köprüdür.",
    source: "Rutinix"
  },
  {
    text: "Başlamak için mükemmel olman gerekmez; mükemmelleşmek için başlaman gerekir.",
    source: "Zig Ziglar'a atfedilir"
  },
  {
    text: "Kendini bilmek, bütün bilgeliğin başlangıcıdır.",
    source: "Aristoteles'e atfedilir"
  }
];

const defaultPlan = [
  ["07:00", "Uyanış ve hazırlık", "Su, kahvaltı, kısa toparlanma"],
  ["08:00", "Tekrar bloğu", "Dünkü konulardan 25 soru"],
  ["09:00", "Okul / iş / dershane", "Sabit saatler ve ulaşım hesaba katılır"],
  ["16:45", "Dinlenme", "Yemek, yürüyüş, kısa mola"],
  ["17:30", "Ana ders bloğu", "Zorlandığın dersten konu + not alma"],
  ["19:15", "Soru çözümü", "Hedef soru sayısının ana kısmı"],
  ["20:30", "Hobi / ev işi", "Spor, enstrüman veya ev düzeni"],
  ["21:30", "Ödev ve kaynak takibi", "Teslim tarihi yaklaşan görevler"],
  ["22:30", "Hafif tekrar", "Yanlışlar ve mini özet"],
  ["23:30", "Uyku", "Ertesi günün verimi için kapanış"]
];

const sourceAdvice = [
  {
    title: "Kaynak kontrolü",
    text: "Çoğu çözülmüş, çok eski veya seviyene uymayan kaynakları işaretle. Devam etmek istersen program yine elindeki kitaba göre ilerler."
  },
  {
    title: "Ödev yayma",
    text: "Teslim tarihi olan ödevler tek güne sıkışmaz; küçük parçalara bölünüp uygun boşluklara yerleştirilir."
  },
  {
    title: "Video ders hesabı",
    text: "Video süresine not alma ve duraklatma payı eklenir. Böylece 40 dakikalık video gerçek planda daha makul bir süre kaplar."
  }
];

let selectedColor = "#6fcf97";
let selectedPlanId = null;
let selectedViewDate = "";
let prayerTimesCache = {};
let skippedFields = new Set();
let progressBySubject = {};
let quoteIndex = Math.floor(Math.random() * quotes.length);
let plan = defaultPlan.map((item, index) => ({
  id: index + 1,
  time: item[0],
  title: item[1],
  detail: item[2],
  completed: false
}));

const byId = (id) => document.getElementById(id);

const educationProfiles = {
  "active-school": {
    label: "Okula gidiyorum",
    showSchool: true,
    showWork: false,
    schoolPlaceholder: "09:00-16:00 okul",
    workPlaceholder: "Varsa iş, staj veya aile sorumluluğu",
    note: "Okul saatleri ve ulaşım korunur; ders blokları kalan boşluklara yerleşir."
  },
  "middle-school": {
    label: "Ortaokul öğrencisiyim",
    showSchool: true,
    showWork: false,
    schoolPlaceholder: "08:30-15:30 okul",
    workPlaceholder: "Varsa kulüp, kurs veya düzenli sorumluluk",
    note: "Ortaokul temposu kısa çalışma blokları ve sık tekrarlarla dengelenir."
  },
  "high-school": {
    label: "Lise öğrencisiyim",
    showSchool: true,
    showWork: false,
    schoolPlaceholder: "08:30-16:00 okul",
    workPlaceholder: "Varsa kurs, kulüp veya düzenli sorumluluk",
    note: "Lise programı okul, sınav hazırlığı ve ödevleri birlikte dengeler."
  },
  graduate: {
    label: "Mezunum",
    showSchool: false,
    showWork: false,
    schoolPlaceholder: "",
    workPlaceholder: "Varsa iş, staj veya aile sorumluluğu",
    note: "Okul saati olmadığı için ana çalışma blokları gün içine daha geniş yayılır."
  },
  "open-school": {
    label: "Açık öğretim / açık lise",
    showSchool: false,
    showWork: false,
    schoolPlaceholder: "",
    workPlaceholder: "Varsa sınav, iş veya düzenli sorumluluk saatleri",
    note: "Düzenli okul saati yoksa plan, dershane ve bireysel çalışmaya göre kurulur."
  },
  university: {
    label: "Üniversite öğrencisiyim",
    showSchool: true,
    showWork: false,
    schoolPlaceholder: "Pazartesi 10:00-15:00, çarşamba 13:00-17:00 ders",
    workPlaceholder: "Varsa yarı zamanlı iş veya staj",
    note: "Üniversite ders saatleri korunur; sınav çalışması boş gün ve aralara yayılır."
  },
  working: {
    label: "Çalışıyorum",
    showSchool: false,
    showWork: true,
    schoolPlaceholder: "",
    workPlaceholder: "09:00-18:00 iş veya vardiya saatleri",
    note: "İş saatleri ana sabit blok olur; ders çalışma daha çok sabah, akşam ve izin günlerine yayılır."
  }
};

const levelProfiles = {
  starter: { label: "temeli zayıf", baseQuestions: 65 },
  middle: { label: "orta seviye", baseQuestions: 100 },
  good: { label: "iyi seviye", baseQuestions: 135 },
  advanced: { label: "ileri seviye", baseQuestions: 170 }
};

const paceProfiles = {
  gentle: { label: "yavaş ve sağlam", extraQuestions: 0 },
  balanced: { label: "dengeli tempo", extraQuestions: 25 },
  intense: { label: "yoğun tempo", extraQuestions: 65 },
  sprint: { label: "çok yoğun kamp", extraQuestions: 105 }
};

const levelOrder = ["starter", "middle", "good", "advanced"];

const prayerFields = [
  { key: "Fajr", label: "Sabah", input: "fajrTime" },
  { key: "Dhuhr", label: "Öğle", input: "dhuhrTime" },
  { key: "Asr", label: "İkindi", input: "asrTime" },
  { key: "Maghrib", label: "Akşam", input: "maghribTime" },
  { key: "Isha", label: "Yatsı", input: "ishaTime" }
];

const examTopicBanks = {
  LGS: [
    ["Türkçe", "Sözcükte anlam"], ["Türkçe", "Cümlede anlam"], ["Türkçe", "Paragrafta anlam"], ["Türkçe", "Fiilimsi"],
    ["Matematik", "Çarpanlar ve katlar"], ["Matematik", "Üslü ifadeler"], ["Matematik", "Kareköklü ifadeler"], ["Matematik", "Olasılık"],
    ["Fen Bilimleri", "Mevsimler ve iklim"], ["Fen Bilimleri", "DNA ve genetik kod"], ["Fen Bilimleri", "Basınç"], ["Fen Bilimleri", "Madde ve endüstri"],
    ["İnkılap Tarihi", "Bir kahraman doğuyor"], ["İnkılap Tarihi", "Milli uyanış"], ["İngilizce", "Friendship"], ["Din Kültürü", "Kader inancı"]
  ],
  YKS: [
    ["TYT Türkçe", "Sözcükte anlam"], ["TYT Türkçe", "Cümlede anlam"], ["TYT Türkçe", "Paragraf"], ["TYT Türkçe", "Ses bilgisi"], ["TYT Türkçe", "Yazım ve noktalama"],
    ["TYT Matematik", "Temel kavramlar"], ["TYT Matematik", "Sayı basamakları"], ["TYT Matematik", "Bölme ve bölünebilme"], ["TYT Matematik", "Rasyonel sayılar"], ["TYT Matematik", "Denklem ve eşitsizlik"], ["TYT Matematik", "Problemler"], ["TYT Matematik", "Fonksiyonlar"], ["TYT Matematik", "Permütasyon, kombinasyon, olasılık"],
    ["TYT Geometri", "Doğruda açılar"], ["TYT Geometri", "Üçgenler"], ["TYT Geometri", "Çokgenler"], ["TYT Geometri", "Çember ve daire"], ["TYT Geometri", "Analitik geometri"],
    ["TYT Fizik", "Fizik bilimine giriş"], ["TYT Fizik", "Kuvvet ve hareket"], ["TYT Fizik", "Enerji"], ["TYT Fizik", "Elektrik"], ["TYT Fizik", "Optik"],
    ["TYT Kimya", "Kimya bilimi"], ["TYT Kimya", "Atom ve periyodik sistem"], ["TYT Kimya", "Kimyasal türler arası etkileşim"], ["TYT Kimya", "Maddenin halleri"], ["TYT Kimya", "Karışımlar"],
    ["TYT Biyoloji", "Canlıların ortak özellikleri"], ["TYT Biyoloji", "Hücre"], ["TYT Biyoloji", "Kalıtım"], ["TYT Biyoloji", "Ekosistem"],
    ["TYT Tarih", "Tarih bilimi"], ["TYT Tarih", "İlk Türk devletleri"], ["TYT Tarih", "Osmanlı Devleti"], ["TYT Tarih", "Milli Mücadele"],
    ["TYT Coğrafya", "Doğa ve insan"], ["TYT Coğrafya", "Harita bilgisi"], ["TYT Coğrafya", "İklim"], ["TYT Coğrafya", "Nüfus"],
    ["TYT Felsefe", "Felsefeye giriş"], ["TYT Din Kültürü", "Bilgi ve inanç"],
    ["AYT Matematik", "Fonksiyonlar"], ["AYT Matematik", "Polinomlar"], ["AYT Matematik", "Parabol"], ["AYT Matematik", "Trigonometri"], ["AYT Matematik", "Logaritma"], ["AYT Matematik", "Diziler"], ["AYT Matematik", "Limit"], ["AYT Matematik", "Türev"], ["AYT Matematik", "İntegral"],
    ["AYT Fizik", "Vektörler"], ["AYT Fizik", "Newton hareket yasaları"], ["AYT Fizik", "Elektrik alan"], ["AYT Fizik", "Manyetizma"], ["AYT Fizik", "Modern fizik"],
    ["AYT Kimya", "Modern atom teorisi"], ["AYT Kimya", "Kimyasal denge"], ["AYT Kimya", "Asit, baz ve tuz"], ["AYT Kimya", "Organik kimya"],
    ["AYT Biyoloji", "Sinir sistemi"], ["AYT Biyoloji", "Endokrin sistem"], ["AYT Biyoloji", "Fotosentez"], ["AYT Biyoloji", "Solunum"], ["AYT Biyoloji", "Bitki biyolojisi"],
    ["AYT Edebiyat", "Şiir bilgisi"], ["AYT Edebiyat", "Tanzimat edebiyatı"], ["AYT Edebiyat", "Servetifünun"], ["AYT Edebiyat", "Milli edebiyat"], ["AYT Edebiyat", "Cumhuriyet dönemi"],
    ["AYT Tarih", "Beylikten devlete Osmanlı"], ["AYT Tarih", "Dünya gücü Osmanlı"], ["AYT Tarih", "Milli Mücadele"], ["AYT Coğrafya", "Ekosistemler"], ["AYT Coğrafya", "Küresel ortam"]
  ],
  KPSS: [
    ["Genel Yetenek Türkçe", "Sözcükte anlam"], ["Genel Yetenek Türkçe", "Paragraf"], ["Genel Yetenek Matematik", "Temel kavramlar"], ["Genel Yetenek Matematik", "Problemler"],
    ["Tarih", "İslamiyet öncesi Türk tarihi"], ["Tarih", "Osmanlı tarihi"], ["Tarih", "Atatürk ilke ve inkılapları"], ["Coğrafya", "Türkiye fiziki coğrafyası"], ["Vatandaşlık", "Anayasa hukuku"]
  ],
  DGS: [
    ["Sözel Yetenek", "Sözcükte anlam"], ["Sözel Yetenek", "Cümlede anlam"], ["Sözel Yetenek", "Paragraf"], ["Sayısal Yetenek", "Temel kavramlar"], ["Sayısal Yetenek", "Problemler"], ["Sayısal Yetenek", "Geometri"]
  ],
  TUS: [
    ["Temel Bilimler", "Anatomi"], ["Temel Bilimler", "Fizyoloji"], ["Temel Bilimler", "Biyokimya"], ["Temel Bilimler", "Mikrobiyoloji"], ["Klinik Bilimler", "Dahiliye"], ["Klinik Bilimler", "Pediatri"], ["Klinik Bilimler", "Genel cerrahi"], ["Klinik Bilimler", "Kadın doğum"]
  ],
  default: [
    ["Konu çalışması", "Öncelikli konu"], ["Soru çözümü", "Eksik konu taraması"], ["Tekrar", "Yanlış analizi"]
  ]
};

function rotateQuote() {
  const quote = quotes[quoteIndex % quotes.length];
  byId("quoteText").textContent = quote.text;
  byId("quoteSource").textContent = quote.source;
  byId("floatingQuoteText").textContent = quote.text;
  byId("floatingQuoteSource").textContent = quote.source;
  quoteIndex += 1 + Math.floor(Math.random() * Math.max(1, quotes.length - 1));
}

function updateCountdown() {
  const value = byId("examDate").value;
  if (!value) {
    byId("examDays").textContent = "--";
    return;
  }

  const today = new Date();
  const exam = new Date(`${value}T00:00:00`);
  const days = Math.ceil((exam - today) / 86400000);
  byId("examDays").textContent = Math.max(days, 0);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "";
  return new Date(`${value}T00:00:00`).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function addDays(value, amount) {
  const date = new Date(`${value || todayIso()}T00:00:00`);
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

function toPrayerApiDate(value) {
  const [year, month, day] = value.split("-");
  return `${day}-${month}-${year}`;
}

function cleanPrayerTime(value) {
  return String(value || "").match(/\d{2}:\d{2}/)?.[0] || "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function extractLinks(text) {
  return String(text || "").match(/https?:\/\/[^\s)]+/g) || [];
}

function parseResourceBooks(text) {
  return String(text || "")
    .split(/[.\n;]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [subjectPart, ...rest] = part.split(":");
      return {
        subject: rest.length ? subjectPart.trim() : "",
        book: (rest.length ? rest.join(":") : part).replace(/\b(yarısı|çoğu|azı|bir kısmı)\b.*$/i, "").trim()
      };
    })
    .filter((item) => item.book);
}

function pickResourceForTopic(resources, topic, dayOffset = 0) {
  if (!resources.length) return "";
  const normalizedSubject = topic.subject.toLocaleLowerCase("tr-TR");
  const match = resources.find((item) =>
    item.subject && normalizedSubject.includes(item.subject.toLocaleLowerCase("tr-TR").split(" ")[0])
  );
  return (match || resources[dayOffset % resources.length]).book;
}

function parseVideoPlan(text) {
  const links = extractLinks(text);
  const cleaned = String(text || "").replace(/https?:\/\/[^\s)]+/g, "").trim();
  return {
    title: cleaned || "Paylaşılan video ders / oynatma listesi",
    links
  };
}

function timeToMinutes(value) {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

function addMinutesToTime(value, amount) {
  const minutes = timeToMinutes(value);
  if (minutes < 0) return value;
  const next = (minutes + amount + 1440) % 1440;
  const hour = String(Math.floor(next / 60)).padStart(2, "0");
  const minute = String(next % 60).padStart(2, "0");
  return `${hour}:${minute}`;
}

function planSortValue(item) {
  if (item.title === "Uyku") return 99999;
  return timeToMinutes(item.time);
}

function getPlanRange() {
  const start = byId("planStartDate").value || todayIso();
  const end = byId("planEndDate").value || byId("examDate").value || start;
  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);
  const days = Math.max(1, Math.ceil((endDate - startDate) / 86400000) + 1);

  return {
    start,
    end,
    days,
    label: `${formatDate(start)} - ${formatDate(end)} (${days} gün)`
  };
}

function getDayOffset() {
  const range = getPlanRange();
  const startDate = new Date(`${range.start}T00:00:00`);
  const viewDate = new Date(`${selectedViewDate || range.start}T00:00:00`);
  return Math.max(0, Math.floor((viewDate - startDate) / 86400000));
}

function getExamBankKey(exam) {
  if (exam.includes("YKS")) return "YKS";
  if (exam.includes("LGS")) return "LGS";
  if (exam.includes("KPSS")) return "KPSS";
  if (exam.includes("DGS")) return "DGS";
  if (exam.includes("TUS")) return "TUS";
  return "default";
}

function getTopicForDay(exam, dayOffset, shift = 0) {
  const bank = examTopicBanks[getExamBankKey(exam)] || examTopicBanks.default;
  const [subject, topic] = bank[(dayOffset + shift) % bank.length];
  return { subject, topic };
}

function dayVariant(item, dayOffset) {
  if (item.title.includes("Plan takvimi")) return item;

  const exam = byId("examType").value;
  const resourceBooks = parseResourceBooks(byId("resources").value);
  const videoPlan = parseVideoPlan(byId("videos").value);
  const mainTopic = getTopicForDay(exam, dayOffset);
  const questionTopic = getTopicForDay(exam, dayOffset, 1);
  const book = pickResourceForTopic(resourceBooks, questionTopic, dayOffset);
  const testNumber = (dayOffset % 8) + 1;
  const videoLink = videoPlan.links[dayOffset % Math.max(videoPlan.links.length, 1)];
  const questionBonus = dayOffset % 3 === 0 ? " Öncelik: konu oturtma." : dayOffset % 3 === 1 ? " Öncelik: hız kazanma." : " Öncelik: yanlış kapatma.";

  if (item.title.includes("Konu çalışması") || item.title.includes("ana konu")) {
    return {
      ...item,
      title: `${mainTopic.subject}: ${mainTopic.topic}`,
      detail: `${exam} konu havuzundan seçildi. ${item.detail}`
    };
  }

  if (item.title.includes("Soru çözümü")) {
    const sourceText = book
      ? `${book} kitabından ${questionTopic.topic} Test ${testNumber} çöz.`
      : `${questionTopic.subject}: ${questionTopic.topic} için uygun kaynaktan Test ${testNumber} çöz.`;
    return {
      ...item,
      detail: `${sourceText} ${item.detail}${questionBonus}`
    };
  }

  if (item.title.includes("Video ders")) {
    return {
      ...item,
      detail: `${mainTopic.subject}: ${mainTopic.topic} videosunu izle. ${videoPlan.title}`,
      link: videoLink || item.link || ""
    };
  }

  return item;
}

function updateVisiblePlanTitle() {
  const date = selectedViewDate || byId("viewDate").value || todayIso();
  const range = getPlanRange();
  const inRange = date >= range.start && date <= range.end;
  byId("visiblePlanTitle").textContent = `${formatDate(date)} planı${inRange ? "" : " (aralık dışı)"}`;
}

function getManualPrayerTimes() {
  const times = {};
  prayerFields.forEach((field) => {
    const value = byId(field.input).value;
    if (value) times[field.key] = value;
  });
  return times;
}

function applyPrayerTimesToInputs(times) {
  prayerFields.forEach((field) => {
    const value = cleanPrayerTime(times[field.key]);
    if (value) byId(field.input).value = value;
  });
}

function getPrayerItems() {
  if (!byId("includePrayer").checked) return [];
  const date = selectedViewDate || byId("viewDate").value || todayIso();
  const times = prayerTimesCache[date] || getManualPrayerTimes();

  return prayerFields
    .map((field) => ({
      id: `prayer-${field.key}-${date}`,
      time: cleanPrayerTime(times[field.key]),
      title: `${field.label} namazı`,
      detail: "Bu vakit korunur; ders, ödev veya telafi bu saatin üstüne konmaz.",
      completed: false,
      protected: true
    }))
    .filter((item) => item.time);
}

function getIshaSupportItems() {
  if (!byId("includePrayer").checked) return [];
  const date = selectedViewDate || byId("viewDate").value || todayIso();
  const times = prayerTimesCache[date] || getManualPrayerTimes();
  const isha = cleanPrayerTime(times.Isha);
  if (!isha) return [];

  return [
    {
      id: `isha-prep-${date}`,
      time: addMinutesToTime(isha, -35),
      title: "Akşam toparlama",
      detail: "Namaz vaktini sıkıştırmadan kısa yanlış taraması ve masa düzeni.",
      completed: false
    },
    {
      id: `isha-after-${date}`,
      time: addMinutesToTime(isha, 25),
      title: "Gün sonu hazırlığı",
      detail: "Ağır konu yerine yanlış defteri, ertesi gün kaynak hazırlığı ve 20 dakikalık sakin tekrar.",
      completed: false
    }
  ];
}

async function loadPrayerTimesForDate(date = selectedViewDate || todayIso(), showStatus = false) {
  if (!byId("includePrayer").checked) return;
  if (prayerTimesCache[date]) {
    applyPrayerTimesToInputs(prayerTimesCache[date]);
    return;
  }

  const district = byId("prayerDistrict").value.trim();
  const city = byId("prayerCity").value.trim() || "Istanbul";
  const country = byId("prayerCountry").value.trim() || "Turkey";
  const lookupCity = district || city;
  const url = `https://api.aladhan.com/v1/timingsByCity/${toPrayerApiDate(date)}?city=${encodeURIComponent(lookupCity)}&country=${encodeURIComponent(country)}&method=13`;

  try {
    if (showStatus) byId("prayerStatus").textContent = "Canlı vakitler alınıyor...";
    const response = await fetch(url);
    if (!response.ok) throw new Error("Vakit alınamadı");
    const payload = await response.json();
    const timings = payload?.data?.timings || {};
    prayerTimesCache[date] = {
      Fajr: cleanPrayerTime(timings.Fajr),
      Dhuhr: cleanPrayerTime(timings.Dhuhr),
      Asr: cleanPrayerTime(timings.Asr),
      Maghrib: cleanPrayerTime(timings.Maghrib),
      Isha: cleanPrayerTime(timings.Isha)
    };
    applyPrayerTimesToInputs(prayerTimesCache[date]);
    byId("prayerStatus").textContent = `${formatDate(date)} için ${country} / ${city}${district ? " / " + district : ""} vakitleri Diyanet yöntemiyle alındı.`;
    renderPlan();
  } catch (error) {
    byId("prayerStatus").textContent = "Canlı vakit alınamadı. Resmi yerel vakitleri elle girersen program onları korur.";
  }
}

function applyThemeColor() {
  const color = byId("themeColor").value || "#f4faf8";
  document.body.style.background = `linear-gradient(120deg, ${color}ee, rgba(255, 255, 255, 0.88)), url("assets/study-pattern.svg")`;
  document.body.style.backgroundAttachment = "fixed";
  document.body.style.backgroundSize = "cover, 520px auto";
}

function skipField(target) {
  skippedFields.add(target);
  const field = byId(target);
  if (field) field.value = "";
  const button = document.querySelector(`[data-skip-target="${target}"]`);
  if (button) button.textContent = "Atlandı";
}

function syncPlanEndWithExam() {
  if (!byId("planEndDate").value && byId("examDate").value) {
    byId("planEndDate").value = byId("examDate").value;
  }
}

function updateEducationFields() {
  const profile = educationProfiles[byId("educationStatus").value];
  byId("schoolHoursField").classList.toggle("is-hidden", !profile.showSchool);
  byId("workHoursField").classList.toggle("is-priority", profile.showWork);
  byId("schoolHours").placeholder = profile.schoolPlaceholder;
  byId("workHours").placeholder = profile.workPlaceholder;

  if (!profile.showSchool) {
    byId("schoolHours").value = "";
  }

  updateAutoQuestionGoal();
}

function calculateQuestionGoal() {
  const level = levelProfiles[byId("studentLevel").value] || levelProfiles.middle;
  const pace = paceProfiles[byId("studyPace").value] || paceProfiles.balanced;
  const education = byId("educationStatus").value;
  const exam = byId("examType").value;
  let goal = level.baseQuestions + pace.extraQuestions;

  if (education === "working") goal -= 25;
  if (education === "active-school" || education === "university") goal -= 15;
  if (exam.includes("TUS")) goal += 30;
  if (exam.includes("LGS")) goal += 5;
  if (exam.includes("YKS") || exam.includes("KPSS")) goal += 10;

  return Math.max(40, goal);
}

function updateAutoQuestionGoal() {
  const goal = calculateQuestionGoal();
  const level = levelProfiles[byId("studentLevel").value] || levelProfiles.middle;
  const pace = paceProfiles[byId("studyPace").value] || paceProfiles.balanced;
  byId("questionGoal").value = `${goal} soru / gün (${level.label}, ${pace.label})`;
}

function adjustLevelFromProgress() {
  const subject = byId("progressSubject").value;
  const correct = Number(byId("correctCount").value || 0);
  const wrong = Number(byId("wrongCount").value || 0);
  const total = correct + wrong;

  if (!total) {
    byId("progressStatus").textContent = "Seviye ayarı için en az bir doğru/yanlış sonucu gir.";
    return;
  }

  const previous = progressBySubject[subject] || { correct: 0, wrong: 0 };
  previous.correct += correct;
  previous.wrong += wrong;
  progressBySubject[subject] = previous;

  const subjectTotal = previous.correct + previous.wrong;
  const ratio = previous.correct / subjectTotal;
  const current = byId("studentLevel").value;
  let index = levelOrder.indexOf(current);
  let message = `${subject} için veri birikiyor; seviye şimdilik korundu.`;

  if (subjectTotal < 80) {
    message = `${subject} için ${subjectTotal} soru kaydedildi. Seviye değişimi için biraz daha veri toplanacak.`;
  } else if (ratio >= 0.82 && index < levelOrder.length - 1) {
    index += 1;
    message = `${subject} başarısı kalıcı görünüyor. Program seviyeyi bir kademe artırdı.`;
  } else if (ratio <= 0.55 && index > 0) {
    index -= 1;
    message = `${subject} eksikleri yoğun. Program seviyeyi bir kademe temele çekti.`;
  } else if (ratio <= 0.55) {
    message = "Temel seviye korunuyor; program konu oturtma ve yanlış kapatmaya ağırlık verecek.";
  } else if (subjectTotal >= 80) {
    message = `${subject} gidişatı dengeli. Program seviyeyi korudu.`;
  }

  byId("studentLevel").value = levelOrder[index];
  updateAutoQuestionGoal();
  byId("progressStatus").textContent = `${message} Biriken başarı oranı: ${Math.round(ratio * 100)}%.`;

  if (plan.length) {
    makePlanFromForm();
  }
}

function updateEntryMode() {
  const isUpload = Boolean(byId("fileInput").files[0]);
  document.querySelectorAll(".wide-field").forEach((field) => {
    field.classList.toggle("is-secondary", isUpload);
  });
  document.querySelector(".file-drop").classList.toggle("is-active-upload", isUpload);
  byId("fileStatus").textContent = isUpload
    ? "Dosyayı seçince program saatleri plana ana veri olarak dahil edilir."
    : "Elindeki okul, dershane veya özel ders programını tek tek yazmadan ekleyebilirsin.";
}

function renderPlan() {
  const list = byId("planList");
  list.innerHTML = "";
  updateVisiblePlanTitle();
  const dayOffset = getDayOffset();

  const visiblePlan = [...plan.map((item) => dayVariant(item, dayOffset)), ...getPrayerItems(), ...getIshaSupportItems()]
    .sort((a, b) => planSortValue(a) - planSortValue(b));

  visiblePlan.forEach((item) => {
    const row = document.createElement("article");
    row.className = `plan-item${item.completed ? " completed" : ""}${item.protected ? " protected" : ""}`;
    row.style.setProperty("--done-color", item.color || selectedColor);
    row.dataset.id = item.id;

    const safeLink = item.link ? escapeHtml(item.link) : "";
    row.innerHTML = `
      <time>${escapeHtml(item.time)}</time>
      <div>
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.detail)}</span>
        ${safeLink ? `<a class="plan-link" href="${safeLink}" target="_blank" rel="noopener noreferrer">Videoya git</a>` : ""}
      </div>
      <button class="check-btn" type="button" aria-label="Görevi tamamla" aria-pressed="${item.completed}">
        ${item.completed ? "✓" : ""}
      </button>
    `;

    row.addEventListener("click", (event) => {
      selectedPlanId = item.id;
      document.querySelectorAll(".plan-item").forEach((node) => node.classList.remove("selected"));
      row.classList.add("selected");

      if (event.target.classList.contains("check-btn")) {
        item.completed = !item.completed;
        item.color = selectedColor;
        renderPlan();
      }
    });

    list.appendChild(row);
  });
}

function setViewDate(value) {
  selectedViewDate = value || todayIso();
  byId("viewDate").value = selectedViewDate;
  renderPlan();
  loadPrayerTimesForDate(selectedViewDate);
}

function renderResources() {
  const grid = byId("resourceCards");
  grid.innerHTML = "";

  sourceAdvice.forEach((card) => {
    const node = document.createElement("article");
    node.className = "resource-card";
    node.innerHTML = `<strong>${card.title}</strong><p>${card.text}</p>`;
    grid.appendChild(node);
  });
}

function makePlanFromForm() {
  const exam = byId("examType").value;
  const range = getPlanRange();
  const uploadedFile = byId("fileInput").files[0]?.name || "";
  const schoolFile = byId("schoolFile").files[0]?.name || "";
  const workFile = byId("workFile").files[0]?.name || "";
  const courseFile = byId("courseFile").files[0]?.name || "";
  const profile = educationProfiles[byId("educationStatus").value];
  const school = byId("schoolHours").value.trim();
  const work = skippedFields.has("workHours") ? "" : byId("workHours").value.trim();
  const course = skippedFields.has("courseHours") ? "" : byId("courseHours").value.trim();
  const commute = Number(byId("commute").value || 0);
  const questions = calculateQuestionGoal();
  const sleep = byId("sleepTime").value || "23:30";
  const wake = byId("wakeTime").value || "07:00";
  const resources = skippedFields.has("resources") ? "" : byId("resources").value.trim();
  const homework = skippedFields.has("homework") ? "" : byId("homework").value.trim();
  const videos = skippedFields.has("videos") ? "" : byId("videos").value.trim();
  const videoPlan = parseVideoPlan(videos);
  const firstTopic = getTopicForDay(exam, 0);
  const fixedBlocks = [
    profile.showSchool && school ? `Okul: ${school}` : "",
    profile.showSchool && schoolFile ? `Okul program dosyası: ${schoolFile}` : "",
    work ? `İş/sorumluluk: ${work}` : "",
    workFile ? `İş program dosyası: ${workFile}` : "",
    course ? `Dershane/özel ders: ${course}` : "",
    courseFile ? `Dershane/özel ders dosyası: ${courseFile}` : "",
    uploadedFile ? `Yüklenen program: ${uploadedFile}` : ""
  ].filter(Boolean);
  const fixedSummary = fixedBlocks.length
    ? fixedBlocks.join(" | ")
    : uploadedFile
      ? "PDF/fotoğraf yüklendiğinde okul, dershane ve özel ders saatleri buradan otomatik yerleşir."
      : profile.note;
  const sourceDetail = uploadedFile
    ? `${uploadedFile} dosyasındaki saatler ana program verisi olarak alınır; belirsiz yerler öğrenciden onay ister.`
    : resources
      ? `Kaynak listendeki kitaplardan ${firstTopic.subject}: ${firstTopic.topic} çalış`
      : `Seviyene uygun kaynakla ${firstTopic.subject}: ${firstTopic.topic} konusundan başla`;

  plan = [
    ["Aralık", "Plan takvimi", range.label],
    [wake, "Uyanış ve hazırlık", `Güne sakin başla; ulaşım payı: ${commute} dk`],
    ["08:00", "Konu çalışması", sourceDetail],
    ["09:35", "Kısa mola", "Konu sonrası 10-15 dakika su, hareket ve zihni boşaltma molası."],
    ["09:55", "Soru çözümü", `Günlük hedefi program belirledi: ${questions} soru; yanlışları ayrı işaretle`],
    ["12:30", "Yemek ve dinlenme", "Zihni toparlayan gerçek mola"],
    ["13:30", `${profile.label} plan dengesi`, fixedSummary],
    ["17:30", "Ödev yayma", homework || "Dershane/özel ders ödevi girildiğinde teslim tarihine kadar bölünür"],
    ["19:00", "Video ders + not", videos ? `${videoPlan.title} üzerinden ilerle` : "Oynatma listesi girildiğinde video süresine not alma payı eklenir", videoPlan.links[0] || ""],
    ["20:30", "Hobi / ev işi", "Program sadece ders değil, düzenli yaşam akışını da korur"],
    ["21:30", "Yanlış analizi", "Eksik konu atlanmaz; gerekirse telafi bloğuna taşınır"],
    [sleep, "Uyku", "Uyku saati geçtiyse sistem dinlenme sürelerinden orantılı kısma önerir"]
  ].map((item, index) => ({
    id: index + 1,
    time: item[0],
    title: item[1],
    detail: item[2],
    link: item[3] || "",
    completed: false
  }));

  setViewDate(range.start);
}

function rebalancePlan() {
  const change = byId("weeklyChange").value.trim();
  if (!change) return;

  const nextId = Math.max(...plan.map((item) => item.id)) + 1;
  plan.splice(4, 0, {
    id: nextId,
    time: "Esnek",
    title: "Haftalık değişiklik telafisi",
    detail: change,
    completed: false
  });
  renderPlan();
}

function markMissedForRecovery() {
  const target = plan.find((item) => item.id === selectedPlanId) || plan.find((item) => !item.completed);
  if (!target) return;

  plan.push({
    id: Math.max(...plan.map((item) => item.id)) + 1,
    time: "Telafi",
    title: `${target.title} telafisi`,
    detail: "Önce molalardan orantılı kısılır, konu atlanmadan tekrar programa alınır.",
    completed: false
  });
  renderPlan();
}

function fillDemo() {
  byId("studentName").value = "Ayşe";
  byId("studentEmail").value = "ayse@example.com";
  byId("examType").value = "YKS";
  byId("educationStatus").value = "graduate";
  byId("studentLevel").value = "middle";
  byId("studyPace").value = "balanced";
  byId("examDate").value = "2027-06-20";
  byId("planStartDate").value = todayIso();
  byId("planEndDate").value = "2027-06-20";
  updateEducationFields();
  byId("schoolHours").value = "";
  byId("workHours").value = "";
  byId("courseHours").value = "Salı/perşembe 17:00-19:00 dershane";
  byId("resources").value = "Matematik: 345 TYT Matematik. Türkçe: Paragraf denemeleri. Biyoloji: Palme konu kitabı.";
  byId("homework").value = "Kimya ödev: mol konusu 60 soru, cuma teslim. Matematik: fonksiyonlar test 4-6.";
  byId("videos").value = "YouTube matematik kampı: Fonksiyonlar oynatma listesi, videolar 35-45 dk.";
  updateEntryMode();
  updateAutoQuestionGoal();
  updateCountdown();
  makePlanFromForm();
}

byId("plannerForm").addEventListener("submit", (event) => {
  event.preventDefault();
  makePlanFromForm();
  document.querySelector("#takip").scrollIntoView({ behavior: "smooth" });
});

byId("signupForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = byId("studentName").value.trim() || "öğrenci";
  alert(`${name}, Rutinix hesabın hazır. Şimdi programını oluşturalım.`);
});

byId("examDate").addEventListener("change", () => {
  syncPlanEndWithExam();
  updateCountdown();
});
byId("viewDate").addEventListener("change", (event) => setViewDate(event.target.value));
byId("prevDayBtn").addEventListener("click", () => setViewDate(addDays(selectedViewDate || byId("viewDate").value, -1)));
byId("nextDayBtn").addEventListener("click", () => setViewDate(addDays(selectedViewDate || byId("viewDate").value, 1)));
byId("educationStatus").addEventListener("change", updateEducationFields);
byId("studentLevel").addEventListener("change", updateAutoQuestionGoal);
byId("studyPace").addEventListener("change", updateAutoQuestionGoal);
byId("examType").addEventListener("change", updateAutoQuestionGoal);
byId("rebalanceBtn").addEventListener("click", rebalancePlan);
byId("missedBtn").addEventListener("click", markMissedForRecovery);
byId("demoFill").addEventListener("click", fillDemo);
byId("printPlan").addEventListener("click", () => window.print());
byId("updateProgressBtn").addEventListener("click", adjustLevelFromProgress);
byId("themeColor").addEventListener("input", applyThemeColor);
byId("fetchPrayerTimes").addEventListener("click", () => {
  prayerTimesCache = {};
  loadPrayerTimesForDate(selectedViewDate || byId("viewDate").value || todayIso(), true);
});
["prayerCountry", "prayerCity", "prayerDistrict"].forEach((id) => {
  byId(id).addEventListener("change", () => {
    prayerTimesCache = {};
  });
});
byId("includePrayer").addEventListener("change", renderPlan);
prayerFields.forEach((field) => {
  byId(field.input).addEventListener("change", () => {
    const date = selectedViewDate || byId("viewDate").value || todayIso();
    delete prayerTimesCache[date];
    renderPlan();
  });
});

byId("fileInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  byId("fileName").textContent = file ? file.name : "Dosya seçilmedi";
  byId("fileStatus").textContent = file
    ? "Dosya alındı. Program oluşturulurken okul/dershane/özel ders saatleri bu dosyadan dikkate alınacak."
    : "Elindeki okul, dershane veya özel ders programını tek tek yazmadan ekleyebilirsin.";
  if (file) {
    updateEntryMode();
  }
});

document.querySelectorAll(".mini-upload-btn").forEach((button) => {
  button.addEventListener("click", () => {
    byId(button.dataset.fileTarget).click();
  });
});

document.querySelectorAll(".hidden-file").forEach((input) => {
  input.addEventListener("change", (event) => {
    const file = event.target.files[0];
    const status = byId(event.target.dataset.statusTarget);
    status.textContent = file ? `${file.name} eklendi` : "Dosya seçilmedi";
    status.classList.toggle("has-file", Boolean(file));
  });
});

document.querySelectorAll(".skip-btn").forEach((button) => {
  button.addEventListener("click", () => {
    skipField(button.dataset.skipTarget);
    updateEntryMode();
  });
});

document.querySelectorAll(".swatch").forEach((button) => {
  button.addEventListener("click", () => {
    selectedColor = button.dataset.color;
    document.querySelectorAll(".swatch").forEach((node) => node.classList.remove("active"));
    button.classList.add("active");
  });
});

rotateQuote();
setInterval(rotateQuote, 9000);
byId("planStartDate").value = todayIso();
setViewDate(todayIso());
applyThemeColor();
updateEducationFields();
updateEntryMode();
updateAutoQuestionGoal();
renderPlan();
renderResources();
