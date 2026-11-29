// "Life: molecule -> human" tab. One connected view across the levels of organisation, a cell family tree,
// an embryology timeline, and DNA -> biomolecules. Data: /rt/life/life.json (tools/life_build.py). Every sentence
// is quoted from a named open chapter (OpenStax CC BY-NC-SA, StatPearls CC BY-NC-ND); cell names/IDs from the
// Cell Ontology (CC BY 4.0). Nothing is written by a model. Education and research only; not medical advice.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KIND = { totipotent: '#ff9e64', pluripotent: '#f7768e', 'germ layer': '#bb9af7', 'multipotent stem': '#7dcfff', progenitor: '#7aa2f7', cell: '#9ece6a' };

function quoteHtml(q) {
  if (!q) return '';
  return `<blockquote class="life-q">“${esc(q.quote)}”<cite>${esc(q.src)}${q.section ? ' · ' + esc(q.section) : ''} · ${esc(q.licence)}</cite></blockquote>`;
}

function levels(D) {
  return `<section class="card life-sec" id="life-levels"><div class="card-h"><h2>🪜 Levels of organisation</h2><small>molecule → organism</small></div>
    <p class="fine">A human is built in nested levels: each level is made of the one below it and does something the parts alone cannot. Tap a level for what it is, what it needs, and what it is built from — each sentence quoted from its source.</p>
    <div class="life-ladder">${D.levels.map((l, i) => `<button class="life-rung" data-rung="${i}" style="--c:${['#7dcfff', '#7aa2f7', '#9ece6a', '#73daca', '#e0af68', '#ff9e64', '#f7768e'][i]}">
      <span class="life-ic">${l.icon}</span><b>${esc(l.label)}</b></button>${i < D.levels.length - 1 ? '<span class="life-up">↑</span>' : ''}`).join('')}</div>
    <div id="life-rung-detail" class="life-detail"></div></section>`;
}

function treeSvg(D) {
  // columns by depth from the root; rows packed per column. Lines drawn parent -> child.
  const byId = Object.fromEntries(D.tree.map((n) => [n.id, { ...n, children: [] }]));
  D.tree.forEach((n) => { if (n.parent && byId[n.parent]) byId[n.parent].children.push(byId[n.id]); });
  const roots = D.tree.filter((n) => !n.parent).map((n) => byId[n.id]);
  const depth = (n, d = 0) => { n.d = d; let leaves = 0; if (!n.children.length) { n.row = rowCount[d] = (rowCount[d] || 0); return 1; } n.children.forEach((c) => { leaves += depth(c, d + 1); }); n.row = n.children.reduce((a, c) => a + c.row, 0) / n.children.length; return leaves; };
  const rowCount = {}; let leafY = 0;
  const assignLeaf = (n) => { if (!n.children.length) { n.row = leafY++; } else { n.children.forEach(assignLeaf); n.row = (n.children[0].row + n.children[n.children.length - 1].row) / 2; } };
  roots.forEach((r) => { depth(r); });
  leafY = 0; roots.forEach(assignLeaf);
  const COLW = 190, ROWH = 54, R = 9; const maxD = Math.max(...D.tree.map((n) => n.d || 0));
  const W = (maxD + 1) * COLW + 40, H = leafY * ROWH + 30;
  const X = (n) => 20 + n.d * COLW, Y = (n) => 20 + n.row * ROWH;
  const nodes = Object.values(byId), lines = [];
  nodes.forEach((n) => n.children.forEach((c) => lines.push(`<path d="M${X(n) + 70} ${Y(n)} C${X(n) + 130} ${Y(n)}, ${X(c) - 60} ${Y(c)}, ${X(c)} ${Y(c)}" class="life-edge"/>`)));
  const dots = nodes.map((n) => `<g class="life-node" data-node="${n.id}" transform="translate(${X(n)},${Y(n)})">
    <circle r="${R}" fill="${KIND[n.kind] || '#9ece6a'}"/><text x="${R + 6}" y="4">${esc(n.name)}</text></g>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="life-tree-svg" role="img" aria-label="Cell family tree">${lines.join('')}${dots}</svg>`;
}

function tree(D) {
  return `<section class="card life-sec" id="life-tree"><div class="card-h"><h2>🌳 Cell family tree</h2><small>one stem cell → every cell type</small></div>
    <p class="fine">From one fertilised cell, divisions branch into the three germ layers and then into every specialised cell. Colours mark potency: <span class="life-k" style="--c:#ff9e64">totipotent</span> <span class="life-k" style="--c:#f7768e">pluripotent</span> <span class="life-k" style="--c:#bb9af7">germ layer</span> <span class="life-k" style="--c:#7dcfff">stem</span> <span class="life-k" style="--c:#7aa2f7">progenitor</span> <span class="life-k" style="--c:#9ece6a">specialised cell</span>. Tap a node. Cell names and IDs are from the Cell Ontology; this is a sourced teaching subset, not every one of the body's ~200 cell types.</p>
    <div class="life-tree-wrap">${treeSvg(D)}</div>
    <div id="life-node-detail" class="life-detail"></div></section>`;
}

function embryo(D) {
  return `<section class="card life-sec" id="life-embryo"><div class="card-h"><h2>🥚 Embryology timeline</h2><small>fertilisation → organs</small></div>
    <p class="fine">How those divisions build an embryo, step by step. Each line is quoted from a StatPearls Embryology chapter.</p>
    <ol class="life-timeline">${D.embryo.map((e) => `<li><span class="life-when">${esc(e.when)}</span><div><b>${esc(e.title)}</b>${quoteHtml(e.quote)}</div></li>`).join('')}</ol>
    <h3>The three germ layers</h3><p class="fine">At gastrulation the embryo forms three layers; everything in the body comes from one of them.</p>
    <div class="ext-grid">${D.germ.map((g) => `<div class="ext-card"><b>${esc(g.layer)}</b>${quoteHtml(g.quote)}</div>`).join('')}</div></section>`;
}

function dna(D) {
  return `<section class="card life-sec" id="life-dna"><div class="card-h"><h2>🧬 DNA → the molecules of the body</h2><small>one genome, every building block</small></div>
    <p class="fine">The same DNA is read to build proteins, and to run the pathways that make carbohydrates, fats, nucleic acids and blood cells. Each line quoted from its source.</p>
    <div class="ext-grid">${D.dna.map((x) => `<div class="ext-card"><b>${esc(x.icon)} ${esc(x.class)}</b>${quoteHtml(x.quote)}</div>`).join('')}</div></section>`;
}

export async function startLife() {
  const host = document.querySelector('#life-body'); if (!host || host.dataset.ok) return;
  const D = await fetch('/meridian-4D/rt/life/life.json').then((r) => r.json()).catch(() => null);
  if (!D) { host.innerHTML = '<p class="muted">Life data not available.</p>'; return; }
  host.dataset.ok = '1';
  host.innerHTML = `<div class="life-head"><h1>Life: from a molecule to a human</h1>
    <p class="fine">One connected picture, basic to advanced: the levels a body is built in, the family tree of its cells, how an embryo forms, and how one genome makes every kind of molecule. Sources read ${esc(D.checked)}. Every sentence is quoted — ${esc(D.sources.library)}; cell names ${esc(D.sources.cell_ontology)}. Education and research only, not medical advice.</p>
    <nav class="life-nav">${[['life-levels', 'Levels'], ['life-tree', 'Cell tree'], ['life-embryo', 'Embryology'], ['life-dna', 'DNA → molecules']].map(([id, n]) => `<a href="#life/${id}">${n}</a>`).join('')}</nav></div>
    ${levels(D)}${tree(D)}${embryo(D)}${dna(D)}`;

  const ld = host.querySelector('#life-rung-detail');
  host.querySelectorAll('.life-rung').forEach((b) => (b.onclick = () => {
    host.querySelectorAll('.life-rung').forEach((x) => x.classList.toggle('on', x === b));
    const l = D.levels[+b.dataset.rung];
    ld.innerHTML = `<h3>${l.icon} ${esc(l.label)}</h3><p class="fine muted">What it is</p>${quoteHtml(l.define)}
      <p class="fine muted">What it needs</p>${quoteHtml(l.needs)}<p class="fine muted">What it is built from</p>${quoteHtml(l.source)}`;
    ld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }));
  host.querySelector('.life-rung')?.click();

  const nd = host.querySelector('#life-node-detail');
  const nodeMap = Object.fromEntries(D.tree.map((n) => [n.id, n]));
  host.querySelectorAll('.life-node').forEach((g) => (g.onclick = () => {
    host.querySelectorAll('.life-node').forEach((x) => x.classList.toggle('sel', x === g));
    const n = nodeMap[g.dataset.node];
    nd.innerHTML = `<h3>${esc(n.name)} <small class="muted">${esc(n.kind)}${n.cl ? ' · ' + esc(n.cl) : ''}</small></h3>${quoteHtml(n.quote)}
      ${n.cl ? `<p class="fine"><a href="https://www.ebi.ac.uk/ols4/ontologies/cl/classes?obo_id=${esc(n.cl)}" target="_blank" rel="noopener noreferrer">${esc(n.cl)} in the Cell Ontology ↗</a></p>` : ''}`;
    nd.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }));

  if (location.hash.startsWith('#life/')) host.querySelector(`#${CSS.escape(location.hash.slice(6))}`)?.scrollIntoView();
}
