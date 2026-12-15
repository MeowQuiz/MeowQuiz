import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD-t8LMeRMzzBq2aqbR-Nz_K3HRgJeN5Dw",
  authDomain: "meowquiz-3eaa6.firebaseapp.com",
  projectId: "meowquiz-3eaa6",
  storageBucket: "meowquiz-3eaa6.firebasestorage.app",
  messagingSenderId: "53060188950",
  appId: "1:53060188950:web:a999aca9fc9a415ab2ee37",
  measurementId: "G-W65ER7ZFW3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const CATS = [
  { id: "classic", name: "الأساسي" },
  { id: "ginger", name: "البرتقالي" },
  { id: "tuxedo", name: "الرسمي" },
  { id: "calico", name: "الملون" }
];

const SESSION_LENGTH_OPTIONS = [25, 50, 75];
const DEFAULT_SOLO_COUNT = 25;
const TARGET_QUESTION_COUNT = 10;
const MAX_BANK_QUESTIONS = 150;

function isSoloQuizMode(mode) {
  return mode === "mask" || mode === "pick";
}

function normalizeBank(list, modeLabel) {
  return list.slice(0, MAX_BANK_QUESTIONS).map((q, idx) => ({
    id: `${modeLabel}_${idx + 1}`,
    text: q.text,
    options: q.options.map(o => ({ ...o })),
    correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0
  }));
}

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandomQuestions(bank, count) {
  const maxAllowed = Math.min(count, bank.length);
  const cloned = JSON.parse(JSON.stringify(bank));
  const pickedQuestions = shuffleArray(cloned).slice(0, maxAllowed);

  return pickedQuestions.map((q) => {
    if (!Array.isArray(q.options) || q.options.length <= 1) return q;

    const correctIdx = typeof q.correctIndex === "number" ? q.correctIndex : 0;
    const correctOption = q.options[correctIdx] || q.options[0];
    const shuffledOptions = shuffleArray(q.options);
    const newCorrectIndex = Math.max(0, shuffledOptions.indexOf(correctOption));

    return {
      ...q,
      options: shuffledOptions,
      correctIndex: newCorrectIndex
    };
  });
}

const RAW_QUESTIONS_BY_MODE = {
  tree: [
    {
      text: "لو انزنقت في آخر الشهر وما بقى معي إلا 20 ريال، وش أطلب؟",
      options: [
        { label: "شاورما وعصير", mediaKey: "burger" },
        { label: "قهوة سوداء", mediaKey: "coffee" },
        { label: "أطبخ في البيت", mediaKey: "home" },
        { label: "رز ودجاج", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر مشروب مستحيل أرفضه؟",
      options: [
        { label: "قهوة مختصة", mediaKey: "coffee" },
        { label: "شاي بالنعناع", mediaKey: "tea" },
        { label: "مشروب بارد", mediaKey: "burger" },
        { label: "أي شيء دافي", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "لو قررت أسافر فجأة لحالي، وين تتوقع بروح؟",
      options: [
        { label: "أبها والجو البارد", mediaKey: "abha" },
        { label: "أجلس في البيت أريح", mediaKey: "home" },
        { label: "أطلع أتمشى وأتعشى", mediaKey: "burger" },
        { label: "كشتة وبر", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "إذا تضايقت أو عصبت، وش أسوي غالباً؟",
      options: [
        { label: "أنام وأسحب على الكل", mediaKey: "home" },
        { label: "أطلب أكل يروقني", mediaKey: "burger" },
        { label: "أشرب قهوة وأهدأ", mediaKey: "coffee" },
        { label: "أطلع أغير جو", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أفضل قعدة عندي في الويكند؟",
      options: [
        { label: "البيت والجوال واللعب", mediaKey: "home" },
        { label: "عزيمة وغداء ثقيل", mediaKey: "kabsa" },
        { label: "كوفي وسوالف", mediaKey: "coffee" },
        { label: "طلعة بر وشاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر تطبيق أكون فيه أغلب وقتي؟",
      options: [
        { label: "تيك توك", mediaKey: "home" },
        { label: "مقاطع قهوة وسوالف", mediaKey: "coffee" },
        { label: "وصفات وأكل", mediaKey: "burger" },
        { label: "رحلات وسفر", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "إذا كنت طفشان مرة، وش أول شيء يخطر ببالي؟",
      options: [
        { label: "أنام وأريح راسي", mediaKey: "home" },
        { label: "أطلع أطلب وجبة", mediaKey: "burger" },
        { label: "أسوي كوب شاي", mediaKey: "tea" },
        { label: "أخطط لسفرة", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "وش الشيء اللي أعتبره خط أحمر وما أسمح فيه؟",
      options: [
        { label: "الأهل والكرامة", mediaKey: "home" },
        { label: "تأخير الغداء", mediaKey: "kabsa" },
        { label: "نقص القهوة", mediaKey: "coffee" },
        { label: "إلغاء الطلعة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو عزمتني على غداء دسم، وش تختار لي؟",
      options: [
        { label: "كبسة وطبخ بيت", mediaKey: "kabsa" },
        { label: "برجر سريع", mediaKey: "burger" },
        { label: "شاي وخفايف", mediaKey: "tea" },
        { label: "قهوة وحلا", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يروّق مزاجي في نص اليوم؟",
      options: [
        { label: "كوب قهوة", mediaKey: "coffee" },
        { label: "أبها والهواء العليل", mediaKey: "abha" },
        { label: "قعدة بيت هادئة", mediaKey: "home" },
        { label: "شاي في البراد", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو صحيت الساعة 3 الفجر وأنا جيعان، وش أدور في المطبخ؟",
      options: [
        { label: "أي شيء جاهز قدامي", mediaKey: "burger" },
        { label: "بقايا غداء أو كبسة", mediaKey: "kabsa" },
        { label: "أسوي شاي دافي", mediaKey: "tea" },
        { label: "أرجع أنام وأطنش الجوع", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر جو سفر يعجبني بعيد عن الزحمة؟",
      options: [
        { label: "ضباب أبها وبرادها", mediaKey: "abha" },
        { label: "أجلس في البيت أريح", mediaKey: "home" },
        { label: "ألف على مطاعم المدينة", mediaKey: "burger" },
        { label: "جلسة شاي في مكان هادئ", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو جاء ضيف فجأة وقت العصر، وش أول شيء أقدمه له؟",
      options: [
        { label: "قهوة وحلا", mediaKey: "coffee" },
        { label: "شاي بالنعناع", mediaKey: "tea" },
        { label: "عشاء خفيف من برا", mediaKey: "burger" },
        { label: "غداء أو كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يخليني أأجل شغلي أو مشاويري؟",
      options: [
        { label: "النوم والكسل", mediaKey: "home" },
        { label: "الاندماج في تيك توك", mediaKey: "home" },
        { label: "طلعة قهوة مفاجئة", mediaKey: "coffee" },
        { label: "الجوع والبحث عن أكل", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "لو خيروني بين يوم كامل في البيت أو يوم كامل في المولات، وش أختار؟",
      options: [
        { label: "البيت على جهازي أكيد", mediaKey: "home" },
        { label: "المول بشرط أكل وعشاء", mediaKey: "burger" },
        { label: "أطلع كوفي هادي بدل المول", mediaKey: "coffee" },
        { label: "أسافر أبها أبرك", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر وجبة ترضيني بسرعة لما أكون مستعجل؟",
      options: [
        { label: "برجر أو وجبة سريعة", mediaKey: "burger" },
        { label: "صحن كبسة", mediaKey: "kabsa" },
        { label: "قهوة وسناك", mediaKey: "coffee" },
        { label: "شاي وفطيرة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو معي ميزانية مفتوحة لرحلة نهاية أسبوع، وين أروح؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "أقضيها في البيت وأدلع نفسي", mediaKey: "home" },
        { label: "أفخم مطاعم الأكل", mediaKey: "kabsa" },
        { label: "كافيهات ومقاهي مميزة", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر مشروب أفضله في الليل والسهر؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "مشروب غازي أو عصير", mediaKey: "burger" },
        { label: "ماء وخلاص", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "إذا كنت مشغول جداً وما معي وقت أطبخ، وش الحل؟",
      options: [
        { label: "أطلب من أقرب مطعم", mediaKey: "burger" },
        { label: "آكل أي شيء سريع قدامي", mediaKey: "kabsa" },
        { label: "أكتفي بقهوة مؤقتاً", mediaKey: "coffee" },
        { label: "أأجل الأكل وأكمل شغلي", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يجمع بين الراحة والروقان بالنسبة لي؟",
      options: [
        { label: "البيت مع كوب قهوة", mediaKey: "coffee" },
        { label: "جو أبها البارد", mediaKey: "abha" },
        { label: "نومة طويلة بدون منبه", mediaKey: "home" },
        { label: "براد شاي في الهدوء", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو سألتني وش مشتهي الآن وأنا جوعان مرة، وش أقول؟",
      options: [
        { label: "أي شيء متوفر قدامي", mediaKey: "burger" },
        { label: "كبسة دسمة", mediaKey: "kabsa" },
        { label: "برجر وبطاطس", mediaKey: "burger" },
        { label: "شاي وأي شيء خفيف", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يعكر مزاجي بسرعة؟",
      options: [
        { label: "التعدي على الكرامة أو الأهل", mediaKey: "home" },
        { label: "الزحمة والإزعاج", mediaKey: "abha" },
        { label: "الصداع وقلة القهوة", mediaKey: "coffee" },
        { label: "الجوع وأنا مشغول", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "لو عندي ساعة فاضية قبل النوم، وش أسوي؟",
      options: [
        { label: "أتصفح تيك توك على السرير", mediaKey: "home" },
        { label: "أشرب شاي أو قهوة", mediaKey: "tea" },
        { label: "أرتب خطط اليوم التالي", mediaKey: "coffee" },
        { label: "أنام على طول", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أفضل مكان أستمتع فيه بالقهوة؟",
      options: [
        { label: "في البيت بهدوء", mediaKey: "home" },
        { label: "في كوفي رايق", mediaKey: "coffee" },
        { label: "في سفر أو أجواء أبها", mediaKey: "abha" },
        { label: "مع الأصحاب", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو خيروني في غداء يوم الجمعة، وش أختار؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة وحلا بعد الغداء", mediaKey: "coffee" },
        { label: "شاي وخفايف", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء أتمناه في إجازة قصيرة؟",
      options: [
        { label: "روحة أبها", mediaKey: "abha" },
        { label: "نوم وراحة في البيت", mediaKey: "home" },
        { label: "طلعات أكل ومطاعم", mediaKey: "burger" },
        { label: "روقان وقهوة", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "لو كنت متوتر من ضغط المهام، وش يساعدني أهدأ؟",
      options: [
        { label: "أخذ بريك ونوم أو راحة", mediaKey: "home" },
        { label: "كوب قهوة", mediaKey: "coffee" },
        { label: "طلعة تغير جو", mediaKey: "abha" },
        { label: "أطلب أكل أحبه", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يميز روتيني اليومي؟",
      options: [
        { label: "القهوة والجوال", mediaKey: "coffee" },
        { label: "قعدة البيت الطويلة", mediaKey: "home" },
        { label: "الأكل حسب المزاج", mediaKey: "burger" },
        { label: "الشاي وقت العصر", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو رجعت من مشوار متأخر وتعبان، وش أول شيء أسويه؟",
      options: [
        { label: "أرتاح وأنام في البيت", mediaKey: "home" },
        { label: "أطلب عشاء سريع", mediaKey: "burger" },
        { label: "أسوي قهوة أو شاي", mediaKey: "coffee" },
        { label: "أقعد على الجوال شوي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يخليني أتحمس لطلعة مفاجئة؟",
      options: [
        { label: "إذا كانت لأبها أو جو حلو", mediaKey: "abha" },
        { label: "إذا فيها أكل ومطعم", mediaKey: "burger" },
        { label: "إذا فيها قهوة وسوالف", mediaKey: "coffee" },
        { label: "إذا كانت خفيفة وما تطول", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو صرت مسؤول عن اختيار العشاء للشلة، وش أختار؟",
      options: [
        { label: "برجر أو خيارات متنوعة", mediaKey: "burger" },
        { label: "كبسة تكفي وتشبع", mediaKey: "kabsa" },
        { label: "نبدأ بقهوة ثم عشاء", mediaKey: "coffee" },
        { label: "شاي وفطاير وخفايف", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء ما أتنازل عنه في يومي؟",
      options: [
        { label: "كرامتي وراحتي", mediaKey: "home" },
        { label: "القهوة", mediaKey: "coffee" },
        { label: "وقت الجوال والراحة", mediaKey: "tea" },
        { label: "وجبة تشبعني", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "لو الجو برا مطر وبراد، وش أفضل سيناريو عندي؟",
      options: [
        { label: "أكون في أبها أو مكان بارد", mediaKey: "abha" },
        { label: "أقعد في البيت مع قهوة", mediaKey: "coffee" },
        { label: "أشرب شاي دافي", mediaKey: "tea" },
        { label: "أنام تحت البطانية", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يخليني أفتح تيك توك بدون ما أحس؟",
      options: [
        { label: "الطفش أو وقت الفراغ", mediaKey: "home" },
        { label: "بعد ما أخلص شغلي", mediaKey: "coffee" },
        { label: "قبل النوم", mediaKey: "tea" },
        { label: "وأنا جالس في البيت", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "لو خويك قال لك نطلع مكان هادي، وش تتوقع أختار؟",
      options: [
        { label: "البيت أو مكان بعيد عن الزحمة", mediaKey: "home" },
        { label: "كوفي هادي", mediaKey: "coffee" },
        { label: "أجواء أبها الهادئة", mediaKey: "abha" },
        { label: "جلسة شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر وجبة أستمتع فيها لما أكون معزوم؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة وحلا", mediaKey: "coffee" },
        { label: "شاي ومقبلات", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "لو قررت أخذ بريك من كل شيء، وين أكون؟",
      options: [
        { label: "في البيت", mediaKey: "home" },
        { label: "في أبها", mediaKey: "abha" },
        { label: "على كوب قهوة لحالي", mediaKey: "coffee" },
        { label: "في طلعة هادية", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر مشروب يصحصحني في بداية اليوم؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "عصير أو مشروب بارد", mediaKey: "burger" },
        { label: "ولا شيء قبل النوم الكافي", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "لو معي 50 ريال ومشتهي أروق نفسي، وش أسوي؟",
      options: [
        { label: "قهوة وحلا أو أكل خفيف", mediaKey: "coffee" },
        { label: "وجبة برجر", mediaKey: "burger" },
        { label: "أوفرها وأقعد في البيت", mediaKey: "home" },
        { label: "شاي وأغراض خفيفة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "وش أكثر شيء يختصر شخصيتي في جلسة سريعة؟",
      options: [
        { label: "قهوة وروقان وبيت", mediaKey: "coffee" },
        { label: "صراحة وخطوط حمراء واضحة", mediaKey: "home" },
        { label: "حب السفر لأبها", mediaKey: "abha" },
        { label: "أكل حسب الجوع والمزاج", mediaKey: "burger" }
      ],
      correctIndex: 0
    }
  ],

  mask: [
    {
      text: "ما أول هدية أهديت إلى الرسول صلى الله عليه وسلم بالمدينة ؟",
      options: [
        { label: "قصعة خبزاً وسمناً ولبناً وهي هدية من زيد بن حارثة" },
        { label: "تمر وماء من أهل المدينة" },
        { label: "حلة ثياب من الأنصار" },
        { label: "عسل وسمن من بني سليم" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من قُتل من المشركين في غزوة بدر الكبرى ؟",
      options: [
        { label: "الأسود بن عبد الأسد المخزومي والذي قتله حمزة بن عبد المطلب" },
        { label: "عتبة بن ربيعة وقتله علي بن أبي طالب" },
        { label: "أبو جهل وقتله ابنا عفراء" },
        { label: "أمية بن خلف وقتله بلال بن رباح" }
      ],
      correctIndex: 0
    },
    {
      text: "من هي أول امرأة بكر هاجرت ؟",
      options: [
        { label: "أم كلثوم بنت عقبة بن أبي معيط" },
        { label: "أسماء بنت أبي بكر" },
        { label: "رقية بنت النبي صلى الله عليه وسلم" },
        { label: "فاطمة بنت الخطاب" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من صام ؟",
      options: [
        { label: "آدم عليه السلام .. صام ثلاثة أيام في كل شهر" },
        { label: "نوح عليه السلام" },
        { label: "إبراهيم عليه السلام" },
        { label: "موسى عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول ما تكلم به رسول الله صلى الله عليه وسلم حين قدم المدينة ؟",
      options: [
        { label: "صلوا الأرحام ، وصلوا والناس نيام تدخلوا الجنة بسلام" },
        { label: "أفشوا السلام وأطعموا الطعام" },
        { label: "يا أيها الناس إنكم ملاقو ربكم" },
        { label: "اللهم اجعل لنا بها قراراً ورزقاً حسناً" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من صنف تفسير القرآن الكريم بالإسناد ؟",
      options: [
        { label: "مالك بن انس" },
        { label: "الطبري" },
        { label: "ابن كثير" },
        { label: "البخاري" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من هاجر من المسلمين إلى الحبشة ؟",
      options: [
        { label: "حاطب بن عمرو" },
        { label: "عثمان بن عفان" },
        { label: "جعفر بن أبي طالب" },
        { label: "عبد الله بن مسعود" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من لبس السروال ؟",
      options: [
        { label: "إبراهيم عليه السلام" },
        { label: "آدم عليه السلام" },
        { label: "يوسف عليه السلام" },
        { label: "سليمان عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من قاتل بالسيف ؟",
      options: [
        { label: "إبراهيم الخليل عليه السلام" },
        { label: "موسى عليه السلام" },
        { label: "داود عليه السلام" },
        { label: "يوشع بن نون عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من سمي أحمد ؟",
      options: [
        { label: "هو رسول الله صلى الله عليه وسلم، ولم يسم أحمد قبله" },
        { label: "عبد المطلب بن هاشم" },
        { label: "أحمد بن حنبل" },
        { label: "زيد بن حارثة" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من ولي بيت المال ؟",
      options: [
        { label: "أبو عبيدة الجراح" },
        { label: "عبد الله بن الأرقم" },
        { label: "الزبير بن العوام" },
        { label: "سعد بن أبي وقاص" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول جبل وضع في الأرض ؟",
      options: [
        { label: "جبل أبي قبيس بمكة" },
        { label: "جبل أحد" },
        { label: "جبل الطور" },
        { label: "جبل عرفات" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من ألف في أحكام القرآن ؟",
      options: [
        { label: "الإمام الشافعي رضي الله عنه" },
        { label: "أبو حنيفة النعمان" },
        { label: "مالك بن أنس" },
        { label: "أحمد بن حنبل" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول داعية إسلامي ؟",
      options: [
        { label: "مصعب بن عمير" },
        { label: "معاذ بن جبل" },
        { label: "أبو عبيدة بن الجراح" },
        { label: "سلمان الفارسي" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من أضاف اسم الله إلى اسمه من الخلفاء ؟",
      options: [
        { label: "المعتصم .. فقيل المعتصم بالله" },
        { label: "المأمون" },
        { label: "الرشيد" },
        { label: "المتوكل" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من فتق لسانه بالعربية ؟",
      options: [
        { label: "إسماعيل عليه السلام وهو ابن أربع عشرة سنة" },
        { label: "إبراهيم عليه السلام" },
        { label: "هود عليه السلام" },
        { label: "صالح عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من طاف بالبيت العتيق ؟",
      options: [
        { label: "الملائكة" },
        { label: "آدم عليه السلام" },
        { label: "إبراهيم وإسماعيل عليهما السلام" },
        { label: "جرهم" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من قال الشعر؟",
      options: [
        { label: "آدم عليه السلام" },
        { label: "امرؤ القيس" },
        { label: "حسان بن ثابت" },
        { label: "أبو طالب" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من استلم الحجر الأسود من الأئمة ؟",
      options: [
        { label: "ابن الزبير" },
        { label: "ابن عباس" },
        { label: "عمر بن الخطاب" },
        { label: "علي بن أبي طالب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول سورة نزلت في مكة المكرمة ؟",
      options: [
        { label: "العلق" },
        { label: "الفاتحة" },
        { label: "المدثر" },
        { label: "المزمل" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من اتخذ الدفاتر للدولة ؟",
      options: [
        { label: "يوسف عليه السلام" },
        { label: "سليمان عليه السلام" },
        { label: "عمر بن الخطاب" },
        { label: "معاوية بن أبي سفيان" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من يفيق بعد النفخ في الصور ؟",
      options: [
        { label: "الرسول صلى الله عليه وسلم" },
        { label: "إبراهيم عليه السلام" },
        { label: "جبريل عليه السلام" },
        { label: "موسى عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول أمير في الإسلام ؟",
      options: [
        { label: "عبد الله بن جحش الأسدي" },
        { label: "مصعب بن عمير" },
        { label: "خالد بن الوليد" },
        { label: "سعد بن معاذ" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من نقض العهد مع الرسول صلى الله عليه وسلم من القبائل اليهودية ؟",
      options: [
        { label: "يهود بني قينقاع" },
        { label: "يهود بني النضير" },
        { label: "يهود بني قريظة" },
        { label: "يهود خيبر" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من كتب لا إله إلا الله محمد رسول الله على العملة ؟",
      options: [
        { label: "الحجاج بن يوسف الثقفي" },
        { label: "عبد الملك بن مروان" },
        { label: "عمر بن الخطاب" },
        { label: "معاوية بن أبي سفيان" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول دار بنيت في مكة ؟",
      options: [
        { label: "دار الندوة" },
        { label: "دار الأرقم" },
        { label: "دار الخيزران" },
        { label: "دار هبيرة" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من أدخل عبادة الأصنام ؟",
      options: [
        { label: "أبو خزاعة عمرو بن لحي" },
        { label: "النمرود" },
        { label: "آزر" },
        { label: "أمية بن خلف" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من سل سيف في سبيل الله ؟",
      options: [
        { label: "الزبير بن العوام" },
        { label: "حمزة بن عبد المطلب" },
        { label: "علي بن أبي طالب" },
        { label: "خالد بن الوليد" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول ملك فرعوني آمن بالتوحيد ؟",
      options: [
        { label: "اخناتون" },
        { label: "رمسيس الثاني" },
        { label: "توت عنخ آمون" },
        { label: "تحتمس الثالث" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول جبار في الأرض لعنه الله ؟",
      options: [
        { label: "النمرود" },
        { label: "فرعون" },
        { label: "قارون" },
        { label: "شداد" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول مسلم ركب بحر الروم ؟",
      options: [
        { label: "معاوية بن أبي سفيان" },
        { label: "عمرو بن العاص" },
        { label: "عبد الله بن أبي السرح" },
        { label: "أبو أيوب الأنصاري" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من قال أما بعد ؟",
      options: [
        { label: "نبي الله داود عليه السلام" },
        { label: "سليمان عليه السلام" },
        { label: "محمد صلى الله عليه وسلم" },
        { label: "أبو بكر الصديق" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول قاضي في البصرة ؟",
      options: [
        { label: "أبو مريم الحنفي" },
        { label: "شريح القاضي" },
        { label: "أبو موسى الأشعري" },
        { label: "كعب بن سور" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول قاضي في الكوفة ؟",
      options: [
        { label: "جبير بن القشعم" },
        { label: "شريح القاضي" },
        { label: "علي بن أبي طالب" },
        { label: "عبد الله بن مسعود" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول قاضي في مصر ؟",
      options: [
        { label: "قيس بن أبي العاص" },
        { label: "عمرو بن العاص" },
        { label: "كعب بن يسار" },
        { label: "سليم بن عتر" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من عمل الأوزان ؟",
      options: [
        { label: "الحجاج بن يوسف" },
        { label: "يوسف عليه السلام" },
        { label: "عمر بن الخطاب" },
        { label: "سليمان عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من أمر بتجويف المحاريب ؟",
      options: [
        { label: "الوليد بن عبد الملك" },
        { label: "عمر بن عبد العزيز" },
        { label: "سليمان بن عبد الملك" },
        { label: "هشام بن عبد الملك" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من فرش المسجد بالحصبة ؟",
      options: [
        { label: "عمر بن الخطاب" },
        { label: "عثمان بن عفان" },
        { label: "أبو بكر الصديق" },
        { label: "علي بن أبي طالب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول جيش خرج من المدينة بعد وفاة الرسول صلى الله عليه وسلم ؟",
      options: [
        { label: "جيش سلمة بن الزبير" },
        { label: "جيش أسامة بن زيد" },
        { label: "جيش خالد بن الوليد" },
        { label: "جيش عمرو بن العاص" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من تمنى الموت ؟",
      options: [
        { label: "يوسف عليه السلام" },
        { label: "أيوب عليه السلام" },
        { label: "موسى عليه السلام" },
        { label: "يعقوب عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول صلاة فرضت على الرسول صلى الله عليه وسلم ؟",
      options: [
        { label: "صلاة الظهر" },
        { label: "صلاة الفجر" },
        { label: "صلاة المغرب" },
        { label: "صلاة العصر" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من أذن في السماء ؟",
      options: [
        { label: "جبريل عليه السلام" },
        { label: "ميكائيل عليه السلام" },
        { label: "إسرافيل عليه السلام" },
        { label: "بلال بن رباح" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من قدر الساعات الاثنى عشرة ؟",
      options: [
        { label: "نوح عليه السلام في السفينة ليعرف مواقيت الصلاة" },
        { label: "إدريس عليه السلام" },
        { label: "آدم عليه السلام" },
        { label: "سليمان عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من قال سبحان ربي الأعلى ؟",
      options: [
        { label: "إسرافيل عليه السلام" },
        { label: "جبريل عليه السلام" },
        { label: "ميكائيل عليه السلام" },
        { label: "آدم عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من أظهر التوحيد بمكة ؟",
      options: [
        { label: "قس بن ساعدة ـ ورقة بن نوفل" },
        { label: "أبو بكر الصديق" },
        { label: "زيد بن عمرو بن نفيل" },
        { label: "خديجة بنت خويلد" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول شيء بناه الله ؟",
      options: [
        { label: "السماء" },
        { label: "الأرض" },
        { label: "العرش" },
        { label: "الكعبة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول ما كتب القلم ؟",
      options: [
        { label: "أنا التواب أتوب على من تاب" },
        { label: "بسم الله الرحمن الرحيم" },
        { label: "لا إله إلا الله" },
        { label: "اكتب مقادير كل شيء" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أول يوم خلقه الله ؟",
      options: [
        { label: "يوم الأحد" },
        { label: "يوم السبت" },
        { label: "يوم الجمعة" },
        { label: "يوم الاثنين" }
      ],
      correctIndex: 0
    },
    {
      text: "من أول من بنى السجون في الاسلام ؟",
      options: [
        { label: "علي بن أبي طالب رضي الله عنه" },
        { label: "عمر بن الخطاب" },
        { label: "عثمان بن عفان" },
        { label: "معاوية بن أبي سفيان" }
      ],
      correctIndex: 0
    },
    {
      text: "من هم القضاة العرب ؟",
      options: [
        { label: "أبو بكر ، عمر ، ابن مسعود ، أبو موسى رضي الله عنهم جميعاً" },
        { label: "عمر ، عثمان ، علي ، طلحة رضي الله عنهم" },
        { label: "أبو بكر ، عمر ، سعد ، أبو عبيدة رضي الله عنهم" },
        { label: "معاذ ، أبي ، ابن عباس ، زيد رضي الله عنهم" }
      ],
      correctIndex: 0
    },
    {
      text: "من هم الدهاة الأربعة ؟",
      options: [
        { label: "معاوية ، عمرو ، المغيرة ، زياد رضي الله عنهم" },
        { label: "معاوية ، عمرو ، خالد ، أبو موسى" },
        { label: "عمرو ، المغيرة ، الحجاج ، الزبير" },
        { label: "معاوية ، زياد ، قتيبة ، مسلم" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو الصحابي الذي كانت الملائكة تسلم عليه ؟",
      options: [
        { label: "عمران بن حصين رضي الله عنه" },
        { label: "سعد بن معاذ رضي الله عنه" },
        { label: "حنظلة بن أبي عامر رضي الله عنه" },
        { label: "طلحة بن عبيد الله رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو الذي كان تستحي منه ملائكة السماء ؟",
      options: [
        { label: "عثمان بن عفان رضي الله عنه" },
        { label: "أبو بكر الصديق رضي الله عنه" },
        { label: "عمر بن الخطاب رضي الله عنه" },
        { label: "علي بن أبي طالب رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "ماهو ثاني مسجد صلى النبي صلى الله عليه وسلم فيه الجمعة ؟",
      options: [
        { label: "مسجد جواثا" },
        { label: "المسجد النبوي" },
        { label: "مسجد قباء" },
        { label: "مسجد القبلتين" }
      ],
      correctIndex: 0
    },
    {
      text: "أين ماتت أم الرسول صلى الله عليه وسلم ؟",
      options: [
        { label: "في الابواء : بين مكة والمدينة وهي عائدة من عند أهلها" },
        { label: "في مكة المكرمة" },
        { label: "في المدينة المنورة" },
        { label: "في الطائف" }
      ],
      correctIndex: 0
    },
    {
      text: "كم دامت سنوات خلافة كلاً من: أبو بكر ، عمر، عثمان، علي رضي الله عنهم ؟",
      options: [
        { label: "أبو بكر سنتين ، عمر عشر سنوات ، عثمان اثنا عشر ، علي ست سنوات" },
        { label: "أبو بكر ثلاث سنوات ، عمر ثماني سنوات ، عثمان عشر ، علي خمس سنوات" },
        { label: "أبو بكر سنة ، عمر عشر سنوات ، عثمان عشر ، علي أربع سنوات" },
        { label: "أبو بكر سنتين ، عمر اثنتا عشرة سنة ، عثمان ست سنوات ، علي خمس سنوات" }
      ],
      correctIndex: 0
    },
    {
      text: "ما المسجد الذي استشهد فيه علي بن أبي طالب رضي الله عنه ؟",
      options: [
        { label: "مسجد الكوفة" },
        { label: "المسجد النبوي" },
        { label: "مسجد البصرة" },
        { label: "المسجد الحرام" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي لقبه الرسول الكريم بالطيب المطيب ؟",
      options: [
        { label: "عمار بن ياسر" },
        { label: "سلمان الفارسي" },
        { label: "حذيفة بن اليمان" },
        { label: "أبو ذر الغفاري" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو الحج الأصغر ؟",
      options: [
        { label: "العمرة" },
        { label: "الوقوف بعرفة" },
        { label: "طواف الإفاضة" },
        { label: "سعي الصفا والمروة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أعظم سورة في القرآن الكريم ؟",
      options: [
        { label: "الفاتحة" },
        { label: "البقرة" },
        { label: "آل عمران" },
        { label: "يس" }
      ],
      correctIndex: 0
    },
    {
      text: "ماهي السورة التي لا تحوي حرف الميم ؟",
      options: [
        { label: "سورة الكوثر" },
        { label: "سورة الإخلاص" },
        { label: "سورة الفلق" },
        { label: "سورة الناس" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد من قتل من المسلمين في غزوة مؤتة ؟",
      options: [
        { label: "12" },
        { label: "14" },
        { label: "70" },
        { label: "7" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو الصحابي المستجاب الدعاء ؟",
      options: [
        { label: "سعد بن أبي وقاص رضي الله عنه" },
        { label: "عبد الله بن عمر رضي الله عنه" },
        { label: "أبو هريرة رضي الله عنه" },
        { label: "أنس بن مالك رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي السورة التي تسمى سورة المنافقين ؟",
      options: [
        { label: "التوبة" },
        { label: "المنافقون" },
        { label: "النور" },
        { label: "الأحزاب" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد السور التي افتتحت بثلاث أحرف ؟",
      options: [
        { label: "13 سورة" },
        { label: "10 سور" },
        { label: "15 سورة" },
        { label: "29 سورة" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد المواضع التي اقسم الله بنفسه في القرآن ؟",
      options: [
        { label: "سبعة مواضع" },
        { label: "خمسة مواضع" },
        { label: "ثلاثة مواضع" },
        { label: "عشرة مواضع" }
      ],
      correctIndex: 0
    },
    {
      text: "في أي الغزوات أسرت الشيماء أخت الرسول صلى الله عليه وسلم من الرضاعة ؟",
      options: [
        { label: "في غزوة حنين" },
        { label: "في غزوة بدر" },
        { label: "في غزوة خيبر" },
        { label: "في غزوة الطائف" }
      ],
      correctIndex: 0
    },
    {
      text: "من أسد الله ؟",
      options: [
        { label: "حمزة بن عبد المطلب" },
        { label: "خالد بن الوليد" },
        { label: "علي بن أبي طالب" },
        { label: "الزبير بن العوام" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي اهتز لموته عرش الرحمن ؟",
      options: [
        { label: "سعد بن معاذ رضي الله عنه" },
        { label: "سعد بن عبادة رضي الله عنه" },
        { label: "أسيد بن حضير رضي الله عنه" },
        { label: "البراء بن عازب رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو النجاشي ؟",
      options: [
        { label: "مصحمه \" أصحم \" ومعناه بالعربية عطيه" },
        { label: "المقوقس" },
        { label: "هرقل" },
        { label: "كسرى" }
      ],
      correctIndex: 0
    },
    {
      text: "من هي المجادلة ومن زوجها ؟",
      options: [
        { label: "خولة بنت ثعلبة زوجها أوس" },
        { label: "أسماء بنت عميس زوجها جعفر" },
        { label: "نسيبة بنت كعب زوجها غزية" },
        { label: "صفية بنت عبد المطلب زوجها العوام" }
      ],
      correctIndex: 0
    },
    {
      text: "من كبير المنافقين في الإسلام ؟",
      options: [
        { label: "عبدالله بن أبي ويعرف بأبن سلول سيد الخزرج في المدينة" },
        { label: "أبو عامر الراهب" },
        { label: "حاطب بن أبي بلتعة" },
        { label: "نبتل بن الحارث" }
      ],
      correctIndex: 0
    },
    {
      text: "من هم الثلاثة الذين تخلفوا عن غزوة تبوك ؟",
      options: [
        { label: "كعب بن مالك ، مرارة بن الربيع ، هلال بن أمية" },
        { label: "كعب بن مالك ، أبو لبابة ، حسان بن ثابت" },
        { label: "مرارة بن الربيع ، حاطب بن أبي بلتعة ، سعد بن خيثمة" },
        { label: "هلال بن أمية ، أبو ذر ، المقداد بن الأسود" }
      ],
      correctIndex: 0
    },
    {
      text: "على من يطلق لقب ابن الذبيحين ؟",
      options: [
        { label: "على الرسول صلى الله عليه وسلم" },
        { label: "على إسماعيل عليه السلام" },
        { label: "على إسحاق عليه السلام" },
        { label: "على عبد الله بن الزبير" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد أبواب النار ؟",
      options: [
        { label: "سبعة أبواب ما منهن ( بابان ) إلا يسير الراكب بينهما 70 عاما" },
        { label: "ثمانية أبواب" },
        { label: "خمسة أبواب" },
        { label: "ستة أبواب" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد الأنبياء ؟",
      options: [
        { label: "1.124000 مائة ألف وأربعة وعشرون ألفاً" },
        { label: "313 نبياً" },
        { label: "25 نبياً" },
        { label: "120 ألف نبي" }
      ],
      correctIndex: 0
    },
    {
      text: "من الغلام الذي كان يرافق السيدة خديجة قبل ان تتزوج الرسول صلى الله عليه وسلم ؟",
      options: [
        { label: "ميسره" },
        { label: "زيد بن حارثة" },
        { label: "بلال بن رباح" },
        { label: "سالم مولى أبي حذيفة" }
      ],
      correctIndex: 0
    },
    {
      text: "من هم الأنصار ؟",
      options: [
        { label: "هم الخزرج وهي قبيلة عربية من الأزد" },
        { label: "قريش وبنو كنانة" },
        { label: "ثقيف وهوازن" },
        { label: "غطفان وتميم" }
      ],
      correctIndex: 0
    },
    {
      text: "أين يوجد قبر النبي هود ؟",
      options: [
        { label: "في حضر موت" },
        { label: "في الخليل" },
        { label: "في دمشق" },
        { label: "في مكة المكرمة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما أخر سورة نزلت كاملة ؟",
      options: [
        { label: "المدثر محاطة بسبعين ملك" },
        { label: "المائدة" },
        { label: "النصر" },
        { label: "البقرة" }
      ],
      correctIndex: 0
    },
    {
      text: "من هي أم المؤمنين الصوامة القوامة ؟",
      options: [
        { label: "حفصة بنت عمر" },
        { label: "عائشة بنت أبي بكر" },
        { label: "زينب بنت جحش" },
        { label: "أم سلمة" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي افتداه الرسول صلى الله عليه وسلم بأبويه يوم أحد ؟",
      options: [
        { label: "سعد بن أبي وقاص رضي الله عنه" },
        { label: "طلحة بن عبيد الله رضي الله عنه" },
        { label: "أبو عبيدة بن الجراح رضي الله عنه" },
        { label: "مصعب بن عمير رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد الملائكة الذين قاتلوا مع الرسول صلى الله عليه وسلم والمسلمين في بدر ؟",
      options: [
        { label: "5000 .. ذكر ذلك في سورة الأنفال آية 9" },
        { label: "3000 ملك" },
        { label: "1000 ملك" },
        { label: "10000 ملك" }
      ],
      correctIndex: 0
    },
    {
      text: "أين تقع الأعراف ؟",
      options: [
        { label: "بين الجنة والنار" },
        { label: "فوق السماوات السبع" },
        { label: "في أرض المحشر" },
        { label: "تحت العرش" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم امرأة لوط ؟",
      options: [
        { label: "والهة" },
        { label: "والغة" },
        { label: "سارة" },
        { label: "هاجر" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم امرأة نوح ؟",
      options: [
        { label: "والغة" },
        { label: "والهة" },
        { label: "آسية" },
        { label: "رحمة" }
      ],
      correctIndex: 0
    },
    {
      text: "من قاتل الحسين في كربلاء ؟",
      options: [
        { label: "عمر بن سعد بن أبي وقاص" },
        { label: "شمر بن ذي الجوشن" },
        { label: "عبيد الله بن زياد" },
        { label: "الحر بن يزيد الرياحي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم والدة مريم العذراء ؟",
      options: [
        { label: "حنة" },
        { label: "إشبيع" },
        { label: "آمنة" },
        { label: "صفورة" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد غزوات النبي صلى الله عليه وسلم ؟",
      options: [
        { label: "27 غزوة" },
        { label: "19 غزوة" },
        { label: "35 غزوة" },
        { label: "12 غزوة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أول مسجد في الإسلام ؟",
      options: [
        { label: "مسجد قباء" },
        { label: "المسجد النبوي" },
        { label: "المسجد الحرام" },
        { label: "مسجد القبلتين" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو ثاني مسجد في الإسلام ؟",
      options: [
        { label: "المسجد النبوي" },
        { label: "مسجد قباء" },
        { label: "المسجد الأقصى" },
        { label: "مسجد القبلتين" }
      ],
      correctIndex: 0
    },
    {
      text: "من هي الصحابية التي استطاعت أن تخلص أخوها من الأسر ؟",
      options: [
        { label: "خولة بنت الأزور" },
        { label: "نسيبة بنت كعب" },
        { label: "رفيدة الأسلمية" },
        { label: "أم سليم" }
      ],
      correctIndex: 0
    },
    {
      text: "في أي سنة حج النبي صلى الله عليه وسلم حجة الوداع ؟",
      options: [
        { label: "في السنة العاشرة" },
        { label: "في السنة التاسعة" },
        { label: "في السنة الثامنة" },
        { label: "في السنة الحادية عشرة" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد الرسل الذين ذكروا في القرآن ؟",
      options: [
        { label: "25" },
        { label: "20" },
        { label: "30" },
        { label: "18" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو يوم السبع ؟",
      options: [
        { label: "يوم القيامة" },
        { label: "يوم الجمعة" },
        { label: "يوم عرفة" },
        { label: "يوم النحر" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي أودي مزمار من مزامير آل داود ؟",
      options: [
        { label: "أبو موسى الأشعري رضي الله عنه" },
        { label: "عبد الله بن مسعود رضي الله عنه" },
        { label: "أبي بن كعب رضي الله عنه" },
        { label: "بلال بن رباح رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هما المدينتان اللتان أطلق عليهما القريتان ؟",
      options: [
        { label: "مكة والطائف في سورة الزخرف" },
        { label: "مكة والمدينة" },
        { label: "المدينة والطائف" },
        { label: "مكة ويثرب" }
      ],
      correctIndex: 0
    },
    {
      text: "اين توفي بلال ؟",
      options: [
        { label: "في دمشق" },
        { label: "في المدينة المنورة" },
        { label: "في مكة المكرمة" },
        { label: "في البصرة" }
      ],
      correctIndex: 0
    },
    {
      text: "من قاتل أمية بن خلف ؟",
      options: [
        { label: "بلال بن رباح رضي الله عنه" },
        { label: "حمزة بن عبد المطلب رضي الله عنه" },
        { label: "علي بن أبي طالب رضي الله عنه" },
        { label: "معاذ بن عمرو بن الجموح" }
      ],
      correctIndex: 0
    },
    {
      text: "من التي أشارت على الرسول صلى الله عليه وسلم بأن يحلف يوم الحديبية ؟",
      options: [
        { label: "أم المؤمنين أم سلمه رضي الله عنها" },
        { label: "عائشة رضي الله عنها" },
        { label: "حفصة رضي الله عنها" },
        { label: "جويرية رضي الله عنها" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو الصحابي الذي لقب ببحر الجود لكرمه ؟",
      options: [
        { label: "عبدالله بن جعفر رضي الله عنه" },
        { label: "طلحة بن عبيد الله رضي الله عنه" },
        { label: "عثمان بن عفان رضي الله عنه" },
        { label: "عبد الرحمن بن عوف رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم سيف رسول الله صلى الله عليه وسلم ؟",
      options: [
        { label: "ذو الفقار" },
        { label: "الصمصامة" },
        { label: "المأثور" },
        { label: "البتار" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي أوجد التجنيد الاجباري ؟",
      options: [
        { label: "حجاج بن يوسف الثقفي" },
        { label: "عمر بن الخطاب" },
        { label: "معاوية بن أبي سفيان" },
        { label: "قتيبة بن مسلم" }
      ],
      correctIndex: 0
    },
    {
      text: "كيف مات عمر بن عبد العزيز ؟",
      options: [
        { label: "مسموماً" },
        { label: "مقتولاً في معركة" },
        { label: "غرقاً" },
        { label: "في الحج" }
      ],
      correctIndex: 0
    },
    {
      text: "أين ولد سيدنا إبراهيم عليه السلام ؟",
      options: [
        { label: "في أول" },
        { label: "في بيت المقدس" },
        { label: "في مكة المكرمة" },
        { label: "في مصر" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي قال عنه الرسول صلى الله عليه وسلم هذا فرعون قومه ؟",
      options: [
        { label: "أبا جهل \" عمرو بن هشام \"" },
        { label: "أمية بن خلف" },
        { label: "أبو لهب" },
        { label: "الوليد بن المغيرة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم الجبل المقام عليه المسجد الأقصى ؟",
      options: [
        { label: "جبل موريا" },
        { label: "جبل الطور" },
        { label: "جبل الزيتون" },
        { label: "جبل قاسيون" }
      ],
      correctIndex: 0
    },
    {
      text: "ما الاسم الثاني لبئر زمزم ؟",
      options: [
        { label: "بئر اسماعيل" },
        { label: "بئر الهزمة" },
        { label: "بئر رومة" },
        { label: "بئر بضاعة" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو النبي الذي آمن به جميع قومه ؟",
      options: [
        { label: "يونس عليه السلام" },
        { label: "هود عليه السلام" },
        { label: "صالح عليه السلام" },
        { label: "شعيب عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "من هم الذين جلدوا في حادثة الأفك ؟",
      options: [
        { label: "سطح بن اثاثة ، حمنة بنت جحش ، حسان بن ثابت" },
        { label: "مسطح بن أثاثة ، عبد الله بن أبي ، صفوان بن المعطل" },
        { label: "حسان بن ثابت ، كعب بن مالك ، مرارة بن الربيع" },
        { label: "حمنة بنت جحش ، أسماء بنت أبي بكر ، أم رومان" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي صلاة البردين ؟",
      options: [
        { label: "الفجر والعصر" },
        { label: "الظهر والمغرب" },
        { label: "المغرب والعشاء" },
        { label: "الفجر والضحى" }
      ],
      correctIndex: 0
    },
    {
      text: "ما المقصود بحمر النعم ؟",
      options: [
        { label: "الإبل المحمودة" },
        { label: "الخيل الأصيلة" },
        { label: "الذهب والفضة" },
        { label: "غنائم الحرب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم زوجة فرعون ؟",
      options: [
        { label: "آسيا" },
        { label: "سارة" },
        { label: "هاجر" },
        { label: "بلقيس" }
      ],
      correctIndex: 0
    },
    {
      text: "أين دفن أبو الرسول صلى الله عليه وسلم ؟",
      options: [
        { label: "في دار النابغة" },
        { label: "في مكة المكرمة" },
        { label: "في الأبواء" },
        { label: "في الطائف" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي كناه الرسول صلى الله عليه وسلم بأبي المساكين ؟",
      options: [
        { label: "جعفر بن أبي طالب ولقبه ( ذي الجناحين )" },
        { label: "أبو ذر الغفاري" },
        { label: "سلمان الفارسي" },
        { label: "عبد الله بن جعفر" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي أصر على الجهاد في غزوة أحد ؟",
      options: [
        { label: "عمرو بن الجموح" },
        { label: "سعد بن الربيع" },
        { label: "حنظلة بن أبي عامر" },
        { label: "ثابت بن وقش" }
      ],
      correctIndex: 0
    },
    {
      text: "ما كنية عبد الله بن قيس ؟",
      options: [
        { label: "أبي موسى الأشعري" },
        { label: "أبي هريرة" },
        { label: "أبي سعيد الخدري" },
        { label: "أبي عبيدة" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي قتل علي رضي الله عنه ؟",
      options: [
        { label: "عبد الرحمن بن ملجم" },
        { label: "عمرو بن العاص" },
        { label: "معاوية بن أبي سفيان" },
        { label: "المغيرة بن شعبة" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو الصحابي الذي حج سراً ؟",
      options: [
        { label: "خالد بن الوليد رضي الله عنه" },
        { label: "الزبير بن العوام رضي الله عنه" },
        { label: "سعد بن أبي وقاص رضي الله عنه" },
        { label: "عمر بن الخطاب رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "مَنُ مِنْ الخلفاء الراشدين كان الأكبر سناً عندما لقي ربه ؟",
      options: [
        { label: "عثمان بن عفان رضي الله عنه وكان عمره 82 سنة" },
        { label: "أبو بكر الصديق رضي الله عنه" },
        { label: "عمر بن الخطاب رضي الله عنه" },
        { label: "علي بن أبي طالب رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "كم كان عمر علي بن أبي طالب رضي الله عنه حين استشهد ؟",
      options: [
        { label: "63 سنة" },
        { label: "60 سنة" },
        { label: "58 سنة" },
        { label: "65 سنة" }
      ],
      correctIndex: 0
    },
    {
      text: "ماهي السورة التي فاضت عينا النجاشي بالدمع عند سماعها ؟",
      options: [
        { label: "سورة مريم" },
        { label: "سورة طه" },
        { label: "سورة الكهف" },
        { label: "سورة يس" }
      ],
      correctIndex: 0
    },
    {
      text: "ما المقصود بالعسكران ؟",
      options: [
        { label: "عرفة ومنى" },
        { label: "مكة والمدينة" },
        { label: "الصفا والمروة" },
        { label: "بدر وأحد" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد أولي العزم ؟",
      options: [
        { label: "خمسة : نوح ، ابراهيم ، موسى ، عيسى ، محمد صلى الله عليه وسلم" },
        { label: "أربعة" },
        { label: "ستة" },
        { label: "سبعة" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي قتله الرسول صلى الله عليه وسلم بأحد ؟",
      options: [
        { label: "أبي بن خلف" },
        { label: "أمية بن خلف" },
        { label: "أبو جهل" },
        { label: "سهيل بن عمرو" }
      ],
      correctIndex: 0
    },
    {
      text: "في أي عام ولد النبي صلى الله عليه وسلم ؟",
      options: [
        { label: "عام 571 م" },
        { label: "عام 570 م" },
        { label: "عام 575 م" },
        { label: "عام 569 م" }
      ],
      correctIndex: 0
    },
    {
      text: "في أي عام توفي النبي صلى الله عليه وسلم ؟",
      options: [
        { label: "عام 632م ـ 10 هـ" },
        { label: "عام 632م ـ 11 هـ" },
        { label: "عام 630م ـ 8 هـ" },
        { label: "عام 634م ـ 12 هـ" }
      ],
      correctIndex: 0
    },
    {
      text: "من التي يطلق عليها جدة العرب ؟",
      options: [
        { label: "هاجر" },
        { label: "سارة" },
        { label: "حواء" },
        { label: "آمنة" }
      ],
      correctIndex: 0
    },
    {
      text: "من أكثر الأنبياء ذكراً بالقرآن ؟",
      options: [
        { label: "موسى عليه السلام وذكر 236مرة" },
        { label: "إبراهيم عليه السلام" },
        { label: "عيسى عليه السلام" },
        { label: "آدم عليه السلام" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو اسم أبو ذر الغفاري ؟",
      options: [
        { label: "جندب بن جناده رضي الله عنه" },
        { label: "برير بن جنادة رضي الله عنه" },
        { label: "طارق بن أشيم رضي الله عنه" },
        { label: "حكيم بن حزام رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "من المقصود بقول الله تعالى : \" سنسمه على الخرطوم \" ؟",
      options: [
        { label: "الاخنس بن شريق" },
        { label: "الوليد بن المغيرة" },
        { label: "أبو جهل" },
        { label: "العاص بن وائل" }
      ],
      correctIndex: 0
    },
    {
      text: "متى لقب الصديق بالصديق ؟",
      options: [
        { label: "في حادثة الإسراء والمعراج" },
        { label: "يوم الهجرة" },
        { label: "في غار حراء" },
        { label: "في بيعة العقبة" }
      ],
      correctIndex: 0
    },
    {
      text: "من إمام القراء ؟",
      options: [
        { label: "معاذ بن جبل رضي الله عنه" },
        { label: "أبي بن كعب رضي الله عنه" },
        { label: "زيد بن ثابت رضي الله عنه" },
        { label: "ابن مسعود رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو حبر الأمة ؟",
      options: [
        { label: "عبد الله بن عباس بن عبد المطلب بن هاشم عم الرسول صلى الله عليه وسلم" },
        { label: "عبد الله بن مسعود رضي الله عنه" },
        { label: "أبو هريرة رضي الله عنه" },
        { label: "سلمان الفارسي رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي توسل به عمر من أجل الغيث وهطول المطر ؟",
      options: [
        { label: "عم الرسول صلى الله عليه وسلم العباس بن عبد المطلب ( ساقي الحرمين )" },
        { label: "حمزة بن عبد المطلب" },
        { label: "أبو طالب" },
        { label: "علي بن أبي طالب" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي كان شعاره ( الله والجنة ) ؟",
      options: [
        { label: "البراء بن مالك رضي الله عنه" },
        { label: "جعفر بن أبي طالب رضي الله عنه" },
        { label: "عبد الله بن رواحة رضي الله عنه" },
        { label: "عكرمة بن أبي جهل رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "من الذي عرف عند المسلمين الأوائل بأنه الرجل الذي معه من الله نور ؟",
      options: [
        { label: "عباد بن بشر رضي الله عنه" },
        { label: "أسيد بن حضير رضي الله عنه" },
        { label: "حذيفة بن اليمان رضي الله عنه" },
        { label: "سالم مولى أبي حذيفة رضي الله عنه" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو القول الذي ردده جميع الرسل ؟",
      options: [
        { label: "يا قوم اعبدوا الله مالكم من آله غيره" },
        { label: "ربنا آتنا في الدنيا حسنة" },
        { label: "سبحان ربي العظيم" },
        { label: "لا إله إلا أنت سبحانك" }
      ],
      correctIndex: 0
    },
    {
      text: "من هم الأنبياء من العرب ؟",
      options: [
        { label: "هود ـ صالح ـ شعيب ـ محمد صلى الله عليه وسلم" },
        { label: "هود ـ صالح ـ إبراهيم ـ محمد صلى الله عليه وسلم" },
        { label: "إسماعيل ـ شعيب ـ يونس ـ محمد صلى الله عليه وسلم" },
        { label: "هود ـ إدريس ـ شعيب ـ محمد صلى الله عليه وسلم" }
      ],
      correctIndex: 0
    },
    {
      text: "ما السور التي بدأت بالحمد ؟",
      options: [
        { label: "الفاتحة ـ الأنعام ـ الكهف ـ سبأ ـ فاطر" },
        { label: "الفاتحة ـ البقرة ـ الكهف ـ سبأ ـ فاطر" },
        { label: "الفاتحة ـ الأنعام ـ الإسراء ـ سبأ ـ فاطر" },
        { label: "الفاتحة ـ الأنعام ـ الكهف ـ المؤمنون ـ فاطر" }
      ],
      correctIndex: 0
    },
    {
      text: "ما عاصمة الخلافة الإسلامية ؟",
      options: [
        { label: "دمشق" },
        { label: "بغداد" },
        { label: "القاهرة" },
        { label: "قرطبة" }
      ],
      correctIndex: 0
    },
    {
      text: "من هي الملقبة بحارسة القرآن ؟",
      options: [
        { label: "حفصة بنت عمر" },
        { label: "عائشة بنت أبي بكر" },
        { label: "أم سلمة" },
        { label: "زينب بنت خزيمة" }
      ],
      correctIndex: 0
    },
    {
      text: "من الملقبة بالمرأة الشهيدة ؟",
      options: [
        { label: "أم ورقة" },
        { label: "سمية بنت الخياط" },
        { label: "أم عمارة" },
        { label: "صفية بنت عبد المطلب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم اخو يوسف عليه السلام من أمه وأبيه ؟",
      options: [
        { label: "بنيامين" },
        { label: "لاوي" },
        { label: "يهوذا" },
        { label: "شمعون" }
      ],
      correctIndex: 0
    },
    {
      text: "لماذا أحضر المشركون نسائهم في غزوة احد ؟",
      options: [
        { label: "حتى لا يفروا أمامهن" },
        { label: "للطبخ وإعداد الطعام فقط" },
        { label: "للغناء وتحفيز الجواسيس" },
        { label: "لحراسة القافلة" }
      ],
      correctIndex: 0
    },
    {
      text: "كم كان عمر الرسول صلى الله عليه وسلم حين توفيت أمه ؟",
      options: [
        { label: "أربع سنين" },
        { label: "ست سنين" },
        { label: "ثمان سنين" },
        { label: "سنتين" }
      ],
      correctIndex: 0
    },
    {
      text: "كم كان عمر الرسول صلى الله عليه وسلم حين توفى أبوه ؟",
      options: [
        { label: "لم يكن مولوداً" },
        { label: "سنتان" },
        { label: "أربع سنين" },
        { label: "ست سنين" }
      ],
      correctIndex: 0
    },
    {
      text: "كم كان عمر الرسول صلى الله عليه وسلم حين توفي جده ؟",
      options: [
        { label: "ثمان سنين" },
        { label: "ست سنين" },
        { label: "عشر سنين" },
        { label: "أربع سنين" }
      ],
      correctIndex: 0
    }
  ],

  squad: [
    {
      text: "تحدي الشلة: مين أكثر واحد فينا يعرف مزاجي بسرعة؟",
      options: [
        { label: "أقرب واحد يلاحظ طبعي", mediaKey: "home" },
        { label: "اللي دايم نسولف معه", mediaKey: "coffee" },
        { label: "اللي نطلع معه كثير", mediaKey: "burger" },
        { label: "كل الشلة نفس الشيء", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنختار مكان يجمعنا كلنا، وش يكون؟",
      options: [
        { label: "مكان هادي ومريح للجميع", mediaKey: "home" },
        { label: "كوفي رايق", mediaKey: "coffee" },
        { label: "مطعم أكل", mediaKey: "burger" },
        { label: "رحلة أو سفرة", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: أكثر شيء أضحك عليه معكم؟",
      options: [
        { label: "قفشات ومواقف فجائية", mediaKey: "home" },
        { label: "سوالف السهر", mediaKey: "tea" },
        { label: "مقالب خفيفة", mediaKey: "burger" },
        { label: "ذكريات الطلعات", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو تأخرت عليكم في الرد، وش السبب الغالب؟",
      options: [
        { label: "مشغول أو نايم أو على جهازي", mediaKey: "home" },
        { label: "طالع مشوار", mediaKey: "abha" },
        { label: "أشرب قهوة", mediaKey: "coffee" },
        { label: "أتغدى أو أتعشى", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر شيء يميزني في الشلة؟",
      options: [
        { label: "الصراحة والوضوح", mediaKey: "coffee" },
        { label: "الروقان والهدوء", mediaKey: "tea" },
        { label: "خفة الدم", mediaKey: "burger" },
        { label: "الوفاء للصحبة", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو سوينا تصويت على الأكل، وش أختار؟",
      options: [
        { label: "اللي متوفر وأنا جيعان", mediaKey: "burger" },
        { label: "كبسة وطبخ دسم", mediaKey: "kabsa" },
        { label: "قهوة وحلا", mediaKey: "coffee" },
        { label: "شاي وفطاير", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: متى أكون في قمة نشاطي؟",
      options: [
        { label: "إذا كان مزاجي رايق", mediaKey: "coffee" },
        { label: "في الطلعات والسفر", mediaKey: "abha" },
        { label: "بعد النوم الكافي", mediaKey: "home" },
        { label: "وقت الفعاليات", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: أكثر جملة أقولها إذا طفشت؟",
      options: [
        { label: "بروح أنام أبرك", mediaKey: "home" },
        { label: "وش نسوي الحين؟", mediaKey: "coffee" },
        { label: "نطلع نغير جو؟", mediaKey: "abha" },
        { label: "جيعان وش نطلب؟", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو غبت فترة عن القروب، وش تتوقعون؟",
      options: [
        { label: "مأخذ بريك من الجوال", mediaKey: "home" },
        { label: "مسافر أو مشغول", mediaKey: "abha" },
        { label: "عندي ضغط أيام", mediaKey: "coffee" },
        { label: "راجع بقوة قريب", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: كم تتوقعون تجيبون في هذا التحدي؟",
      options: [
        { label: "الدرجة الكاملة أو قريب منها", mediaKey: "coffee" },
        { label: "فوق النص بشوي", mediaKey: "tea" },
        { label: "نص ونص", mediaKey: "burger" },
        { label: "بنشوف من يبدع", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو اقترحت طلعة مول زحمة، وش أقول لكم؟",
      options: [
        { label: "خلوني في البيت على جهازي أبرك", mediaKey: "home" },
        { label: "نروح مكان هادي أحسن", mediaKey: "abha" },
        { label: "نمر كوفي بدل الزحمة", mediaKey: "coffee" },
        { label: "أروح معكم لو فيه أكل", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: مين أكثر واحد يعصب لو طولنا في الاختيار؟",
      options: [
        { label: "أنا لو جوعان أو مستعجل", mediaKey: "coffee" },
        { label: "أطنش وأقول اختاروا أنتم", mediaKey: "tea" },
        { label: "أقترح خيار سريع ونخلص", mediaKey: "burger" },
        { label: "أقوم أرتبها بنفسي", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو طلعنا رحلة للشلة، وين أكون متحمس؟",
      options: [
        { label: "أبها والجو البارد", mediaKey: "abha" },
        { label: "أي مكان هادي ومريح", mediaKey: "home" },
        { label: "مكان فيه قهوة وسوالف", mediaKey: "coffee" },
        { label: "مكان فيه أكل وجمعة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر مشروب أطلبه معكم في القعدة؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "مشروب بارد", mediaKey: "burger" },
        { label: "حسب الجو", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو أحد في الشلة زعلني، وش أسوي؟",
      options: [
        { label: "أوضحها بصراحة ومباشرة", mediaKey: "coffee" },
        { label: "أحط حد واضح ولا أعديها", mediaKey: "home" },
        { label: "أهدأ وأتكلم معه", mediaKey: "tea" },
        { label: "أبعد شوي لين يروق الجو", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: أكثر وقت أكون فيه متفاعل في القروب؟",
      options: [
        { label: "إذا كنت صاحي ورايق", mediaKey: "coffee" },
        { label: "وقت السوالف والضحك", mediaKey: "home" },
        { label: "إذا فيه طلعة أو خطة", mediaKey: "burger" },
        { label: "في الليل والسهر", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنسوي غداء للشلة، وش أختار؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "أي شيء متوفر وأنا جوعان", mediaKey: "home" },
        { label: "قهوة وحلا بعد الغداء", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو قلت لكم أنا طفشان، وش تتوقعون أسوي بعدها؟",
      options: [
        { label: "أروح أنام", mediaKey: "home" },
        { label: "أفتح تيك توك", mediaKey: "tea" },
        { label: "أطلع أغير جو", mediaKey: "abha" },
        { label: "أشرب قهوة أو أطلب أكل", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر شيء أقدره في الشلة؟",
      options: [
        { label: "الاحترام والوفاء والكرامة", mediaKey: "home" },
        { label: "الوناسة والسوالف الحلوة", mediaKey: "coffee" },
        { label: "المواقف وقت الشدة", mediaKey: "tea" },
        { label: "الجمعات والطلعات", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو سألتكم وش أكثر شيء أحبه في الأكل؟",
      options: [
        { label: "اللي متوفر وقت ما أجوع", mediaKey: "burger" },
        { label: "الكبسة والأكل الدسم", mediaKey: "kabsa" },
        { label: "البرجر والوجبات السريعة", mediaKey: "burger" },
        { label: "الشاي والقهوة مع الخفايف", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: مين أكثر واحد يتأخر عن الموعد من بيننا؟",
      options: [
        { label: "حسب اليوم والنوم والزحمة", mediaKey: "home" },
        { label: "أنا أحياناً لو صحيت متأخر", mediaKey: "coffee" },
        { label: "إذا فيه مشوار بعيد", mediaKey: "abha" },
        { label: "لو انشغلت قبل الطلعة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنختار وجهة سفر للشلة، وش أرشح؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "مكان هادي وبعيد عن الزحمة", mediaKey: "home" },
        { label: "مدينة فيها طلعات ومطاعم", mediaKey: "burger" },
        { label: "جلسة هادية ومريحة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر شيء يخليني أضحك بدون توقف؟",
      options: [
        { label: "موقف عفوي أو قفشة في وقتها", mediaKey: "home" },
        { label: "سوالف الشلة المعتادة", mediaKey: "coffee" },
        { label: "مقالب خفيفة", mediaKey: "burger" },
        { label: "ذكريات قديمة بيننا", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو قلت لكم خلاص بروح البيت، وش السبب؟",
      options: [
        { label: "أبي أرتاح أو أنام أو أقعد على جهازي", mediaKey: "home" },
        { label: "تعبت من الزحمة والإزعاج", mediaKey: "abha" },
        { label: "عندي شغل أو التزام", mediaKey: "coffee" },
        { label: "نعسان ومالي حيل", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر مشروب أفضله لو طلعنا الصبح أو العصر؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "مشروب بارد", mediaKey: "burger" },
        { label: "حسب المكان", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنختار اسم لمزاجي اليومي، وش يكون؟",
      options: [
        { label: "قهوة وروقان وبيت", mediaKey: "coffee" },
        { label: "نوم وراحة", mediaKey: "home" },
        { label: "سفر لأبها", mediaKey: "abha" },
        { label: "شاي وهدوء", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو أحد سألني وش أكثر تطبيق تقعد عليه؟",
      options: [
        { label: "تيك توك", mediaKey: "home" },
        { label: "تطبيقات السوالف والمقاطع", mediaKey: "coffee" },
        { label: "تطبيقات الأكل والطلعات", mediaKey: "burger" },
        { label: "حسب الوقت", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو طلعنا عشا للشلة، وش يعجبني؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "قهوة وحلا بعد العشا", mediaKey: "coffee" },
        { label: "أي شيء خفيف وجميل", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو عصبت وأنا معكم، وش أفضل شيء تسوونه؟",
      options: [
        { label: "تخلوني أهدأ ولا تزيدونها", mediaKey: "home" },
        { label: "تغيرون الجو وتروقوني", mediaKey: "coffee" },
        { label: "تخففون عني بهدوء", mediaKey: "tea" },
        { label: "تطلعون معي مكان هادي", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: مين أكثر واحد يوافقني على قعدة البيت؟",
      options: [
        { label: "اللي يحب الراحة والهدوء مثلي", mediaKey: "home" },
        { label: "اللي يجي يشرب قهوة ويسولف", mediaKey: "coffee" },
        { label: "اللي يبي يرتاح من الزحمة", mediaKey: "tea" },
        { label: "اللي يطلب أكل ونجلس", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو سألتكم وش خطي الأحمر؟",
      options: [
        { label: "الأهل والكرامة", mediaKey: "home" },
        { label: "الاحترام المتبادل", mediaKey: "coffee" },
        { label: "الصدق والوضوح", mediaKey: "tea" },
        { label: "عدم التعدي على الحدود", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنسوي تحدي ثاني بعد هذا، وش نختار؟",
      options: [
        { label: "أسئلة مواقف أو صور", mediaKey: "burger" },
        { label: "تحدي أصعب يختبركم صح", mediaKey: "coffee" },
        { label: "تحدي خفيف وممتع", mediaKey: "tea" },
        { label: "نفس الحماس والضحك", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو غبت عن الطلعة، وش العذر الأقرب للواقع؟",
      options: [
        { label: "مرتاح في البيت أو نايم أو مشغول", mediaKey: "home" },
        { label: "مسافر أو طالع مشوار", mediaKey: "abha" },
        { label: "عندي ضغط أو تعب", mediaKey: "coffee" },
        { label: "مالي مزاج أطلع", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر شيء يخليني أقول تم؟",
      options: [
        { label: "إذا الفكرة رايقة ومناسبة", mediaKey: "coffee" },
        { label: "إذا فيها سفر لأبها", mediaKey: "abha" },
        { label: "إذا فيها أكل وأنا جيعان", mediaKey: "burger" },
        { label: "إذا مريحة وما فيها كلافة", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو قعدنا في كوفي، وش أطلب غالباً؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "حلا مع القهوة", mediaKey: "burger" },
        { label: "أكتفي بالقهوة", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنوصف علاقتنا في كلمة، وش أختار؟",
      options: [
        { label: "صحبة وأخوة", mediaKey: "home" },
        { label: "سوالف وروقان", mediaKey: "coffee" },
        { label: "ضحك وذكريات", mediaKey: "burger" },
        { label: "راحة وتفاهم", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو جيتكم في يوم مطر، وش تتوقعون؟",
      options: [
        { label: "مبسوط ورايق للجو", mediaKey: "abha" },
        { label: "مشتهي قهوة أو شاي", mediaKey: "coffee" },
        { label: "أقترح جلسة هادية", mediaKey: "tea" },
        { label: "مروق على الآخر", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو سألتم مين بيجيب أعلى درجة في الشلة؟",
      options: [
        { label: "الأقرب لي والأكثر ملاحظة", mediaKey: "home" },
        { label: "اللي يركز زين في الخيارات", mediaKey: "coffee" },
        { label: "مفاجأة من الشلة", mediaKey: "burger" },
        { label: "بنشوف في لوحة النتائج", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: وش أكثر شيء يخليني أقول لكم يعطيكم العافية؟",
      options: [
        { label: "لما تشاركوني التحدي وتلعبونه", mediaKey: "coffee" },
        { label: "لما تضبطون الجلسة والجمعة", mediaKey: "home" },
        { label: "لما تجيبون درجات عالية", mediaKey: "burger" },
        { label: "على كل جمعة حلوة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "تحدي الشلة: لو بنختم تحدي الشلة بسؤال أخير، وش يكون؟",
      options: [
        { label: "هل عرفتوني صدق؟", mediaKey: "coffee" },
        { label: "مين أكثر واحد حافظ طبعي؟", mediaKey: "home" },
        { label: "مستعدين لجولة ثانية؟", mediaKey: "burger" },
        { label: "نروق على قهوة بعدها؟", mediaKey: "tea" }
      ],
      correctIndex: 0
    }
  ],

  pick: [
    {
      text: "كم عدد أيام السنة الكبيسة؟",
      options: [
        { label: "366 يوم" },
        { label: "365 يوم" },
        { label: "364 يوم" },
        { label: "360 يوم" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الزهرة الوطنية للهند؟",
      options: [
        { label: "زهرة اللوتس" },
        { label: "الوردة الحمراء" },
        { label: "زهرة الياسمين" },
        { label: "زهرة التوليب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الألوان الأساسية؟",
      options: [
        { label: "الأحمر، والأزرق، والأصفر" },
        { label: "الأحمر، والأخضر، والأزرق" },
        { label: "الأصفر، والبرتقالي، والبنفسجي" },
        { label: "الأبيض، والأسود، والرمادي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أصغر شهر في السنة؟",
      options: [
        { label: "فبراير" },
        { label: "يناير" },
        { label: "أبريل" },
        { label: "يونيو" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو اللون الذي يرمز إلى السلام؟",
      options: [
        { label: "الأبيض" },
        { label: "الأحمر" },
        { label: "الأسود" },
        { label: "البرتقالي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو الاتجاه الذي تشرق منه الشمس؟",
      options: [
        { label: "الشرق" },
        { label: "الغرب" },
        { label: "الشمال" },
        { label: "الجنوب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو المكان المعروف باسم سقف العالم؟",
      options: [
        { label: "التبت" },
        { label: "جبال الألب" },
        { label: "صحراء الربع الخالي" },
        { label: "هضبة الأناضول" }
      ],
      correctIndex: 0
    },
    {
      text: "عدد الولايات الهندية؟",
      options: [
        { label: "28" },
        { label: "25" },
        { label: "30" },
        { label: "32" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد السنوات الموجودة في الألفية الواحدة؟",
      options: [
        { label: "1000 سنة" },
        { label: "100 سنة" },
        { label: "10 سنوات" },
        { label: "500 سنة" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد السنوات في القرن؟",
      options: [
        { label: "100 سنة" },
        { label: "1000 سنة" },
        { label: "50 سنة" },
        { label: "10 سنوات" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد السنوات في العقد؟",
      options: [
        { label: "10 سنوات" },
        { label: "100 سنة" },
        { label: "5 سنوات" },
        { label: "20 سنة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم اللعبة الوطنية في أمريكا؟",
      options: [
        { label: "البيسبول" },
        { label: "كرة القدم الأمريكية" },
        { label: "كرة السلة" },
        { label: "الهوكي" }
      ],
      correctIndex: 0
    },
    {
      text: "كم مليمتر في السنتيمتر؟",
      options: [
        { label: "10 مم" },
        { label: "100 مم" },
        { label: "5 مم" },
        { label: "20 مم" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم العالم الذي وضع نظرية النسبية؟",
      options: [
        { label: "ألبرت إينشتاين" },
        { label: "إسحاق نيوتن" },
        { label: "غاليليو غاليلي" },
        { label: "نيكولا تسلا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم العالم الذي وضع قانون الجاذبية؟",
      options: [
        { label: "إسحاق نيوتن" },
        { label: "ألبرت إينشتاين" },
        { label: "أرخميدس" },
        { label: "كبلر" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو مؤسس الدولة العلمانية في تركيا؟",
      options: [
        { label: "مصطفى كمال أتاتورك" },
        { label: "السلطان عبد الحميد الثاني" },
        { label: "رجب طيب أردوغان" },
        { label: "عصمت إينونو" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو مؤسس النهضة الحديثة في مصر؟",
      options: [
        { label: "محمد علي باشا" },
        { label: "الخديوي إسماعيل" },
        { label: "سعد زغلول" },
        { label: "جمال عبد الناصر" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو مؤسس الدولة السعودية الحديثة؟",
      options: [
        { label: "الملك عبدالعزيز آل سعود" },
        { label: "الإمام محمد بن سعود" },
        { label: "الملك فيصل آل سعود" },
        { label: "الملك سعود آل سعود" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أول وزارة تكونت في السعودية الحديثة؟",
      options: [
        { label: "وزارة الداخلية" },
        { label: "وزارة الخارجية" },
        { label: "وزارة المالية" },
        { label: "وزارة الدفاع" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو نظام الحكم في إسبانيا؟",
      options: [
        { label: "نظام ملكي" },
        { label: "نظام جمهوري" },
        { label: "نظام اتحادي" },
        { label: "نظام جماهيري" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو نظام الحكم في بريطانيا؟",
      options: [
        { label: "نظام ملكي" },
        { label: "نظام جمهوري رئاسي" },
        { label: "نظام اتحادي" },
        { label: "نظام مجلسي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو نظام الحكم في الولايات المتحدة؟",
      options: [
        { label: "نظام جمهوري قائم على الانتخابات" },
        { label: "نظام ملكي دستوري" },
        { label: "نظام ملكي مطلق" },
        { label: "نظام برلماني وراثي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أصغر دول الخليج من حيث المساحة؟",
      options: [
        { label: "مملكة البحرين" },
        { label: "دولة قطر" },
        { label: "دولة الكويت" },
        { label: "سلطنة عمان" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أغنى دولة خليجية من حيث احتياطي الذهب؟",
      options: [
        { label: "السعودية" },
        { label: "الإمارات" },
        { label: "قطر" },
        { label: "الكويت" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو قائد ثورة 1919م في مصر؟",
      options: [
        { label: "سعد زغلول" },
        { label: "مصطفى كامل" },
        { label: "أحمد عرابي" },
        { label: "محمد فريد" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو وزير هيئة الترفيه في السعودية؟",
      options: [
        { label: "تركي آل الشيخ" },
        { label: "بدر الفرحان" },
        { label: "عادل الجبير" },
        { label: "محمد الجدعان" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أكثر سياحة رائجة في السعودية على مر التاريخ؟",
      options: [
        { label: "السياحة الدينية" },
        { label: "السياحة البحرية" },
        { label: "السياحة الجبلية" },
        { label: "السياحة الرياضية" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الدولة العربية التي كان اسمها سابقًا أرض مجان ومزون؟",
      options: [
        { label: "عمان" },
        { label: "اليمن" },
        { label: "البحرين" },
        { label: "العراق" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الدولة التي كانت مقسمة إلى برلين الشرقية والغربية؟",
      options: [
        { label: "ألمانيا" },
        { label: "النمسا" },
        { label: "بولندا" },
        { label: "سويسرا" }
      ],
      correctIndex: 0
    },
    {
      text: "من هي الدولة التي اشترت منها أمريكا ولاية ألاسكا؟",
      options: [
        { label: "روسيا" },
        { label: "كندا" },
        { label: "المكسيك" },
        { label: "بريطانيا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الثورة العُظمى التي غيرت شكل العالم كله في العصر الحديث؟",
      options: [
        { label: "الثورة الصناعية" },
        { label: "الثورة الخضراء" },
        { label: "الثورة الرقمية" },
        { label: "الثورة الزراعية" }
      ],
      correctIndex: 0
    },
    {
      text: "في أي عام تم سن قوانين عمالة الأطفال في أمريكا؟",
      options: [
        { label: "1938م" },
        { label: "1918م" },
        { label: "1950م" },
        { label: "1901م" }
      ],
      correctIndex: 0
    },
    {
      text: "متى بدأ بناء سور الصين العظيم؟",
      options: [
        { label: "القرن الـ 7 ق.م" },
        { label: "القرن الـ 2 م" },
        { label: "القرن الـ 10 م" },
        { label: "القرن الـ 1 ق.م" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم آخر قيصر لروسيا؟",
      options: [
        { label: "نيكولاس الثاني" },
        { label: "بطرس الأكبر" },
        { label: "إيفان الرهيب" },
        { label: "ألكسندر الثالث" }
      ],
      correctIndex: 0
    },
    {
      text: "متى استقلت ليبيا عن إيطاليا؟",
      options: [
        { label: "1951م" },
        { label: "1947م" },
        { label: "1962م" },
        { label: "1956م" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم النهر الذي يمر عبر باريس؟",
      options: [
        { label: "نهر السين" },
        { label: "نهر التايمز" },
        { label: "نهر الراين" },
        { label: "نهر الدانوب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم أكبر بحيرة مائية في أفريقيا؟",
      options: [
        { label: "بحيرة فيكتوريا" },
        { label: "بحيرة تنجانيقا" },
        { label: "بحيرة ملاوي" },
        { label: "بحيرة تشاد" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عاصمة لجنوب أفريقيا؟",
      options: [
        { label: "ثلاثة (عاصمة تنفيذية، وقضائية، وتشريعية)" },
        { label: "عاصمة واحدة" },
        { label: "عاصمتان" },
        { label: "أربع عواصم" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أعمق نقطة في محيطات العالم؟",
      options: [
        { label: "خندق ماريانا" },
        { label: "خندق بورتوريكو" },
        { label: "خندق سوندا" },
        { label: "خندق فيليبيني" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الدولة المشهورة بأنها أرض الألف بحيرة؟",
      options: [
        { label: "فنلندا" },
        { label: "النرويج" },
        { label: "السويد" },
        { label: "آيسلندا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الدولة التي عاصمتها بوينس آيرس؟",
      options: [
        { label: "الأرجنتين" },
        { label: "تشيلي" },
        { label: "أوروغواي" },
        { label: "بيرو" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الدولة التي عاصمتها كانبيرا؟",
      options: [
        { label: "أستراليا" },
        { label: "نيوزيلندا" },
        { label: "كندا" },
        { label: "جنوب أفريقيا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي عاصمة الولايات المتحدة؟",
      options: [
        { label: "واشنطن العاصمة" },
        { label: "نيويورك" },
        { label: "لوس أنجلوس" },
        { label: "شيكاغو" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي عاصمة دولة تايلاند؟",
      options: [
        { label: "بانكوك" },
        { label: "كوالالمبور" },
        { label: "جاكرتا" },
        { label: "مانيلا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي عاصمة السويد؟",
      options: [
        { label: "ستوكهولم" },
        { label: "أوسلو" },
        { label: "كوبنهاغن" },
        { label: "هلسنكي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي عاصمة بلجيكا؟",
      options: [
        { label: "بروكسل" },
        { label: "أمستردام" },
        { label: "زيورخ" },
        { label: "فيينا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي عاصمة أيرلندا؟",
      options: [
        { label: "دبلن" },
        { label: "بلفاست" },
        { label: "إدنبرة" },
        { label: "كارديف" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أكبر نظام شعب مرجانية في العالم؟",
      options: [
        { label: "الحاجز المرجاني العظيم" },
        { label: "شعب بليز المرجانية" },
        { label: "شعب البحر الأحمر" },
        { label: "شعب أندروس" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الولايات الأمريكية التي لديها أكبر عدد من البراكين النشطة؟",
      options: [
        { label: "ألاسكا" },
        { label: "هاواي" },
        { label: "كاليفورنيا" },
        { label: "واشنطن" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أطول شلالات في العالم؟",
      options: [
        { label: "شلالات أنجل" },
        { label: "شلالات نياغارا" },
        { label: "شلالات فيكتوريا" },
        { label: "شلالات إجوازو" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم أكبر شبه جزيرة في العالم؟",
      options: [
        { label: "شبه الجزيرة العربية" },
        { label: "شبه جزيرة الهند الصينية" },
        { label: "شبه الجزيرة الإيبيرية" },
        { label: "شبه الجزيرة الإسكندنافية" }
      ],
      correctIndex: 0
    },
    {
      text: "أين توجد القلعة الضائعة (ماتشو بيتشو)؟",
      options: [
        { label: "بيرو" },
        { label: "بوليفيا" },
        { label: "الإكوادور" },
        { label: "كولومبيا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم أكبر الغابات المطيرة في العالم؟",
      options: [
        { label: "غابة الأمازون" },
        { label: "غابة الكونغو" },
        { label: "غابة بورنيو" },
        { label: "غابة التايغا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الدولة التي تقع في قارة أوروبا وقارة آسيا في آن واحد؟",
      options: [
        { label: "تركيا" },
        { label: "اليونان" },
        { label: "مصر" },
        { label: "إسبانيا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم العاصمة الأوروبية المبنية على 14 جزيرة؟",
      options: [
        { label: "ستوكهولم في السويد" },
        { label: "البندقية في إيطاليا" },
        { label: "كوبنهاغن في الدنمارك" },
        { label: "أوسلو في النرويج" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الحالات الأربعة للمادة؟",
      options: [
        { label: "الصلبة والسائلة والغازية والبلازما" },
        { label: "الصلبة والسائلة والغازية والبخار" },
        { label: "الصلبة والباردة والساخنة والغازية" },
        { label: "السائلة والغازية واللزجة والمغناطيسية" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي المدة التي يستغرقها وصول ضوء الشمس إلى كوكب الأرض؟",
      options: [
        { label: "8 دقائق تقريبًا" },
        { label: "ثانيتان" },
        { label: "ساعة واحدة" },
        { label: "24 ساعة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أطول أنواع العشب البري في العالم؟",
      options: [
        { label: "الخيزران" },
        { label: "القمح" },
        { label: "القصب" },
        { label: "البردي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم العداد الذي يقيس الإشعاع؟",
      options: [
        { label: "عداد جايجر" },
        { label: "مقياس ريختر" },
        { label: "البارومتر" },
        { label: "الأنيمومتر" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هما العنصران اللذان يتكون منهما البرونز؟",
      options: [
        { label: "النحاس والقصدير" },
        { label: "النحاس والزنك" },
        { label: "الحديد والكربون" },
        { label: "الألمنيوم والنحاس" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو عدد قارات العالم؟",
      options: [
        { label: "سبعة" },
        { label: "ستة" },
        { label: "خمسة" },
        { label: "ثمانية" }
      ],
      correctIndex: 0
    },
    {
      text: "ماذا تسمى العملية التي يتحول فيها السائل إلى غاز؟",
      options: [
        { label: "التبخر" },
        { label: "التكثف" },
        { label: "التجمد" },
        { label: "الانصهار" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو اسم مركز الذرة؟",
      options: [
        { label: "النواة" },
        { label: "الإلكترون" },
        { label: "البروتون" },
        { label: "المدار" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم العلم الذي يهتم بدراسة الكائنات الحية؟",
      options: [
        { label: "علم الأحياء" },
        { label: "علم الفلك" },
        { label: "علم الجيولوجيا" },
        { label: "علم الاجتماع" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو الشيء الذي تجمعه النحلة من الأزهار؟",
      options: [
        { label: "الرحيق" },
        { label: "الندى" },
        { label: "اللقاح فقط" },
        { label: "الماء" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم الظاهرة التي يتغير فيها اتجاه الضوء عندما ينتقل من وسط لآخر؟",
      options: [
        { label: "الانكسار" },
        { label: "الانعكاس" },
        { label: "التشتت" },
        { label: "الحيود" }
      ],
      correctIndex: 0
    },
    {
      text: "أي نوع من السحب يرتبط بالعواصف الرعدية؟",
      options: [
        { label: "السحب الركامية" },
        { label: "السحب الطبقية" },
        { label: "السحب السمحاقية" },
        { label: "الضباب المنخفض" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد أرجل جراد البحر؟",
      options: [
        { label: "10" },
        { label: "8" },
        { label: "6" },
        { label: "12" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم الحيوان الذي يضع أكبر بيضة؟",
      options: [
        { label: "النعامة" },
        { label: "البطريق" },
        { label: "النسر" },
        { label: "التمساح" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد العظام الموجودة في رقبة الزرافة؟",
      options: [
        { label: "سبعة" },
        { label: "عشرة" },
        { label: "خمسة" },
        { label: "اثنا عشر" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو الحيوان الذي لسانه يمكنه أن يكون بطول جسمه؟",
      options: [
        { label: "الحرباء" },
        { label: "الضفدع" },
        { label: "الإغوانا" },
        { label: "السحلية" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو الحيوان الثديي المعروف بأنه صاحب أقوى عضة؟",
      options: [
        { label: "فرس النهر" },
        { label: "الأسد" },
        { label: "الضبع" },
        { label: "الدب" }
      ],
      correctIndex: 0
    },
    {
      text: "أي عضو في جسم الإنسان بداخله أصغر عظام الجسم؟",
      options: [
        { label: "الأذن" },
        { label: "الأنف" },
        { label: "الفك" },
        { label: "الكف" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أكبر شريان في جسم الإنسان؟",
      options: [
        { label: "الشريان الأورطي" },
        { label: "الشريان السباتي" },
        { label: "الشريان الرئوي" },
        { label: "الشريان التاجي" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد براعم التذوق الموجودة في لسان الإنسان؟",
      options: [
        { label: "حوالي 10 آلاف برعم" },
        { label: "حوالي 100 برعم" },
        { label: "حوالي مليون برعم" },
        { label: "حوالي 500 برعم" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو لون الزمرد؟",
      options: [
        { label: "أخضر" },
        { label: "أحمر" },
        { label: "أزرق" },
        { label: "أصفر" }
      ],
      correctIndex: 0
    },
    {
      text: "أذا تم تجميد الماء فما هو اسمه الجديد؟",
      options: [
        { label: "ثلج" },
        { label: "بخار" },
        { label: "ندى" },
        { label: "صقيع" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد الكواكب الموجودة في المجموعة الشمسية؟",
      options: [
        { label: "8" },
        { label: "9" },
        { label: "7" },
        { label: "10" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم أنثى ميكي ماوس؟",
      options: [
        { label: "ميني ماوس" },
        { label: "ديزي" },
        { label: "كلارabella" },
        { label: "سنو وايت" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو فيلم ديزني الذي البطلة فيه هي الملكة إلسا؟",
      options: [
        { label: "فروزن" },
        { label: "موانا" },
        { label: "رابونزل" },
        { label: "سندريلا" }
      ],
      correctIndex: 0
    },
    {
      text: "أين يعيش سانتا كلوز (بابا نويل)؟",
      options: [
        { label: "القطب الشمالي" },
        { label: "القطب الجنوبي" },
        { label: "جزيرة هاواي" },
        { label: "صحراء سيبيريا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو الشيء الذي تتحول له اليرقات بمجرد أن تنضج؟",
      options: [
        { label: "الفراشات" },
        { label: "الخنافس" },
        { label: "النمل" },
        { label: "العناكب" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الظبية؟",
      options: [
        { label: "أنثى الغزال" },
        { label: "أنثى الأسد" },
        { label: "أنثى الحصان" },
        { label: "أنثى الذئب" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد أيام السنة؟",
      options: [
        { label: "365 يوم" },
        { label: "366 يوم" },
        { label: "360 يوم" },
        { label: "354 يوم" }
      ],
      correctIndex: 0
    },
    {
      text: "كم ضلع في المثلث؟",
      options: [
        { label: "3" },
        { label: "4" },
        { label: "5" },
        { label: "6" }
      ],
      correctIndex: 0
    },
    {
      text: "لماذا تسقط الأشياء لأسفل عندما لا نمسك بها؟",
      options: [
        { label: "بسبب الجاذبية" },
        { label: "بسبب المغناطيسية" },
        { label: "بسبب الرياح" },
        { label: "بسبب الضغط" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم البطل الخارق الذي يمكنه أن يتسلق الجدران والمباني؟",
      options: [
        { label: "سبايدر مان" },
        { label: "باتمان" },
        { label: "سوبرمان" },
        { label: "آيرون مان" }
      ],
      correctIndex: 0
    },
    {
      text: "أي من كواكب المجموعة الشمسية يوجد حوله حلقة؟",
      options: [
        { label: "كوكب زحل" },
        { label: "كوكب عطارد" },
        { label: "كوكب الزهرة" },
        { label: "كوكب المريخ" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو وطن الكنغر؟",
      options: [
        { label: "أستراليا" },
        { label: "البرازيل" },
        { label: "الهند" },
        { label: "مصر" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو عكس كلمة غالي؟",
      options: [
        { label: "رخيص/ زهيد" },
        { label: "ثمين" },
        { label: "نادر" },
        { label: "مرتفع" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد شهور السنة؟",
      options: [
        { label: "12" },
        { label: "10" },
        { label: "11" },
        { label: "14" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد أيام شهر فبراير؟",
      options: [
        { label: "28 يوم، ويكون 29 كل أربعة سنوات" },
        { label: "30 يوم" },
        { label: "31 يوم" },
        { label: "27 يوم" }
      ],
      correctIndex: 0
    },
    {
      text: "كم عدد أيام شهر يناير؟",
      options: [
        { label: "31 يوم" },
        { label: "30 يوم" },
        { label: "28 يوم" },
        { label: "29 يوم" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم أكبر قارة في العالم؟",
      options: [
        { label: "قارة آسيا" },
        { label: "قارة أفريقيا" },
        { label: "قارة أوروبا" },
        { label: "قارة أمريكا الشمالية" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو حاصل جمع 8 و 2؟",
      options: [
        { label: "10" },
        { label: "12" },
        { label: "8" },
        { label: "6" }
      ],
      correctIndex: 0
    },
    {
      text: "أين كان يعيش العالم “ألبرت إينشتاين” قبل انتقاله إلى الولايات المتحدة؟",
      options: [
        { label: "ألمانيا" },
        { label: "فرنسا" },
        { label: "إيطاليا" },
        { label: "إسبانيا" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو أول حاكم للإمبراطورية المغولية؟",
      options: [
        { label: "جنكيز خان" },
        { label: "هولاكو" },
        { label: "تيمورلنك" },
        { label: "قوبلاي خان" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي عاصمة إمبراطورية الإنكا؟",
      options: [
        { label: "كوزكو/ كوسكو" },
        { label: "ليما" },
        { label: "كيتو" },
        { label: "بوغوتا" }
      ],
      correctIndex: 0
    },
    {
      text: "كم قرن حكمت أسرة هان الصين؟",
      options: [
        { label: "4 قرون" },
        { label: "قرنان" },
        { label: "6 قرون" },
        { label: "قرن واحد" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو اسم الإمبراطور الأول لروما القديمة؟",
      options: [
        { label: "أغسطس" },
        { label: "نيرون" },
        { label: "تراجان" },
        { label: "هادريان" }
      ],
      correctIndex: 0
    },
    {
      text: "من هو الملك الذي تم بناء الهرم الأكبر كمقبرة له؟",
      options: [
        { label: "الملك خوفو" },
        { label: "الملك خفرع" },
        { label: "الملك منقرع" },
        { label: "الملك رمسيس" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي البلد التي يوجد فيها هرم الشمس؟",
      options: [
        { label: "المكسيك" },
        { label: "مصر" },
        { label: "بيرو" },
        { label: "غواتيمالا" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم طريق التجارة الذي كان يربط الشرق بالغرب قديمًا؟",
      options: [
        { label: "طريق الحرير" },
        { label: "طريق التوابل" },
        { label: "طريق البخور" },
        { label: "طريق الكهرمان" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أطول نهر في العالم؟",
      options: [
        { label: "نهر النيل" },
        { label: "نهر الأمازون" },
        { label: "نهر المسيسيبي" },
        { label: "نهر الفرات" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو أطول نهر في آسيا؟",
      options: [
        { label: "نهر اليانغتسي" },
        { label: "نهر النيل" },
        { label: "نهر الجانج" },
        { label: "نهر دجلة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هو المكان الأكثر جفافًا على وجه الأرض؟",
      options: [
        { label: "صحراء أتاكاما" },
        { label: "الصحراء الكبرى" },
        { label: "صحراء جوبي" },
        { label: "صحراء موهافي" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أكبر دول أفريقية من حيث عدد السكان؟",
      options: [
        { label: "نيجيريا" },
        { label: "إثيوبيا" },
        { label: "مصر" },
        { label: "الكونغو الديمقراطية" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم أكبر جزيرة في العالم؟",
      options: [
        { label: "جرينلاند" },
        { label: "مدغشقر" },
        { label: "بورنيو" },
        { label: "سومطرة" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي المدينة المشهورة باسم “مهد الديمقراطية”؟",
      options: [
        { label: "أثينا في اليونان" },
        { label: "روما في إيطاليا" },
        { label: "إسبرطة في اليونان" },
        { label: "قرطاج في تونس" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم الدولة التي لها ساحل على الخليج العربي وساحل على البحر الأحمر؟",
      options: [
        { label: "المملكة العربية السعودية" },
        { label: "الإمارات العربية المتحدة" },
        { label: "سلطنة عمان" },
        { label: "دولة قطر" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي القارة التي لا يوجد بها نحل؟",
      options: [
        { label: "قارة أنتاركتيكا (القارة القطبية الجنوبية)" },
        { label: "قارة أستراليا" },
        { label: "قارة أوروبا" },
        { label: "قارة أمريكا الجنوبية" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الحدود الطبيعية التي تفصل دولة إسبانيا عن فرنسا؟",
      options: [
        { label: "جبال البرانس" },
        { label: "جبال الألب" },
        { label: "نهر الراين" },
        { label: "مضيق جبل طارق" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي أكبر الولايات مساحة في الهند؟",
      options: [
        { label: "راجستان" },
        { label: "ماهاراشترا" },
        { label: "ماديا براديش" },
        { label: "أوتار براديش" }
      ],
      correctIndex: 0
    },
    {
      text: "ما اسم الصحراء التي توجد في شمال غرب الهند؟",
      options: [
        { label: "صحراء ثار" },
        { label: "صحراء جوبي" },
        { label: "صحراء كاراكوم" },
        { label: "صحراء نجد" }
      ],
      correctIndex: 0
    },
    {
      text: "ما هي الولاية الهندية المشهورة باسم “أرض الأنهار الخمسة”؟",
      options: [
        { label: "البنجاب" },
        { label: "كيرالا" },
        { label: "غوجارات" },
        { label: "آسام" }
      ],
      correctIndex: 0
    }
  ]
};

const QUESTIONS_BY_MODE = {
  tree: normalizeBank(RAW_QUESTIONS_BY_MODE.tree, "tree"),
  mask: normalizeBank(RAW_QUESTIONS_BY_MODE.mask, "mask"),
  squad: normalizeBank(RAW_QUESTIONS_BY_MODE.squad, "squad"),
  pick: normalizeBank(RAW_QUESTIONS_BY_MODE.pick, "pick")
};

function getBankForMode(mode) {
  const list = QUESTIONS_BY_MODE[mode] || [];
  return JSON.parse(JSON.stringify(list));
}

function getAvailableSessionLengths(bankLength) {
  const valid = SESSION_LENGTH_OPTIONS.filter(n => n <= bankLength);
  if (valid.length > 0) return valid;
  return bankLength > 0 ? [bankLength] : [DEFAULT_SOLO_COUNT];
}

function getDefaultSelectedQuestions(bank, mode) {
  if (isSoloQuizMode(mode)) {
    const lengths = getAvailableSessionLengths(bank.length);
    const chosen = lengths.includes(DEFAULT_SOLO_COUNT) ? DEFAULT_SOLO_COUNT : lengths[0];
    return pickRandomQuestions(bank, chosen);
  }
  return JSON.parse(JSON.stringify(bank.slice(0, TARGET_QUESTION_COUNT)));
}

const savedQuizCode = localStorage.getItem("meowquiz_active_code") || "";
const initialBank = getBankForMode("tree");

let state = {
  quizCode: savedQuizCode,
  creatorName: "",
  creatorCat: "classic",
  mode: "tree",
  soloCount: DEFAULT_SOLO_COUNT,
  bankQuestions: initialBank,
  selectedQuestions: getDefaultSelectedQuestions(initialBank, "tree"),
  editingIndices: new Set(),
  questions: getDefaultSelectedQuestions(initialBank, "tree"),
  friendName: "",
  friendCat: "ginger",
  currentQ: 0,
  score: 0,
  timer: null,
  attempts: JSON.parse(localStorage.getItem("meowquiz_attempts") || "[]")
};

function renderImgWithFallback(src, alt, fallbackText) {
  return `<img src="${src}" alt="${alt}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="cat-fallback" style="display:none;">${fallbackText}</div>`;
}

function getStaticMediaSrc(group, key) {
  if (typeof STATIC_MEDIA === "undefined" || !STATIC_MEDIA || !STATIC_MEDIA[group]) {
    return "";
  }
  return STATIC_MEDIA[group][key] || "";
}

function initSelectors() {
  const renderGrid = (containerId, selectedId, onSelectFn) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = CATS.map(c => `
      <div class="cat-item ${c.id === selectedId ? 'selected' : ''}" onclick="${onSelectFn}('${c.id}')">
        ${renderImgWithFallback(getStaticMediaSrc("cats", c.id), c.name, c.name[0])}
        <div>${c.name}</div>
      </div>
    `).join("");
  };
  renderGrid("catSelector", state.creatorCat, "selectCreatorCat");
  renderGrid("friendCatSelector", state.friendCat, "selectFriendCat");
  updateBadge();
}

function selectCreatorCat(id) { state.creatorCat = id; initSelectors(); }
function selectFriendCat(id) { state.friendCat = id; initSelectors(); }

function selectMode(mode, el) {
  state.mode = mode;
  state.bankQuestions = getBankForMode(mode);
  state.editingIndices.clear();

  if (isSoloQuizMode(mode)) {
    const lengths = getAvailableSessionLengths(state.bankQuestions.length);
    state.soloCount = lengths.includes(DEFAULT_SOLO_COUNT) ? DEFAULT_SOLO_COUNT : lengths[0];
    state.selectedQuestions = pickRandomQuestions(state.bankQuestions, state.soloCount);
  } else {
    state.selectedQuestions = getDefaultSelectedQuestions(state.bankQuestions, mode);
  }

  document.querySelectorAll(".mode-card").forEach(c => c.classList.remove("selected"));
  if (el) el.classList.add("selected");
}

function selectSoloCount(count) {
  const lengths = getAvailableSessionLengths(state.bankQuestions.length);
  const validCount = lengths.includes(count) ? count : lengths[0];
  state.soloCount = validCount;
  state.selectedQuestions = pickRandomQuestions(state.bankQuestions, validCount);
  renderQuestionsEditor();
}

function reshuffleSoloQuestions() {
  state.selectedQuestions = pickRandomQuestions(state.bankQuestions, state.soloCount);
  renderQuestionsEditor();
}

function startSoloTestNow() {
  const nameInput = document.getElementById("creatorNameInput");
  const typedName = nameInput ? nameInput.value.trim() : "";
  const playerName = state.creatorName || typedName || "مشارك";

  state.creatorName = playerName;
  state.friendName = playerName;
  state.friendCat = state.creatorCat || "classic";

  if (!Array.isArray(state.selectedQuestions) || state.selectedQuestions.length === 0) {
    state.selectedQuestions = pickRandomQuestions(state.bankQuestions, state.soloCount);
  }

  state.questions = JSON.parse(JSON.stringify(state.selectedQuestions));
  state.currentQ = 0;
  state.score = 0;

  const introEl = document.getElementById("friendIntro");
  const arenaEl = document.getElementById("playArena");
  if (introEl) introEl.style.display = "none";
  if (arenaEl) arenaEl.style.display = "block";

  switchView("view-play");
  renderPlayQuestion();
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
}

function goHome() {
  clearInterval(state.timer);
  switchView("view-home");
}

function startSetup() {
  const name = document.getElementById("creatorNameInput").value.trim();
  if (name) {
    state.creatorName = name;
  } else if (!isSoloQuizMode(state.mode)) {
    return alert("اكتب اسمك أولاً!");
  } else {
    state.creatorName = "مشارك";
  }

  state.bankQuestions = getBankForMode(state.mode);

  if (isSoloQuizMode(state.mode)) {
    const lengths = getAvailableSessionLengths(state.bankQuestions.length);
    if (!lengths.includes(state.soloCount)) {
      state.soloCount = lengths[0];
    }
    state.selectedQuestions = pickRandomQuestions(state.bankQuestions, state.soloCount);
  } else if (!Array.isArray(state.selectedQuestions) || state.selectedQuestions.length === 0) {
    state.selectedQuestions = getDefaultSelectedQuestions(state.bankQuestions, state.mode);
  }

  renderQuestionsEditor();
  switchView("view-setup");
}

function escapeAttr(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isQuestionSelected(bankItem) {
  return state.selectedQuestions.some(q => q.id === bankItem.id);
}

function toggleBankQuestionSelection(bankIdx) {
  if (isSoloQuizMode(state.mode)) return;
  const bankItem = state.bankQuestions[bankIdx];
  if (!bankItem) return;

  const existingIdx = state.selectedQuestions.findIndex(q => q.id === bankItem.id);
  if (existingIdx !== -1) {
    state.selectedQuestions.splice(existingIdx, 1);
    state.editingIndices.clear();
    renderQuestionsEditor();
    return;
  }

  if (state.selectedQuestions.length >= TARGET_QUESTION_COUNT) {
    return alert(`الحد الأقصى ${TARGET_QUESTION_COUNT} أسئلة! احذف سؤالاً من المختارة أولاً لتبديله.`);
  }

  state.selectedQuestions.push(JSON.parse(JSON.stringify(bankItem)));
  renderQuestionsEditor();
}

function autoPickTenQuestions() {
  state.selectedQuestions = getDefaultSelectedQuestions(state.bankQuestions, state.mode);
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function clearSelectedQuestions() {
  state.selectedQuestions = [];
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function toggleEditQuestion(qIdx) {
  if (isSoloQuizMode(state.mode)) return;
  if (state.editingIndices.has(qIdx)) {
    state.editingIndices.delete(qIdx);
  } else {
    state.editingIndices.add(qIdx);
  }
  renderQuestionsEditor();
}

function removeSelectedQuestion(qIdx) {
  if (isSoloQuizMode(state.mode)) return;
  state.selectedQuestions.splice(qIdx, 1);
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function renderSoloSetupEditor(container) {
  const modeTitle = state.mode === "mask" ? "اختبار الأسئلة الدينية" : "اختبار الأسئلة العامة";
  const lengths = getAvailableSessionLengths(state.bankQuestions.length);
  const currentCount = state.selectedQuestions.length || state.soloCount;

  const lengthButtonsHtml = lengths.map(len => {
    const active = len === currentCount;
    return `
      <button
        type="button"
        class="${active ? 'btn-primary' : 'btn-secondary'}"
        style="padding:8px 16px; font-size:0.9rem;"
        onclick="selectSoloCount(${len})"
      >
        ${len} سؤال
      </button>
    `;
  }).join("");

  const previewHtml = state.selectedQuestions.map((q, idx) => `
    <div class="leader-row" style="margin-bottom:8px;">
      <div style="flex:1;">
        <div style="font-weight:600; font-size:0.92rem;">${idx + 1}. ${escapeHtml(q.text)}</div>
        <div style="font-size:0.78rem; color:#6b7280;">الخيارات: ${q.options.map(o => escapeHtml(o.label)).join(" • ")}</div>
      </div>
      <span class="badge">15ث</span>
    </div>
  `).join("");

  container.innerHTML = `
    <div class="q-box" style="margin-bottom:16px;">
      <div class="section-header" style="margin-bottom:12px;">
        <div>
          <strong>${modeTitle} — جاهز للاختبار المباشر</strong>
          <div style="font-size:0.85rem; color:#6b7280;">
            الأسئلة والإجابات ثابتة من البنك (${state.bankQuestions.length} سؤال متاح)، ويتم سحبها عشوائياً بمؤقت 15 ثانية لكل سؤال.
          </div>
        </div>
        <button type="button" class="btn-ghost" onclick="reshuffleSoloQuestions()">تغيير العشوائية</button>
      </div>

      <div class="form-group" style="margin-bottom:12px;">
        <label>اختر عدد الأسئلة</label>
        <div class="actions-row" style="gap:8px; flex-wrap:wrap;">
          ${lengthButtonsHtml}
        </div>
      </div>

      <button type="button" class="btn-primary full" onclick="startSoloTestNow()">
        ابدأ الاختبار الآن (${currentCount} سؤال)
      </button>
    </div>

    <div class="q-box">
      <div class="section-header" style="margin-bottom:10px;">
        <strong>معاينة الأسئلة العشوائية المختارة (${currentCount})</strong>
        <span class="badge success">ثابتة</span>
      </div>
      ${previewHtml}
    </div>
  `;
}

function renderQuestionsEditor() {
  const container = document.getElementById("questionsEditor");
  if (isSoloQuizMode(state.mode)) {
    renderSoloSetupEditor(container);
    return;
  }

  const selectedCount = state.selectedQuestions.length;
  const isFull = selectedCount >= TARGET_QUESTION_COUNT;

  const selectedHtml = `
    <div class="q-box" style="margin-bottom:18px;">
      <div class="section-header" style="margin-bottom:10px;">
        <div>
          <strong>الأسئلة المختارة للتحدي (${selectedCount} / ${TARGET_QUESTION_COUNT})</strong>
          <div style="font-size:0.85rem; color:#6b7280;">اختر 10 أسئلة ثم اضغط "تعديل" على أي سؤال تبي تغيّر نصه أو خياراته أو إجابته الصحيحة.</div>
        </div>
        <div class="actions-row" style="gap:6px;">
          <button type="button" class="btn-ghost" onclick="autoPickTenQuestions()">اختيار 10 تلقائياً</button>
          ${selectedCount > 0 ? `<button type="button" class="btn-ghost" onclick="clearSelectedQuestions()">إلغاء التحديد</button>` : ""}
        </div>
      </div>

      ${selectedCount === 0
        ? `<p class="subtitle center" style="margin:12px 0;">لم تختر أي سؤال بعد. حدد ${TARGET_QUESTION_COUNT} أسئلة من القائمة بالأسفل.</p>`
        : state.selectedQuestions.map((q, qIdx) => {
            const isEditing = state.editingIndices.has(qIdx);
            const correctOpt = q.options[q.correctIndex] || q.options[0];
            return `
              <div class="q-box" style="margin-bottom:10px;">
                <div class="section-header" style="align-items:center; margin-bottom:${isEditing ? '12px' : '0'};">
                  <div>
                    <span class="badge">سؤال ${qIdx + 1}</span>
                    <div style="font-weight:600; margin-top:4px;">${escapeHtml(q.text || "سؤال بدون نص")}</div>
                    <div style="font-size:0.82rem; color:#059669; margin-top:2px;">الإجابة الصحيحة: ${escapeHtml(correctOpt ? correctOpt.label : "")}</div>
                  </div>
                  <div class="actions-row" style="gap:6px;">
                    <button type="button" class="btn-secondary" style="padding:7px 12px; font-size:0.85rem;" onclick="toggleEditQuestion(${qIdx})">
                      ${isEditing ? "إغلاق التعديل" : "تعديل"}
                    </button>
                    <button type="button" class="btn-ghost" style="padding:7px 10px; font-size:0.85rem;" onclick="removeSelectedQuestion(${qIdx})">
                      إزالة
                    </button>
                  </div>
                </div>

                ${isEditing ? `
                  <input
                    type="text"
                    value="${escapeAttr(q.text)}"
                    oninput="updateQuestionText(${qIdx}, this.value)"
                    placeholder="اكتب نص السؤال..."
                  />
                  <div class="q-options-edit">
                    ${q.options.map((opt, oIdx) => `
                      <div class="opt-edit-row ${q.correctIndex === oIdx ? 'active' : ''}">
                        <button
                          type="button"
                          class="opt-check-btn"
                          onclick="setCorrectOption(${qIdx}, ${oIdx})"
                          title="تحديد كإجابة صحيحة"
                        >
                          ${q.correctIndex === oIdx ? '✔' : '○'}
                        </button>
                        <input
                          type="text"
                          class="opt-text-input"
                          value="${escapeAttr(opt.label)}"
                          oninput="updateOptionLabel(${qIdx}, ${oIdx}, this.value)"
                          placeholder="الخيار ${oIdx + 1}"
                        />
                      </div>
                    `).join("")}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")
      }
    </div>
  `;

  const bankHtml = `
    <div class="q-box">
      <div class="section-header" style="margin-bottom:12px;">
        <div>
          <strong>بنك الأسئلة (${state.bankQuestions.length} سؤال)</strong>
          <div style="font-size:0.85rem; color:#6b7280;">المحدد: ${selectedCount} من ${TARGET_QUESTION_COUNT} أسئلة</div>
        </div>
        <span class="badge ${selectedCount === TARGET_QUESTION_COUNT ? 'success' : ''}">${selectedCount} / ${TARGET_QUESTION_COUNT}</span>
      </div>

      ${state.bankQuestions.map((item, idx) => {
        const checked = isQuestionSelected(item);
        const disabled = !checked && isFull;
        return `
          <div class="leader-row" style="margin-bottom:8px; opacity:${disabled ? '0.55' : '1'};">
            <div style="flex:1; padding-left:10px;">
              <div style="font-weight:600; font-size:0.92rem;">${idx + 1}. ${escapeHtml(item.text)}</div>
              <div style="font-size:0.78rem; color:#6b7280;">الخيارات: ${item.options.map(o => escapeHtml(o.label)).join(" • ")}</div>
            </div>
            <button
              type="button"
              class="${checked ? 'btn-primary' : 'btn-secondary'}"
              style="padding:7px 12px; font-size:0.82rem; flex-shrink:0;"
              ${disabled ? 'disabled' : ''}
              onclick="toggleBankQuestionSelection(${idx})"
            >
              ${checked ? "مختار ✓" : "اختيار"}
            </button>
          </div>
        `;
      }).join("")}
    </div>
  `;

  container.innerHTML = selectedHtml + bankHtml;
}

function updateQuestionText(qIdx, val) {
  if (isSoloQuizMode(state.mode)) return;
  state.selectedQuestions[qIdx].text = val;
}

function updateOptionLabel(qIdx, oIdx, val) {
  if (isSoloQuizMode(state.mode)) return;
  state.selectedQuestions[qIdx].options[oIdx].label = val;
}

function setCorrectOption(qIdx, oIdx) {
  if (isSoloQuizMode(state.mode)) return;
  state.selectedQuestions[qIdx].correctIndex = oIdx;
  renderQuestionsEditor();
}

async function finishQuizSetup() {
  if (isSoloQuizMode(state.mode)) {
    startSoloTestNow();
    return;
  }

  if (state.selectedQuestions.length !== TARGET_QUESTION_COUNT) {
    return alert(`اختر ${TARGET_QUESTION_COUNT} أسئلة بالضبط قبل إنشاء التحدي (المحدد حالياً: ${state.selectedQuestions.length}).`);
  }

  state.questions = JSON.parse(JSON.stringify(state.selectedQuestions));

  const randomCode = Math.random().toString(36).substring(2, 7).toUpperCase();
  state.quizCode = randomCode;
  localStorage.setItem("meowquiz_active_code", randomCode);

  try {
    await setDoc(doc(db, "quizzes", randomCode), {
      code: randomCode,
      creatorName: state.creatorName,
      creatorCat: state.creatorCat,
      mode: state.mode,
      questions: state.questions,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.error("خطأ أثناء حفظ التحدي في Firestore:", err);
  }

  document.getElementById("shareUrlInput").value = `${window.location.origin}${window.location.pathname}?quiz=${randomCode}`;
  await refreshAttemptsFromCloud();
  switchView("view-share");
}

async function copyShareLink() {
  const input = document.getElementById("shareUrlInput");
  if (!input) return;
  input.select();
  try {
    await navigator.clipboard.writeText(input.value);
  } catch {
    document.execCommand("copy");
  }
  alert("تم نسخ الرابط!");
}

function startFriendPlay() {
  document.getElementById("targetCreatorName").innerText = state.creatorName || "صاحبك";
  document.getElementById("friendIntro").style.display = "block";
  document.getElementById("playArena").style.display = "none";
  switchView("view-play");
}

function beginQuestions() {
  const fname = document.getElementById("friendNameInput").value.trim();
  if (!fname) return alert("اكتب اسمك عشان نعرف كم بتجيب!");
  state.friendName = fname;
  state.currentQ = 0;
  state.score = 0;
  document.getElementById("friendIntro").style.display = "none";
  document.getElementById("playArena").style.display = "block";
  renderPlayQuestion();
}

function renderPlayQuestion() {
  clearInterval(state.timer);
  const q = state.questions[state.currentQ];
  document.getElementById("questionCounter").innerText = `سؤال ${state.currentQ + 1} من ${state.questions.length}`;
  document.getElementById("currentQuestionText").innerText = q.text;

  const timerEl = document.getElementById("timerBadge");
  if (isSoloQuizMode(state.mode)) {
    let sec = 15;
    timerEl.style.display = "inline-block";
    timerEl.innerText = `${sec}ث`;
    state.timer = setInterval(() => {
      sec--;
      timerEl.innerText = `${Math.max(0, sec)}ث`;
      if (sec <= 0) {
        clearInterval(state.timer);
        if (typeof _baseSubmitAnswer === "function") {
          _baseSubmitAnswer(-1);
        } else {
          submitAnswer(-1);
        }
      }
    }, 1000);
  } else {
    timerEl.style.display = "none";
  }

  const allowPickImages = state.mode === "pick" && !isSoloQuizMode(state.mode);
  const grid = document.getElementById("playOptionsGrid");
  grid.innerHTML = q.options.map((opt, idx) => {
    const imgSrc = opt.mediaKey ? getStaticMediaSrc("pickOptions", opt.mediaKey) : "";
    const showImg = allowPickImages && imgSrc ? `<img src="${imgSrc}" alt="${escapeAttr(opt.label)}" onerror="this.style.display='none'" />` : "";
    return `
      <div class="play-opt" onclick="submitAnswer(${idx}, this)">
        ${showImg}
        <div>${opt.label}</div>
      </div>
    `;
  }).join("");
}

function submitAnswer(selectedIndex) {
  clearInterval(state.timer);
  const q = state.questions[state.currentQ];
  if (selectedIndex === q.correctIndex) state.score++;

  state.currentQ++;
  if (state.currentQ < state.questions.length) {
    renderPlayQuestion();
  } else {
    finishFriendAttempt();
  }
}

async function finishFriendAttempt() {
  const total = state.questions.length;
  const isSolo = isSoloQuizMode(state.mode);
  const ratio = state.score / total;

  const treeBox = document.getElementById("treeVisualBox");

  let rankTitle = "تم إكمال الاختبار";
  if (isSolo) {
    document.getElementById("resultRankTitle").innerText = rankTitle;
    if (treeBox) {
      treeBox.style.display = "none";
      treeBox.innerHTML = "";
    }
  } else {
    rankTitle = "يبيلك قعدة معه";
    let tierKey = "low";
    if (ratio >= 0.8) {
      rankTitle = "حافظك صم";
      tierKey = "top";
    } else if (ratio >= 0.5) {
      rankTitle = "نص ونص";
      tierKey = "mid";
    }
    const tierImg = getStaticMediaSrc("tree", tierKey);

    document.getElementById("resultRankTitle").innerText = rankTitle;
    if (treeBox) {
      treeBox.style.display = "";
      treeBox.innerHTML = `
        <img src="${tierImg}" alt="${rankTitle}" onerror="this.style.display='none'" />
        <div><strong>المستوى:</strong> ${rankTitle}</div>
      `;
    }
  }

  document.getElementById("finalScoreText").innerText = `${state.score}/${total}`;
  document.getElementById("resultSubtext").innerText = isSolo
    ? `نتيجة ${state.friendName} في اختبار ${state.mode === "mask" ? "الأسئلة الدينية" : "الأسئلة العامة"}`
    : `نتيجة ${state.friendName} في تحدي ${state.creatorName || "صاحبك"}`;

  const attemptRecord = {
    quizCode: state.quizCode || `SOLO_${state.mode.toUpperCase()}`,
    friendName: state.friendName,
    friendCat: state.friendCat,
    score: state.score,
    total: total,
    rank: isSolo ? "" : rankTitle,
    date: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }),
    createdAtMs: Date.now()
  };

  try {
    await addDoc(collection(db, "attempts"), {
      ...attemptRecord,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.error("خطأ أثناء إرسال النتيجة إلى Firebase:", err);
  }

  state.attempts.unshift(attemptRecord);
  localStorage.setItem("meowquiz_attempts", JSON.stringify(state.attempts));
  updateBadge();
  switchView("view-result");
}

async function refreshAttemptsFromCloud() {
  if (!state.quizCode) return;
  try {
    const q = query(collection(db, "attempts"), where("quizCode", "==", state.quizCode));
    const snap = await getDocs(q);
    const cloudAttempts = snap.docs.map(d => d.data());
    cloudAttempts.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    state.attempts = cloudAttempts;
    localStorage.setItem("meowquiz_attempts", JSON.stringify(state.attempts));
    updateBadge();
  } catch (err) {
    console.error("خطأ أثناء جلب النتائج من Firebase:", err);
  }
}

function updateBadge() {
  document.getElementById("attemptsCountBadge").innerText = state.attempts.length;
}

async function showDashboard() {
  await refreshAttemptsFromCloud();
  const list = document.getElementById("leaderboardList");
  if (state.attempts.length === 0) {
    list.innerHTML = `<p class="subtitle center">ما فيه أحد جاوب على تحديك للحين.</p>`;
  } else {
    list.innerHTML = state.attempts.map(a => `
      <div class="leader-row">
        <div class="leader-info">
          <img src="${getStaticMediaSrc("cats", a.friendCat)}" alt="${escapeAttr(a.friendName)}" onerror="this.style.display='none'" />
          <div>
            <strong>${escapeHtml(a.friendName)}</strong>
            <div style="font-size:0.8rem; color:#6b7280;">${a.rank ? `${escapeHtml(a.rank)} • ` : ""}${escapeHtml(a.date || "")}</div>
          </div>
        </div>
        <span class="badge">${a.score}/${a.total}</span>
      </div>
    `).join("");
  }
  switchView("view-dashboard");
}

async function loadQuizFromUrlIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const urlCode = params.get("quiz");
  if (!urlCode) {
    if (state.quizCode) {
      await refreshAttemptsFromCloud();
    }
    return;
  }

  state.quizCode = urlCode;
  try {
    const docSnap = await getDoc(doc(db, "quizzes", urlCode));
    if (docSnap.exists()) {
      const data = docSnap.data();
      state.creatorName = data.creatorName || "صاحبك";
      state.creatorCat = data.creatorCat || "classic";
      state.mode = data.mode || "tree";
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        state.questions = data.questions;
      } else {
        state.questions = getDefaultSelectedQuestions(getBankForMode(state.mode), state.mode);
      }
      document.getElementById("targetCreatorName").innerText = state.creatorName;
      document.getElementById("friendIntro").style.display = "block";
      document.getElementById("playArena").style.display = "none";
      switchView("view-play");
    }
  } catch (err) {
    console.error("خطأ أثناء تحميل التحدي من الرابط:", err);
  }
}

Object.assign(window, {
  goHome,
  showDashboard,
  selectMode,
  selectSoloCount,
  reshuffleSoloQuestions,
  startSoloTestNow,
  startSetup,
  finishQuizSetup,
  copyShareLink,
  startFriendPlay,
  beginQuestions,
  selectCreatorCat,
  selectFriendCat,
  toggleBankQuestionSelection,
  autoPickTenQuestions,
  clearSelectedQuestions,
  toggleEditQuestion,
  removeSelectedQuestion,
  updateQuestionText,
  updateOptionLabel,
  setCorrectOption,
  submitAnswer
});

initSelectors();
loadQuizFromUrlIfPresent();

/* ===== محرك التفاعل + عداد التحميل الذهبي (0%-100%) + عداد النتيجة ===== */
let isAnsweringLocked = false;
let submitTransitionTimeout = null;
let resultScoreCounterFrame = null;

function runRouteTransition(viewId) {
  let bar = document.getElementById("route-motion-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "route-motion-bar";
    document.body.appendChild(bar);
  }
  bar.classList.remove("go");
  void bar.offsetWidth;
  bar.classList.add("go");

  const activeView = document.getElementById(viewId);
  if (activeView) {
    activeView.classList.remove("view-entering");
    void activeView.offsetWidth;
    activeView.classList.add("view-entering");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindPressMotion() {
  const targets = document.querySelectorAll(
    "button, .cat-item, .mode-card, .play-opt, .opt-radio, .opt-check-btn"
  );
  targets.forEach((el) => {
    if (el.dataset.pressReady === "1") return;
    el.dataset.pressReady = "1";

    el.addEventListener("pointerdown", () => {
      el.classList.remove("is-pressed");
      void el.offsetWidth;
      el.classList.add("is-pressed");
    }, { passive: true });

    el.addEventListener("pointerup", () => {
      setTimeout(() => el.classList.remove("is-pressed"), 160);
    }, { passive: true });

    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-pressed");
    }, { passive: true });
  });
}

function animateResultScoreCounter(targetScore, totalScore) {
  const scoreEl = document.getElementById("finalScoreText");
  if (!scoreEl) return;

  if (resultScoreCounterFrame) {
    cancelAnimationFrame(resultScoreCounterFrame);
    resultScoreCounterFrame = null;
  }

  const safeTarget = Math.max(0, Number(targetScore) || 0);
  const safeTotal = Math.max(1, Number(totalScore) || 1);

  // نبدأ دائماً من الصفر فوراً
  scoreEl.textContent = `0/${safeTotal}`;

  if (safeTarget === 0) {
    return;
  }

  const duration = Math.min(2400, Math.max(1200, safeTarget * 75));
  const startTime = performance.now();
  let lastRendered = 0;

  function tick(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - progress, 2.2);

    // نضمن أن كل رقم يمر بشكل واضح ولا يقفز فجأة للنهاية قبل اكتمال الوقت
    const rawVal = Math.floor(eased * safeTarget);
    const nextVal =
      progress < 1
        ? Math.min(safeTarget - 1, Math.max(lastRendered, rawVal))
        : safeTarget;

    if (nextVal !== lastRendered || progress >= 1) {
      lastRendered = nextVal;
      scoreEl.textContent = `${nextVal}/${safeTotal}`;
    }

    if (progress < 1) {
      resultScoreCounterFrame = requestAnimationFrame(tick);
    } else {
      scoreEl.textContent = `${safeTarget}/${safeTotal}`;
      resultScoreCounterFrame = null;
    }
  }

  resultScoreCounterFrame = requestAnimationFrame(tick);
}

const _baseSwitchView = switchView;
const _baseRenderEditor = renderQuestionsEditor;
const _baseRenderPlayQ = renderPlayQuestion;
const _baseSubmitAnswer = submitAnswer;

const finalSwitchView = function (viewId) {
  isAnsweringLocked = false;
  if (submitTransitionTimeout) {
    clearTimeout(submitTransitionTimeout);
    submitTransitionTimeout = null;
  }

  _baseSwitchView(viewId);
  runRouteTransition(viewId);

  if (viewId === "view-result" && typeof state !== "undefined") {
    const total = Array.isArray(state.questions) ? state.questions.length : 0;
    const scoreEl = document.getElementById("finalScoreText");
    if (scoreEl) {
      scoreEl.textContent = `0/${Math.max(1, total)}`;
    }
    setTimeout(() => {
      animateResultScoreCounter(state.score, total);
    }, 1100);
  }
};

const finalRenderQuestionsEditor = function () {
  _baseRenderEditor();
  bindPressMotion();
};

const finalRenderPlayQuestion = function () {
  isAnsweringLocked = false;
  if (submitTransitionTimeout) {
    clearTimeout(submitTransitionTimeout);
    submitTransitionTimeout = null;
  }
  _baseRenderPlayQ();
  bindPressMotion();
};

const finalSubmitAnswer = function (selectedIndex, pickedEl = null) {
  // إذا انتهى الوقت (selectedIndex === -1) نفّذ مباشرة بدون قفل يعطّل الانتقال
  if (selectedIndex === -1) {
    isAnsweringLocked = false;
    if (submitTransitionTimeout) {
      clearTimeout(submitTransitionTimeout);
      submitTransitionTimeout = null;
    }
    if (typeof state !== "undefined" && state.timer) {
      clearInterval(state.timer);
    }
    _baseSubmitAnswer(-1);
    return;
  }

  if (isAnsweringLocked) return;
  isAnsweringLocked = true;

  if (typeof state !== "undefined" && state.timer) {
    clearInterval(state.timer);
  }
  if (submitTransitionTimeout) {
    clearTimeout(submitTransitionTimeout);
    submitTransitionTimeout = null;
  }

  const targetCard =
    pickedEl ||
    (document.activeElement && document.activeElement.closest(".play-opt")) ||
    null;

  if (targetCard && targetCard.classList) {
    targetCard.classList.add("answer-picked");
  }

  submitTransitionTimeout = setTimeout(() => {
    submitTransitionTimeout = null;
    try {
      _baseSubmitAnswer(selectedIndex);
    } finally {
      isAnsweringLocked = false;
    }
  }, 110);
};

Object.assign(window, {
  switchView: finalSwitchView,
  renderQuestionsEditor: finalRenderQuestionsEditor,
  renderPlayQuestion: finalRenderPlayQuestion,
  submitAnswer: finalSubmitAnswer
});

document.addEventListener("mousemove", (e) => {
  document.querySelectorAll(".cat-item, .mode-card, .play-opt").forEach((el) => {
    const rect = el.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (!inside) {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      return;
    }

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ry = ((x - rect.width / 2) / (rect.width / 2)) * 6;
    const rx = -((y - rect.height / 2) / (rect.height / 2)) * 6;

    el.style.setProperty("--sx", `${x}px`);
    el.style.setProperty("--sy", `${y}px`);
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  });
}, { passive: true });

function startEntryPercentCounter() {
  const splash = document.getElementById("intro-splash");
  const content = splash ? splash.querySelector(".intro-content") : null;
  const existingLoader = splash ? splash.querySelector(".intro-loader") : null;
  const existingBar = existingLoader ? existingLoader.querySelector("span") : null;

  if (!splash || !content) return;

  const oldBox = document.getElementById("entry-percent-loader");
  if (oldBox) oldBox.remove();

  let pctEl = document.getElementById("entry-percent-value");
  if (!pctEl) {
    pctEl = document.createElement("div");
    pctEl.id = "entry-percent-value";
    pctEl.textContent = "0%";
    pctEl.style.cssText = `
      margin-top: 10px;
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: 0.4px;
      color: #f5b82e;
      text-align: center;
    `;
    if (existingLoader) {
      existingLoader.insertAdjacentElement("afterend", pctEl);
    } else {
      content.appendChild(pctEl);
    }
  }

  if (existingBar) {
    existingBar.style.display = "block";
    existingBar.style.width = "0%";
    existingBar.style.animation = "none";
    existingBar.style.transition = "width 80ms linear";
  }

  const duration = 2800;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - progress, 1.5);
    const pct = Math.round(eased * 100);

    pctEl.textContent = `${pct}%`;
    if (existingBar) {
      existingBar.style.width = `${pct}%`;
    }

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      setTimeout(() => {
        splash.classList.add("hide");
      }, 250);
    }
  }

  requestAnimationFrame(step);
}

function handleSplashAndMotion() {
  const splash = document.getElementById("intro-splash");
  if (splash && !splash.dataset.splashScheduled) {
    splash.dataset.splashScheduled = "1";
    setTimeout(() => {
      splash.classList.add("hide");
    }, 3500);
  }
  startEntryPercentCounter();
  bindPressMotion();
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", handleSplashAndMotion, { once: true });
} else {
  handleSplashAndMotion();
}