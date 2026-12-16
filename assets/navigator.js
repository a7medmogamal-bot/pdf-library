// ============================================================
//  navigator.js — مساعد المكتبة
//  بيسأل سؤالين بالكتير: عايز إيه، وأنهي وحدة.
//  بيقرأ من #library-data اللي بيتولد من data/library.mjs،
//  وبيطابق النص الحر بكلمات الوحدات والدروس — مفيش تخمين:
//  اللي مش في البيانات بيقول مش عنده ويوري القايمة.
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

  var unitById = {};
  var docById = {};
  var docOfUnit = {};
  var typeById = {};
  data.units.forEach(function (u) { unitById[u.id] = u; docOfUnit[u.id] = docById[u.doc]; });
  data.documents.forEach(function (d) { docById[d.id] = d; });
  data.types.forEach(function (t) { typeById[t.id] = t; });

  var BOOKLET = data.documents.filter(function (d) { return d.type === 'note'; })[0] || data.documents[0];
  var ordered = data.documents.slice();
  var unitOrder = data.units.map(function (u) { return u.id; });

  // ---------- helpers ----------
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
    requestAnimationFrame(function () {
      target.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  }
  function pagesLabel(n) {
    if (!n) return 'PDF';
    if (n === 1) return 'صفحة واحدة';
    if (n === 2) return 'صفحتان';
    if (n <= 10) return n + ' صفحات';
    return n + ' صفحة';
  }
  function lessonsLabel(n) {
    if (n === 1) return 'درس واحد';
    if (n === 2) return 'درسين';
    if (n <= 10) return n + ' دروس';
    return n + ' درس';
  }
  function questionsLabel(n) {
    if (n === 1) return 'سؤال واحد';
    if (n === 2) return 'سؤالين';
    if (n <= 10) return n + ' أسئلة';
    return n + ' سؤال';
  }
  function bdi(text) {
    var s = document.createElement('bdi');
    s.className = 'num';
    s.textContent = text;
    return s;
  }

  // ---------- مطابقة العربي ----------
  // شيل التشكيل والتطويل، وحّد الألف والياء والتاء، حوّل الأرقام العربي
  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624]/g, '\u0648')
      .replace(/[\u0626]/g, '\u064A')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[\u060C،؛؟!.,:;"'()\[\]«»\-–—_/\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function hasAny(t, list) {
    for (var i = 0; i < list.length; i++) if (t.indexOf(list[i]) !== -1) return true;
    return false;
  }

  var UNIT_WORDS = {
    u1: ['الاولي', 'الاول', 'اولي', 'الاوله', 'واحد', 'واحده', '1'],
    u2: ['التانيه', 'الثانيه', 'التاني', 'الثاني', 'تاني', 'تانيه', 'اتنين', 'تنين', '2'],
    u3: ['التالته', 'الثالثه', 'التالت', 'الثالث', 'تالت', 'تالته', 'تلاته', '3'],
    u4: ['الرابعه', 'الرابع', 'رابع', 'رابعه', 'اربعه', 'اربع', '4'],
  };
  var ALL_WORDS = ['كلهم', 'كل الوحدات', 'الوحدات كلها', 'كل حاجه', 'كل الملفات', 'الخمسه', 'الكل'];

  var MEMO_WORDS = ['مذاكره', 'ذاكره', 'ذاكر', 'حفظ', 'احفظ', 'الحفظ', 'مذكره', 'المذكره', 'ملخص', 'الملخص', 'كتاب', 'الكتاب'];
  var PAPER_WORDS = ['سؤال', 'سوال', 'اسئله', 'اساله', 'حل', 'حلول', 'اجابه', 'اجابات', 'امتحان', 'اختبار', 'تقييم',
    'تمارين', 'تدريب', 'مراجعه', 'راجع', 'راجعه', 'ورقه', 'ورق'];

  function unitFromText(t) {
    for (var i = 0; i < unitOrder.length; i++) {
      var id = unitOrder[i];
      var words = UNIT_WORDS[id] || [];
      for (var j = 0; j < words.length; j++) {
        var w = words[j];
        // الأرقام لازم تكون كلمة لوحدها عشان "1" ماتطابقش جوّه كلام
        var re = /^[0-9]+$/.test(w) ? new RegExp('(^| )' + w + '( |$)') : null;
        if (re ? re.test(t) : t.indexOf(w) !== -1) return id;
      }
    }
    return null;
  }
  function intentFromText(t) {
    if (hasAny(t, MEMO_WORDS)) return 'memo';
    if (hasAny(t, PAPER_WORDS)) return 'paper';
    return null;
  }
  function wantsAll(t) { return hasAny(t, ALL_WORDS); }

  // ---------- رسائل المساعد ----------
  var GREETING = 'أهلاً، أنا مساعد المكتبة. سؤالين بالكتير وأوصّلك للمذكرة الصح. اكتب أو اختار.';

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
    if (!fast) {
      var typing = el('span', 'typing');
      typing.appendChild(el('span'));
      typing.appendChild(el('span'));
      typing.appendChild(el('span'));
      bubble.appendChild(typing);
    } else {
      bubble.textContent = text;
    }
    msg.appendChild(bubble);
    log.appendChild(msg);
    scrollDown(msg);
    if (fast) return Promise.resolve(msg);
    return wait(360).then(function () { bubble.textContent = text; scrollDown(msg); return msg; });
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
      pending = { resolve: resolve, buttons: buttons, grid: grid, kind: items.kind };
    });
  }

  // ---------- شريط الخطوات ----------
  function paintProgress(now) {
    if (!prog) return;
    prog.innerHTML = '';
    var memo = answers.intent === 'memo';
    var list = [
      { n: '١', label: 'عايز إيه', done: !!answers.intent, now: now === 'intent' },
      { n: '٢', label: memo ? 'المذكرة كلها' : 'أنهي وحدة', done: memo || !!answers.unit, now: now === 'unit', skip: memo },
    ];
    list.forEach(function (s) {
      var c = el('span', 'prog-step' + (s.done ? ' is-done' : '') + (s.now ? ' is-now' : ''));
      c.appendChild(el('span', 'prog-n', s.n));
      c.appendChild(el('span', 'prog-t', s.label));
      prog.appendChild(c);
    });
    if (backBtn) backBtn.hidden = steps.length === 0;
  }

  // ---------- أسئلة المحتوى (من المانيفست، مش تخمين) ----------
  function unitLine(u) {
    return u.name + ' · ' + u.title;
  }
  function lessonsList(u) {
    return u.lessons.map(function (l) { return l.title; }).join(' · ');
  }
  function answerQuestion(t) {
    if (!hasAny(t, ['كام', 'عدد', 'ايه', 'انهي', 'محتويات', 'ايه اللي'])) return null;
    var unitId = unitFromText(t);
    var unit = unitId ? unitById[unitId] : null;
    var doc = unit ? docById[unit.doc] : null;
    var memo = hasAny(t, MEMO_WORDS) || (!unit && hasAny(t, ['المذكره', 'مذكره', 'الحفظ', 'الكتاب']));

    var asksLessons = hasAny(t, ['الدروس', 'دروس', 'درس']) && hasAny(t, ['ايه', 'انهي', 'محتويات', 'اسامي', 'اسم']);
    var asksLessonsN = hasAny(t, ['كام درس', 'عدد الدروس']);
    var asksPages = hasAny(t, ['صفحه', 'صفحات']);
    var asksQuestions = hasAny(t, ['سؤال', 'سوال', 'اسئله', 'اساله']);
    var asksFiles = hasAny(t, ['كام ملف', 'عدد الملفات']);

    if (asksFiles) {
      return 'المكتبة فيها ' + data.documents.length + ' مذكرات للترم الأول: مذكرة الحفظ، ومذكرة لكل وحدة من الأربع.';
    }
    if (unit && asksPages) return unitLine(unit) + ' — ' + pagesLabel(doc.pages) + '، ' + questionsLabel(unit.questions) + ' بإجاباتها.';
    if (unit && asksQuestions) return unitLine(unit) + ' فيها ' + questionsLabel(unit.questions) + '، كلهم بإجابة نموذجية في نفس الملف.';
    if (unit && asksLessonsN) return unitLine(unit) + ' فيها ' + lessonsLabel(unit.lessons.length) + '.';
    if (unit && asksLessons) return unitLine(unit) + ' — ' + lessonsLabel(unit.lessons.length) + ': ' + lessonsList(unit) + '.';
    if (unit) return null;

    var totalLessons = data.units.reduce(function (n, u) { return n + u.lessons.length; }, 0);
    if (asksPages && memo) return 'مذكرة الحفظ ' + pagesLabel(BOOKLET.pages) + '، ' + lessonsLabel(totalLessons) + ' في ' + data.units.length + ' وحدات.';
    if (asksQuestions && memo) return 'مذكرة الحفظ فيها ' + questionsLabel(BOOKLET.questions) + '، ومذكرة كل وحدة فيها أسئلة الوحدة بإجاباتها.';
    if (asksLessonsN && memo) return 'مذكرة الحفظ فيها ' + lessonsLabel(totalLessons) + ' موزعة على ' + data.units.length + ' وحدات: ' +
      data.units.map(function (u) { return u.lessons.length; }).join(' / ') + '.';
    if (asksLessons && memo) {
      return 'مذكرة الحفظ ' + lessonsLabel(totalLessons) + ' على ' + data.units.length + ' وحدات: ' +
        data.units.map(function (u) { return u.name + ' — ' + lessonsList(u); }).join('، و');
    }
    if (asksPages) {
      return 'المذكرة الكاملة ' + pagesLabel(BOOKLET.pages) + '، ومذكرات الوحدات: ' +
        data.units.map(function (u) { return u.name.replace('الوحدة ', '') + ' ' + (docById[u.doc] || {}).pages; }).join(' / ') + ' صفحة.';
    }
    return null;
  }

  // ---------- كارت النتيجة ----------
  function resultCard(doc) {
    var card = el('article', 'result');
    var cover = el('div', 'result-cover');
    if (doc.cover) {
      var img = el('img');
      img.src = doc.cover;
      img.alt = 'غلاف ' + doc.title;
      img.loading = 'lazy';
      cover.appendChild(img);
    } else {
      cover.appendChild(el('span', 'cover-blank', 'PDF'));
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
    dl.href = doc.fileUrl;
    dl.setAttribute('download', '');
    var page = el('a', 'btn btn-ghost', 'صفحة الملف');
    page.href = doc.url;
    actions.appendChild(dl);
    actions.appendChild(page);
    body.appendChild(actions);
    card.appendChild(cover);
    card.appendChild(body);
    return card;
  }

  function neighbours(doc) {
    var out = [];
    if (doc.id === BOOKLET.id) {
      var first = docById[unitById[unitOrder[0]].doc];
      if (first) out.push({ label: 'ابدأ بالوحدة الأولى', doc: first });
      return out;
    }
    for (var i = 0; i < data.units.length; i++) {
      if (data.units[i].doc !== doc.id) continue;
      if (i > 0) out.push({ label: 'الوحدة اللي قبلها', doc: docById[data.units[i - 1].doc] });
      if (i < data.units.length - 1) out.push({ label: 'الوحدة اللي بعدها', doc: docById[data.units[i + 1].doc] });
      if (i === 0) out.push({ label: 'المذكرة الكاملة', doc: BOOKLET });
      break;
    }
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
          b.addEventListener('click', function () {
            addUser(n.label);
            showResult(n.doc);
          });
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

  // ---------- الأسئلة ----------
  var steps = [];
  var answers = { intent: null, unit: null };
  var pending = null;
  var asking = null;
  var preUnit = null;
  var echoUnit = false;

  function closePending() {
    if (pending && pending.grid) pending.grid.remove();
    pending = null;
    asking = null;
  }

  function intentLabel(v) {
    if (v === 'memo') return 'مذاكرة وحفظ';
    if (v === 'cram') return 'مراجعة قبل امتحان';
    return 'حل أسئلة ومراجعة';
  }
  function unitLabel(v) {
    if (v === 'all') return 'كل الوحدات';
    return unitById[v] ? unitById[v].name : v;
  }

  function askIntent() {
    return say('إيه اللي محتاجه؟').then(function () {
      paintProgress('intent');
      asking = 'intent';
      var items = [
        { value: 'memo', label: 'مذاكرة وحفظ', hint: 'مذكرة الحفظ — ' + data.units.length + ' وحدات', count: pagesLabel(BOOKLET.pages) },
        { value: 'paper', label: 'حل أسئلة ومراجعة', hint: 'أسئلة كل وحدة بإجاباتها النموذجية', count: data.units.length + ' ورقات' },
        { value: 'cram', label: 'مراجعة قبل امتحان', hint: 'ورقة الوحدة: الدروس والأسئلة', count: data.units.length + ' ورقات' },
      ];
      items.kind = 'intent';
      return choose(items);
    });
  }

  function askUnit() {
    return say('أنهي وحدة؟').then(function () {
      paintProgress('unit');
      asking = 'unit';
      var items = data.units.map(function (u) {
        var d = docById[u.doc];
        return {
          value: u.id,
          label: u.name + ' — ' + u.title,
          hint: pagesLabel(d.pages) + ' · ' + questionsLabel(u.questions),
        };
      });
      items.push({ value: 'all', label: 'كل الوحدات', hint: 'أعرض الأربع وأنا أختار' });
      items.kind = 'unit';
      return choose(items);
    });
  }

  function deliverUnit(unitId, fast) {
    if (unitId === 'all') {
      return say('دي الأربع ورقات — اختار واحدة:', fast).then(function () {
        asking = 'unit';
        var items = data.units.map(function (u) {
          var d = docById[u.doc];
          return { value: u.id, label: u.name + ' — ' + u.title, hint: pagesLabel(d.pages) + ' · ' + questionsLabel(u.questions) };
        });
        items.kind = 'unit';
        return choose(items, fast);
      }).then(function (picked) {
        steps[1] = picked;
        answers.unit = picked;
        return showResult(docById[unitById[picked].doc], fast);
      });
    }
    return showResult(docById[unitById[unitId].doc], fast);
  }

  async function run(fast) {
    log.innerHTML = '';
    answers = { intent: null, unit: null };
    pending = null;
    asking = null;
    preUnit = null;
    echoUnit = false;
    paintProgress(null);
    await say(GREETING, fast);

    var picked;
    if (steps[0]) {
      answers.intent = steps[0];
      if (!fast) addUser(intentLabel(steps[0]));
      paintProgress(null);
    } else {
      picked = await askIntent();
      if (!picked) return;
      if (picked === '__abort__') return;
      if (picked.docId) { steps = []; return showResult(docById[picked.docId], fast); }
      answers.intent = picked;
      steps[0] = picked;
      paintProgress(null);
    }

    if (preUnit) { steps[1] = preUnit; preUnit = null; }
    if (answers.intent === 'memo') return showResult(BOOKLET, fast);

    if (steps[1]) {
      answers.unit = steps[1];
      if (!fast && !echoUnit) addUser(unitLabel(steps[1]));
      echoUnit = false;
      paintProgress(null);
      return deliverUnit(answers.unit, fast);
    }
    picked = await askUnit();
    if (!picked) return;
    if (picked === '__abort__') return;
    if (picked.docId) { steps = []; return showResult(docById[picked.docId], fast); }
    answers.unit = picked;
    steps[1] = picked;
    paintProgress(null);
    return deliverUnit(answers.unit, fast);
  }

  // ---------- النص الحر ----------
  function showAllFiles() {
    asking = 'doc';
    var items = ordered.map(function (d) {
      return { value: { docId: d.id }, label: d.title, hint: pagesLabel(d.pages) + ' · ' + d.size };
    });
    items.kind = 'doc';
    return choose(items).then(function (v) {
      closePending();
      return showResult(docById[v.docId]);
    });
  }

  function handleText(raw) {
    var text = String(raw || '').trim();
    if (!text) return;
    var t = norm(text);
    if (!t) return;
    if (input) input.value = '';

    var ans = answerQuestion(t);
    if (ans) {
      addUser(text);
      say(ans);
      return;
    }

    var unitId = wantsAll(t) ? 'all' : unitFromText(t);
    var intent = intentFromText(t);

    if (pending) {
      var resolver = pending.resolve;
      if (asking === 'intent' || asking === 'doc') {
        if (!intent && unitId) intent = 'paper';
        if (intent) {
          addUser(text);
          if (unitId) { preUnit = unitId; echoUnit = true; }
          closePending();
          resolver(intent);
          return;
        }
      }
      if (asking === 'unit' && unitId) {
        addUser(text);
        closePending();
        resolver(unitId);
        return;
      }
    } else {
      if (intent === 'memo') { addUser(text); showResult(BOOKLET); return; }
      if (unitId) { addUser(text); deliverUnit(unitId); return; }
      if (intent) {
        addUser(text);
        steps = [intent];
        run(true);
        return;
      }
    }

    addUser(text);
    if (pending) { var r = pending.resolve; closePending(); r('__abort__'); }
    say('مش عندي حاجة بالاسم ده، ومش هخمّن. دي الملفات اللي عندي — أو اكتب مثلًا «الوحدة التانية» أو «الحفظ».').then(showAllFiles);
  }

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

  run(false);
})();
