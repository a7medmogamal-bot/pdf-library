// ============================================================
//  navigator.js — مساعد المكتبة
//  بيسأل: المرحلة ← المادة ← نوع الملف، وبيوصل لصفحة الملف.
//  كل حاجة بتتقرأ من #library-data اللي بيتولد من data/library.mjs
// ============================================================
(function () {
  'use strict';

  var dataEl = document.getElementById('library-data');
  var log = document.getElementById('log');
  var restartBtn = document.getElementById('restart');
  if (!dataEl || !log) return;

  var data = JSON.parse(dataEl.textContent);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stageById = {};
  var subjectById = {};
  var typeById = {};
  data.stages.forEach(function (s) { stageById[s.id] = s; });
  data.subjects.forEach(function (s) { subjectById[s.id] = s; });
  data.types.forEach(function (t) { typeById[t.id] = t; });

  // ---------- helpers ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function wait(ms) {
    return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); });
  }

  function scrollDown(node) {
    var target = node || log.lastElementChild;
    if (!target) return;
    requestAnimationFrame(function () {
      target.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  function docsFor(stage, subject, type) {
    return data.documents.filter(function (d) {
      return d.stage === stage &&
        (!subject || d.subject === subject) &&
        (!type || d.type === type);
    });
  }

  function countOf(stage, subject, type) {
    return docsFor(stage, subject, type).length;
  }

  function docById(id) {
    for (var i = 0; i < data.documents.length; i++) if (data.documents[i].id === id) return data.documents[i];
    return null;
  }

  function filesLabel(n) {
    if (n === 2) return 'ملفين';
    if (n <= 10) return n + ' ملفات';
    return n + ' ملف';
  }

  function pagesLabel(n) {
    if (!n) return 'PDF';
    if (n === 1) return 'صفحة واحدة';
    if (n === 2) return 'صفحتان';
    if (n <= 10) return n + ' صفحات';
    return n + ' صفحة';
  }

  function bdi(text) {
    var s = document.createElement('bdi');
    s.className = 'num';
    s.textContent = text;
    return s;
  }

  // ---------- conversation primitives ----------
  function addUser(text) {
    var msg = el('div', 'msg msg-user');
    var b = el('div', 'bubble', text);
    msg.appendChild(b);
    log.appendChild(msg);
    scrollDown(msg);
    return msg;
  }

  function say(text) {
    var msg = el('div', 'msg msg-bot');
    var bubble = el('div', 'bubble');
    var typing = el('span', 'typing');
    typing.appendChild(el('span'));
    typing.appendChild(el('span'));
    typing.appendChild(el('span'));
    bubble.appendChild(typing);
    msg.appendChild(bubble);
    log.appendChild(msg);
    scrollDown(msg);
    return wait(420).then(function () {
      bubble.textContent = text;
      scrollDown(msg);
    });
  }

  /**
   * items: [{value,label,hint,count,disabled}]
   * بترجع Promise بالقيمة اللي اتاختارت
   */
  function choose(items) {
    return new Promise(function (resolve) {
      var grid = el('div', 'choices');
      var buttons = [];

      items.forEach(function (item) {
        var b = el('button', 'choice');
        b.type = 'button';
        if (item.disabled) b.disabled = true;

        var main = el('span', 'choice-main');
        var label = el('span', 'choice-label', item.label);
        main.appendChild(label);
        if (item.hint) main.appendChild(el('span', 'choice-hint', item.hint));
        b.appendChild(main);

        if (item.count != null) b.appendChild(el('span', 'choice-count', String(item.count)));

        b.addEventListener('click', function () {
          if (b.disabled) return;
          buttons.forEach(function (x) { x.disabled = true; });
          b.classList.add('is-picked');
          grid.remove();
          addUser(item.label);
          resolve(item.value);
        });

        buttons.push(b);
        grid.appendChild(b);
      });

      log.appendChild(grid);
      scrollDown(grid);

      var first = buttons.filter(function (b) { return !b.disabled; })[0];
      if (first) first.focus({ preventScroll: true });
    });
  }

  // ---------- state + url ----------
  function setHash(parts) {
    var h = '#/' + parts.filter(Boolean).join('/');
    if (location.hash !== h) history.replaceState(null, '', h);
  }

  function readHash() {
    return (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  }

  var state = { stage: null, subject: null, type: null };

  // ---------- steps ----------
  function askStage(preset) {
    return say('انت في أنهي مرحلة؟').then(function () {
      if (preset && stageById[preset] && (stageById[preset].ready || countOf(preset))) {
        addUser('مرحلة ' + stageById[preset].short);
        return preset;
      }
      var opts = data.stages.map(function (s) {
        var n = countOf(s.id);
        return {
          value: s.id,
          label: 'مرحلة ' + s.short,
          hint: s.name,
          count: n ? n + ' ملف' : 'قريبًا',
          disabled: !s.ready && !n,
        };
      });
      return choose(opts);
    });
  }

  function askSubject(preset) {
    var st = stageById[state.stage];
    var opts = data.subjects
      .map(function (s) {
        return { s: s, n: countOf(state.stage, s.id) };
      })
      .filter(function (x) { return x.n > 0; });

    // مادة واحدة بس في المرحلة دي؟ مش محتاج يسأل عنها
    if (opts.length === 1 && (!preset || preset !== opts[0].s.id)) {
      return say('تمام — ' + st.short + '. مادتك هنا ' + opts[0].s.name + '، يلا نختار نوع الملف.')
        .then(function () { return opts[0].s.id; });
    }

    return say('تمام — ' + st.short + '. تحب مادة إيه؟').then(function () {
      if (preset && opts.some(function (x) { return x.s.id === preset; })) {
        addUser(subjectById[preset].name);
        return preset;
      }
      return choose(opts.map(function (x) {
        return { value: x.s.id, label: x.s.name, hint: x.s.hint, count: x.n + ' ملف' };
      }));
    });
  }

  function askType(preset) {
    var subName = subjectById[state.subject].name;
    return say('آخر سؤال: عايز إيه في ' + subName + '؟').then(function () {
      var opts = data.types
        .map(function (t) { return { t: t, n: countOf(state.stage, state.subject, t.id) }; })
        .filter(function (x) { return x.n > 0; });

      if (preset && preset === '__all') {
        addUser('كل ملفات ' + subName);
        return preset;
      }
      if (preset && opts.some(function (x) { return x.t.id === preset; })) {
        addUser(typeById[preset].name);
        return preset;
      }

      var items = opts.map(function (x) {
        return { value: x.t.id, label: x.t.name, hint: x.t.hint, count: x.n + ' ملف' };
      });
      items.push({ value: '__all', label: 'كل ملفات ' + subName, hint: 'اعرضهم كلهم وأنا أختار' });
      return choose(items);
    });
  }

  // ---------- result ----------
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
    body.appendChild(meta);

    var actions = el('div', 'result-actions');
    var open = el('a', 'btn btn-primary', 'افتح الملف');
    open.href = doc.url;
    var dl = el('a', 'btn btn-ghost', 'حمّل PDF');
    dl.href = doc.fileUrl;
    dl.setAttribute('download', '');
    actions.appendChild(open);
    actions.appendChild(dl);
    body.appendChild(actions);

    card.appendChild(cover);
    card.appendChild(body);
    return card;
  }

  function showResult(doc) {
    return say('دي اللي دورت عليها:').then(function () {
      var card = resultCard(doc);
      log.appendChild(card);
      scrollDown(card);
    });
  }

  function offerOtherTypes(available) {
    return say('بس فيه حاجات تانية في نفس المادة:').then(function () {
      return choose(available.map(function (x) {
        return { value: x.t.id, label: x.t.name, hint: x.t.hint, count: x.n + ' ملف' };
      }));
    }).then(function (picked) {
      state.type = picked;
      setHash([state.stage, state.subject, state.type]);
      return showResult(docsFor(state.stage, state.subject, picked)[0]);
    });
  }

  function askAnother() {
    return say('عايز حاجة تانية؟').then(function () {
      return choose([
        { value: 'restart', label: 'أيوه، ابدأ من الأول' },
        { value: 'all', label: 'شوف كل الملفات', hint: 'الصفحة الكاملة' },
      ]);
    }).then(function (picked) {
      if (picked === 'all') {
        window.location.href = '/pdf-library/all/';
        return null;
      }
      return run();
    });
  }

  // ---------- the flow ----------
  function run() {
    var pre = readHash();
    state = { stage: null, subject: null, type: null };

    return say('أهلاً، أنا مساعد المكتبة. هسألك سؤالين تلاتة وأوصّلك للمذكرة أو الامتحان اللي محتاجه بالظبط.')
      .then(function () { return askStage(pre[0]); })
      .then(function (stage) {
        state.stage = stage;
        setHash([state.stage]);
        return askSubject(pre[1]);
      })
      .then(function (subject) {
        state.subject = subject;
        setHash([state.stage, state.subject]);
        return askType(pre[2]);
      })
      .then(function (type) {
        state.type = type;
        setHash([state.stage, state.subject, type === '__all' ? null : type]);

        if (type === '__all') {
          var all = docsFor(state.stage, state.subject);
          return say('دي كل ملفات ' + subjectById[state.subject].name + ' — اختار واحدة:')
            .then(function () {
              return choose(all.map(function (d) {
                return { value: d.id, label: d.title, hint: d.typeName + ' · ' + pagesLabel(d.pages) };
              }));
            })
            .then(function (id) { return showResult(docById(id)); })
            .then(askAnother);
        }

        var matches = docsFor(state.stage, state.subject, type);

        if (matches.length === 0) {
          var available = data.types
            .map(function (t) { return { t: t, n: countOf(state.stage, state.subject, t.id) }; })
            .filter(function (x) { return x.n > 0; });
          if (!available.length) {
            return say('لسه مفيش ملفات في ' + subjectById[state.subject].name + ' هنا. جرّب مادة تانية من الأول.')
              .then(askAnother);
          }
          return say('لسه مفيش ' + typeById[type].name + ' في ' + subjectById[state.subject].name + ' دلوقتي.')
            .then(function () { return offerOtherTypes(available); })
            .then(askAnother);
        }

        if (matches.length === 1) {
          return showResult(matches[0]).then(askAnother);
        }

        return say('لقيت ' + filesLabel(matches.length) + ' — اختار واحدة:')
          .then(function () {
            return choose(matches.map(function (d) {
              return { value: d.id, label: d.title, hint: pagesLabel(d.pages) };
            }));
          })
          .then(function (id) { return showResult(docById(id)); })
          .then(askAnother);
      })
      .catch(function (err) {
        // ما نسيبهاش صامتة لو حصل خطأ غير متوقع
        var msg = el('div', 'msg msg-bot');
        msg.appendChild(el('div', 'bubble', 'حصلت مشكلة صغيرة. جرّب تحدّث الصفحة.'));
        log.appendChild(msg);
        if (window.console) console.error(err);
      });
  }

  restartBtn.addEventListener('click', function () {
    log.innerHTML = '';
    history.replaceState(null, '', location.pathname);
    run();
  });

  run();
})();
