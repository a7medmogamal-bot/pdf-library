// ============================================================
//  navigator.js — مساعد المكتبة
//  بيفهم الجملة: تطبيع عربي كامل، تطابق بالكلمات مش بالحروف،
//  ويتحمّل الأخطاء الإملائية، ويجاوب من نص المذكرات نفسها
//  (فهرس assets/index.json) مع اسم المذكرة ورقم الصفحة.
//  مفيش تخمين: اللي مش موجود بيقول مش موجود ويوري البديل.
// ============================================================
(function () {
  'use strict';

  var dataEl = document.getElementById('library-data');
  var log = document.getElementById('log');
  var prog = document.getElementById('prog');
  var form = document.getElementById('composer');
  var input = document.getElementById('say');
  var backBtn = document.getElementById('back');
  var restartBtn = document.getElementById('restart');
  if (!dataEl || !log) return;

  var data = JSON.parse(dataEl.textContent);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var subjects = (data.subjects || []).filter(function (s) { return s.count > 0; });
  var subjectById = {}, docById = {}, unitById = {}, docsBySubject = {};
  data.documents.forEach(function (d) {
    docById[d.id] = d;
    (docsBySubject[d.subject] = docsBySubject[d.subject] || []).push(d);
  });
  subjects.forEach(function (s) {
    subjectById[s.id] = s;
    s.units = (s.units || []).filter(function (u) { return docById[u.doc]; });
    s.units.forEach(function (u) { u.subject = s.id; unitById[u.id] = u; });
    s.booklets = data.documents.filter(function (d) { return d.subject === s.id && !d.unitId; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    s.booklet = s.booklets[0] || null;
  });

  // ---------- تطبيع عربي ----------
  // pdftotext بيطلع اللام-ألف معكوسة: «األول» بدل «الأول»
  function fixLig(s) {
    return String(s || '')
      .replace(/\u0627([\u0623\u0625\u0622])\u0644/g, '\u0627\u0644$1')
      .replace(/\u0644([\u0623\u0625\u0622])\u0644/g, '\u0644$1\u0644');
  }
  function norm(s) {
    return fixLig(s)
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/\u0627{2,}/g, '\u0627')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[\u060C\u061B\u061F!.,:;"'()\[\]«»\-\u2013\u2014_\/\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  function stem(t) { return t.replace(/^ال(?=[\u0621-\u064A]{2,})/, ''); }
  function toks(s) {
    return norm(s).split(' ').filter(Boolean).map(stem).filter(function (t) { return t.length > 0; });
  }
  var STOP = ('من في علي على عن الي هذا هذه ده دي التي الذي اللي ما لا ان كان قد ثم او و ب ل ك هو هي هم انا احنا ' +
    'فين فينو ازاي ليه لماذا امتي متي مين معني يعني معناها اذاكر ادرس عايز عاوز ابغى ابي عرف قولي قوللي اعرف احمل اقرا اشوف شوف بيتكلم بتتكلم الكلام كلام بيقول بتقول ' +
    'ايه يعني عايز عاوز يتيمه عايزه ممكن لو كمان بس كل حاجه حاجة عندك عندي ليا ليه فيها فيه بي با ' +
    'افهم فهم فاهم اتعلم اتعلمي شرح اشرحلي اشرحلي ' +
    'the a an of in on to for and or is are what which how many').split(' ');

  // كلمات السؤال (إجابة/سؤال/اشرح/answer/explain) مش محتوى: مش مطلوب نلاقيها
  // في الصفحة، ولو سيبناها في البحث السؤال بيترفض لمجرد إنها مش في النص.
  var QSTOP = ('اجابه إجابة سؤال سؤالا اسئله أسئلة حل اشرح اشرحي وضح ناقش قارن اذكر ' +
    'answer answers question questions explain analyze analyse describe discuss why state mention identify give').split(' ');

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  // تشابه كلمة من السؤال مع كلمة من الداتا
  function strip(t) {
    var x = String(t || '');
    var changed = true;
    while (changed) {
      changed = false;
      if (/^(و|ف|ب|ل|ك)(?=[\u0621-\u064A]{3,})/.test(x)) { x = x.slice(1); changed = true; }
      if (/^ال(?=[\u0621-\u064A]{2,})/.test(x)) { x = x.slice(2); changed = true; }
    }
    return x;
  }
  function tokSim(q, w) {
    if (!q || !w) return 0;
    q = strip(q); w = strip(w);
    if (!q || !w) return 0;
    if (q === w) return 1;
    if (w.length >= 4 && q.indexOf(w) === 0) return 0.92;
    if (q.length >= 4 && w.indexOf(q) === 0) return 0.9;
    // تشابه حرفي بسيط: لازم أول حرف واحد، ونسبة الاختلاف صغيرة
    if (q[0] === w[0] && Math.min(q.length, w.length) >= 4) {
      var d = lev(q, w, 3);
      var ratio = d / Math.max(q.length, w.length);
      if (d <= 1) return 0.82;
      if (ratio <= 0.22) return 0.72;
    }
    return 0;
  }
  // كام كلمة من اسم معيّن ظهرت في السؤال
  function phraseScore(qt, phrase) {
    var wt = toks(phrase).filter(function (w) { return (w.length > 1 || /^[0-9]+$/.test(w)) && STOP.indexOf(w) === -1; });
    if (!wt.length) return 0;
    var hit = 0;
    wt.forEach(function (w) {
      var best = 0;
      qt.forEach(function (q) { best = Math.max(best, tokSim(q, w)); });
      hit += best;
    });
    return hit / wt.length;
  }

  // ---------- مفردات المكتبة ----------
  function vocab() {
    var subjectsV = [], unitsV = [], lessonsV = [], docsV = [];
    subjects.forEach(function (s) {
      subjectsV.push({ s: s, phrases: [s.name, s.short].concat(s.aliases || []) });
      s.units.forEach(function (u) {
        unitsV.push({ u: u, phrases: [u.name].concat(u.aliases || [], String(u.title || '').split(' — ')) });
        (u.lessons || []).forEach(function (l) {
          lessonsV.push({ u: u, l: l, phrases: [l.title, l.code].concat(l.aliases || [], String(l.title || '').split(' — ')) });
        });
      });
    });
    data.documents.forEach(function (d) {
      docsV.push({ d: d, phrases: [d.title, String(d.title).split(' — ')[1] || ''] });
    });
    return { subjectsV: subjectsV, unitsV: unitsV, lessonsV: lessonsV, docsV: docsV };
  }
  var V = vocab();

  // مواد المدرسة اللي مش في المكتبة — لو الطالب سأل عنها بنرفض على طول
  var OTHER_SUBJECTS = ['رياضيات', 'رياضه', 'فيزياء', 'فيزيا', 'كيمياء', 'كيميا', 'احياء', 'أحياء',
    'فلسفه', 'فلسفة', 'منطق', 'علم نفس', 'اجتماع', 'جغرافيا', 'جيولوجيا', 'لغه عربيه', 'عربي', 'عربى',
    'فرنساوي', 'فرنساوى', 'الماني', 'ألماني', 'اسباني', 'إسباني', 'ايطالي', 'إيطالي', 'احصاء', 'إحصاء', 'دين'];

  var ORD = { 'الاول': 1, 'اولي': 1, 'الاولي': 1, 'الاوله': 1, 'التاني': 2, 'الثاني': 2, 'التانيه': 2, 'الثانيه': 2, 'التالته': 3, 'الثالثه': 3, 'التالت': 3, 'الثالث': 3, 'الرابعه': 4, 'الرابع': 4, 'الخامسه': 5, 'الخامس': 5, 'السادسه': 6, 'السادس': 6, 'الاخيره': -1, 'الاخير': -1 };

  var W = {
    compare: ['الفرق', 'فرق', 'قارن', 'مقارنه', 'مقارنة', 'vs', 'ولا'],
    count: ['كام', 'عدد', 'كم', 'how', 'many'],
    content: ['محتوي', 'محتوى', 'محتويات', 'فهرس', 'موضوع', 'فين', 'بتتكلم', 'بيتكلم', 'عن', 'ايه', 'اي'],
    pages: ['صفحه', 'صفحات', 'صفحة', 'pages', 'page'],
    questions: ['سؤال', 'سوال', 'اسئله', 'اساله', 'مساله', 'مسائل', 'تدريب', 'تمارين', 'exercise'],
    lessonsW: ['درس', 'دروس', 'lesson', 'lessons'],
    unitsW: ['وحده', 'وحدات', 'unit'],
    update: ['تحديث', 'اتحدث', 'اخر', 'امتي', 'updated'],
    big: ['اكبر', 'اصغر', 'اطول', 'اقصر', 'biggest', 'largest'],
    solve: ['حل', 'حلول', 'اجابه', 'اجابات', 'مراجعه', 'امتحان', 'اختبار', 'تقييم'],
  };
  function wantsAll(qt) {
    var j = ' ' + qt.join(' ') + ' ';
    return ['كلهم', 'كل الوحدات', 'الوحدات كلها', 'كل الملفات', 'كل حاجه', 'كل حاجة'].some(function (w) {
      return j.indexOf(' ' + norm(w) + ' ') !== -1;
    });
  }
  function hasWord(qt, list) {
    for (var i = 0; i < list.length; i++) {
      var w = norm(list[i]);
      for (var j = 0; j < qt.length; j++) {
        if (qt[j] === w || (w.length > 3 && tokSim(qt[j], w) >= 0.7)) return true;
      }
    }
    return false;
  }
  // الرقم اللي جنب كلمة معينة (قبلها أو بعدها)
  function ordNear(qt, words) {
    for (var i = 0; i < qt.length; i++) {
      for (var w = 0; w < words.length; w++) {
        if (tokSim(qt[i], norm(words[w])) < 0.9) continue;
        for (var k = 1; k <= 2; k++) {
          var a = qt[i - k], b = qt[i + k];
          // في العربي الرقم بييجي بعد الاسم: «الوحدة الخامسة»، «الدرس التاني».
          // فبنبص على اللي بعده الأول، وإلا «الدرس التاني في الوحدة الخامسة»
          // كانت بتاخد التاني على إنها الوحدة.
          if (b != null && (ORD[b] != null || ORD['ال' + b] != null)) return ORD[b] != null ? ORD[b] : ORD['ال' + b];
          if (a != null && (ORD[a] != null || ORD['ال' + a] != null)) return ORD[a] != null ? ORD[a] : ORD['ال' + a];
          if (b != null && /^[0-9]+$/.test(b)) return Number(b);
          if (a != null && /^[0-9]+$/.test(a)) return Number(a);
        }
      }
    }
    return null;
  }
  function ordinalIn(qt) {
    for (var i = 0; i < qt.length; i++) {
      if (ORD[qt[i]] != null) return ORD[qt[i]];
      if (ORD['ال' + qt[i]] != null) return ORD['ال' + qt[i]];
      if (/^[0-9]+$/.test(qt[i]) && Number(qt[i]) <= 12) return Number(qt[i]);
    }
    return null;
  }
  function numIn(qt) {
    for (var i = 0; i < qt.length; i++) if (/^[0-9]+$/.test(qt[i])) return Number(qt[i]);
    return null;
  }

  // ---------- تحليل السؤال ----------
  function otherSubject(raw) {
    var n = norm(raw);
    for (var i = 0; i < OTHER_SUBJECTS.length; i++) {
      var w = norm(OTHER_SUBJECTS[i]);
      if (w && n.indexOf(w) !== -1) return OTHER_SUBJECTS[i];
    }
    return null;
  }

  function parse(raw) {
    var qt = toks(raw).filter(function (t) { return STOP.indexOf(t) === -1 || /^[0-9]+$/.test(t); });
    var p = {
      raw: raw, qt: qt,
      subjects: [], units: [], lessons: [], docs: [],
      subjectId: null, unit: null, lesson: null, doc: null,
      want: {}, ord: ordinalIn(qt), num: numIn(qt),
    };
    V.subjectsV.forEach(function (x) {
      var best = 0;
      x.phrases.forEach(function (ph) { best = Math.max(best, phraseScore(qt, ph)); });
      if (best >= 0.6) p.subjects.push({ s: x.s, score: best });
    });
    var hasUnitWord = hasWord(qt, W.unitsW);
    // نوع سؤال (اختيار من متعدد / صواب أم خطأ) مش اسم وحدة
    var qType = /(اختيار من متعدد|صواب و?ام خطا|اشتقاق الكلمات)/.test(norm(raw));
    // كلمة ترتيب؟ بنستخدم جدول ORD نفسه بدل تخمين الحروف
    var isOrdWord = function (w) {
      var n = norm(w);
      if (/^[0-9]+$/.test(n)) return true;
      return ORD[n] != null || ORD['ال' + n] != null || ORD[n.replace(/^ال/, '')] != null;
    };
    V.unitsV.forEach(function (x) {
      var best = 0;
      x.phrases.forEach(function (ph) {
        if (qType && /^(اختيار|الاختيار)$/.test(norm(ph))) return;
        // عبارة الوحدة اللي كل محتواها ترتيب («الوحدة الأولى» من غير «وحدة»)
        // مش وحدة لما السؤال مالوش كلمة وحدة: «الحرب العالمية الأولى» موضوع.
        var wt = toks(ph).filter(function (w) { return (w.length > 1 || /^[0-9]+$/.test(w)) && STOP.indexOf(w) === -1; });
        if (!hasUnitWord && wt.length && wt.every(isOrdWord)) return;
        best = Math.max(best, phraseScore(qt, ph));
      });
      if (best >= 0.6) p.units.push({ u: x.u, score: best });
    });
    V.lessonsV.forEach(function (x) {
      var best = 0;
      x.phrases.forEach(function (ph) { best = Math.max(best, phraseScore(qt, ph)); });
      if (best >= 0.6) p.lessons.push({ u: x.u, l: x.l, score: best });
    });
    V.docsV.forEach(function (x) {
      var best = 0;
      x.phrases.forEach(function (ph) { best = Math.max(best, phraseScore(qt, ph)); });
      if (best >= 0.6) p.docs.push({ d: x.d, score: best });
    });
    p.subjects.sort(function (a, b) { return b.score - a.score; });
    p.units.sort(function (a, b) { return b.score - a.score; });
    p.lessons.sort(function (a, b) { return b.score - a.score; });
    p.docs.sort(function (a, b) { return b.score - a.score; });
    if (p.subjects[0]) p.subjectId = p.subjects[0].s.id;
    if (p.subjectId) {
      p.units = p.units.filter(function (x) { return x.u.subject === p.subjectId; });
      if (hasWord(qt, W.unitsW) && !hasWord(qt, W.compare)) {
        var unitOrd = ordNear(qt, ['وحده', 'وحدات', 'unit']);
        if (unitOrd != null) {
          var us = (subjectById[p.subjectId] || {}).units || [];
          var byOrd = unitOrd === -1 ? us[us.length - 1] : us[unitOrd - 1];
          if (byOrd) { p.units = [{ u: byOrd, score: 1 }]; p.ord = unitOrd; }
        }
      }
      p.lessons = p.lessons.filter(function (x) { return x.u.subject === p.subjectId; });
      p.docs = p.docs.filter(function (x) { return x.d.subject === p.subjectId; });
    }
    if (p.units[0]) p.unit = p.units[0].u;
    if (p.lessons[0]) p.lesson = p.lessons[0].l;
    if (p.docs[0]) p.doc = p.docs[0].d;

    // رقم + كلمة «وحدة» من غير اسم وحدة صريح
    if (hasWord(qt, ['فصل', 'فصول', 'chapter'])) { p.chapterWord = true; }
    if (!p.unit && p.ord != null && hasWord(qt, W.unitsW) && !p.chapterWord) {
      var pool = p.subjectId ? (subjectById[p.subjectId] || {}).units || [] : allUnits();
      var picked = p.ord === -1 ? pool[pool.length - 1] : pool[p.ord - 1];
      if (picked) {
        p.unit = picked;
        p.ordUnit = !p.subjectId;
        if (p.subjectId) p.subjectId = picked.subject;
      }
    }
    var lessonOrd = ordNear(qt, ['درس', 'دروس', 'lesson']);
    var lessonAsk = false;
    for (var qi = 0; qi < qt.length - 1; qi++) {
      var a1 = ORD[qt[qi + 1]] != null || ORD['ال' + qt[qi + 1]] != null;
      var a2 = ORD[qt[qi]] != null || ORD['ال' + qt[qi]] != null;
      if ((qt[qi] === 'درس' || qt[qi] === 'دروس' || qt[qi] === 'lesson') && a1) lessonAsk = true;
      if (a2 && (qt[qi + 1] === 'درس' || qt[qi + 1] === 'دروس' || qt[qi + 1] === 'lesson')) lessonAsk = true;
    }
    p.lessonAsk = lessonAsk;
    if (!p.lesson && lessonAsk && lessonOrd != null && p.unit) {
      var ls = p.unit.lessons || [];
      p.lesson = (lessonOrd === -1 ? ls[ls.length - 1] : ls[lessonOrd - 1]) || null;
    }
    // كود درس زي 2-1 أو ١-٢
    var code = String(raw).replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .match(/([0-9])\s*[-\u2013\u2014]\s*([0-9])/);
    if (code) {
      var uIdx = Number(code[1]), lIdx = Number(code[2]);
      var uni = (p.subjectId ? (subjectById[p.subjectId] || {}).units : allUnits()) || [];
      var cand = uni[uIdx - 1] || null;
      if (cand && cand.lessons && cand.lessons[lIdx - 1]) { p.unit = cand; p.lesson = cand.lessons[lIdx - 1]; p.subjectId = cand.subject; }
    }
    var nraw = norm(raw);
    var contentRe = /(محتوي|محتوى|محتويات|فهرس|فين|موضوع|بتتكلم|بيتكلم|عن ايه|فيها ايه|فيه ايه|ايه اللي في|ايه اللي جوه|what.*(inside|about))/;
    p.want = {
      compare: hasWord(qt, W.compare),
      count: hasWord(qt, W.count),
      content: contentRe.test(nraw) || hasWord(qt, W.content),
      pages: hasWord(qt, W.pages),
      questions: hasWord(qt, W.questions),
      lessons: hasWord(qt, W.lessonsW),
      units: hasWord(qt, W.unitsW),
      update: hasWord(qt, W.update),
      big: hasWord(qt, W.big),
      solve: hasWord(qt, W.solve),
      memo: hasWord(qt, ['مذكره', 'مذاكره', 'حفظ', 'ملخص', 'كتاب', 'المذكره']),
    };
    return p;
  }
  function allUnits() {
    var out = [];
    subjects.forEach(function (s) { s.units.forEach(function (u) { out.push(u); }); });
    return out;
  }

  // ---------- صياغة ----------
  function pagesLabel(n) {
    if (!n) return 'PDF';
    if (n === 1) return 'صفحة واحدة';
    if (n === 2) return 'صفحتان';
    return n + ' صفحة';
  }
  function lessonsLabel(n) {
    if (n === 1) return 'درس واحد';
    if (n === 2) return 'درسين';
    return n + ' درس';
  }
  function unitsLabel(n) {
    if (n === 1) return 'وحدة واحدة';
    if (n === 2) return 'وحدتين';
    return n + ' وحدة';
  }
  function questionsLabel(n) {
    if (n === 1) return 'سؤال واحد';
    if (n === 2) return 'سؤالين';
    if (n <= 10) return n + ' أسئلة';
    return n + ' سؤال';
  }
  function unitLine(u) { return u.name + ' — ' + (u.titleAr ? u.titleAr + ' (' + u.title + ')' : u.title); }
  function lessonsOf(u) { return (u.lessons || []).map(function (l) { return l.title; }).join(' · '); }
  function subjectOfDoc(d) { return subjectById[d.subject] || { name: '' }; }

  // ---------- الإجابات ----------
  function unitPlace(u) {
    var d = docById[u.doc];
    if (!d) return '';
    return d.title + ' (' + pagesLabel(d.pages) + ')' + (u.page ? ' — صفحة ' + u.page : '');
  }

  // مذكرة موجودة في المكتبة ككارت بس، ونصها مش في فهرس المساعد.
  // بنسميها لو الطالب طلبها بالاسم، وبنقول رقم صفحاتها المطبوع، من غير ما ندّعي إننا بنقتبس منها.
  function cardOnlyMatch(raw) {
    var n = norm(raw);
    var hit = null;
    (data.cardOnly || []).forEach(function (d) {
      if (hit) return;
      var keys = ['انجليزي القديم', 'الانجليزي القديمه', 'المذكره القديمه', 'المهارات والقواعد والمفردات', 'الانجليزي الكامله'];
      for (var i = 0; i < keys.length; i++) {
        if (n.indexOf(keys[i]) !== -1) { hit = d; return; }
      }
      if (n.indexOf(norm(d.title)) !== -1) hit = d;
    });
    return hit;
  }

  function answerCardOnly(p) {
    var d = cardOnlyMatch(p.raw);
    if (!d) return null;
    var size = d.size ? ' · ' + d.size : '';
    if (p.want.count && p.want.questions) {
      return { text: d.title + ' — ' + pagesLabel(d.pages) + size + '.\nالمذكرة مش بتطبع عدد أسئلة.', doc: d };
    }
    if (p.want.count || p.want.pages) {
      return { text: d.title + ' — ' + pagesLabel(d.pages) + size + '.', doc: d };
    }
    return {
      text: d.title + ' — ' + pagesLabel(d.pages) + size + '.\n' +
        'لسه موجودة في المكتبة ككارت في صفحة الإنجليزي، ونصها مش داخل فهرس المساعد، فمش هقتبس منها. افتحها من الزرار اللي تحت.',
      doc: d,
    };
  }

  function answerCompare(p) {
    if (p.lessons.length >= 2) {
      var l1 = p.lessons[0], l2 = p.lessons[1];
      if (l1.u.id === l2.u.id) {
        var d0 = docById[l1.u.doc];
        return {
          text: 'الفرق بين الدرسين في ' + subjectById[l1.u.subject].name + ' · ' + l1.u.name + ':\n' +
            '• ' + l1.l.code + ' — ' + l1.l.title + '\n' +
            '• ' + l2.l.code + ' — ' + l2.l.title + '\n' +
            'الاتنين في ' + d0.title + ' (' + pagesLabel(d0.pages) + ').',
          doc: d0,
        };
      }
    }
    var list = p.units.slice(0, 2).map(function (x) { return x.u; });
    if (list.length < 2 && p.lesson) list = [p.unit || p.units[0] && p.units[0].u].filter(Boolean);
    if (list.length < 2) return null;
    var a = list[0], b = list[1];
    function one(u) {
      var d = docById[u.doc];
      return u.name + ' — ' + u.title + ': ' + lessonsLabel((u.lessons || []).length) +
        '، ' + pagesLabel(d && d.pages) + (u.questions ? '، ' + questionsLabel(u.questions) : '، من غير عدد أسئلة مطبوع');
    }
    var sameSubject = a.subject === b.subject;
    return {
      text: (sameSubject ? subjectById[a.subject].name + ' — الفرق بين الوحدتين:\n' : 'الفرق:\n') +
        '• ' + one(a) + '\n• ' + one(b),
      doc: null,
    };
  }

  function answerLesson(p) {
    var u = p.unit || (p.lessons[0] && p.lessons[0].u) || null;
    if (!p.lesson && u && p.ord != null) {
      var ls0 = u.lessons || [];
      p.lesson = p.ord === -1 ? ls0[ls0.length - 1] : ls0[p.ord - 1];
    }
    if (!p.lesson && p.subjectId && p.ord != null) {
      var us = (subjectById[p.subjectId] || {}).units || [];
      var lu = p.ord === -1 ? us[us.length - 1] : us[p.ord - 1];
      if (lu) { u = lu; var ls1 = lu.lessons || []; p.lesson = ls1[ls1.length - 1]; }
    }
    if (!p.lesson) return null;
    if (!u) u = (p.lessons[0] && p.lessons[0].u) || null;
    if (!u || !subjectById[u.subject]) return null;
    var s = subjectById[u.subject], d = docById[u.doc];
    var idx = (u.lessons || []).findIndex(function (l) { return l.code === p.lesson.code; }) + 1;
    return {
      text: s.name + ' · ' + u.name + ' — الدرس ' + (idx || '') + ': ' + p.lesson.title + '.\n' +
        'موجود في ' + d.title + ' (' + pagesLabel(d.pages) + ')' +
        (u.page ? (d.sectionsOnly ? ' — كلمات الوحدة، صفحة ' + u.page : ' — صفحة ' + u.page) : '') + '.',
      doc: d,
      lesson: p.lesson,
    };
  }

  function answerCount(p) {
    if (!p.want.count) return null;
    if (p.doc) {
      var f = factFor(p.doc, p.qt);
      if (f) return { text: p.doc.title + ' — ' + f + '.', doc: p.doc };
    }
    if (!p.doc && p.qt.length) {
      var cands = partialDocs(p.qt);
      if (cands.length === 1) {
        var f2 = factFor(cands[0].d, p.qt);
        if (f2) return { text: cands[0].d.title + ' — ' + f2 + '.', doc: cands[0].d };
      }
    }
    var subject = p.subjectId ? subjectById[p.subjectId] : (p.unit ? subjectById[p.unit.subject] : null);
    var unit = p.unit;
    var doc = unit ? docById[unit.doc] : (p.doc || (subject && subject.booklet));
    if (p.want.pages) {
      if (unit) return { text: subject.name + ' · ' + unitLine(unit) + ' — ' + pagesLabel(doc.pages) + (unit.page ? ' في ' + doc.title + '، صفحة ' + unit.page : '') + '.', doc: doc };
      if (p.doc) return { text: p.doc.title + ' — ' + pagesLabel(p.doc.pages) + '.', doc: p.doc };
      if (subject && subject.booklet) {
        return { text: subject.name + ' — ' + subject.booklet.title + ': ' + pagesLabel(subject.booklet.pages) + '.', doc: subject.booklet };
      }
      var cand = partialDocs(p.qt);
      if (cand.length) {
        return {
          text: cand.map(function (x) { return x.d.title + ' — ' + pagesLabel(x.d.pages); }).join('\n') + '.',
          doc: cand[0].d,
        };
      }
      return null;
    }
    if (p.want.questions) {
      var target = unit || (subject && subject.booklet) || p.doc;
      if (!target) return null;
      var qn = unit ? unit.questions : target.questions;
      var label = unit ? unitLine(unit) : target.title;
      if (!qn) {
        return { text: subject.name + ' · ' + label + ': المذكرة مش بتطبع عدد أسئلة' +
          (unit ? ' للوحدة' : ' كلي') + '. دروسها: ' + (unit ? lessonsOf(unit) : '') + '.', doc: target };
      }
      return { text: subject.name + ' · ' + label + ' فيها ' + questionsLabel(qn) + ', كلهم بإجابة نموذجية.', doc: target };
    }
    if (p.want.lessons) {
      if (unit) return { text: subject.name + ' · ' + unitLine(unit) + ' فيها ' + lessonsLabel((unit.lessons || []).length) + '.', doc: docById[unit.doc] };
      if (subject) {
        var total = subject.units.reduce(function (n, u) { return n + (u.lessons || []).length; }, 0);
        return { text: subject.name + ' فيها ' + lessonsLabel(total) + ' على ' + unitsLabel(subject.units.length) + '.', doc: subject.booklet };
      }
    }
    if (p.want.units) {
      if (subject) return { text: subject.name + ' فيها ' + unitsLabel(subject.units.length) + ': ' +
        subject.units.map(function (u) { return u.name + ' (' + (u.lessons || []).length + ')'; }).join('، ') + '.', doc: subject.booklet };
    }
    if (hasWord(p.qt, ['ملف', 'ملفات'])) {
      return { text: 'المكتبة فيها ' + data.documents.length + ' مذكرات في ' + subjects.length + ' مواد: ' +
        subjects.map(function (s) { return s.name + ' (' + s.count + ')'; }).join('، ') + '.', doc: null };
    }
    return null;
  }

  function answerUnitOutOfRange(p) {
    if (!p.subjectId || !p.ordUnit || p.ord == null || p.ord === -1) return null;
    var us = (subjectById[p.subjectId] || {}).units || [];
    if (p.ord <= us.length) return null;
    return {
      text: subjectById[p.subjectId].name + ' فيها ' + unitsLabel(us.length) + ' بس: ' +
        us.map(function (u) { return u.name + ' — ' + u.title; }).join('، ') + '.',
      doc: subjectById[p.subjectId].booklet || null,
    };
  }

  function isTopicAsk(raw) {
    var n = norm(raw);
    return /(فين|وين)/.test(n) && /(موضوع|بيتكلم|بتتكلم|الكلام|كلام|معلومه|معلومات)/.test(n);
  }

  function answerContent(p) {
    if (p.unit && /(اسمها|اسمه|اسم |اسم ايه|بتتكلم عن ايه|عن ايه)/.test(norm(p.raw))) {
      return { text: subjectById[p.unit.subject].name + ' · ' + unitLine(p.unit) + '.', doc: docById[p.unit.doc] };
    }
    if (!p.want.content && !p.want.memo) return null;
    var unit = p.unit, subject = p.subjectId ? subjectById[p.subjectId] : (unit ? subjectById[unit.subject] : null);
    if (unit) {
      var d = docById[unit.doc];
      return {
        text: subject.name + ' · ' + unitLine(unit) + ' — ' + lessonsLabel((unit.lessons || []).length) + ':\n' +
          (unit.lessons || []).map(function (l, i) { return '• ' + (i + 1) + '. ' + l.title; }).join('\n') +
          '\nداخل ' + unitPlace(unit) + '.',
        doc: d,
      };
    }
    if (subject && subject.booklet && !isTopicAsk(p.raw)) {
      var b = subject.booklet;
      return {
        text: b.title + ' — ' + pagesLabel(b.pages) + ' · ' + b.size + ':\n' +
          subject.units.map(function (u) {
            return '• ' + u.name + ' — ' + u.title + ' (' + lessonsLabel((u.lessons || []).length) + ')';
          }).join('\n'),
        doc: b,
      };
    }
    return null;
  }

  function partialDocs(qt) {
    var out = [];
    V.docsV.forEach(function (x) {
      var best = 0, cover = 0;
      x.phrases.forEach(function (ph) {
        var sc = phraseScore(qt, ph);
        if (sc > best) {
          best = sc;
          var tt = toks(ph);
          cover = tt.filter(function (w) { return qt.some(function (q) { return tokSim(q, w) >= 0.8; }); }).length;
        }
      });
      if (best >= 0.4) out.push({ d: x.d, score: best + cover * 0.35 });
    });
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
  }

  function lessonFact(doc) {
    var f = doc && doc.facts || [];
    for (var i = 0; i < f.length; i++) {
      if (/درس|دروس|lesson/.test(String(f[i]))) return String(f[i]);
    }
    return null;
  }

  function factFor(doc, qt) {
    if (!doc || !doc.facts) return null;
    for (var i = 0; i < doc.facts.length; i++) {
      var parts = String(doc.facts[i]).split(' ');
      var label = parts.slice(1).join(' ');
      if (!label) continue;
      var lt = toks(label);
      for (var j = 0; j < qt.length; j++) {
        for (var k = 0; k < lt.length; k++) {
          if (tokSim(qt[j], lt[k]) >= 0.8) return doc.facts[i];
        }
      }
    }
    return null;
  }

  function answerAttribute(p) {
    if (p.want.pages && p.num && !p.unit && !p.doc) {
      var hit = data.documents.filter(function (d) { return d.pages === p.num; });
      if (hit.length) return { text: 'المذكرة اللي فيها ' + pagesLabel(p.num) + ': ' + hit.map(function (d) { return d.title; }).join('، ') + '.', doc: hit[0] };
    }
    if (p.want.big && !/اكتر|أكتر|اكثر|أكثر/.test(norm(p.raw))) {
      var sorted = data.documents.slice().sort(function (a, b) { return b.pages - a.pages; });
      var big = /اصغر|اقصر|smallest/.test(norm(p.raw)) ? sorted[sorted.length - 1] : sorted[0];
      return { text: (big === sorted[0] ? 'أكبر مذكرة' : 'أصغر مذكرة') + ': ' + big.title + ' — ' + pagesLabel(big.pages) + '.', doc: big };
    }
    if (p.want.update) {
      if (p.doc) return { text: p.doc.title + ' — آخر تحديث ' + p.doc.updated + '.', doc: p.doc };
      var subj = p.subjectId ? subjectById[p.subjectId] : null;
      var pool = subj ? (docsBySubject[subj.id] || []) : data.documents;
      return {
        text: 'آخر تحديث لكل المذكرات: ' + pool.map(function (d) { return d.title + ' (' + d.updated + ')'; }).join('، ') + '.',
        doc: null,
      };
    }
    return null;
  }

  // ---------- فهرس نص المذكرات ----------
  var GLOSS = null, GLOSS_P = null;
  function loadGloss() {
    if (!GLOSS_P) {
      GLOSS_P = fetch('/pdf-library/assets/glossary.json')
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (j) { GLOSS = j; return j; });
    }
    return GLOSS_P;
  }
  function latinWord(raw) {
    var m = String(raw).match(/[A-Za-z][A-Za-z'-]{2,}/);
    return m ? m[0].toLowerCase() : null;
  }
  function glossKeys(w) {
    var keys = [w];
    if (/ies$/.test(w)) keys.push(w.replace(/ies$/, 'y'));
    if (/es$/.test(w)) keys.push(w.replace(/es$/, ''));
    if (/s$/.test(w)) keys.push(w.replace(/s$/, ''));
    if (/ing$/.test(w)) { keys.push(w.replace(/ing$/, '')); keys.push(w.replace(/ing$/, 'e')); }
    if (/ed$/.test(w)) { keys.push(w.replace(/ed$/, '')); keys.push(w.replace(/ed$/, 'e')); }
    return keys;
  }
  function answerWordMeaning(text) {
    var seq = String(text).match(/[A-Za-z][A-Za-z' -]{2,40}/);
    var phrase = seq ? seq[0].trim().toLowerCase().replace(/\s+/g, ' ') : null;
    var w = phrase || latinWord(text);
    if (!w) return null;
    return loadGloss().then(function (g) {
      if (!g) return null;
      var keys = [];
      if (phrase && phrase.indexOf(' ') !== -1) keys.push(phrase);
      keys = keys.concat(glossKeys(w));
      for (var i = 0; i < keys.length; i++) {
        if (g[keys[i]]) {
          var e = g[keys[i]][0];
          addUser(text);
          return say('«' + keys[i] + '»' + (e.pos ? ' (' + e.pos + ')' : '') + ' — ' + (e.ar || 'مفيش معنى مسجل') + '.\n' +
            'من ' + (e.doc || 'مذكرة المفردات') + (e.heading ? ' — ' + e.heading : '') + '.');
        }
      }
      addUser(text);
      return say('الكلمة «' + w + '» مش في مذكرات المكتبة. اللي عندي كلمات الدروس في مذكرة المفردات.');
    });
  }

  var IDX = null, IDX_P = null, DF = null;
  function loadIndex() {
    if (!IDX_P) {
      IDX_P = fetch('/pdf-library/assets/index.json')
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (j) {
          IDX = j;
          DF = {};
          if (j) {
            Object.keys(j.pages).forEach(function (id) {
              var seen = {};
              j.pages[id].forEach(function (pg) {
                toks(pg.t).forEach(function (t) { seen[t] = 1; });
              });
              Object.keys(seen).forEach(function (t) { DF[t] = (DF[t] || 0) + 1; });
            });
          }
          return j;
        });
    }
    return IDX_P;
  }
  function idf(t) {
    var n = Object.keys(DF || {}).length || 1;
    var d = (DF && DF[t]) || 1;
    return Math.log(1 + n / d);
  }
  function snippet(text, qt, max) {
    var raw = String(text).split(/(?<=[.!؟:])\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    // نص الـPDF كتير منه من غير نقط — نقسمه نوافذ صغيرة عشان نختار جملة مفيدة
    var parts = [];
    raw.forEach(function (seg) {
      if (seg.length <= 200) { parts.push(seg); return; }
      var words = seg.split(/\s+/);
      for (var i = 0; i < words.length; i += 10) parts.push(words.slice(i, i + 14).join(' '));
    });
    var scored = parts.map(function (s, i) {
      var nt = toks(s);
      var sc = 0;
      qt.forEach(function (q) {
        var best = 0;
        nt.forEach(function (w) { best = Math.max(best, tokSim(q, w)); });
        sc += best;
      });
      // جملة طويلة أو فيها رموز كتير أقل قيمة
      sc -= Math.min(s.length / 260, 1.2);
      sc -= (s.match(/[•▪·|]/g) || []).length * 0.3;
      return { s: s, sc: sc, i: i };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; });
    if (!scored.length) return '';
    var picked = [scored[0]];
    if (scored[1] && scored[1].sc > scored[0].sc * 0.6 && scored[0].s.length < 180) picked.push(scored[1]);
    // شيل الجمل اللي بتقول نفس الكلام
    var kept = [];
    picked.forEach(function (x) {
      var xt = toks(x.s);
      var dup = kept.some(function (y) {
        var yt = toks(y.s);
        var common = xt.filter(function (w) { return yt.indexOf(w) !== -1; }).length;
        return common >= Math.min(xt.length, yt.length) * 0.6;
      });
      if (!dup) kept.push(x);
    });
    picked = kept;
    picked.sort(function (a, b) { return a.i - b.i; });
    var out = picked.map(function (x) { return x.s; }).join(' ');
    if (out.length > (max || 300)) out = out.slice(0, max || 300).replace(/\s+\S*$/, '') + '…';
    return out;
  }
  // أندر كلمة في السؤال: لو مش موجودة في المكتبة خالص، أو مش في المقطع، مفيش إجابة
  function rarestTerm(terms) {
    var best = null, bestIdf = -1, missing = null;
    terms.forEach(function (t) {
      var df = (DF && DF[t]) || 0;
      if (df === 0) { if (!missing || t.length > missing.length) missing = t; return; }
      var v = idf(t);
      if (v > bestIdf) { bestIdf = v; best = t; }
    });
    return { term: missing || best, missing: !!missing };
  }
  function appearsIn(term, text) {
    var nt = toks(text);
    for (var i = 0; i < nt.length; i++) if (tokSim(term, nt[i]) >= 0.8) return true;
    return false;
  }
  function refuseTopic(text, p, missing) {
    // لو المادة معروفة والجزء اللي بيسأل عنه مش موجود: نقول ده بالظبط،
    // وبعدين نقول المادة بتغطي إيه — مش نرمي كارت ولا نخمّن.
    if (p && p.subjectId && missing) {
      var subj = subjectById[p.subjectId];
      var docs = (docsBySubject[p.subjectId] || []).map(function (d) { return d.title; }).join('، ');
      return say('مفيش في مذكرات ' + subj.name + ' حاجة عن «' + missing + '».\n' +
        'اللي عندي في ' + subj.name + ': ' + docs + '.\n' +
        'لو تقصد حاجة تانية، اكتب كلمة من نصها وأنا أدور عليها.');
    }
    return say('مفيش عندي حاجة عن «' + text + '». المكتبة بتغطي ' +
      subjects.map(function (s) { return s.name + ' (' + s.count + ' ملف)'; }).join('، ') + '.');
  }

  // ---------- سؤال وجواب ----------
  // بلوكات السؤال/الإجابة بتتبني وقت البناء (assets/qa.json) وبتتحمّل بس لما
  // السؤال يبان سؤال. أوضح من نص الصفحة: السؤال وإجابته في بلوك واحد.
  var QA = null, QA_P = null;
  // بنحمّله بدري: رقم السؤال لازم يتعرف قبل أي مسار تاني (درس/وحدة/عدد).
  function warmQA() { loadQA(); }
  function loadQA() {
    if (QA) return Promise.resolve(QA);
    if (!QA_P) {
      QA_P = fetch('/pdf-library/assets/qa.json')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { QA = j; return QA; })
        .catch(function () { return null; });
    }
    return QA_P;
  }

  // رقم سؤال: «سؤال 12» أو «السؤال التالت»
  // رقم سؤال: لازم الرقم ييجي جنب كلمة «سؤال» نفسها.
  // «إجابة سؤال عن الحرب العالمية الثانية» فيها ترتيب بعيد، مش رقم سؤال.
  function questionNumber(p) {
    var qt = p.qt;
    for (var i = 0; i < qt.length; i++) {
      if (!/^(سوال|question|q)$/.test(norm(qt[i])) && !/^(سؤال|السؤال)$/.test(qt[i])) continue;
      var nx = qt[i + 1], nx2 = qt[i + 2];
      if (nx != null && /^[0-9]+$/.test(nx)) return Number(nx);
      if (nx != null && (ORD[nx] != null || ORD['ال' + nx] != null)) {
        return ORD[nx] != null ? ORD[nx] : ORD['ال' + nx];
      }
      if (nx != null && /^(رقم|نمره|no)$/.test(norm(nx)) && nx2 != null && /^[0-9]+$/.test(nx2)) return Number(nx2);
    }
    return null;
  }

  function qaByNumber(n, preferDocIds) {
    if (!QA || !QA.docs) return [];
    var out = [];
    Object.keys(QA.docs).forEach(function (id) {
      var doc = docById[id];
      if (!doc) return;
      QA.docs[id].forEach(function (b) {
        if (b.n === n) out.push({ doc: doc, block: b, preferred: !!(preferDocIds && preferDocIds.indexOf(id) !== -1) });
      });
    });
    out.sort(function (a, b) { return (b.preferred ? 1 : 0) - (a.preferred ? 1 : 0) || a.block.p - b.block.p; });
    return out;
  }

  function searchQA(terms, preferDocIds) {
    if (!QA || !QA.docs || !terms.length) return null;
    var best = null;
    Object.keys(QA.docs).forEach(function (id) {
      var doc = docById[id];
      if (!doc) return;
      var bonus = preferDocIds && preferDocIds.indexOf(id) !== -1 ? 1.3 : 1;
      QA.docs[id].forEach(function (b) {
        var nt = toks(b.q + ' ' + b.a);
        var hit = 0;
        terms.forEach(function (q) {
          for (var i = 0; i < nt.length; i++) {
            if (tokSim(q, nt[i]) >= 0.8) { hit += 1; return; }
          }
        });
        if (!hit) return;
        var sc = (hit / terms.length) * 10 * bonus;
        if (!best || sc > best.score) best = { doc: doc, block: b, score: sc, hit: hit, terms: terms.length };
      });
    });
    return best;
  }

  function searchIndex(qt, preferDocIds, mustTerm) {
    if (!IDX) return null;
    var terms = qt.filter(function (t) { return t.length > 2 && STOP.indexOf(t) === -1 && QSTOP.indexOf(t) === -1; });
    if (!terms.length) return null;
    var best = null;
    Object.keys(IDX.pages).forEach(function (id) {
      var doc = IDX.docs.filter(function (d) { return d.id === id; })[0];
      if (!doc) return;
      var bonus = preferDocIds && preferDocIds.indexOf(id) !== -1 ? 1.35 : 1;
      IDX.pages[id].forEach(function (pg) {
        var nt = toks(pg.t);
        if (mustTerm && !nt.some(function (w) { return tokSim(mustTerm, w) >= 0.8; })) return;
        var sc = 0, hit = 0, head = 0;
        terms.forEach(function (q) {
          var local = 0;
          // كلمة قصيرة (٣ حروف أو أقل) لازم تطابق بالظبط: «طب» مش «طبقة».
          var need = q.length <= 3 ? 1 : 0.7;
          nt.forEach(function (w) {
            var s = tokSim(q, w);
            if (s > local) local = s;
          });
          if (local >= need) { hit += 1; sc += idf(q) * local; }
        });
        if (!hit) return;
        if (hit === terms.length) sc += 4;
        // مكافأة تقارب: لو كلمات الموضوع جنب بعض في نفس الصفحة، دي الصفحة
        // اللي بتتكلم عنه، مش صفحة فيها الكلمتين متفرقين.
        if (terms.length > 1 && hit === terms.length) {
          var pos = [];
          terms.forEach(function (q, qi) {
            for (var i = 0; i < nt.length; i++) {
              if (tokSim(q, nt[i]) >= 0.8) { pos.push({ q: qi, i: i }); break; }
            }
          });
          var minGap = 999;
          for (var a = 0; a < pos.length; a++) {
            for (var b = a + 1; b < pos.length; b++) {
              if (pos[a].q === pos[b].q) continue;
              minGap = Math.min(minGap, Math.abs(pos[a].i - pos[b].i));
            }
          }
          if (minGap <= 8) sc += 3;
          else if (minGap <= 20) sc += 1.5;
        }
        terms.forEach(function (q) { if (tokSim(q, toks(pg.t.slice(0, 90))[0] || '') > 0.7) head += 1; });
        sc += head * 0.5;
        if (/^(المحتوى|داخل المذكرة|content)/i.test(pg.t)) sc *= 0.45;
        sc *= bonus;
        if (!best || sc > best.score) best = { doc: doc, p: pg.p, h: pg.h || '', text: pg.t, score: sc, hit: hit, terms: terms.length };
      });
    });
    if (!best) return null;
    return best;
  }
  function citeLine(hit) {
    var d = hit.doc;
    // sidecar = أقسام مش صفحات مطبوعة، فمفيش «صفحة» ولا قفزة لصفحة
    if (d.sectionsOnly) {
      return { text: d.title + (hit.h ? ' — ' + hit.h : ''), url: d.fileUrl || d.url || null, doc: docById[d.id] };
    }
    var url = d.fileUrl ? d.fileUrl + '#page=' + (hit.p + 1) : null;
    var label = d.title + (hit.h ? ' — ' + hit.h : ' — صفحة ' + hit.p);
    return { text: label, url: url, doc: docById[d.id] };
  }

  // ---------- القرار ----------
  function exactDoc(p) {
    var n = ' ' + norm(p.raw) + ' ';
    var best = null;
    data.documents.forEach(function (d) {
      var t = norm(d.title);
      if (t && n.indexOf(' ' + t + ' ') !== -1) {
        if (!best || t.length > norm(best.title).length) best = d;
      }
    });
    return best;
  }

  function decide(p) {
    var asksMeaning = /(معني|معنى|يعني|معناها|تعريف|يعني ايه|meaning)/.test(norm(p.raw));
    if (asksMeaning) return null;
    // «فين موضوع X»: الاسم اللي جوّه عنوان مذكرة (زي «الذكاء الاصطناعي»)
    // ميعملش المذكرة هي الإجابة؛ السؤال عن حاجة جوه المذكرة.
    if (isTopicAsk(p.raw) && p.doc && !p.unit) p.doc = null;
    // «سؤال 12» أو «السؤال التالت»: نجيبه هو وإجابته
    var qn = questionNumber(p);
    if (qn != null && QA) {
      var prefer0 = [];
      if (p.subjectId) (docsBySubject[p.subjectId] || []).forEach(function (d) { prefer0.push(d.id); });
      if (p.doc) prefer0.push(p.doc.id);
      var hits0 = qaByNumber(qn, prefer0);
      if (p.doc && !hits0.some(function (x) { return x.doc.id === p.doc.id; })) {
        var hasQA = QA.docs && QA.docs[p.doc.id];
        return {
          text: 'مفيش سؤال رقم ' + qn + ' في «' + p.doc.title + '».' +
            (hasQA ? '' : ' المذكرة اللي فيها أسئلة بإجاباتها هي مذكرة الحل — جرّب «سؤال ' + qn + ' في مذكرة الحل».'),
          doc: p.doc,
        };
      }
      if (p.doc) hits0 = hits0.filter(function (x) { return x.doc.id === p.doc.id; });
      if (hits0.length) {
        var b0 = hits0[0].block;
        var extra = hits0.length > 1
          ? '\n\nوفيه ' + (hits0.length - 1) + ' سؤال تاني بنفس الرقم في صفحات ' +
            hits0.slice(1, 4).map(function (x) { return x.block.p; }).join('، ') + '.'
          : '';
        return {
          text: 'سؤال ' + qn + ' في «' + hits0[0].doc.title + '» — صفحة ' + b0.p + ':\n' + b0.q +
            (b0.a ? '\n\nالإجابة: ' + b0.a : '') + extra,
          doc: hits0[0].doc,
        };
      }
      return { text: 'مفيش سؤال رقم ' + qn + ' في المذكرات اللي عندي. اكتب كلمة من نص السؤال وأنا أدور عليها.' };
    }
    var storyish = /(قصة|قصه|الرواية|روايه|story|novel|the lost world)/.test(norm(p.raw));
    if (!storyish && !p.unit && !p.lesson && !p.doc && hasWord(p.qt, ['فصل', 'فصول', 'chapter'])) {
      return { text: 'المكتبة مقسّمة وحدات ودروس مش فصول. المواد: ' +
        subjects.map(function (s) { return s.name + ' (' + unitsLabel(s.units.length) + ')'; }).join('، ') + '.' };
    }
    var cardOnlyHit = answerCardOnly(p);
    if (cardOnlyHit) return cardOnlyHit;
    var rawTokens = ' ' + toks(p.raw).join(' ') + ' ';
    var allShapes = /(كل المذكرات|كل الكتب|كل الملفات|اعرض المذكرات|اعرض الكتب|المذكرات كلها|الكتب كلها|المذكرات اللي عندك|الكتب اللي عندك|قولي المذكرات|هات المذكرات|هات الكتب)/;
    if (!p.want.count && (allShapes.test(norm(p.raw)) || wantsAll(p.qt) || / (كل حاجه|كل حاجة|كل الملفات|كلهم|الكل) /.test(rawTokens))) {
      return { text: 'المكتبة فيها ' + data.documents.length + ' مذكرات:\n' +
        data.documents.map(function (d) { return '• ' + d.title + ' (' + pagesLabel(d.pages) + ')'; }).join('\n'), doc: null, listAll: true };
    }
    if (p.want.compare) {
      var c = answerCompare(p);
      if (c) return c;
    }
    if (p.lesson || (p.lessonAsk && p.ord != null)) {
      var l = answerLesson(p);
      if (l) return l;
    }
    var a = answerAttribute(p);
    if (a) return a;
    var oor = answerUnitOutOfRange(p);
    if (oor) return oor;
    var n = answerCount(p);
    if (n) return n;
    // «فين موضوع X» مش سؤال عن مذكرة: لو رجّعنا كارت هنا، الطالب بيسأل عن
    // حاجة جوه المذكرة وبياخد غلافها بدل ما نقول إنها مش موجودة.
    var cands = isTopicAsk(p.raw) ? [] : partialDocs(p.qt);
    if (cands.length && (!cands[1] || cands[0].score >= cands[1].score * 1.5)) {
      var cd = cands[0].d;
      // «كام درس في مذكرة كذا»: المذكرة مش بتطبع عدد دروس — نقول ده بدل عدد الصفحات
      if (p.want.lessons && !p.unit) {
        var lf = lessonFact(cd);
        if (lf) return { text: cd.title + ' — ' + lf + '.', doc: cd };
        var of = (cd.facts || []).length ? ' · ' + cd.facts.join(' · ') : '';
        return { text: cd.title + ' — المذكرة مش بتطبع عدد دروس؛ بتطبع ' + pagesLabel(cd.pages) + of + '.', doc: cd };
      }
      var cfact = p.want.count ? factFor(cd, p.qt) : null;
      if (p.want.count && cfact) return { text: cd.title + ' — ' + cfact + '.', doc: cd };
      if (!p.want.count && cands[0].score >= 1.2) return { text: cd.title + ' — ' + pagesLabel(cd.pages) + ' · ' + cd.size + '.', doc: cd };
    }
    var ct = answerContent(p);
    if (ct) return ct;
    if (p.unit) {
      var u = p.unit, ud = docById[u.doc], us = subjectById[u.subject];
      return { text: us.name + ' · ' + unitLine(u) + ' — ' + lessonsLabel((u.lessons || []).length) + '.', doc: ud };
    }
    if (p.doc) return { text: p.doc.title + ' — ' + pagesLabel(p.doc.pages) + ' · ' + p.doc.size + '.', doc: p.doc };
    return null;
  }

  // ---------- واجهة ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function scrollDown(node) {
    var target = node || log.lastElementChild;
    if (!target) return;
    requestAnimationFrame(function () { target.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); });
  }
  function bdi(text) { var s = el('bdi', 'num', text); return s; }

  var GREETING = 'أهلاً، أنا مساعد المكتبة. اسألني بأي صيغة: «كلمة measurable معناها ايه»، «الوحدة التانية إنجليزي»، «كام صفحة في مذكرة الحفظ؟»، «فين موضوع الأمن السيبراني؟».';

  function addUser(text) {
    var msg = el('div', 'msg msg-user');
    msg.appendChild(el('div', 'bubble', text));
    log.appendChild(msg);
    scrollDown(msg);
    return msg;
  }
  function say(text, fast) {
    var msg = el('div', 'msg msg-bot');
    var bubble = el('div', 'bubble');
    bubble.style.whiteSpace = 'pre-line';
    if (!fast) {
      var typing = el('span', 'typing');
      typing.appendChild(el('span')); typing.appendChild(el('span')); typing.appendChild(el('span'));
      bubble.appendChild(typing);
    } else { bubble.textContent = text; }
    msg.appendChild(bubble);
    log.appendChild(msg);
    scrollDown(msg);
    if (fast) return Promise.resolve(msg);
    return wait(260).then(function () { bubble.textContent = text; scrollDown(msg); return msg; });
  }
  function linkRow(doc) {
    var row = el('div', 'result-next');
    var a = el('a', 'btn btn-primary btn-sm', 'صفحة الملف');
    a.href = doc.url;
    var b = el('a', 'btn btn-ghost btn-sm', 'حمّل PDF');
    b.href = doc.fileUrl;
    b.setAttribute('download', '');
    row.appendChild(a); row.appendChild(b);
    log.appendChild(row);
    scrollDown(row);
  }
  function sourceRow(hit) {
    var c = citeLine(hit);
    var row = el('div', 'result-next');
    if (!c.url) return;
    var a = el('a', 'btn btn-ghost btn-sm', 'افتح الصفحة ' + hit.p);
    a.href = c.url;
    a.target = '_blank';
    a.rel = 'noopener';
    var b = el('a', 'btn btn-ghost btn-sm', 'صفحة الملف');
    b.href = c.doc ? c.doc.url : '#';
    row.appendChild(a); row.appendChild(b);
    log.appendChild(row);
    scrollDown(row);
  }

  function choose(items, fast) {
    return new Promise(function (resolve) {
      var grid = el('div', 'choices');
      var buttons = [];
      items.forEach(function (item) {
        var b = el('button', 'choice');
        b.type = 'button';
        var main = el('span', 'choice-main');
        main.appendChild(el('span', 'choice-label', item.label));
        if (item.hint) main.appendChild(el('span', 'choice-hint', item.hint));
        b.appendChild(main);
        if (item.count != null) b.appendChild(el('span', 'choice-count', String(item.count)));
        b.addEventListener('click', function () {
          buttons.forEach(function (x) { x.disabled = true; });
          b.classList.add('is-picked');
          grid.remove();
          if (!fast) addUser(item.label);
          resolve(item.value);
        });
        buttons.push(b);
        grid.appendChild(b);
      });
      log.appendChild(grid);
      scrollDown(grid);
      pending = { resolve: resolve, grid: grid };
    });
  }

  function paintProgress(now) {
    if (!prog) return;
    prog.innerHTML = '';
    var list = [
      { n: '١', label: 'المادة', done: !!answers.subject, now: now === 'subject' },
      { n: '٢', label: 'اللي جواها', done: !!answers.item, now: now === 'item' },
    ];
    list.forEach(function (s) {
      var c = el('span', 'prog-step' + (s.done ? ' is-done' : '') + (s.now ? ' is-now' : ''));
      c.appendChild(el('span', 'prog-n', s.n));
      c.appendChild(el('span', 'prog-t', s.label));
      prog.appendChild(c);
    });
    if (backBtn) backBtn.hidden = steps.length === 0;
  }

  function resultCard(doc) {
    var card = el('article', 'result');
    var cover = el('div', 'result-cover');
    if (doc.cover) {
      var img = el('img');
      img.src = doc.cover; img.alt = 'غلاف ' + doc.title; img.loading = 'lazy';
      cover.appendChild(img);
    } else {
      var tile = el('span', 'cover-blank');
      tile.setAttribute('aria-hidden', 'true');
      var brand = el('span', 'cb-brand', 'BOGAMAL');
      brand.appendChild(el('i', 'cb-dot'));
      tile.appendChild(brand);
      tile.appendChild(el('span', 'cb-rule'));
      tile.appendChild(el('span', 'cb-title', doc.title));
      cover.appendChild(tile);
    }
    var body = el('div', 'result-body');
    body.appendChild(el('span', 'chip chip-' + doc.type, doc.typeName));
    body.appendChild(el('h3', 'result-title', doc.title));
    body.appendChild(el('p', 'result-desc', doc.desc));
    var meta = el('p', 'result-meta', pagesLabel(doc.pages) + ' · ');
    meta.appendChild(bdi(doc.size));
    if (doc.questions) {
      meta.appendChild(document.createTextNode(' · '));
      meta.appendChild(bdi(doc.questions));
      meta.appendChild(document.createTextNode(' سؤال'));
    }
    body.appendChild(meta);
    var actions = el('div', 'result-actions');
    var dl = el('a', 'btn btn-primary', 'حمّل PDF');
    dl.href = doc.fileUrl; dl.setAttribute('download', '');
    var page = el('a', 'btn btn-ghost', 'صفحة الملف');
    page.href = doc.url;
    actions.appendChild(dl); actions.appendChild(page);
    body.appendChild(actions);
    card.appendChild(cover); card.appendChild(body);
    return card;
  }

  function neighbours(doc) {
    var out = [];
    var subject = subjectById[doc.subject];
    if (!subject) return out;
    if (!doc.unitId) {
      if (subject.units[0]) out.push({ label: 'ابدأ بالوحدة الأولى', doc: docById[subject.units[0].doc] });
      return out;
    }
    var i = subject.units.findIndex(function (u) { return u.doc === doc.id; });
    if (i > 0) out.push({ label: 'الوحدة اللي قبلها', doc: docById[subject.units[i - 1].doc] });
    if (i > -1 && i < subject.units.length - 1) out.push({ label: 'الوحدة اللي بعدها', doc: docById[subject.units[i + 1].doc] });
    if (i === 0 && subject.booklet) out.push({ label: 'المذكرة الكاملة', doc: subject.booklet });
    return out.filter(function (x) { return !!x.doc; });
  }

  function showResult(doc, fast) {
    return say('دي اللي دورت عليها:', fast).then(function () {
      var card = resultCard(doc);
      log.appendChild(card);
      scrollDown(card);
      var next = neighbours(doc);
      if (next.length) {
        var row = el('div', 'result-next');
        next.forEach(function (n) {
          var b = el('button', 'btn btn-ghost btn-sm', n.label);
          b.type = 'button';
          b.addEventListener('click', function () { addUser(n.label); showResult(n.doc); });
          row.appendChild(b);
        });
        log.appendChild(row);
        scrollDown(row);
      }
      pending = null;
      asking = null;
      paintProgress(null);
      return card;
    });
  }

  // ---------- الحالة ----------
  var steps = [];
  var answers = { subject: null, item: null };
  var pending = null;
  var asking = null;
  var preSubject = null;
  var preItem = null;
  var echoNext = false;

  function closePending() {
    if (pending && pending.grid) pending.grid.remove();
    pending = null;
    asking = null;
  }

  function askSubject() {
    return say('مادة إيه؟').then(function () {
      paintProgress('subject');
      asking = 'subject';
      var items = subjects.map(function (s) {
        return { value: s.id, label: s.name, hint: s.blurb || s.hint || '', count: s.count + ' ملف' };
      });
      return choose(items);
    });
  }

  function askItem(subjectId) {
    var s = subjectById[subjectId];
    return say('إيه اللي محتاجه في ' + s.name + '؟').then(function () {
      paintProgress('item');
      asking = 'item';
      var items = [];
      if (s.booklet) items.push({ value: 'booklet', label: 'المذكرة الكاملة', hint: s.booklet.title, count: pagesLabel(s.booklet.pages) });
      s.units.forEach(function (u) {
        items.push({
          value: u.id,
          label: u.name + ' — ' + u.title,
          hint: pagesLabel(docById[u.doc].pages) + (u.questions ? ' · ' + questionsLabel(u.questions) : ''),
        });
      });
      items.push({ value: 'all', label: 'كل ملفات ' + s.name, hint: 'أعرضهم وأنا أختار' });
      return choose(items);
    });
  }

  function deliverItem(subjectId, itemValue, fast) {
    var s = subjectById[subjectId];
    if (itemValue === 'all') {
      return say('دي كل ملفات ' + s.name + ' — اختار واحدة:', fast).then(function () {
        asking = 'item';
        var items = (docsBySubject[subjectId] || []).map(function (d) {
          return { value: d.id, label: d.title, hint: pagesLabel(d.pages) + ' · ' + d.size };
        });
        return choose(items, fast);
      }).then(function (docId) { return showResult(docById[docId], fast); });
    }
    if (itemValue === 'booklet') return s.booklet ? showResult(s.booklet, fast) : askItem(subjectId);
    var unit = unitById[itemValue];
    return unit ? showResult(docById[unit.doc], fast) : askItem(subjectId);
  }

  async function run(fast) {
    log.innerHTML = '';
    answers = { subject: null, item: null };
    pending = null;
    asking = null;
    paintProgress(null);
    await say(GREETING, fast);

    var picked;
    if (steps[0]) {
      answers.subject = steps[0];
      if (!fast) addUser(subjectById[steps[0]].name);
    } else if (subjects.length > 1) {
      picked = await askSubject();
      if (!picked || picked === '__abort__') return;
      if (picked.docId) { steps = []; return showResult(docById[picked.docId], fast); }
      answers.subject = picked;
      steps[0] = picked;
    } else {
      answers.subject = subjects[0].id;
      steps[0] = subjects[0].id;
    }
    paintProgress(null);

    if (preSubject && preSubject !== answers.subject) {
      answers.subject = preSubject;
      steps[0] = preSubject;
      preSubject = null;
      steps[1] = null;
    }
    if (steps[1]) {
      answers.item = steps[1];
      if (!fast && !echoNext) addUser(steps[1] === 'booklet' ? 'المذكرة الكاملة' : (unitById[steps[1]] || {}).name || '');
      echoNext = false;
      paintProgress(null);
      return deliverItem(answers.subject, answers.item, fast);
    }
    if (preItem) { steps[1] = preItem; preItem = null; return deliverItem(answers.subject, steps[1], fast); }

    picked = await askItem(answers.subject);
    if (!picked || picked === '__abort__') return;
    if (picked.docId) { steps = []; return showResult(docById[picked.docId], fast); }
    answers.item = picked;
    steps[1] = picked;
    paintProgress(null);
    return deliverItem(answers.subject, answers.item, fast);
  }

  function showAllFiles() {
    asking = 'doc';
    var items = data.documents.map(function (d) {
      return { value: { docId: d.id }, label: d.title, hint: d.subjectName + ' · ' + pagesLabel(d.pages) };
    });
    return choose(items).then(function (v) { closePending(); return showResult(docById[v.docId]); });
  }

  function unitIndex(p) {
    if (!p.unit || !subjectById[p.unit.subject]) return 0;
    var s = subjectById[p.unit.subject];
    return (s.units || []).findIndex(function (u) { return u.id === p.unit.id; }) + 1;
  }
  function ambiguousUnit(p) {
    if (p.subjectId) return false;
    // من غير كلمة «وحدة» صريحة، الرقم الترتيبي جزء من الموضوع مش وحدة
    if (!hasWord(p.qt, W.unitsW)) return false;
    if (p.ordUnit && p.ord != null) {
      var n = 0;
      subjects.forEach(function (s) { if ((s.units || [])[p.ord - 1] || (p.ord === -1 && (s.units || []).length)) n++; });
      return n > 1;
    }
    if (p.units.length > 1) {
      return p.units[0].u.subject !== p.units[1].u.subject && (p.units[0].score - p.units[1].score) < 0.15;
    }
    return false;
  }

  function showAnswer(ans, text) {
    addUser(text);
    return say(ans.text).then(function () {
      if (ans.doc) linkRow(ans.doc);
    });
  }
  function showHit(hit, text) {
    var body = snippet(hit.text, hit.termsList, 300);
    var where = hit.doc.sectionsOnly
      ? (hit.h ? ' — ' + hit.h : '')
      : (hit.h ? ' — ' + hit.h : ' — صفحة ' + hit.p);
    return say('لقيتها في «' + hit.doc.title + '»' + where + ':\n' + body).then(function () {
      sourceRow(hit);
    });
  }
  function showQA(qa, text) {
    addUser(text);
    var b = qa.block;
    return say('سؤال ' + b.n + ' في «' + qa.doc.title + '» — صفحة ' + b.p + ':\n' + b.q +
      (b.a ? '\n\nالإجابة: ' + b.a : '')).then(function () {
      linkRow(qa.doc);
    });
  }

  function showMiss(p, text) {
    addUser(text);
    var subject = p.subjectId ? subjectById[p.subjectId] : null;
    var msg;
    if (!subject && /(جرامر|قواعد|كلمات|فوكاب|skills|مهارات|essay|مقال)/.test(norm(text))) {
      var en = docsBySubject['english'] || [];
      return say('مفيش مذكرة بالاسم ده لوحدها. اللي موجود في الإنجليزي دلوقتي: ' +
        en.map(function (d) { return d.title; }).join('، ') + '.') .then(function () {});
    }
    if (subject) {
      var docs = docsBySubject[subject.id] || [];
      msg = 'مفيش حاجة عندي عن «' + text + '» في ' + subject.name + '. اللي موجود فيه: ' +
        docs.map(function (d) { return d.title; }).join('، ') + '.';
    } else {
      msg = 'مش عندي حاجة بالاسم ده، ومش هخمّن. دي الملفات اللي عندي — أو اكتب مثلًا «الوحدة التانية إنجليزي» أو «كام صفحة في مذكرة الحفظ؟».';
    }
    return say(msg).then(function () { if (!subject) return showAllFiles(); });
  }

  function handleText(raw) {
    var text = String(raw || '').trim();
    if (!text) return;
    var nraw0 = ' ' + norm(text) + ' ';
    if (/( كل حاجه | كل حاجة | كل الملفات | كلهم | الكل | كل المذكرات | كل الكتب | المذكرات كلها | الكتب كلها | اعرض المذكرات | اعرض الكتب )/.test(nraw0)) {
      addUser(text);
      return say('المكتبة فيها ' + data.documents.length + ' مذكرات:\n' +
        data.documents.map(function (d) { return '• ' + d.title + ' (' + pagesLabel(d.pages) + ')'; }).join('\n'));
    }
    var p = parse(text);
    if (!p.qt.length) return;
    if (input) input.value = '';
    if (pending) { var r0 = pending.resolve; closePending(); r0('__abort__'); }

    if (ambiguousUnit(p) && !pending) {
      addUser(text);
      say('الوحدة دي موجودة في أكتر من مادة — أنهي مادة؟').then(function () {
        var i = p.ordUnit && p.ord != null ? p.ord : unitIndex(p);
        var items = subjects.filter(function (s) { return (s.units || [])[i - 1]; }).map(function (s) {
          var u = s.units[i - 1];
          return { value: s.id, label: s.name, hint: u.name + ' — ' + u.title };
        });
        return choose(items);
      }).then(function (sid) {
        var u = subjectById[sid].units[unitIndex(p) - 1];
        p.subjectId = sid;
        p.unit = u;
        var again = decide(p);
        if (again) return showAnswer(again, subjectById[sid].name + ' — ' + u.name);
        return showResult(docById[u.doc]);
      });
      return;
    }

    var missing = otherSubject(text);
    if (missing) {
      addUser(text);
      return say('مفيش عندي ' + missing + ' — المكتبة فيها ' + subjects.map(function (s) { return s.name; }).join('، ') +
        ' بس. اكتب اسم مادة من دول أو اسم مذكرة، وأنا أوصلك.');
    }
    var meaning = /(معني|معنى|يعني|معناها|تعريف|meaning)/.test(norm(text));
    if (meaning) {
      if (/[A-Za-z]{3,}/.test(text)) {
        var wp = answerWordMeaning(text);
        if (wp) return wp;
      } else {
        // سؤال معنى بكلمة عربية: ندور على العبارة في نص المذكرات الأول
        var mt = p.qt.filter(function (t) { return t.length > 2 && STOP.indexOf(t) === -1; });
        if (mt.length) {
          addUser(text);
          return loadIndex().then(function (idx) {
            if (!idx) return say('عايز أعرف معنى أنهي كلمة بالظبط؟ اكتب الكلمة الإنجليزية وأنا أدور عليها في مذكرة المفردات.');
            var rareM = rarestTerm(mt);
            var hitM = (!rareM.term || rareM.missing) ? null : searchIndex(p.qt, [], rareM.term);
            if (hitM && hitM.hit === hitM.terms) {
              hitM.termsList = p.qt;
              return showHit(hitM, text);
            }
            return say('عايز أعرف معنى أنهي كلمة بالظبط؟ اكتب الكلمة الإنجليزية وأنا أدور عليها في مذكرة المفردات.');
          });
        }
        addUser(text);
        return say('عايز أعرف معنى أنهي كلمة بالظبط؟ اكتب الكلمة الإنجليزية وأنا أدور عليها في مذكرة المفردات.');
      }
    }
    var exact = exactDoc(p);
    if (exact && !p.unit && !p.lesson && questionNumber(p) == null) {
      var fx = p.want.count ? factFor(exact, p.qt) : null;
      // «كام درس في مذكرة كذا»: المذكرة مش بتطبع عدد دروس
      if (p.want.lessons && !fx) {
        var lf2 = lessonFact(exact);
        if (lf2) return showAnswer({ text: exact.title + ' — ' + lf2 + '.', doc: exact }, text);
        var of2 = (exact.facts || []).length ? ' · ' + exact.facts.join(' · ') : '';
        return showAnswer({ text: exact.title + ' — المذكرة مش بتطبع عدد دروس؛ بتطبع ' + pagesLabel(exact.pages) + of2 + '.', doc: exact }, text);
      }
      return showAnswer({ text: exact.title + (fx ? ' — ' + fx : ' — ' + pagesLabel(exact.pages) + ' · ' + exact.size) + '.', doc: exact }, text);
    }
    var ans = decide(p);
    if (ans) { showAnswer(ans, text); return; }

    var prefer = [];
    if (p.unit) prefer.push(p.unit.doc);
    if (p.subjectId) (docsBySubject[p.subjectId] || []).forEach(function (d) { prefer.push(d.id); });
    if (p.doc) prefer.push(p.doc.id);

    addUser(text);
    loadIndex().then(function (idx) { return loadQA().then(function () { return idx; }); }).then(function (idx) {
      if (!idx) { return showMiss(p, text); }
      // في «فين بيتكلم عن …» الكلمة القصيرة زي «طب» محتوى مش حرف جر
      var minLen = isTopicAsk(text) ? 2 : 3;
      var QWORDS = ['موضوع', 'بيتكلم', 'بتتكلم', 'الكلام', 'كلام', 'معلومه', 'معلومات'];
      var terms = p.qt.filter(function (t) {
        return t.length >= minLen && STOP.indexOf(t) === -1 && QWORDS.indexOf(t) === -1;
      });
      var rare = rarestTerm(terms);
      if (!terms.length || !rare.term || rare.missing) return refuseTopic(text, p, rare.missing ? rare.term : null);
      var qn = questionNumber(p);
      if (qn != null) {
        var hits = qaByNumber(qn, prefer);
        if (hits.length === 1) return showQA(hits[0], text);
        if (hits.length > 1) {
          addUser(text);
          var first = hits[0];
          return say('سؤال ' + qn + ' متكرر في «' + first.doc.title + '» — أولهم صفحة ' + first.block.p + ':\n' +
            first.block.q + (first.block.a ? '\n\nالإجابة: ' + first.block.a : '') +
            '\n\nوفيه ' + (hits.length - 1) + ' كمان بنفس الرقم، في صفحة ' +
            hits.slice(1, 4).map(function (x) { return x.block.p; }).join('، ') + '.').then(function () {
            linkRow(first.doc);
          });
        }
        addUser(text);
        return say('مفيش سؤال رقم ' + qn + ' في المذكرات اللي عندي. جرّب كلمة من نص السؤال وأنا أدور عليها.');
      }
      var hit = searchIndex(p.qt, prefer, rare.term);
      if (hit) hit.termsList = p.qt;
      if (!hit) return refuseTopic(text);
      var asksForThing = /(مراجعه|مراجعة|ملخص شامل|امتحان شامل|بوكليت|كتاب خارجي)/.test(norm(text));
      if (asksForThing && !p.doc && !p.unit) return refuseTopic(text);
      var knownTerm = p.qt.some(function (t) { return t.length > 2 && STOP.indexOf(t) === -1 && DF && DF[t] > 0; });
      if (!knownTerm && !p.doc && !p.unit) return refuseTopic(text);
      var strongEnough = hit && (hit.hit >= Math.min(2, hit.terms) || (hit.hit === 1 && hit.terms === 1 && hit.score > 6));
      if (meaning && hit && hit.hit >= 1 && /معني|يعني|تعريف/.test(hit.text)) strongEnough = true;
      if (strongEnough) return showHit(hit, text);
      var qa = searchQA(terms, prefer);
      if (qa && (qa.hit >= Math.min(2, qa.terms) || (qa.hit === 1 && qa.terms === 1))) return showQA(qa, text);
      return showMiss(p, text);
    });
  }

  warmQA();

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      handleText(input ? input.value : '');
    });
  }
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      if (!steps.length) return;
      steps.pop();
      run(true);
    });
  }
  if (restartBtn) {
    restartBtn.addEventListener('click', function () {
      steps = [];
      run(true);
    });
  }

  if (location.search.indexOf('debug') !== -1) window.__dbg = { parse: parse, decide: decide, ambiguousUnit: ambiguousUnit, unitIndex: unitIndex, V: V, phraseScore: phraseScore, toks: toks, tokSim: tokSim, df: function () { return DF; }, load: loadIndex };

  run(false);
})();
