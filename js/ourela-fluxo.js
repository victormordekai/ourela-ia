/* =========================================================
   OURELA-IA · animações das sections #mesa, #como-funciona e #escada
   V001.0.0 · 30.11.2026 · VMORDEKAI-IA
   - Sem bibliotecas: SVG + requestAnimationFrame.
   - Cada cena só anda quando está visível na tela (economiza bateria).
   - prefers-reduced-motion: mostra o estado final, parado.
   Estilos: css/ourela-fluxo.css
   ========================================================= */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const REDUZIR = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;

  function el(tag, attrs = {}, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }

  function gradiente(svg, id) {
    const defs = el('defs', {}, svg);
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    el('stop', { offset: '0%', 'stop-color': '#8a4826' }, g);
    el('stop', { offset: '100%', 'stop-color': '#e0a477' }, g);
  }

  function simboloAgente(parent, cls, raio = 13) {
    const g = el('g', { class: cls }, parent);
    el('circle', { r: raio, class: 'fx-body' }, g);
    const d = raio * .45;
    el('path', { d: `M0 ${-d} L${d} 0 L0 ${d} L${-d} 0 Z`, fill: '#fff' }, g);
    return g;
  }

  /* relógio da cena: anda só quando a section está visível */
  /* Interação no quadro (.anim-quadro dentro da section):
     - movimento normal: segurar o mouse ou o dedo pausa; soltar retoma.
     - movimento reduzido (preferência do sistema): cada toque, clique
       ou Enter avança um passo da animação.                          */
  function relogio(raiz) {
    const s = { visivel: false, fila: [], geracao: 0, segurado: false, toques: [] };
    const quadro = raiz.querySelector('.anim-quadro');
    const libera = () => { if (s.visivel && !s.segurado) s.fila.splice(0).forEach(f => f()); };
    s.nova = () => { s.toques.length = 0; return ++s.geracao; };
    s.passo = () => REDUZIR ? new Promise(res => s.toques.push(res)) : Promise.resolve();
    if (quadro) {
      quadro.tabIndex = 0;
      const dica = document.createElement('span');
      dica.className = 'anim-dica';
      dica.textContent = REDUZIR ? 'Toque no quadro para avançar' : 'Segure para pausar';
      quadro.appendChild(dica);
      quadro.setAttribute('aria-label', REDUZIR ? 'Animação: toque ou pressione Enter para avançar' : 'Animação: segure para pausar, ou pressione Enter');
      const pausa = v => { s.segurado = v; quadro.classList.toggle('is-paused', v); dica.textContent = v ? 'Pausado · solte para continuar' : 'Segure para pausar'; if (!v) libera(); };
      const avanca = () => { const f = s.toques.shift(); if (f) f(); };
      if (REDUZIR) {
        quadro.addEventListener('click', avanca);
      } else {
        quadro.addEventListener('pointerdown', e => { if (e.button === 0) pausa(true); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => quadro.addEventListener(ev, () => pausa(false)));
      }
      quadro.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        REDUZIR ? avanca() : pausa(!s.segurado);
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        s.visivel = es[0].isIntersecting;
        libera();
      }, { threshold: .15 }).observe(raiz);
    } else s.visivel = true;
    s.quadro = () => new Promise(res => {
      const vai = () => requestAnimationFrame(res);
      s.visivel && !s.segurado ? vai() : s.fila.push(vai);
    });
    s.tween = async (ms, fn, curva = ease) => {
      let passado = 0, antes = await s.quadro();
      while (passado < ms) {
        const agora = await s.quadro();
        passado += Math.min(agora - antes, 50);
        antes = agora;
        fn(curva(Math.min(passado / ms, 1)));
      }
    };
    s.espera = ms => s.tween(ms, () => {}, t => t);
    return s;
  }

  /* =======================================================
     02 · A MESA DESCONECTADA
     ======================================================= */
  function cenaMesa() {
    const raiz = document.querySelector('#mesa');
    if (!raiz) return;
    const palco = raiz.querySelector('.mx-svg');
    const botoes = raiz.querySelectorAll('.mx-toggle button');
    const legenda = raiz.querySelector('.mx-caption');
    const [boxA, boxB] = raiz.querySelectorAll('.mx-counters > div');
    const r = relogio(raiz);

    const lugares = [
      { papel: 'Comercial', ia: 'usa Claude', x: 320, y: 52 },
      { papel: 'PCP', ia: 'usa ChatGPT', x: 548, y: 210 },
      { papel: 'Modelagem', ia: 'usa Gemini', x: 320, y: 368 },
      { papel: 'Gerência', ia: 'usa outra IA', x: 92, y: 210 },
    ];
    const HUB = { x: 320, y: 210 };

    const svg = el('svg', { viewBox: '0 0 640 420', role: 'img', 'aria-labelledby': 'mx-titulo' }, palco);
    el('title', { id: 'mx-titulo' }, svg).textContent =
      'Quatro pessoas na mesma mesa, cada uma usando uma IA diferente. Sem a OURELA-IA, a informação não passa de uma para outra. Com a OURELA-IA no centro, a informação chega a quem precisa e fica registrada.';
    el('ellipse', { cx: 320, cy: 210, rx: 160, ry: 100, class: 'mx-table' }, svg);
    lugares.forEach(l => el('line', { x1: l.x, y1: l.y, x2: HUB.x, y2: HUB.y, class: 'mx-wire' }, svg));
    const camadaPontos = el('g', {}, svg);
    const hub = el('g', { class: 'mx-hub' }, svg);
    el('circle', { cx: HUB.x, cy: HUB.y, r: 40, class: 'mx-hub-ring' }, hub);
    el('circle', { cx: HUB.x, cy: HUB.y, r: 40 }, hub);
    el('text', { x: HUB.x, y: HUB.y - 4, 'text-anchor': 'middle', class: 'mx-hub-dia' }, hub).textContent = '◇';
    el('text', { x: HUB.x, y: HUB.y + 14, 'text-anchor': 'middle' }, hub).textContent = 'OURELA-IA';
    const assentos = lugares.map(l => {
      const g = el('g', { class: 'mx-seat' }, svg);
      el('rect', { x: l.x - 78, y: l.y - 28, width: 156, height: 56, rx: 4 }, g);
      el('text', { x: l.x, y: l.y - 3, 'text-anchor': 'middle', class: 'mx-role' }, g).textContent = l.papel;
      el('text', { x: l.x, y: l.y + 16, 'text-anchor': 'middle', class: 'mx-ai' }, g).textContent = l.ia;
      return g;
    });

    const roteiroSem = [
      { de: 0, para: 1, txt: 'O Comercial combinou o prazo no Claude. O PCP não ficou sabendo.', rep: false },
      { de: 2, para: 1, txt: 'A Modelagem refez a ficha no Gemini, sem a última alteração.', rep: false },
      { de: 1, para: 0, txt: 'O PCP perguntou de novo o que o Comercial já tinha respondido.', rep: true },
      { de: 1, para: 3, txt: 'A Gerência só soube do atraso no fim da semana.', rep: true },
    ];
    const roteiroCom = [
      { de: 0, para: [1, 3], txt: 'O Comercial registrou o prazo. A OURELA levou ao PCP e à Gerência.' },
      { de: 2, para: [1, 0], txt: 'A ficha atualizada chegou ao PCP e ao Comercial, na versão certa.' },
      { de: 1, para: [1], txt: 'O PCP consultou a OURELA: a resposta já estava registrada.' },
      { de: 1, para: [3], txt: 'A Gerência acompanha pelo registro, sem precisar perguntar.' },
    ];

    let ligado = false, automatico = true, perdidas = 0, repetidas = 0, registradas = 0;

    function placar() {
      boxA.className = ligado ? 'is-good' : 'is-bad';
      boxA.querySelector('small').textContent = ligado ? 'Informações registradas' : 'Informações perdidas';
      boxA.querySelector('b').textContent = ligado ? registradas : perdidas;
      boxB.className = ligado ? 'is-good' : (repetidas ? 'is-bad' : '');
      boxB.querySelector('small').textContent = 'Vezes que alguém repetiu';
      boxB.querySelector('b').textContent = repetidas;
    }

    function modo(on) {
      ligado = on;
      raiz.classList.toggle('is-on', on);
      botoes.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.modo === 'com') === on)));
      perdidas = repetidas = registradas = 0;
      camadaPontos.replaceChildren();
      placar();
    }

    async function ponto(de, ate, ms, perdido) {
      const c = el('circle', { r: perdido ? 11 : 7, class: 'mx-dot' + (perdido ? ' is-lost' : ''), cx: de.x, cy: de.y }, camadaPontos);
      await r.tween(ms, t => { c.setAttribute('cx', lerp(de.x, ate.x, t)); c.setAttribute('cy', lerp(de.y, ate.y, t)); });
      return c;
    }

    async function mensagemSem(m, g) {
      const A = lugares[m.de], B = lugares[m.para];
      assentos[m.de].classList.add('is-active');
      legenda.textContent = m.txt;
      const meio = { x: lerp(A.x, B.x, .45), y: lerp(A.y, B.y, .45) };
      const c = await ponto(A, meio, 700, true);
      if (g !== r.geracao) return;
      const x = el('text', { x: meio.x, y: meio.y + 8, 'text-anchor': 'middle', class: 'mx-x' }, camadaPontos);
      x.textContent = '✕';
      perdidas++; if (m.rep) repetidas++; placar();
      await r.tween(650, t => { c.setAttribute('opacity', 1 - t); x.setAttribute('opacity', 1 - t * .9); });
      c.remove(); x.remove();
      assentos[m.de].classList.remove('is-active');
      await r.espera(1100);
    }

    async function mensagemCom(m, g) {
      const A = lugares[m.de];
      assentos[m.de].classList.add('is-active');
      legenda.textContent = m.txt;
      const c = await ponto(A, HUB, 620, false);
      if (g !== r.geracao) return;
      c.remove();
      hub.classList.remove('is-pulse'); void hub.getBBox(); hub.classList.add('is-pulse');
      registradas++; placar();
      await Promise.all(m.para.map(async i => {
        const d = await ponto(HUB, lugares[i], 620, false);
        assentos[i].classList.add('is-active');
        d.remove();
      }));
      await r.espera(1250);
      assentos.forEach(a => a.classList.remove('is-active'));
    }

    async function ciclo() {
      const g = r.nova();
      while (g === r.geracao) {
        const roteiro = ligado ? roteiroCom : roteiroSem;
        for (const m of roteiro) {
          await r.passo();
          if (g !== r.geracao) return;
          await (ligado ? mensagemCom(m, g) : mensagemSem(m, g));
        }
        if (g !== r.geracao) return;
        if (automatico && !REDUZIR) { await r.espera(600); if (g !== r.geracao) return; modo(!ligado); }
      }
    }

    botoes.forEach(b => b.addEventListener('click', () => {
      automatico = false;
      modo(b.dataset.modo === 'com');
      assentos.forEach(a => a.classList.remove('is-active'));
      legenda.textContent = REDUZIR ? 'Toque no quadro para ver a próxima situação.' : '';
      ciclo();
    }));

    modo(false);
    if (REDUZIR) legenda.textContent = 'Toque no quadro para ver a próxima situação.';
    ciclo();
  }

  /* =======================================================
     03 · COMO FUNCIONA — o agente caminha de sala em sala
     ======================================================= */
  function cenaFluxo() {
    const raiz = document.querySelector('#como-funciona');
    if (!raiz) return;
    const palco = raiz.querySelector('.fx-svg');
    const lista = raiz.querySelector('.fx-log ol');
    const r = relogio(raiz);
    const celular = window.matchMedia('(max-width: 700px)');

    const salas = [
      { n: '01', nome: 'Comercial', faz: 'fecha o pedido' },
      { n: '02', nome: 'Modelagem', faz: 'faz a ficha técnica' },
      { n: '03', nome: 'PCP', faz: 'planeja a produção' },
      { n: '04', nome: 'Produção', faz: 'costura o lote' },
      { n: '05', nome: 'Expedição', faz: 'envia ao cliente' },
    ];
    const cargas = [
      { t: 'Pedido 142 · 300 peças', k: 'info' },
      { t: 'Ficha técnica', k: 'info' },
      { t: 'Ordem de produção', k: 'info' },
      { t: 'Lote 42 · 300 peças', k: 'prod' },
      { t: 'Romaneio · enviado', k: 'prod' },
    ];
    const registros = [
      ['seg · 08:10', '<b>Comercial</b> fechou o pedido 142. O agente pegou o pedido.'],
      ['seg · 09:30', '<b>Modelagem</b> recebeu o pedido e entregou a ficha técnica.'],
      ['seg · 14:00', '<b>PCP</b> recebeu a ficha e liberou a ordem de produção.'],
      ['qua · 08:00', '<b>Produção</b> recebeu a ordem e finalizou o lote 42.'],
      ['sex · 10:20', '<b>Expedição</b> recebeu o lote e emitiu o romaneio.'],
      ['sex · 10:21', 'Pedido 142 a caminho do cliente. <b>Ninguém precisou repetir nada.</b>'],
    ];

    let G, svg, gSalas, trilha, agente, carta, cartaRect, cartaTxt, cartaIco;

    function geometria() {
      if (celular.matches) {
        const W = 360, H = 1010, x = 96, w = 252, h = 176;
        return {
          W, H, vertical: true,
          corredor: { x: 8, y: 0, width: 64, height: H },
          salas: salas.map((_, i) => {
            const y = 12 + i * 198, cy = y + 136; // porta baixa: a etiqueta nunca cobre o nome da sala
            return { x, y, w, h, texto: { x: x + 18, y: y + 30 }, pessoa: { x: x + 30, y: y + 140 },
              parada: { x: x + 180, y: y + 150 }, porta: { x, y: cy }, saida: { x: 40, y: cy },
              vao: { x: x - 2, y: cy - 18, width: 4, height: 36 } };
          }),
        };
      }
      const W = 1000, H = 300, y = 14, w = 176, h = 186, cor = 256;
      return {
        W, H, vertical: false,
        corredor: { x: 0, y: 226, width: W, height: 60 },
        salas: salas.map((_, i) => {
          const x = 12 + i * 196, cx = x + w / 2;
          return { x, y, w, h, texto: { x: x + 16, y: y + 30 }, pessoa: { x: x + 28, y: y + 150 },
            parada: { x: cx + 22, y: y + 140 }, porta: { x: cx, y: y + h }, saida: { x: cx, y: cor },
            vao: { x: cx - 18, y: y + h - 2, width: 36, height: 4 } };
        }),
      };
    }

    function caminho(i, j) {
      const a = G.salas[i], b = G.salas[j];
      return [a.parada, a.porta, a.saida, b.saida, b.porta, b.parada];
    }

    function montar() {
      G = geometria();
      palco.replaceChildren();
      svg = el('svg', { viewBox: `0 0 ${G.W} ${G.H}`, role: 'img', 'aria-labelledby': 'fx-titulo' }, palco);
      el('title', { id: 'fx-titulo' }, svg).textContent =
        'Planta de uma confecção com cinco salas: Comercial, Modelagem, PCP, Produção e Expedição. Um agente-IA leva o pedido de sala em sala, entrega o que cada setor precisa e registra cada passagem.';
      gradiente(svg, 'fx-cobre');
      el('rect', { ...G.corredor, class: 'fx-corridor' }, svg);
      gSalas = G.salas.map((s, i) => {
        const g = el('g', { class: 'fx-room' }, svg);
        el('rect', { x: s.x, y: s.y, width: s.w, height: s.h, rx: 3, class: 'fx-wall' }, g);
        el('rect', { ...s.vao, class: 'fx-door' }, g);
        el('text', { x: s.texto.x, y: s.texto.y, class: 'fx-num' }, g).textContent = salas[i].n;
        el('text', { x: s.texto.x, y: s.texto.y + 26, class: 'fx-name' }, g).textContent = salas[i].nome;
        el('text', { x: s.texto.x, y: s.texto.y + 46, class: 'fx-who' }, g).textContent = salas[i].faz;
        el('circle', { cx: s.pessoa.x, cy: s.pessoa.y, r: 9, class: 'fx-person' }, g);
        el('path', { d: `M${s.pessoa.x - 13} ${s.pessoa.y + 26} Q${s.pessoa.x} ${s.pessoa.y + 8} ${s.pessoa.x + 13} ${s.pessoa.y + 26}`, class: 'fx-person' }, g);
        return g;
      });
      trilha = el('polyline', { class: 'fx-trail', points: '' }, svg);
      carta = el('g', { class: 'fx-card' }, svg);
      cartaRect = el('rect', { rx: 3, height: 24 }, carta);
      cartaIco = el('path', { class: 'fx-ico' }, carta);
      cartaTxt = el('text', {}, carta);
      agente = simboloAgente(svg, 'fx-agent');
    }

    function posicionar(p) {
      agente.setAttribute('transform', `translate(${p.x} ${p.y})`);
      const w = Number(cartaRect.getAttribute('width')) || 120;
      const x = Math.max(4, Math.min(G.W - w - 4, p.x - w / 2));
      carta.setAttribute('transform', `translate(${x} ${p.y - 48})`);
    }

    function carregar(i) {
      const c = cargas[i];
      cartaTxt.textContent = c.t;
      cartaTxt.setAttribute('x', 26); cartaTxt.setAttribute('y', 16);
      const w = Math.ceil(cartaTxt.getComputedTextLength()) + 36;
      cartaRect.setAttribute('width', w);
      cartaIco.setAttribute('d', c.k === 'info'
        ? 'M9 6 h8 l3 3 v10 h-11 z M11.5 12 h6 M11.5 15 h6'
        : 'M8 9 l6 -3 l6 3 v8 l-6 3 l-6 -3 z M8 9 l6 3 l6 -3 M14 12 v8');
    }

    function anotar(i) {
      const li = document.createElement('li');
      li.innerHTML = `<time>${registros[i][0]}</time>${registros[i][1]}`;
      lista.prepend(li);
      while (lista.children.length > 6) lista.lastChild.remove();
    }

    function aqui(i) { gSalas.forEach((g, k) => g.classList.toggle('is-here', k === i)); }

    async function trocarCarga(i) {
      carta.classList.add('is-swap');
      await r.espera(280);
      carregar(i);
      posicionar(G.salas[i].parada);
      carta.classList.remove('is-swap');
    }

    async function ciclo() {
      const g = r.nova();
      while (g === r.geracao) {
        lista.replaceChildren();
        trilha.setAttribute('points', '');
        agente.setAttribute('opacity', 1); carta.setAttribute('opacity', 1);
        carregar(0); posicionar(G.salas[0].parada); aqui(0); anotar(0);
        await r.espera(1100);
        for (let i = 0; i < salas.length - 1; i++) {
          await r.passo();
          if (g !== r.geracao) return;
          const pts = caminho(i, i + 1);
          const feitos = [pts[0]];
          for (let k = 1; k < pts.length; k++) {
            const a = pts[k - 1], b = pts[k];
            const dist = Math.hypot(b.x - a.x, b.y - a.y);
            await r.tween(Math.max(200, dist * 4.2), t => {
              const p = { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
              posicionar(p);
              trilha.setAttribute('points', [...feitos, p].map(q => `${q.x},${q.y}`).join(' '));
            }, k === 1 || k === pts.length - 1 ? ease : t => t);
            if (g !== r.geracao) return;
            feitos.push(b);
          }
          aqui(i + 1); anotar(i + 1);
          await trocarCarga(i + 1);
          await r.espera(1900);
          trilha.setAttribute('points', '');
        }
        if (g !== r.geracao) return;
        anotar(5);
        await r.espera(2400);
        await r.passo();
        await r.tween(600, t => { agente.setAttribute('opacity', 1 - t); carta.setAttribute('opacity', 1 - t); });
      }
    }

    montar();
    ciclo();
    celular.addEventListener('change', () => { r.nova(); montar(); ciclo(); });
  }

  /* =======================================================
     04 · ESCADA — dados dispersos que convergem em degraus,
     e os agentes sobem por eles
     ======================================================= */
  function cenaEscada() {
    const raiz = document.querySelector('#escada');
    if (!raiz) return;
    const palco = raiz.querySelector('.ex-svg');
    const estado = raiz.querySelector('.ex-state');
    const r = relogio(raiz);
    const N = 8, BASE = 290, X0 = 44, L = 52, P = 20;

    const svg = el('svg', { viewBox: '0 0 640 330', role: 'img', 'aria-labelledby': 'ex-titulo' }, palco);
    el('title', { id: 'ex-titulo' }, svg).textContent =
      'Colunas de tamanhos aleatórios, espalhadas, se organizam numa escada crescente. Depois, símbolos de agentes sobem degrau por degrau.';
    gradiente(svg, 'ex-cobre');
    el('line', { x1: 24, y1: BASE, x2: 616, y2: BASE, class: 'ex-axis' }, svg);
    const barras = Array.from({ length: N }, () => el('rect', { class: 'ex-bar', width: L, rx: 2 }, svg));
    const agentes = [0, 1, 2].map(() => simboloAgente(svg, 'ex-agent', 11));

    const ordem = i => ({ x: X0 + i * (L + P), h: 34 + i * 30, y: BASE - (34 + i * 30) });
    const solta = i => {
      const h = 24 + Math.random() * 160;
      return { x: X0 + i * (L + P) + (Math.random() * 28 - 14), h, y: 30 + Math.random() * (BASE - 40 - h) };
    };
    const pintar = (b, s) => { b.setAttribute('x', s.x); b.setAttribute('y', s.y); b.setAttribute('height', s.h); };
    const topo = i => { const o = ordem(i); return { x: o.x + L / 2, y: o.y - 13 }; };
    const chao = { x: 22, y: BASE - 13 };

    async function pulo(ag, de, ate) {
      await r.tween(330, t => {
        const x = lerp(de.x, ate.x, t), y = lerp(de.y, ate.y, t) - Math.sin(Math.PI * t) * 26;
        ag.setAttribute('transform', `translate(${x} ${y})`);
      }, t => t);
    }

    async function subir(ag, atraso, g) {
      await r.espera(atraso);
      let aqui = chao;
      ag.setAttribute('opacity', 1);
      for (let i = 0; i < N; i++) {
        if (g !== r.geracao) return;
        const prox = topo(i);
        await pulo(ag, aqui, prox);
        barras[i].classList.add('is-lit');
        setTimeout(() => barras[i].classList.remove('is-lit'), 380);
        aqui = prox;
      }
    }

    async function ciclo() {
      const g = r.nova();
      while (g === r.geracao) {
        raiz.classList.remove('is-ordered');
        agentes.forEach(a => { a.setAttribute('opacity', 0); a.setAttribute('transform', `translate(${chao.x} ${chao.y})`); });
        const soltas = barras.map((_, i) => solta(i));
        barras.forEach((b, i) => pintar(b, soltas[i]));
        estado.textContent = 'Antes: informação solta, cada uma num lugar e de um tamanho.';
        await r.espera(1300);
        await r.passo();
        if (g !== r.geracao) return;
        estado.textContent = 'A OURELA-IA organiza: cada registro vira um degrau.';
        raiz.classList.add('is-ordered');
        await r.tween(1200, t => barras.forEach((b, i) => {
          const a = soltas[i], o = ordem(i);
          pintar(b, { x: lerp(a.x, o.x, t), y: lerp(a.y, o.y, t), h: lerp(a.h, o.h, t) });
        }));
        if (g !== r.geracao) return;
        await r.passo();
        estado.textContent = 'Os agentes sobem a partir do que já foi feito, sem recomeçar do zero.';
        await Promise.all(agentes.map((a, k) => subir(a, k * 700, g)));
        if (g !== r.geracao) return;
        await r.espera(1900);
        await r.passo();
        await r.tween(500, t => agentes.forEach(a => a.setAttribute('opacity', 1 - t)));
      }
    }

    ciclo();
  }

  cenaMesa();
  cenaFluxo();
  cenaEscada();
})();
