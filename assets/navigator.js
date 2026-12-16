// ============================================================
//  navigator.js — مساعد المكتبة
//  بيسأل سؤالين بالكتير: مادة إيه، وبعدها إيه اللي جواها.
//  كل حاجة بتتقرأ من #library-data اللي بيتولد من data/library.mjs،
//  فالمواد والوحدات وكلماتها بتيجي من الداتا — مش من الكود.
//  مفيش تخمين: اللي مش في البيانات بيقول مش عنده ويوري القايمة.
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
  var subjectById = {};
  var docById = {};
  var unitById = {};
  data.documents.forEach(function (d) { docById[d.id] = d; });
  subjects.forEach(function (s) {
    subjectById[s.id] = s;
    s.units = (s.units || []).filter(function (u) { return docById[u.doc]; });
    s.units.forEach(function (u) { u.subject = s.id; unitById[u.id] = u; });
    s.booklet = null;
    data.documents.forEach(function (d) {
      if (d.subject === s.id && !d.unitId) s.booklet = d;
    });
  });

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
  function unitsLabel(n) {
    if (n === 1) return 'وحدة واحدة';
    if (n === 2) return 'وحدتين';
    if (n <= 10) return n + ' وحدات';
    return n + ' وحدة';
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
    for (var i = 0; i < list.length; i++) if (list[i] && t.indexOf(norm(list[i])) !== -1) return true;
    return false;
  }
  function matchesWord(t, w) {
    var n = norm(w);
    if (!n) return false;
    if (/^[0-9]+$/.test(n)) return new RegExp('(^| )' + n + '( |$)').test(t);
    return t.indexOf(n) !== -1;
  }

  // المادة من كلماتها اللي في الداتا
  function subjectFromText(t) {
    for (var i = 0; i < subjects.length; i++) {
      var s = subjects[i];
      var words = [s.name, s.short].concat(s.aliases || []);
      for (var j = 0; j < words.length; j++) if (matchesWord(t, words[j])) return s.id;
    }
    return null;
  }

  // الوحدة من كلماتها اللي في الداتا، جوّه المادة لو اتحددت
  function unitFromText(t, subjectId) {
    var pool = subjectId ? (subjectById[subjectId] || {}).units || [] : allUnits();
    for (var i = 0; i < pool.length; i++) {
      var u = pool[i];
      var words = [u.name].concat(u.aliases || []);
      for (var j = 0; j < words.length; j++) {
        if (matchesWord(t, words[j])) return u;
      }
    }
    return null;
  }
  function unitsMatching(t) {
    var out = [];
    subjects.forEach(function (s) {
      s.units.forEach(function (u) {
        var words = [u.name].concat(u.aliases || []);
        for (var i = 0; i < words.length; i++) {
          if (matchesWord(t, words[i])) { out.push(u); return; }
        }
      });
    });
    return out;
  }
  function allUnits() {
    var out = [];
    subjects.forEach(function (s) { s.units.forEach(function (u) { out.push(u); }); });
    return out;
  }
  function wantsAll(t) {
    return hasAny(t, ['كلهم', 'كل الوحدات', 'الوحدات كلها', 'كل حاجه', 'كل الملفات', 'الكل', 'المذكره الكامله']);
  }
  var PAPER_WORDS = ['سؤال', 'سوال', 'اسئله', 'اساله', 'حل', 'حلول', 'اجابه', 'اجابات', 'امتحان', 'اختبار',
    'تقييم', 'تمارين', 'تدريب', 'مراجعه', 'راجع', 'راجعه', 'ورقه', 'ورق'];
  var MEMO_WORDS = ['مذاكره', 'ذاكره', 'ذاكر', 'حفظ', 'احفظ', 'الحفظ', 'مذكره', 'المذكره', 'ملخص', 'الملخص', 'كتاب', 'الكتاب', 'الكامله'];

  // ---------- رسائل المساعد ----------
  var GREETING = 'أهلاً، أنا مساعد المكتبة. سؤالين بالكتير: مادة إيه، وبعدها إيه اللي جواها. اكتب أو اختار.';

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
    return wait(340).then(function () { bubble.textContent = text; scrollDown(msg); return msg; });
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

  // ---------- شريط الخطوات ----------
  function paintProgress(now) {
    if (!prog) return;
    prog.innerHTML = '';
    var one = subjects.length > 1;
    var list = one
      ? [
          { n: '١', label: 'المادة', done: !!answers.subject, now: now === 'subject' },
          { n: '٢', label: 'اللي جواها', done: !!answers.item, now: now === 'item' },
        ]
      : [{ n: '١', label: 'اللي جواها', done: !!answers.item, now: now === 'item' }];
    list.forEach(function (s) {
      var c = el('span', 'prog-step' + (s.done ? ' is-done' : '') + (s.now ? ' is-now' : ''));
      c.appendChild(el('span', 'prog-n', s.n));
      c.appendChild(el('span', 'prog-t', s.label));
      prog.appendChild(c);
    });
    if (backBtn) backBtn.hidden = steps.length === 0;
  }

  // ---------- أسئلة المحتوى (من الداتا، مش تخمين) ----------
  function unitLine(u) { return u.name + ' — ' + u.title; }
  function lessonsList(u) {
    return (u.lessons || []).map(function (l) { return l.title; }).join(' · ');
  }
  function answerQuestion(t) {
    if (!hasAny(t, ['كام', 'عدد', 'ايه', 'انهي', 'محتويات', 'ايه اللي'])) return null;
    if (hasAny(t, ['كام ملف', 'عدد الملفات'])) {
      return 'المكتبة فيها ' + data.documents.length + ' مذكرات في ' + subjects.length + ' مواد: ' +
        subjects.map(function (s) { return s.name + ' (' + s.count + ')'; }).join('، ') + '.';
    }

    var subjectId = subjectFromText(t) || answers.subject;
    var unit = unitFromText(t, subjectId || null);
    if (!unit && !subjectId) return null;
    var subject = subjectId ? subjectById[subjectId] : null;
    if (unit) subject = subjectById[unit.subject];
    var doc = unit ? docById[unit.doc] : null;

    var asksLessons = hasAny(t, ['الدروس', 'دروس', 'درس']) && hasAny(t, ['ايه', 'انهي', 'محتويات', 'اسامي', 'اسم']);
    var asksLessonsN = hasAny(t, ['كام درس', 'عدد الدروس']);
    var asksPages = hasAny(t, ['صفحه', 'صفحات']);
    var asksQuestions = hasAny(t, ['سؤال', 'سوال', 'اسئله', 'اساله']);
    var memo = hasAny(t, MEMO_WORDS);

    if (unit) {
      if (asksPages) return subject.name + ' · ' + unitLine(unit) + ' — ' + pagesLabel(doc.pages) +
        (unit.questions ? '، ' + questionsLabel(unit.questions) + ' بإجاباتها.' : '.');
      if (asksQuestions) {
        if (!unit.questions) {
          return subject.name + ' · ' + unitLine(unit) + ': المذكرة مش بتطبع عدد أسئلة للوحدة. دروسها: ' + lessonsList(unit) + '.';
        }
        return subject.name + ' · ' + unitLine(unit) + ' فيها ' + questionsLabel(unit.questions) +
          '، كلهم بإجابة نموذجية في نفس الملف.';
      }
      if (asksLessonsN) return subject.name + ' · ' + unitLine(unit) + ' فيها ' + lessonsLabel(unit.lessons.length) + '.';
      if (asksLessons) return subject.name + ' · ' + unitLine(unit) + ' — ' + lessonsLabel(unit.lessons.length) + ': ' + lessonsList(unit) + '.';
      return null;
    }

    // سؤال على مستوى المادة
    var booklet = subject.booklet;
    var totalLessons = subject.units.reduce(function (n, u) { return n + (u.lessons || []).length; }, 0);
    if (asksPages && memo && booklet) return subject.name + ' — ' + booklet.title + ': ' + pagesLabel(booklet.pages) + '.';
    if (asksQuestions && memo && booklet) {
      if (!booklet.questions) return subject.name + ' — ' + booklet.title + ' مش بتطبع عدد أسئلة كلي؛ فيها ' + pagesLabel(booklet.pages) + '.';
      return subject.name + ' — ' + booklet.title + ' فيها ' + questionsLabel(booklet.questions) + '.';
    }
    if (asksLessonsN && memo) return subject.name + ' فيها ' + lessonsLabel(totalLessons) + ' على ' + unitsLabel(subject.units.length) + '.';
    if (asksLessons && memo && totalLessons) {
      return subject.name + ' — ' + lessonsLabel(totalLessons) + ' على ' + unitsLabel(subject.units.length) + ': ' +
        subject.units.map(function (u) { return u.name + ' (' + (u.lessons || []).length + ')'; }).join('، ');
    }
    if (asksPages && booklet) return subject.name + ' — المذكرة الكاملة ' + pagesLabel(booklet.pages) + '، ومذكرات الوحدات: ' +
      subject.units.map(function (u) { return u.name.replace('الوحدة ', '') + ' ' + docById[u.doc].pages; }).join(' / ') + ' صفحة.';
    if (asksLessons || asksLessonsN) {
      return subject.name + ' فيها ' + unitsLabel(subject.units.length) + ': ' +
        subject.units.map(function (u) { return u.name + ' — ' + u.title; }).join('، ') + '.';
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

  // الحركة الجوّا: من الوحدة للوحدة اللي جنبها في نفس المادة بس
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
        return {
          value: s.id,
          label: s.name,
          hint: s.blurb || s.hint || '',
          count: s.count + ' ملف',
        };
      });
      items.kind = 'subject';
      return choose(items);
    });
  }

  function askItem(subjectId) {
    var s = subjectById[subjectId];
    return say('إيه اللي محتاجه في ' + s.name + '؟').then(function () {
      paintProgress('item');
      asking = 'item';
      var items = [];
      if (s.booklet) {
        items.push({
          value: 'booklet',
          label: 'المذكرة الكاملة',
          hint: s.booklet.title,
          count: pagesLabel(s.booklet.pages),
        });
      }
      s.units.forEach(function (u) {
        items.push({
          value: u.id,
          label: u.name + ' — ' + u.title,
          hint: pagesLabel(docById[u.doc].pages) + (u.questions ? ' · ' + questionsLabel(u.questions) : ''),
        });
      });
      items.push({ value: 'all', label: 'كل ملفات ' + s.name, hint: 'أعرضهم وأنا أختار' });
      items.kind = 'item';
      return choose(items);
    });
  }

  function deliverItem(subjectId, itemValue, fast) {
    var s = subjectById[subjectId];
    if (itemValue === 'all') {
      return say('دي كل ملفات ' + s.name + ' — اختار واحدة:', fast).then(function () {
        asking = 'item';
        var items = data.documents.filter(function (d) { return d.subject === subjectId; }).map(function (d) {
          return { value: d.id, label: d.title, hint: pagesLabel(d.pages) + ' · ' + d.size };
        });
        items.kind = 'item';
        return choose(items, fast);
      }).then(function (docId) {
        return showResult(docById[docId], fast);
      });
    }
    if (itemValue === 'booklet') {
      return s.booklet ? showResult(s.booklet, fast) : askItem(subjectId);
    }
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

  // ---------- النص الحر ----------
  function showAllFiles() {
    asking = 'doc';
    var items = data.documents.map(function (d) {
      return { value: { docId: d.id }, label: d.title, hint: d.subjectName + ' · ' + pagesLabel(d.pages) };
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
    if (ans) { addUser(text); say(ans); return; }

    var subjectId = subjectFromText(t);
    // وحدة من غير مادة، وموجودة في أكتر من مادة؟ نسأل المادة بدل ما نخمّن
    if (!subjectId && !answers.subject && subjects.length > 1) {
      var hits = unitsMatching(t);
      var distinct = {};
      hits.forEach(function (u) { distinct[u.subject] = 1; });
      if (Object.keys(distinct).length > 1) {
        addUser(text);
        say('الوحدة دي موجودة في أكتر من مادة — أنهي مادة؟');
        return;
      }
    }
    var unit = unitFromText(t, subjectId || answers.subject || null);
    if (unit && !subjectId) subjectId = unit.subject;
    var memo = hasAny(t, MEMO_WORDS);
    var all = wantsAll(t);

    // لو في سؤال مفتوح، نجاوب عليه
    if (pending) {
      var resolver = pending.resolve;
      if (asking === 'subject' && subjectId) {
        addUser(text);
        if (unit) preItem = unit.id;
        else if (memo) preItem = 'booklet';
        else if (all) preItem = 'all';
        closePending();
        resolver(subjectId);
        return;
      }
      if ((asking === 'item' || asking === 'doc') && (unit || memo || all)) {
        addUser(text);
        if (subjectId && subjectId !== answers.subject) preSubject = subjectId;
        if (unit) preItem = unit.id;
        closePending();
        resolver(unit ? unit.id : (memo ? 'booklet' : 'all'));
        return;
      }
    } else {
      if (subjectId && (unit || memo || all || !pending)) {
        addUser(text);
        steps = [subjectId];
        if (unit) steps[1] = unit.id;
        else if (memo) steps[1] = 'booklet';
        else if (all) steps[1] = 'all';
        run(true);
        return;
      }
    }

    addUser(text);
    if (pending) { var r = pending.resolve; closePending(); r('__abort__'); }
    say('مش عندي حاجة بالاسم ده، ومش هخمّن. دي الملفات اللي عندي — أو اكتب مثلًا «التاريخ» أو «الوحدة التانية».').then(showAllFiles);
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
