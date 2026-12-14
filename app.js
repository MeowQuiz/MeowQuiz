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

const TARGET_QUESTION_COUNT = 10;

function normalizeBank40(list, modeLabel) {
  return list.slice(0, 40).map((q, idx) => ({
    id: `${modeLabel}_${idx + 1}`,
    text: q.text,
    options: q.options.map(o => ({ ...o })),
    correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0
  }));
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
      text: "موقف سريع: أحد قاطعك في كلامك، وش ردة فعلك؟",
      options: [
        { label: "أرفع صوتي وأوضح موقفي", mediaKey: "home" },
        { label: "أسكت وأمشيها", mediaKey: "tea" },
        { label: "أغير الموضوع بهدوء", mediaKey: "coffee" },
        { label: "أطلع من المكان", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: صحيت متأخر وعندك مشوار، وش أول خطوة؟",
      options: [
        { label: "أصحى بسرعة وأرتب أموري", mediaKey: "coffee" },
        { label: "أرجع أنام 5 دقايق", mediaKey: "home" },
        { label: "ألغي المشوار", mediaKey: "tea" },
        { label: "أطلب أكل في الطريق", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خويك سأل عن رأيه بصراحة، وش تقول؟",
      options: [
        { label: "أقول الصدق بدون لف ودوران", mediaKey: "coffee" },
        { label: "أجامله عشان ما يزعل", mediaKey: "tea" },
        { label: "أتهرب من الإجابة", mediaKey: "home" },
        { label: "أغير السالفة للأكل", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: انقطع النت فجأة وأنت في وسط شغلك؟",
      options: [
        { label: "أجرب هوتسبوت الجوال فوراً", mediaKey: "home" },
        { label: "أستغلها وأنام", mediaKey: "home" },
        { label: "أقوم أسوي قهوة", mediaKey: "coffee" },
        { label: "أطلع أتمشى", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: قالوا لك نطلع مول زحمة اليوم، وش تختار؟",
      options: [
        { label: "أقعد في البيت على جهازي", mediaKey: "home" },
        { label: "أروح معهم مضطر", mediaKey: "burger" },
        { label: "أقترح مكان هادي", mediaKey: "abha" },
        { label: "أقول لهم لاحقاً", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: جاع بطنك فجأة وما في شيء جاهز؟",
      options: [
        { label: "آكل أي شيء متوفر قدامي", mediaKey: "burger" },
        { label: "أطلب توصيل سريع", mediaKey: "kabsa" },
        { label: "أشرب قهوة وأصبر", mediaKey: "coffee" },
        { label: "أنام لين أصحى", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد لمس خط أحمر بالنسبة لك؟",
      options: [
        { label: "أوقف عند حده فوراً", mediaKey: "home" },
        { label: "أعطيه نظرة عتاب", mediaKey: "coffee" },
        { label: "أنسحب بهدوء", mediaKey: "abha" },
        { label: "أرد عليه ببرود", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: جاتك إجازة يومين فجأة؟",
      options: [
        { label: "أسافر أبها لو قدرت", mediaKey: "abha" },
        { label: "أقضيها نوم وراحة", mediaKey: "home" },
        { label: "أرتب طلعة مع الشباب", mediaKey: "burger" },
        { label: "أروق على قهوة وروقان", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: ضاع عليك وقت طويل في شيء بسيط؟",
      options: [
        { label: "أعصب شوي ثم أرجع أكمل", mediaKey: "coffee" },
        { label: "أقفل الجهاز وأرتاح", mediaKey: "home" },
        { label: "أطلب شيء يعدل المزاج", mediaKey: "burger" },
        { label: "أضحك على الموقف", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: سألوك عن أكثر شيء يصحيك بدري؟",
      options: [
        { label: "الالتزام أو القهوة", mediaKey: "coffee" },
        { label: "صوت المنبه المزعج", mediaKey: "home" },
        { label: "طلعة الصباح", mediaKey: "abha" },
        { label: "الجوع", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خويك تأخر عليك نصف ساعة بدون عذر؟",
      options: [
        { label: "أعاتبه بصراحة ووضوح", mediaKey: "coffee" },
        { label: "أمشيها وأقول عادي", mediaKey: "tea" },
        { label: "أرجع البيت أريح", mediaKey: "home" },
        { label: "أطلب أكل وأنتظر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: طلعت من مكان ولقيت الزحمة واقفة؟",
      options: [
        { label: "أغير طريقي أو أرجع البيت", mediaKey: "home" },
        { label: "أشغل مقطع وأصبر", mediaKey: "coffee" },
        { label: "أمر أخذ قهوة في الطريق", mediaKey: "coffee" },
        { label: "أفكر في سفر بعيد عن الزحمة", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد استهزأ بشيء يخص أهلك؟",
      options: [
        { label: "أرد بقوة ولا أسكت أبداً", mediaKey: "home" },
        { label: "أنهي النقاش بحزم", mediaKey: "coffee" },
        { label: "أقطع العلاقة فوراً", mediaKey: "tea" },
        { label: "أوضح حدي بشدة", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: بطارية جوالك وصلت 3% وأنت برا؟",
      options: [
        { label: "أدور شاحن أو باور بانك فوراً", mediaKey: "home" },
        { label: "أطفي الجوال وأكمل مشواري", mediaKey: "abha" },
        { label: "أقعد في كوفي فيه شاحن", mediaKey: "coffee" },
        { label: "أرجع البيت على طول", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: قالوا لك نختار مطعم بسرعة وكل واحد له رأي؟",
      options: [
        { label: "أختار أسرع شيء يشبعني", mediaKey: "burger" },
        { label: "أقترح كبسة أو غداء دسم", mediaKey: "kabsa" },
        { label: "أقول خلونا نروح قهوة أول", mediaKey: "coffee" },
        { label: "أترك لهم الخيار وأمشي معهم", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خلصت شغلك بدري وما عندك شيء؟",
      options: [
        { label: "أرجع البيت وأنام أو ألعب", mediaKey: "home" },
        { label: "أطلع أروق على قهوة", mediaKey: "coffee" },
        { label: "أرتب طلعة خفيفة", mediaKey: "tea" },
        { label: "أطلب وجبة وأريح", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد طلب منك خدمة وأنت تعبان جداً؟",
      options: [
        { label: "أعتذر بصراحة إني تعبان", mediaKey: "coffee" },
        { label: "أقول أبشر وأنجزها", mediaKey: "home" },
        { label: "أأجلها لين أصحى وأرتاح", mediaKey: "tea" },
        { label: "أحاول أساعده باللي أقدر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: صحيت وما لك نفس تكلم أحد؟",
      options: [
        { label: "أقعد لحالي وأشرب قهوة", mediaKey: "coffee" },
        { label: "أرجع أنام وأسحب", mediaKey: "home" },
        { label: "أرد باختصار وهدوء", mediaKey: "tea" },
        { label: "أطلع أغير جو لحالي", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: عرض عليك خويك سفرة سريعة لأبها؟",
      options: [
        { label: "أوافق بدون تردد", mediaKey: "abha" },
        { label: "أفكر في الميزانية والوقت", mediaKey: "coffee" },
        { label: "أفضل أرتاح في البيت", mediaKey: "home" },
        { label: "أقول نرتبها زين أول", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: نسيت محفظتك في البيت وأنت عند الكاشير؟",
      options: [
        { label: "أدفع من الجوال إذا متوفر", mediaKey: "home" },
        { label: "أستسمح وأرجع أجيبها", mediaKey: "coffee" },
        { label: "أكنسل الطلب بهدوء", mediaKey: "tea" },
        { label: "أطلب من خويي يسدد وأحوله", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: طفشت في وسط جلسة طويلة؟",
      options: [
        { label: "أستأذن وأرجع البيت أنام", mediaKey: "home" },
        { label: "أفتح الجوال شوي", mediaKey: "tea" },
        { label: "أقترح نغير المكان أو نطلب قهوة", mediaKey: "coffee" },
        { label: "أحاول أفتح سالفة تضحك", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: جاء وقت الغداء وأنت صايم أو مستعجل؟",
      options: [
        { label: "أأجلها لوقت راحة", mediaKey: "home" },
        { label: "آكل شيء خفيف وسريع", mediaKey: "burger" },
        { label: "أكتفي بقهوة أو شاي", mediaKey: "coffee" },
        { label: "أرتب غداء دسم بعدها", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد لف ودار عليك في كلامه؟",
      options: [
        { label: "أقول له عطني الزبدة مباشرة", mediaKey: "coffee" },
        { label: "أرفع صوتي لو زادها", mediaKey: "home" },
        { label: "أطنش وأمشي", mediaKey: "tea" },
        { label: "أطلع وأريحه", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: عندك خيار بين قهوة أو شاي الحين؟",
      options: [
        { label: "قهوة أكيد", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "حسب المزاج", mediaKey: "home" },
        { label: "ولا واحد الحين", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خططت لطلعة ثم انقلبت أمطار وبراد؟",
      options: [
        { label: "أستمتع بالجو وأكملها", mediaKey: "abha" },
        { label: "أحولها جلسة قهوة وشاي", mediaKey: "coffee" },
        { label: "أرجع البيت وأروق", mediaKey: "home" },
        { label: "أطلب أكل دافي", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خويك قال لك نروح مكان كله إزعاج وصجة؟",
      options: [
        { label: "أرفض وأقعد في البيت أبرك", mediaKey: "home" },
        { label: "أقول له نروح مكان هادي", mediaKey: "abha" },
        { label: "أروح شوي وأستأذن", mediaKey: "tea" },
        { label: "أروح لو فيه أكل زين", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: صحيت من النوم ومزاجك مقفل؟",
      options: [
        { label: "أنام زيادة لين يروق", mediaKey: "home" },
        { label: "أشرب قهوة وأصحصح", mediaKey: "coffee" },
        { label: "أجلس لحالي بدون كلام", mediaKey: "tea" },
        { label: "أطلع أتمشى وأغير جو", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: سألوك عن خطتك للويكند؟",
      options: [
        { label: "راحة وبيت وجوال", mediaKey: "home" },
        { label: "طلعة أو سفرة", mediaKey: "abha" },
        { label: "قهوة وسوالف", mediaKey: "coffee" },
        { label: "أكل وطلعات", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: انشغلت يوم كامل ونسيت تتغدى؟",
      options: [
        { label: "أعوضها بعشاء دسم أو كبسة", mediaKey: "kabsa" },
        { label: "أطلب وجبة سريعة فوراً", mediaKey: "burger" },
        { label: "آكل أي شيء متوفر وأنام", mediaKey: "home" },
        { label: "أشرب قهوة أولاً", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد طلب منك تشارك رأيك قدام الكل؟",
      options: [
        { label: "أقول رأيي بكل صراحة", mediaKey: "coffee" },
        { label: "أقوله باختصار وهدوء", mediaKey: "tea" },
        { label: "أفضل أقوله على انفراد", mediaKey: "home" },
        { label: "أمزح وأعديها", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: وصلت البيت بعد يوم طويل؟",
      options: [
        { label: "أريح وأقعد على جهازي", mediaKey: "home" },
        { label: "أنام على طول", mediaKey: "home" },
        { label: "أسوي قهوة أو شاي", mediaKey: "coffee" },
        { label: "أدور شيء آكله", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: قالوا لك فيه تحدي مين يعرفك أكثر؟",
      options: [
        { label: "أتحمس وأشوف مين يجيبها", mediaKey: "coffee" },
        { label: "أقول اللي يعاشرني بيعرف", mediaKey: "home" },
        { label: "أضحك وأقول بنشوف", mediaKey: "tea" },
        { label: "أحط أسئلة تفضحهم", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خويك عزمك على قهوة بعد العشاء؟",
      options: [
        { label: "أوافق غالباً لو فاضي", mediaKey: "coffee" },
        { label: "أقول له خلوها في البيت", mediaKey: "home" },
        { label: "أعتذر لو تعبان", mediaKey: "tea" },
        { label: "أقول له نمر نأخذ شيء بعد", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: حسيت بملل شديد في نص الأسبوع؟",
      options: [
        { label: "أنام وأريح", mediaKey: "home" },
        { label: "أقلب في تيك توك", mediaKey: "home" },
        { label: "أطلع أغير جو", mediaKey: "abha" },
        { label: "أطلب شيء يعجبني", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: أحد حاول يقلل من احترامك؟",
      options: [
        { label: "أرد بحزم وما أسمح", mediaKey: "home" },
        { label: "أحط له حد واضح", mediaKey: "coffee" },
        { label: "أنهي الكلام معه", mediaKey: "tea" },
        { label: "أوضح موقفي بصوت عالي", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: عندك اختيار بين سفر لأبها أو جلسة بيت؟",
      options: [
        { label: "لو الظروف مناسبة أبها", mediaKey: "abha" },
        { label: "البيت أريح وأسهل", mediaKey: "home" },
        { label: "حسب المزاج وقتها", mediaKey: "coffee" },
        { label: "البيت مع طلعة خفيفة", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: صاحيت الفجر وما جاك نوم؟",
      options: [
        { label: "أقوم أسوي قهوة وأروق", mediaKey: "coffee" },
        { label: "أمسك الجوال وأتصفح", mediaKey: "home" },
        { label: "أسوي شاي دافي", mediaKey: "tea" },
        { label: "أحاول أرجع أنام", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: قالوا لك نطلب غداء الحين وش تبي؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "أي شيء جاهز", mediaKey: "home" },
        { label: "شاي وخفايف", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: خلصت أسئلة التحدي، وش تقول؟",
      options: [
        { label: "نشوف مين حافظني صح", mediaKey: "coffee" },
        { label: "سهلة للي يعرفني", mediaKey: "home" },
        { label: "أتحداكم تجيبونها", mediaKey: "burger" },
        { label: "بالتوفيق للجميع", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "موقف سريع: لو خيروك تختم اليوم بشيء واحد، وش يكون؟",
      options: [
        { label: "قهوة وراحة في البيت", mediaKey: "coffee" },
        { label: "نومة عميقة", mediaKey: "home" },
        { label: "شاي وروقان", mediaKey: "tea" },
        { label: "أكل يرضي البطن", mediaKey: "kabsa" }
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
      text: "اختر عني: وش الخيار الأقرب لمزاجي مع القهوة؟",
      options: [
        { label: "كوب قهوة", mediaKey: "coffee" },
        { label: "برجر سريع", mediaKey: "burger" },
        { label: "كبسة غداء", mediaKey: "kabsa" },
        { label: "شاي دافي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار وجهة سفر من الصور، وش أختار؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "مطعم برجر", mediaKey: "burger" },
        { label: "مكان شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش صورة الراحة بالنسبة لي؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو جيعان وأبي وجبة سريعة، وش تختار لي؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المشروب الساخن البديل للقهوة عندي؟",
      options: [
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو عزومة غداء رسمية ودسمة، وش الصورة المناسبة؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وين أفضل أقعد لو أبي هدوء بعيد عن الزحمة؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة اللي تمثل جو السفر والطبيعة؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش أكثر صورة تكرر في يومي؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختم التحدي بصورة تروّق، وش تختار؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "أبها", mediaKey: "abha" },
        { label: "شاي", mediaKey: "tea" },
        { label: "البيت", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الخيار الأقرب لطلعة نهاية أسبوع هادية؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو جيعان في نص الليل وش تفتح في بالي؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "شاي", mediaKey: "tea" },
        { label: "البيت", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة اللي تعبر عن روقان الصباح؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بنختار أكل لجمعة شبابية دسمة، وش أختار؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المكان اللي أرتاح فيه لما أكون طفشان؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار مشروب دافي بعد مشوار طويل؟",
      options: [
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة الأقرب لجو المطر والضباب؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار وجبة سريعة على الماشي؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش أكثر شيء يرافق جلستي على الجهاز؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بنختار غداء بيت أصيل من الصور؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة اللي أختارها لو أبي أروق لحالي؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو سألتني وين تهرب من زحمة المدينة؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الخيار الأقرب لخفايف العصر؟",
      options: [
        { label: "شاي", mediaKey: "tea" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "أبها", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو أشتهي شيء يشبع بسرعة من الصور؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المكان اللي أرجع له آخر اليوم؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار صورة تمثل الطلعات والسفر؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "البيت", mediaKey: "home" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المشروب اللي أفضله مع جلسة هادية؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بنختار وجبة غداء ثقيلة وتشبع؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة اللي تمثل النوم والراحة؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو طالعين نتمشى في جو حلو، وش أختار؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الخيار الأقرب لعشاء خفيف وسريع؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المشروب اللي يضبط مع الجو البارد؟",
      options: [
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو عازمك على وليمة غداء، وش الصورة؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش المكان اللي أكون فيه أغلب وقتي؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "أبها", mediaKey: "abha" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار صورة تناسب مزاج القهوة والسهر؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "البيت", mediaKey: "home" },
        { label: "شاي", mediaKey: "tea" },
        { label: "أبها", mediaKey: "abha" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو بختار صورة لوجهة سفر مفضلة؟",
      options: [
        { label: "أبها", mediaKey: "abha" },
        { label: "البيت", mediaKey: "home" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الخيار الأقرب لوقتي لما أكون تعبان؟",
      options: [
        { label: "البيت", mediaKey: "home" },
        { label: "شاي", mediaKey: "tea" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "برجر", mediaKey: "burger" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: لو جيعان وأبي شيء يملي العين والبطن؟",
      options: [
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "برجر", mediaKey: "burger" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الخيار الأقرب لوجبة سريعة بعد مشوار؟",
      options: [
        { label: "برجر", mediaKey: "burger" },
        { label: "كبسة", mediaKey: "kabsa" },
        { label: "قهوة", mediaKey: "coffee" },
        { label: "شاي", mediaKey: "tea" }
      ],
      correctIndex: 0
    },
    {
      text: "اختر عني: وش الصورة اللي تمثل روقاني في نهاية اليوم؟",
      options: [
        { label: "قهوة", mediaKey: "coffee" },
        { label: "البيت", mediaKey: "home" },
        { label: "شاي", mediaKey: "tea" },
        { label: "أبها", mediaKey: "abha" }
      ],
      correctIndex: 0
    }
  ]
};

const QUESTIONS_BY_MODE = {
  tree: normalizeBank40(RAW_QUESTIONS_BY_MODE.tree, "tree"),
  mask: normalizeBank40(RAW_QUESTIONS_BY_MODE.mask, "mask"),
  squad: normalizeBank40(RAW_QUESTIONS_BY_MODE.squad, "squad"),
  pick: normalizeBank40(RAW_QUESTIONS_BY_MODE.pick, "pick")
};

function getBankForMode(mode) {
  const list = QUESTIONS_BY_MODE[mode] || QUESTIONS_BY_MODE.tree;
  return JSON.parse(JSON.stringify(list));
}

function getDefaultSelectedTen(bank) {
  return JSON.parse(JSON.stringify(bank.slice(0, TARGET_QUESTION_COUNT)));
}

const savedQuizCode = localStorage.getItem("meowquiz_active_code") || "";

let state = {
  quizCode: savedQuizCode,
  creatorName: "",
  creatorCat: "classic",
  mode: "tree",
  bankQuestions: getBankForMode("tree"),
  selectedQuestions: getDefaultSelectedTen(getBankForMode("tree")),
  editingIndices: new Set(),
  questions: getDefaultSelectedTen(getBankForMode("tree")),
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

function initSelectors() {
  const renderGrid = (containerId, selectedId, onSelectFn) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = CATS.map(c => `
      <div class="cat-item ${c.id === selectedId ? 'selected' : ''}" onclick="${onSelectFn}('${c.id}')">
        ${renderImgWithFallback(STATIC_MEDIA.cats[c.id], c.name, c.name[0])}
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
  state.selectedQuestions = getDefaultSelectedTen(state.bankQuestions);
  state.editingIndices.clear();
  document.querySelectorAll(".mode-card").forEach(c => c.classList.remove("selected"));
  el.classList.add("selected");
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
  if (!name) return alert("اكتب اسمك أولاً!");
  state.creatorName = name;
  if (!state.bankQuestions || state.bankQuestions.length !== 40) {
    state.bankQuestions = getBankForMode(state.mode);
  }
  if (!Array.isArray(state.selectedQuestions) || state.selectedQuestions.length === 0) {
    state.selectedQuestions = getDefaultSelectedTen(state.bankQuestions);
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
  state.selectedQuestions = getDefaultSelectedTen(state.bankQuestions);
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function clearSelectedQuestions() {
  state.selectedQuestions = [];
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function toggleEditQuestion(qIdx) {
  if (state.editingIndices.has(qIdx)) {
    state.editingIndices.delete(qIdx);
  } else {
    state.editingIndices.add(qIdx);
  }
  renderQuestionsEditor();
}

function removeSelectedQuestion(qIdx) {
  state.selectedQuestions.splice(qIdx, 1);
  state.editingIndices.clear();
  renderQuestionsEditor();
}

function renderQuestionsEditor() {
  const container = document.getElementById("questionsEditor");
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
  state.selectedQuestions[qIdx].text = val;
}

function updateOptionLabel(qIdx, oIdx, val) {
  state.selectedQuestions[qIdx].options[oIdx].label = val;
}

function setCorrectOption(qIdx, oIdx) {
  state.selectedQuestions[qIdx].correctIndex = oIdx;
  renderQuestionsEditor();
}

async function finishQuizSetup() {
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

function copyShareLink() {
  const input = document.getElementById("shareUrlInput");
  input.select();
  navigator.clipboard.writeText(input.value);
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
  if (state.mode === "mask") {
    let sec = 10;
    timerEl.style.display = "inline-block";
    timerEl.innerText = `${sec}ث`;
    state.timer = setInterval(() => {
      sec--;
      timerEl.innerText = `${sec}ث`;
      if (sec <= 0) {
        clearInterval(state.timer);
        submitAnswer(-1);
      }
    }, 1000);
  } else {
    timerEl.style.display = "none";
  }

  const grid = document.getElementById("playOptionsGrid");
  grid.innerHTML = q.options.map((opt, idx) => {
    const imgSrc = STATIC_MEDIA.pickOptions[opt.mediaKey];
    const showImg = state.mode === "pick" && imgSrc ? `<img src="${imgSrc}" alt="${opt.label}" onerror="this.style.display='none'" />` : "";
    return `
      <div class="play-opt" onclick="submitAnswer(${idx})">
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
  const ratio = state.score / total;

  let rankTitle = "يبيلك قعدة معه";
  let tierImg = STATIC_MEDIA.tree.low;
  if (ratio >= 0.8) {
    rankTitle = "حافظك صم";
    tierImg = STATIC_MEDIA.tree.top;
  } else if (ratio >= 0.5) {
    rankTitle = "نص ونص";
    tierImg = STATIC_MEDIA.tree.mid;
  }

  document.getElementById("resultRankTitle").innerText = rankTitle;
  document.getElementById("finalScoreText").innerText = `${state.score}/${total}`;
  document.getElementById("resultSubtext").innerText = `نتيجة ${state.friendName} في تحدي ${state.creatorName || "صاحبك"}`;

  document.getElementById("treeVisualBox").innerHTML = `
    <img src="${tierImg}" alt="${rankTitle}" onerror="this.style.display='none'" />
    <div><strong>المستوى:</strong> ${rankTitle}</div>
  `;

  const attemptRecord = {
    quizCode: state.quizCode || "DEFAULT",
    friendName: state.friendName,
    friendCat: state.friendCat,
    score: state.score,
    total: total,
    rank: rankTitle,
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
          <img src="${STATIC_MEDIA.cats[a.friendCat]}" alt="${a.friendName}" onerror="this.style.display='none'" />
          <div>
            <strong>${a.friendName}</strong>
            <div style="font-size:0.8rem; color:#6b7280;">${a.rank} • ${a.date}</div>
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
        state.questions = getDefaultSelectedTen(getBankForMode(state.mode));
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

window.addEventListener("DOMContentLoaded", () => {
  const splash = document.getElementById("intro-splash");
  if (splash) {
    setTimeout(() => {
      splash.classList.add("hide");
    }, 1650);
  }
});

window.addEventListener("DOMContentLoaded", () => {
  const splash = document.getElementById("intro-splash");
  if (splash) {
    setTimeout(() => {
      splash.classList.add("hide");
    }, 1650);
  }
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

/* ===== محرك التفاعل والحركات بين الواجهات والأزرار ===== */
const _origSwitchView = typeof switchView === "function" ? switchView : null;

function triggerViewTransitionEffect(viewId) {
  let bar = document.getElementById("ui-transition-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "ui-transition-bar";
    document.body.appendChild(bar);
  }
  bar.classList.remove("active");
  void bar.offsetWidth;
  bar.classList.add("active");

  const targetView = document.getElementById(viewId);
  if (targetView) {
    targetView.classList.remove("view-entered");
    void targetView.offsetWidth;
    targetView.classList.add("view-entered");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

if (_origSwitchView) {
  window.switchView = function (viewId) {
    _origSwitchView(viewId);
    triggerViewTransitionEffect(viewId);
  };
}

function attachInteractivePulseListeners() {
  document.querySelectorAll("button, .cat-item, .mode-card, .play-opt, .opt-radio").forEach((el) => {
    if (el.dataset.pulseBound === "1") return;
    el.dataset.pulseBound = "1";

    el.addEventListener("pointerdown", () => {
      el.classList.remove("is-pressed");
      void el.offsetWidth;
      el.classList.add("is-pressed");
    }, { passive: true });

    el.addEventListener("pointerup", () => {
      setTimeout(() => el.classList.remove("is-pressed"), 190);
    }, { passive: true });

    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-pressed");
    }, { passive: true });
  });
}

const _origRenderQuestionsEditor = typeof renderQuestionsEditor === "function" ? renderQuestionsEditor : null;
if (_origRenderQuestionsEditor) {
  window.renderQuestionsEditor = function () {
    _origRenderQuestionsEditor();
    attachInteractivePulseListeners();
  };
}

const _origRenderPlayQuestion = typeof renderPlayQuestion === "function" ? renderPlayQuestion : null;
if (_origRenderPlayQuestion) {
  window.renderPlayQuestion = function () {
    _origRenderPlayQuestion();
    attachInteractivePulseListeners();
  };
}

const _origSubmitAnswer = typeof submitAnswer === "function" ? submitAnswer : null;
if (_origSubmitAnswer) {
  window.submitAnswer = function (selectedIndex) {
    const clickedCard = event?.currentTarget;
    if (clickedCard && clickedCard.classList) {
      clickedCard.classList.add("picked-flash");
      setTimeout(() => {
        _origSubmitAnswer(selectedIndex);
      }, 130);
      return;
    }
    _origSubmitAnswer(selectedIndex);
  };
}

window.addEventListener("DOMContentLoaded", () => {
  attachInteractivePulseListeners();
});
attachInteractivePulseListeners();