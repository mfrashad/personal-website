/*
 * Hover cards: the first time a page uses a word that needs explaining, the word gets a dotted line, and a card with a plain explanation
 * opens on hover, on focus and on tap. Works on every page that loads this file and terms.css. Mark a word by hand with
 * <span data-term="gdp">the pie</span>, or let the page find it: the first match of `find` inside <main> is marked (headings, links and code are skipped).
 */
(function () {
  'use strict';
  var T = {
    'free-market': { name: 'Free market', find: /\bfree markets?\b/i, text: 'An economy where farms and businesses are privately owned. The owners set the prices, people choose their own jobs, and everyone keeps what they earn, minus some tax. Also known as capitalism.' },
    capitalism: { name: 'Capitalism', find: /\bcapitalism\b|\bcapitalist\b/i, text: 'An economy where private individuals own the businesses and keep the profit. On these pages we use it to mean the same thing as a free market.' },
    socialism: { name: 'Socialism', find: /\bsocialism\b|\bsocialist\b/i, text: 'An economy where farms and businesses are owned collectively. In our village, everything goes into a shared storehouse and the mayor decides how it gets divided. In the real world, the word covers quite a few other systems too.' },
    welfare: { name: 'Welfare state', find: /\bwelfare states?\b/i, text: 'A free market with higher taxes, where the money goes towards things like healthcare, schools and support for the poor. Sweden is the usual example.' },
    coop: { name: 'Co-op', find: /\bco-ops?\b|\bcooperatives?\b/i, text: 'A business owned by the people who work there. There is no outside owner collecting the profit, so the workers split it between themselves.' },
    mixed: { name: 'Mixed economy', find: /\bmixed econom(?:y|ies)\b/i, text: 'A country with private businesses as well as public services and taxes. In practice, that describes nearly every country on earth.' },
    gdp: { name: 'GDP, or "the pie"', find: /\bGDP\b/, text: 'Short for gross domestic product: the value of everything a country produces in a year. People call it the pie, because it is what there is to go around. A bigger pie does not tell you who gets the slices.' },
    wellbeing: { name: 'Wellbeing', find: /\bwellbeing\b/i, text: 'How well people are doing. Do they have enough food and clothes, a warm home, some rest and a bit extra? We turn that into a score from 0 to 100.' },
    incentive: { name: 'Incentive', find: /\bincentives?\b/i, text: 'A reason to do something. Getting paid more for working harder is an incentive to work harder.' },
    prices: { name: 'What prices tell you', find: /\bprice information\b|\ba rising price\b/i, text: 'When bread gets more expensive, bakers can tell that people want more of it, so they bake more. Nobody has to order them to, because the price already carries the message.' },
    manna: { name: 'Manna', find: /\bManna\b/, text: 'A story by Marshall Brain in which computers keep track of what everyone does. It describes two societies that are run this way: one is a nightmare, and the other is close to paradise.' },
    benevolent: { name: 'Benevolent', find: /\bbenevolent\b/i, text: 'Well-meaning. A benevolent ruler uses their power for the good of everyone, and not for themselves.' },
    ussr: { name: 'The USSR', find: /\bUSSR\b|\bSoviet Union\b/, text: 'The Soviet Union, which existed from 1922 to 1991. The state owned nearly everything, and a small group at the top held most of the power.' },
    dictator: { name: 'Dictator', find: /\bdictators?(?:hip)?\b/i, text: 'A ruler with near-total power, who cannot be voted out.' },
    capture: { name: 'Captured state', find: /\bstate[- ]capture\b|\bcaptured (?:state|country|government|town|world)s?\b/i, text: 'A government whose institutions have been bought. The judges, the police and the press are supposed to stop a corrupt ruler, but they work for that ruler, so nobody does.' },
    checks: { name: 'Checks on power', find: /\bchecks and balances\b|\bchecks\b(?= (?:on|work|fail|are the people)\b)/i, text: 'People and institutions that can say no to a ruler, such as courts that can remove them, reporters who can expose them, and voters who can vote them out.' },
    impeach: { name: 'Impeach', find: /\bimpeach(?:ed|ment)?\b/i, text: 'To formally accuse a ruler of wrongdoing while they are still in office, which can end with them being removed.' },
    commons: { name: 'Commons', find: /\bcommons\b|\bshared resources?\b/i, text: 'Something that everyone can use and nobody owns, like a forest or the sea. If everyone takes as much as they can, there is soon nothing left for anyone.' },
    gini: { name: 'Gini', find: /\bGini\b/, text: 'A measure of how unequal a country is. At 0, everyone has the same. At 1, one person has everything.' },
    agent: { name: 'AI agent', find: /\bAI agents?\b|\bLLM agents?\b/, text: 'An AI that does more than chat. It gets put in a situation, decides what to do, and then has to deal with the consequences.' },
    llm: { name: 'LLM', find: /\bLLMs?\b/, text: 'Short for large language model, which is the kind of AI that people chat with, like Claude, Gemini or ChatGPT.' },
    prompt: { name: 'Prompt', find: /\bprompts?\b/i, text: 'The text that an AI is given to read before it answers.' },
    seed: { name: 'Seed', find: /\bseeds?\b/i, text: 'A number that fixes all the luck in a simulation, such as the weather, who is good at what, and who falls ill. Two versions with the same seed get the same luck, so they can be compared fairly.' },
    pilot: { name: 'Pilot', find: /\bpilots?\b/i, text: 'A small trial run to check that an experiment works. It is too small to answer the question.' },
    lock: { name: 'Pre-registration', find: /\bpre-?regist(?:ered|ration)\b/i, text: 'Writing down the question, the predictions and what would confirm them before running the experiment. That way, nobody can move the goalposts afterwards.' },
    range: { name: '95% range', find: /\b95% (?:range|interval)\b/, text: 'We only test a limited number of worlds, so our result is always a bit off. This is the range that most likely contains the true value.' },
    race: { name: 'AI race', find: /\bAI race\b/, text: 'Companies or countries competing to be the first to build a very capable AI. The worry is that whoever slows down to make it safe loses.' },
    rsi: { name: 'AI that builds AI', find: /\brecursive self-improvement\b|\bRSI\b|\bAI that builds AI\b/, text: 'An AI that helps to build a better AI, which then helps to build an even better one. Researchers call this recursive self-improvement, and worry that progress could get very fast.' },
    freerider: { name: 'Free rider', find: /\bfree[- ]rid(?:er|ers|ing|e)\b/i, text: 'Someone who enjoys the benefits without doing their part, like the one who does nothing in a group project and still gets the same grade.' },
    ubi: { name: 'Universal basic income (UBI)', find: /\buniversal basic income\b|\bUBI\b|\bbasic income\b/i, text: 'Everyone gets the same amount of money on a regular basis, whether they work or not, and can spend it on whatever they like.' },
    ubs: { name: 'Universal basic services (UBS)', find: /\buniversal basic services\b|\bUBS\b|\bbasic services\b/i, text: 'Everyone gets the basics for free, such as food, housing, transport or healthcare, instead of money to buy them with.' },
    safety: { name: 'AI safety', find: /\bAI safety\b/, text: 'Research on how to make sure that powerful AI does what people want, that people can still correct it when it does not, and that society can cope with what it changes.' },
    postai: { name: 'Post-AI economics', find: /\bpost-AI econom(?:ics|y)\b/i, text: 'The question of how an economy should work once AI and robots can do most of the jobs. Who owns them, who gets the money, and what does everyone else live on?' },
    will: { name: 'Political will', find: /\bpolitical will\b/i, text: 'When enough voters and politicians care about a problem to actually do something about it. Plenty of problems have a known solution and no political will.' },
    agi: { name: 'AGI', find: /\bAGI\b/, text: 'Short for artificial general intelligence: an AI that can do pretty much any task that a person can do. It does not exist yet, and experts disagree about when it will.' },
    disempowerment: { name: 'Gradual disempowerment', find: /\bgradual disempowerment\b/i, text: 'The idea that people could slowly lose their say in how society works, because AI takes over the work, the decisions and the culture that used to depend on us.' },
    oversight: { name: 'Oversight', find: /\boversight\b/i, text: 'Whether people can still see what a powerful AI is doing, and stop or correct it when something goes wrong.' },
    alignment: { name: 'Alignment', find: /\balignment\b|\bmisaligned\b/i, text: 'Whether an AI actually wants what the people using it want.' }
  };
  var card, open = null, timer;
  function make() {
    card = document.createElement('div'); card.className = 'termcard'; card.id = 'termcard'; card.setAttribute('role', 'tooltip'); card.hidden = true; document.body.appendChild(card);
    card.addEventListener('mouseenter', function () { clearTimeout(timer); }); card.addEventListener('mouseleave', later);
  }
  function show(el) {
    var t = T[el.getAttribute('data-term')]; if (!t) return; if (!card) make(); clearTimeout(timer); if (open && open !== el) hide();
    card.textContent = ''; var b = document.createElement('b'); b.textContent = t.name; card.appendChild(b); card.appendChild(document.createTextNode(t.text));
    card.hidden = false; open = el; el.setAttribute('aria-describedby', 'termcard'); var r = el.getClientRects()[0] || el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, vw = document.documentElement.clientWidth;
    card.style.left = Math.max(10, Math.min(vw - w - 10, r.left + r.width / 2 - w / 2)) + window.scrollX + 'px'; card.style.top = (r.top > h + 14 ? r.top - h - 9 : r.bottom + 9) + window.scrollY + 'px';
  }
  function hide() { if (card) card.hidden = true; if (open) open.removeAttribute('aria-describedby'); open = null; }
  function later() { clearTimeout(timer); timer = setTimeout(hide, 160); }
  function arm(el) {
    el.classList.add('term'); el.tabIndex = 0; el.addEventListener('mouseenter', function () { show(el); }); el.addEventListener('mouseleave', later); el.addEventListener('focus', function () { show(el); }); el.addEventListener('blur', later);
    el.addEventListener('click', function (e) { e.preventDefault(); show(el); });
  }
  var SKIP = 'a,button,pre,code,h1,h2,h3,h4,summary,label,svg,script,style,textarea,select,.menu,.src,.eyebrow,.no-terms,figcaption,figure:not(.menu) .cap,[data-term],thead,nav,.byline,.series,.mtoc,.w-legend,.note';
  function find(root) {
    var seen = {}, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    root.querySelectorAll('[data-term]').forEach(function (el) { seen[el.getAttribute('data-term')] = 1; });
    while ((n = w.nextNode())) if (n.nodeValue.trim().length > 2 && !n.parentElement.closest(SKIP)) list.push(n);
    list.forEach(function (node) {
      for (var guard = 0; guard < 6; guard++) {
        var best = null; Object.keys(T).forEach(function (id) { if (seen[id]) return; var m = T[id].find.exec(node.nodeValue); if (m && (!best || m.index < best.i)) best = { id: id, i: m.index, l: m[0].length }; }); if (!best) return;
        seen[best.id] = 1; var mid = node.splitText(best.i), rest = mid.splitText(best.l), s = document.createElement('span'); s.setAttribute('data-term', best.id); mid.parentNode.replaceChild(s, mid); s.appendChild(mid); node = rest;
      }
    });
  }
  function start() {
    var root = document.querySelector('main') || document.body; if (!document.body.hasAttribute('data-no-auto-terms')) find(root); document.querySelectorAll('[data-term]').forEach(arm);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); }); document.addEventListener('click', function (e) { if (open && !e.target.closest('.term,.termcard')) hide(); });
    document.querySelectorAll('[data-glossary]').forEach(function (box) { box.getAttribute('data-glossary').split(/\s+/).forEach(function (id) { var t = T[id]; if (!t) return; var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = t.name; dd.textContent = t.text; box.appendChild(dt); box.appendChild(dd); }); });
  }
  window.AITerms = T; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
