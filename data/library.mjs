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
    short: '٢ث',
    name: 'الصف الثاني الثانوي',
    blurb: 'منهج البرمجة والذكاء الاصطناعي — الوحدات الأربع.',
    ready: true,
  },
  {
    id: 'sec1',
    short: '١ث',
    name: 'الصف الأول الثانوي',
    blurb: 'هتتضاف قريب.',
    ready: false,
  },
  {
    id: 'sec3',
    short: '٣ث',
    name: 'الصف الثالث الثانوي',
    blurb: 'هتتضاف قريب.',
    ready: false,
  },
];

// المواد — مادة ٢ث واحدة: البرمجة والذكاء الاصطناعي، والوحدات جواها
export const subjects = [
  { id: 'progai', name: 'البرمجة والذكاء الاصطناعي', hint: 'الوحدات ١–٤' },
];

export const types = [
  { id: 'note', name: 'مذكرة', hint: 'شرح كامل للمنهج' },
  { id: 'exam', name: 'امتحان', hint: 'امتحان شامل بالإجابات' },
  { id: 'quiz', name: 'تقييم', hint: 'تقييم قصير على جزء' },
];

// ============================================================
//  الملفات
//  stage / subject / type بياخدوا الـ id من فوق
//  unit (اختياري) بيظهر على صفحة الملف: بيغطي أنهي وحدة
//  file: اسم الملف جوه content/pdf/
//  عدد الصفحات والحجم والغلاف بيتحسبوا أوتوماتيك وقت البناء
// ============================================================

export const documents = [
  // ---------- الترم الأول: خمس مذكرات ----------
  {
    id: 'progai-note-full',
    stage: 'sec2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدات ١–٤',
    order: 1,
    title: 'مذكرة الحفظ — البرمجة والذكاء الاصطناعي',
    desc: 'ملخص الحفظ للوحدات الأربع، من أول درس في المنهج لآخر درس، ومصطلحات ومفاهيم وأسئلة وتدريبات.',
    file: 'progai-note-full.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u1',
    stage: 'sec2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الأولى',
    order: 2,
    title: 'مذكرة الوحدة الأولى — تكنولوجيا المعلومات والمجتمع',
    desc: 'أربعة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    file: 'progai-exam-u1.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u2',
    stage: 'sec2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الثانية',
    order: 3,
    title: 'مذكرة الوحدة الثانية — الأمن السيبراني',
    desc: 'ثلاثة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    file: 'progai-exam-u2.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u3',
    stage: 'sec2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الثالثة',
    order: 4,
    title: 'مذكرة الوحدة الثالثة — تطبيقات الويب',
    desc: 'ثلاثة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    file: 'progai-exam-u3.pdf',
    updated: '2026-12-16',
  },
  {
    id: 'progai-exam-u4',
    stage: 'sec2',
    subject: 'progai',
    type: 'note',
    unit: 'الوحدة الرابعة',
    order: 5,
    title: 'مذكرة الوحدة الرابعة — تصميم الويب والوسائط',
    desc: 'أربعة دروس وأسئلة الوحدة، بإجابة نموذجية لكل سؤال.',
    file: 'progai-exam-u4.pdf',
    updated: '2026-12-16',
  },
];
