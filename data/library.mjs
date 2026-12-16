// ============================================================
//  مكتبة BOGAMAL — الملف الوحيد اللي بتتعدل فيه
//  عشان تضيف PDF جديد: حط الملف في content/pdf/ وزوّد سطر هنا.
//  بعدها شغّل: node build.mjs
// ============================================================

export const site = {
  wordmark: 'BOGAMAL',
  name: 'مكتبة المذكرات',
  mainSite: 'https://bogamal.vercel.app',
  year: '2026',
};

// المراحل — أول مرحلة جاهزة، والباقي بيظهر "قريبًا" لحد ما يبقى فيها ملفات
export const stages = [
  {
    id: 'sec2',
    short: '2ث',
    name: 'الصف الثاني الثانوي',
    blurb: 'منهج البرمجة والذكاء الاصطناعي — الوحدات الأربع.',
    ready: true,
  },
  {
    id: 'sec1',
    short: '1ث',
    name: 'الصف الأول الثانوي',
    blurb: 'هتتضاف قريب.',
    ready: false,
  },
  {
    id: 'sec3',
    short: '3ث',
    name: 'الصف الثالث الثانوي',
    blurb: 'هتتضاف قريب.',
    ready: false,
  },
];

// المواد — كل مادة فوق مذكراتها. المادة اللي ملهاش ملفات مابتظهرش،
// فأول ما ينزل ملف لمادة جديدة بتظهر لوحدها من غير أي كود.
// aliases: الكلمات اللي المساعد بيتعرف بيها على المادة في النص الحر.
export const subjects = [
  {
    id: 'progai',
    short: 'برمجة',
    name: 'البرمجة والذكاء الاصطناعي',
    hint: 'الوحدات 1–4',
    blurb: 'مذكرة الحفظ الكاملة، وحل ومراجعة لكل وحدة.',
    aliases: ['برمجه', 'برمجة', 'تكنولوجيا', 'كود', 'بروجرام', 'programming', 'ai', 'ذكاء اصطناعي', 'الذكاء الاصطناعي'],
  },
  {
    id: 'history',
    short: 'تاريخ',
    name: 'التاريخ',
    hint: 'الترم الأول',
    blurb: 'مذكرة التاريخ للترم الأول.',
    aliases: ['تاريخ', 'history', 'هيستوري'],
  },
  {
    id: 'english',
    short: 'إنجليزي',
    name: 'الإنجليزي',
    hint: 'الترم الأول',
    blurb: 'مذكرة الإنجليزي — المهارات والجرامر.',
    aliases: ['انجليزي', 'إنجليزي', 'english', 'انجلش', 'لغة انجليزية', 'الانجليزي'],
  },
];

export const types = [
  { id: 'note', name: 'مذكرة', hint: 'شرح كامل للمنهج' },
  { id: 'exam', name: 'امتحان', hint: 'امتحان شامل بالإجابات' },
  { id: 'quiz', name: 'تقييم', hint: 'تقييم قصير على جزء' },
];

// ============================================================
//  الوحدات — من فهرس المذكرة نفسها، والأسئلة من غلاف كل ورقة
//  (14 درس في 4 وحدات: 4 / 3 / 3 / 4)
// ============================================================

export const units = [
  {
    id: 'e1',
    subject: 'english',
    name: 'الوحدة الأولى',
    aliases: ['الاولي', 'الاول', 'unit 1', 'unit1', 'الرفاهية', 'الرفاهيه', 'well-being', 'wellbeing'],
    title: 'Living Well in a Complex World',
    doc: 'english-term1',
    titleAr: 'العيش الجيد في عالم معقّد',
    lessons: [
      { code: '1-1', title: 'Social Media and Self-Image' },
      { code: '1-2', title: 'Exploring Modern Lifestyles' },
      { code: '1-3', title: 'Whose Responsibility Is It?' },
      { code: '1-4', title: 'Understanding Mental Health' },
    ],
  },
  {
    id: 'e2',
    subject: 'english',
    name: 'الوحدة الثانية',
    aliases: ['التانيه', 'الثانيه', 'التاني', 'الثاني', 'unit 2', 'unit2', 'الخبرات', 'experiences'],
    title: 'Leisure Time',
    doc: 'english-term1',
    titleAr: 'وقت الفراغ',
    lessons: [
      { code: '2-1', title: 'Leisure Time', aliases: ['Screen Time and Young People'] },
      { code: '2-2', title: 'Creative Arts as Leisure Activities' },
      { code: '2-3', title: 'Sport and Physical Activity as Leisure' },
      { code: '2-4', title: 'Not Exactly a Relaxing Day' },
    ],
  },
  {
    id: 'e3',
    subject: 'english',
    name: 'الوحدة الثالثة',
    aliases: ['التالته', 'الثالثه', 'التالت', 'الثالث', 'unit 3', 'unit3', 'الهوية', 'الهويه', 'identity'],
    title: 'Echoes of the Past',
    doc: 'english-term1',
    titleAr: 'أصداء الماضي',
    lessons: [
      { code: '3-1', title: 'Sites of Memory' },
      { code: '3-2', title: 'The Museum as a Storyteller' },
      { code: '3-3', title: 'The Viral Past' },
      { code: '3-4', title: 'Social Media and Historical Events' },
    ],
  },
  {
    id: 'e4',
    subject: 'english',
    name: 'الوحدة الرابعة',
    aliases: ['الرابعه', 'الرابع', 'unit 4', 'unit4', 'الاستهلاك', 'الاختيار', 'consumption and choice'],
    title: 'The Power of Choice',
    doc: 'english-term1',
    titleAr: 'قوة الاختيار',
    lessons: [
      { code: '4-1', title: 'Food Waste' },
      { code: '4-2', title: 'Beyond the Brand' },
      { code: '4-3', title: 'Digital Consumption' },
      { code: '4-4', title: 'Black Friday and Sales Culture' },
    ],
  },
  {
    id: 'e5',
    subject: 'english',
    name: 'الوحدة الخامسة',
    aliases: ['الخامسه', 'الخامس', 'unit 5', 'unit5', 'مشاركة الكوكب', 'الكوكب', 'sharing the planet'],
    title: 'The Greenhouse Effect',
    doc: 'english-term1',
    titleAr: 'الاحتباس الحراري',
    lessons: [
      { code: '5-1', title: 'The Climate Crisis' },
      { code: '5-2', title: 'Renewable Energy' },
      { code: '5-3', title: 'Greening Projects in Egypt' },
      { code: '5-4', title: 'Individual and Collective Actions' },
    ],
  },
  {
    id: 'h1',
    subject: 'history',
    questions: 40,
    name: 'الوحدة الأولى',
    aliases: ['الاولي', 'الاول', 'اولي', 'الاوله', '1'],
    title: 'مصر بين الماضي والحاضر',
    doc: 'history-term1',
    lessons: [
      { code: '1-1', title: 'بناء الدولة المصرية واستمرارها عبر التاريخ' },
      { code: '1-2', title: 'الدولة المصرية القديمة ومقاومة الاحتلال' },
      { code: '1-3', title: 'التحولات الكبرى في مصر (العصر الوسيط)' },
      { code: '1-4', title: 'التحولات الكبرى في مصر (العصر الحديث)' },
    ],
  },
  {
    id: 'h2',
    subject: 'history',
    questions: 40,
    name: 'الوحدة الثانية',
    aliases: ['التانيه', 'الثانيه', 'التاني', 'الثاني', '2'],
    title: 'تحولات القوة وبناء الوعي بمصر في العصر الحديث والمعاصر',
    doc: 'history-term1',
    lessons: [
      { code: '2-1', title: 'سياسات الاحتلال بمصر في العصر الحديث' },
      { code: '2-2', title: 'صمود الشعب المصري ومقاومة الاحتلال' },
      { code: '2-3', title: 'ثورة 23 يوليو والتحولات الكبرى في مصر' },
      { code: '2-4', title: 'الهُوية الوطنية في مواجهة الاستعمار الجديد' },
    ],
  },
  {
    id: 'h3',
    subject: 'history',
    questions: 40,
    name: 'الوحدة الثالثة',
    aliases: ['التالته', 'الثالثه', 'التالت', 'الثالث', '3'],
    title: 'مصر وقضايا التحرر الوطني في الوطن العربي وإفريقيا',
    doc: 'history-term1',
    lessons: [
      { code: '3-1', title: 'حركات التحرر الوطني ضد الاحتلال الفرنسي والإيطالي في العالم العربي' },
      { code: '3-2', title: 'حركات التحرر الوطني ضد الاحتلال البريطاني والإسباني في العالم العربي' },
      { code: '3-3', title: 'مرتكزات الدور المصري إقليميًا ودوليًا' },
      { code: '3-4', title: 'دور مصر في دعم حركات التحرر الوطني' },
    ],
  },
  {
    id: 'u1',
    subject: 'progai',
    name: 'الوحدة الأولى',
    aliases: ['الاولي', 'الاول', 'اولي', 'الاوله', '1'],
    title: 'تكنولوجيا المعلومات والمجتمع',
    doc: 'progai-exam-u1',
    questions: 50,
    lessons: [
      { code: '1-1', title: 'تطور تكنولوجيا المعلومات والتحول الاجتماعي' },
      { code: '1-2', title: 'كيف يعمل الذكاء الاصطناعي' },
      { code: '1-3', title: 'الذكاء الاصطناعي في الحياة اليومية والصناعة' },
      { code: '1-4', title: 'القضايا الأخلاقية المتعلقة بالذكاء الاصطناعي' },
    ],
  },
  {
    id: 'u2',
    subject: 'progai',
    name: 'الوحدة الثانية',
    aliases: ['التانيه', 'الثانيه', 'التاني', 'الثاني', '2'],
    title: 'الأمن السيبراني',
    doc: 'progai-exam-u2',
    questions: 35,
    lessons: [
      { code: '2-1', title: 'تقنيات التشفير والمصادقة' },
      { code: '2-2', title: 'تصميم أمان الشبكات' },
      { code: '2-3', title: 'الاستجابة للحوادث وإدارة المخاطر' },
    ],
  },
  {
    id: 'u3',
    subject: 'progai',
    name: 'الوحدة الثالثة',
    aliases: ['التالته', 'الثالثه', 'التالت', 'الثالث', '3'],
    title: 'تطبيقات الويب',
    doc: 'progai-exam-u3',
    questions: 36,
    lessons: [
      { code: '3-1', title: 'البنية العامة لتطبيقات الويب' },
      { code: '3-2', title: 'طرق اتصال تطبيقات الويب' },
      { code: '3-3', title: 'أساسيات تقنية الواجهة الأمامية' },
    ],
  },
  {
    id: 'u4',
    subject: 'progai',
    name: 'الوحدة الرابعة',
    aliases: ['الرابعه', 'الرابع', 'رابع', '4'],
    title: 'تصميم الويب والوسائط',
    doc: 'progai-exam-u4',
    questions: 44,
    lessons: [
      { code: '4-1', title: 'أنواع الوسائط وخصائصها' },
      { code: '4-2', title: 'تصميم المعلومات وتجربة المستخدم للمواقع الإلكترونية' },
      { code: '4-3', title: 'طرق تقييم المواقع الإلكترونية' },
      { code: '4-4', title: 'عملية التحسين التكراري للمواقع الإلكترونية' },
    ],
  },
];

// ============================================================
//  الملفات
//  stage / subject / type بياخدوا الـ id من فوق
//  unit (اختياري) بيظهر على صفحة الملف: بيغطي أنهي وحدة
//  file: اسم الملف جوه content/pdf/
//  عدد الصفحات والحجم والغلاف بيتحسبوا أوتوماتيك وقت البناء
// ============================================================

export const documents = [
  // ---------- الإنجليزي: مذكرة واحدة للترم كله ----------
  {
    id: 'english-term1',
    stage: 'sec2',
    subject: 'english',
    type: 'note',
    unit: 'الوحدات 1–5',
    order: 1,
    title: 'مذكرة اللغة الإنجليزية — المهارات والقواعد والمفردات',
    desc: 'الوحدات الخمس كاملة: قواعد مشروحة بلا معلّم، مفردات كل وحدة، قراءة وكتابة، تدريبات ومفتاح إجابات. ومعها بنك مهارات، ورواية The Lost World، وامتحان تجريبي كامل.',
    file: 'english-term1.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'english-grammar-term1',
    stage: 'sec2',
    subject: 'english',
    type: 'note',
    unit: 'الوحدات 1–5',
    order: 2,
    title: 'مذكرة الجرامر',
    desc: 'كل جرامر الترم الأول، خمس وحدات وخمسة عشر قاعدة، شرح بالمصري من غير تلزيق، وكل قاعدة بمثال وشرح وتنبيه للأخطاء الشائعة. من غير أي تدريبات.',
    facts: ['5 وحدات', '15 قاعدة'],
    file: 'english-grammar-term1.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'history-exercises-term1',
    stage: 'sec2',
    subject: 'history',
    type: 'note',
    unit: 'الوحدات 1–3',
    order: 2,
    title: 'مذكرة تدريبات التاريخ',
    desc: 'تدريبات على الترم الأول كله: 125 تدريبًا على الدروس الاتناشر، كل سؤال وله مساحة مخططة للإجابة، والإجابات كلها مجموعة في آخر المذكرة.',
    file: 'history-exercises-term1.pdf',
    facts: ['3 وحدات', '12 درسًا', '125 تدريبًا'],
    updated: '2026-12-16',
  },
  {
    id: 'english-skills-term1',
    stage: 'sec2',
    subject: 'english',
    type: 'note',
    unit: 'الوحدات 1-5',
    order: 3,
    title: 'مذكرة المهارات',
    desc: 'المهارات الثمانية بالشرح والأمثلة المحلولة، من غير تدريبات.',
    file: 'english-skills-term1.pdf',
    facts: ['8 مهارات'],
    updated: '2026-12-16',
  },
  {
    id: 'english-solutions-term1',
    stage: 'sec2',
    subject: 'english',
    type: 'note',
    unit: 'الوحدات 1-5',
    order: 4,
    title: 'مذكرة الحل',
    desc: 'كل سؤال في كتاب التقييمات بإجابته — القصة والجرامر والمهارات والمفردات والترجمة ومهام الكتابة.',
    file: 'english-solutions-term1.pdf',
    facts: ['553 سؤالًا'],
    updated: '2026-12-17',
  },
  // ---------- التاريخ: مذكرة واحدة للترم كله ----------
  {
    id: 'history-term1',
    stage: 'sec2',
    subject: 'history',
    type: 'note',
    unit: 'الوحدات 1–3',
    order: 1,
    questions: 120,
    title: 'مذكرة الحفظ — التاريخ الوطني',
    desc: 'الوحدات الثلاث كاملة، اثنا عشر درسًا، من أول درس في منهج الترم الأول لآخره، بتدريبات ودرجات وإجابات.',
    file: 'history-term1.pdf',
    updated: '2026-12-16',
  },
  // ---------- الترم الأول: خمس مذكرات ----------
  {
    id: 'progai-note-full',
    stage: 'sec2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدات 1–4',
    order: 1,
    questions: 165,
    title: 'مذكرة الحفظ — البرمجة والذكاء الاصطناعي',
    desc: 'ملخص الحفظ للوحدات الأربع، من أول درس في المنهج لآخر درس، ومصطلحات ومفاهيم وأسئلة وتدريبات.',
    file: 'progai-note-full.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u1',
    stage: 'sec2',
    unitId: 'u1',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الأولى',
    order: 2,
    title: 'حل ومراجعة الوحدة الأولى — تكنولوجيا المعلومات والمجتمع',
    desc: 'أربعة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    questions: 50,
    file: 'progai-exam-u1.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u2',
    stage: 'sec2',
    unitId: 'u2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الثانية',
    order: 3,
    title: 'حل ومراجعة الوحدة الثانية — الأمن السيبراني',
    desc: 'ثلاثة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    questions: 35,
    file: 'progai-exam-u2.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u3',
    stage: 'sec2',
    unitId: 'u3',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الثالثة',
    order: 4,
    title: 'حل ومراجعة الوحدة الثالثة — تطبيقات الويب',
    desc: 'ثلاثة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    questions: 36,
    file: 'progai-exam-u3.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u4',
    stage: 'sec2',
    unitId: 'u4',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الرابعة',
    order: 5,
    title: 'حل ومراجعة الوحدة الرابعة — تصميم الويب والوسائط',
    desc: 'أربعة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    questions: 44,
    file: 'progai-exam-u4.pdf',
    updated: '2026-12-16',
  },
];
