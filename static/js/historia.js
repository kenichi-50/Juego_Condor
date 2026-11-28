"use strict";
/* =====================================================================
   HISTORIA FINAL  ·  Guardianes del Cóndor
   Una pequeña película en Low-Poly que se muestra al completar los
   cuatro niveles, justo antes de la pantalla de puntaje:
     1. Un nuevo amanecer: el cóndor vuela hacia el nido.
     2. Recuerdo de las amenazas: cables, carroña envenenada, cazadores y tormenta.
     3. Llega al risco, donde lo espera su pareja con un solo huevo.
     4. El huevo se abre y nace un pichón.
     5. Mensaje de conservación: quedan entre 94 y 150 cóndores en Ecuador.
   Usa el mismo cóndor 3D del juego (con su sexo y su accesorio).
   Se puede saltar en cualquier momento.
   ===================================================================== */
const Historia = (() => {
  const W = 960, H = 540, TAU = Math.PI * 2, DUR = 46;
  const { clamp, hash } = LP;
  const lerp = (a, b, f) => a + (b - a) * f;
  const suave = (f) => f * f * (3 - 2 * f);
  const rampa = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const sua = (t, a, b) => suave(rampa(t, a, b));
  const GY = 470, LEDGE = 432;                         // suelo del recuerdo y borde del risco

  /* Subtítulos: [desde, hasta, texto] en segundos */
  const TEXTOS = [
    [0, 4.5, "Cuatro vuelos. Cuatro desafíos. Un solo destino: el nido."],
    [4.5, 7.5, "Esquivó los cables eléctricos…"],
    [7.5, 10.5, "evitó la carroña envenenada…"],
    [10.5, 13.5, "escapó de los cazadores…"],
    [13.5, 16.5, "y cruzó la tormenta sobre el Cotopaxi."],
    [16.5, 24, "En lo alto del risco, su pareja cuidaba un nido con un solo huevo."],
    [24, 31, "Una pareja pone, normalmente, un solo huevo cada dos años. Cada huevo cuenta."],
    [31, 37.5, "Tras casi dos meses de cuidados, el huevo se abrió."],
    [37.5, DUR, "Hoy quedan entre 94 y 150 cóndores en Ecuador. Cada uno cuenta, y tú ayudaste a uno a llegar a casa."],
  ];

  /* ---------- Estado de la reproducción ---------- */
  let activa = false, terminada = false, raf = 0, ultimo = 0, t = 0, T = 0, alTerminar = null;
  let cv = null, ctx = null, elTexto = null, elTitulo = null, elBoton = null, textoIdx = -1, particulas = [], marcas = {}, ultEmision = 0;
  let R = null;                                          // recursos precalculados (cielos y volcanes)

  /* ---------- Fondo compartido (cielo, sol, volcán y montañas) ---------- */
  const mixHSL = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
  function palMix(a, f) {
    const A = NIVELES[a].paleta, B = NIVELES[Math.min(3, a + 1)].paleta, o = {};
    ["lejos", "medio", "cerca", "suelo"].forEach((k) => { o[k] = mixHSL(A[k], B[k], f); });
    return o;
  }
  const topLejos = (i) => 405 - 105 * (0.35 * hash(i, 1, 5) + 0.65 * (0.5 + 0.5 * Math.sin(i * 0.55 + 3)));
  const topMedio = (i) => 432 - 92 * (0.4 * hash(i, 2, 6) + 0.6 * (0.5 + 0.5 * Math.sin(i * 0.8 + 5)));
  const topCerca = (i) => 458 - 60 * (0.4 * hash(i, 3, 7) + 0.6 * (0.5 + 0.5 * Math.sin(i * 1.1 + 2)));
  const topSuelo = (i) => GY + (hash(i, 0, 9) - 0.5) * 16 + 12 * Math.sin(i * 0.35);

  function fondo(li, cam, sunY) {                        // li: nivel (puede ser decimal) para mezclar cielos
    const a = Math.min(3, Math.floor(li)), b = Math.min(3, a + 1), f = a === 3 ? 0 : suave(rampa(li - a, 0.55, 1));
    ctx.drawImage(R.cielos[a], 0, 0, W, H);
    if (f > 0) { ctx.globalAlpha = f; ctx.drawImage(R.cielos[b], 0, 0, W, H); ctx.globalAlpha = 1; }
    [[a, 1 - rampa(f, 0, 0.5)], [b, rampa(f, 0.5, 1)]].forEach(([i, al]) => {
      const s = NIVELES[i].sol; if (!s || al <= 0.01) return;
      ctx.globalAlpha = al; LP.sol(ctx, s.x - cam * 0.02, sunY !== undefined && i === 0 ? sunY : s.y, s.r, s.color, s.halo, T); ctx.globalAlpha = 1;
    });
    const vx = 40 - cam * 0.03;
    ctx.drawImage(R.volcanes[a], vx, 96);
    if (f > 0) { ctx.globalAlpha = f; ctx.drawImage(R.volcanes[b], vx, 96); ctx.globalAlpha = 1; }
    const pal = palMix(a, f);
    LP.terreno(ctx, { cam, par: 0.1, cw: 96, top: topLejos, bottom: H, hsl: pal.lejos, semilla: 3, filas: 2 });
    LP.terreno(ctx, { cam, par: 0.28, cw: 84, top: topMedio, bottom: H, hsl: pal.medio, semilla: 4, filas: 2 });
    nubes(li, cam);
    LP.terreno(ctx, { cam, par: 0.52, cw: 72, top: topCerca, bottom: H, hsl: pal.cerca, semilla: 5, filas: 2 });
    return pal;
  }
  const COLOR_NUBE = [[18, 60, 88], [200, 20, 97], [330, 40, 80], [214, 12, 42]];
  function nubes(li, cam) {
    const col = COLOR_NUBE[Math.min(3, Math.round(li))], ancho = W + 500;
    [[120, 70, 1.0], [520, 110, 0.8], [860, 60, 1.2], [1300, 130, 0.9], [1700, 80, 1.1]].forEach(([x, y, s], i) => {
      const sx = (((x - cam * 0.25 - T * 6) % ancho) + ancho) % ancho - 250;
      LP.nube(ctx, sx, y, s, 11 + i * 5, col, li > 2.6 ? 0.9 : 0.85);
    });
  }

  /* ---------- El cóndor 3D del juego, dibujado directamente ---------- */
  function pajaro(x, y, o) {
    ctx.save(); ctx.translate(x, y); ctx.scale((o.dir || 1) * o.k, o.k); if (o.ang) ctx.rotate(o.ang);
    const v = o.v;
    Condor3D.sprite(ctx, { macho: o.macho, accesorio: o.acc || "ninguno", spread: o.spread, psi: o.psi || 0, rx: v * 0.9,
      yaw: lerp(-1.5, -2.3, v), pitch: lerp(0.12, 0.75, v), dist: 6, f: 432, cx: 0, cy: 0, t: o.t, nod: o.nod, look: o.look, tilt: o.tilt,
      contorno: o.contorno });
    ctx.restore();
  }
  const prefs = () => (typeof Almacen !== "undefined" && Almacen.prefs) || {};
  const sexoJugador = () => prefs().sexo !== "hembra";             // true = macho
  const accJugador = () => prefs().accesorio || "ninguno";

  /* ---------- Escena 1 y 2: el vuelo y el recuerdo de los peligros ---------- */
  function montaje() {
    const m = t - 4.5;
    let li;
    if (t < 4.5) li = 0; else if (t < 5.7) li = lerp(0, 1, (t - 4.5) / 1.2); else li = 1 + clamp(m / 12, 0, 1) * 2;
    const cam = t * 90;
    const pal = fondo(li, cam);
    LP.terreno(ctx, { cam, par: 1, cw: 56, top: topSuelo, bottom: H + 40, hsl: pal.suelo, semilla: 6, filas: 3 });
    const px = (tc) => 300 + (tc - m) * 170;                        // dónde está un peligro en pantalla

    // trayectoria del cóndor (sube para esquivar cada peligro)
    const yc = (mm) => 232 + 22 * Math.sin(mm * 1.4) - 62 * Math.exp(-(((mm - 1.5) / 0.8) ** 2)) - 66 * sua(mm, 6.35, 7.2) + 66 * sua(mm, 8.2, 9.6);
    const xc = lerp(-150, 300, sua(t, 0, 4));
    const y = t < 4.5 ? 210 + 22 * Math.sin(t * 1.4) : yc(m);

    if (m > -1) {
      // 1) cables eléctricos
      let x = px(1.5);
      if (x > -300 && x < W + 300) {
        LP.torre(ctx, x - 150, GY + 4, 262); LP.torre(ctx, x + 150, GY + 4, 262);
        LP.cable(ctx, x - 150, x + 150, 270, 26, T); LP.cable(ctx, x - 150, x + 150, 312, 26, T);
      }
      // 2) carroña envenenada (morada) y una segura con gallinazos
      x = px(4.5);
      if (x > -300 && x < W + 300) {
        LP.carrona(ctx, x - 70, GY + 3, 1.2, 0, true);
        for (let k = 0; k < 3; k++) {
          const ph = (T * 0.45 + k / 3) % 1; ctx.globalAlpha = (1 - ph) * 0.6;
          LP.blob(ctx, x - 70 + (k - 1) * 14 + Math.sin(T * 2 + k * 2) * 8, GY - 38 - ph * 80, 8 + ph * 11, 6, k, ["#b980ff", "#8f4dff", "#6f2bd1"], T);
        }
        ctx.globalAlpha = 1;
        LP.carrona(ctx, x + 110, GY + 3, 1.2, 0, false);
        for (let k = 0; k < 3; k++) { const a = T * 0.7 + k * 2.1; LP.gallinazo(ctx, x + 110 + Math.cos(a) * 40, GY - 130 + Math.sin(a) * 14, T + k, 1.2); }
      }
      // 3) cazador con el láser que se fija
      x = px(7.5);
      if (x > -200 && x < W + 200) {
        const mira = m < 6.5 ? [300, yc(m)] : [300 - 170 * (m - 6.5), yc(6.5)];
        const ang = Math.atan2(mira[1] - (GY - 38), mira[0] - (x + 3));
        LP.cazador(ctx, x, GY + 2, m < 7.3, ang, T);
        if (m > 5.6 && m < 7.25) {
          ctx.save(); ctx.lineCap = "round";
          ctx.strokeStyle = "rgba(20,10,30,.45)"; ctx.lineWidth = m > 6.5 ? 6 : 4; ctx.beginPath(); ctx.moveTo(x + 3, GY - 38); ctx.lineTo(mira[0], mira[1]); ctx.stroke();
          ctx.strokeStyle = m > 6.5 ? "#ff4a3d" : "#ffb35c"; ctx.lineWidth = m > 6.5 ? 3 : 2; ctx.setLineDash(m > 6.5 ? [] : [9, 9]);
          ctx.beginPath(); ctx.moveTo(x + 3, GY - 38); ctx.lineTo(mira[0], mira[1]); ctx.stroke(); ctx.restore();
        }
        if (m > 7.2 && m < 7.5) {
          const a = 1 - (m - 7.2) / 0.3; ctx.save(); ctx.globalAlpha = a; LP.blob(ctx, mira[0], mira[1], 26 + (1 - a) * 30, 8, 3, ["#fff3c4", "#ffd57a", "#ffffff"], T * 5); ctx.restore();
          if (!marcas.disparo) { marcas.disparo = true; sonido("disparo"); }
        }
        if (m > 6.5 && !marcas.alarma) { marcas.alarma = true; sonido("alarma"); }
      }
      // 4) tormenta con rayo (con aviso)
      x = px(10.5);
      if (x > -450 && x < W + 450) {
        LP.nubeTormenta(ctx, x - 60, 90, 620, 7, T);
        ctx.strokeStyle = "rgba(190,210,235,.4)"; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let k = 0; k < 40; k++) { const rx = x - 360 + ((k * 97) % 600), ry = 130 + ((T * 520 + k * 53) % 330); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 16); }
        ctx.stroke();
        const xb = x - 170;
        if (m > 9.7 && m < 10.4) {
          const a = 0.35 + 0.35 * Math.abs(Math.sin(T * 18)); ctx.strokeStyle = `rgba(255,230,120,${a})`; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
          ctx.beginPath(); ctx.moveTo(xb, 130); ctx.lineTo(xb, GY); ctx.stroke(); ctx.setLineDash([]);
        }
        if (m > 10.4 && m < 10.7) {
          LP.rayo(ctx, xb, 130, GY, 3, 1); ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - (m - 10.4) / 0.3)})`; ctx.fillRect(0, 0, W, H);
          if (!marcas.rayo) { marcas.rayo = true; sonido("rayo"); }
        }
      }
    }
    // el cóndor del jugador, siempre al frente
    const flap = (T % 3.2) < 0.7 ? 0.7 * Math.sin(T * 15) : 0.04 * Math.sin(T * 1.6);
    const ang = clamp((yc(m + 0.05) - yc(m)) / 0.05 * 0.0014, -0.3, 0.3);
    pajaro(t < 4.5 ? xc : 300, y, { macho: sexoJugador(), acc: accJugador(), k: 1.15, v: 1, spread: 1, psi: flap, t: T, ang: t < 4.5 ? 0 : ang });
  }

  /* ---------- Escenas 3 a 5: el risco, el huevo y el pichón ---------- */
  function nidoH(x, y) {
    const ramas = [[-54, 0], [-46, -14], [-24, -23], [6, -25], [34, -19], [54, -4]];
    LP.abanico(ctx, x, y - 6, ramas.map((r) => [x + r[0], y + r[1]]), ["#7a5532", "#5e3f25", "#8e6640", "#4d321d", "#6f4c2d", "#835b38"]);
    LP.tri(ctx, x - 60, y + 6, x + 60, y + 6, x, y - 8, "#4d321d");
  }
  function nidoFrente(x, y) {                                          // ramas del borde, delante del huevo
    [[-50, 2, -26, -9], [-26, 4, 2, -7], [0, 5, 30, -8], [28, 3, 54, -3]].forEach(([a, b, c, d], i) =>
      LP.tri(ctx, x + a, y + b, x + c, y + d, x + c, y + d + 7, ["#6f4c2d", "#8e6640", "#5e3f25", "#7a5532"][i]));
  }
  const HUEVO = ["#f8f4e9", "#ece5d3", "#e1d9c4"];
  const eg = (th) => [15 * Math.cos(th) * (1 - 0.08 * Math.sin(th)), -22 - 23 * Math.sin(th)];
  function trazo(pts) {                                                   // contorno fino para que el huevo se distinga del fondo
    ctx.save(); ctx.strokeStyle = "#a89677"; ctx.lineWidth = 1.8; ctx.lineJoin = "round"; ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  function huevo(x, y, s, wob, grieta, abre) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(T * 17) * 0.1 * wob); ctx.scale(s, s);
    if (abre <= 0) {
      const pts = Array.from({ length: 12 }, (_, i) => eg((i / 12) * TAU));
      LP.abanico(ctx, 0, -22, pts, HUEVO); trazo(pts);
      if (grieta > 0) {
        const zz = [[-15, -22], [-9, -29], [-3, -19], [3, -28], [9, -18], [15, -26], [18, -22]], n = Math.ceil(zz.length * grieta);
        ctx.strokeStyle = "#6a5a45"; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.beginPath();
        zz.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      }
    } else {
      const zig = (ini, fin) => Array.from({ length: 6 }, (_, i) => { const f = i / 5, xx = lerp(ini, fin, f); return [xx, -22 + (i % 2 ? 5 : -5)]; });
      const base = Array.from({ length: 7 }, (_, i) => eg(Math.PI + (i / 6) * Math.PI)).concat(zig(15, -15));
      LP.abanico(ctx, 0, -12, base, HUEVO); trazo(base);                                   // la copa de abajo se queda en el nido
      ctx.save(); ctx.translate(abre * 20, -abre * 26); ctx.rotate(abre * 0.8);
      const tope = Array.from({ length: 7 }, (_, i) => eg((i / 6) * Math.PI)).concat(zig(-15, 15));
      LP.abanico(ctx, 0, -34, tope, HUEVO); trazo(tope); ctx.restore();
    }
    ctx.restore();
  }
  function brilloHuevo(x, y, a) {                                         // aura cálida del huevo, detrás del nido
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; LP.blob(ctx, x, y, 62 + 6 * Math.sin(T * 6), 8, 5, ["#ffe9a8", "#fff3c4"], T); ctx.restore();
  }
  function pichon(x, y, s, mira) {                                         // pichón gris y esponjoso
    const bob = Math.sin(T * 3) * 1.6;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const cuerpo = ["#c9ccd3", "#b9bcc5", "#d8dae0", "#a8abb4"];
    LP.blob(ctx, 0, -17, 18, 9, 41, cuerpo, T * 0.05);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; LP.tri(ctx, Math.cos(a) * 15, -17 + Math.sin(a) * 15, Math.cos(a + 0.35) * 15, -17 + Math.sin(a + 0.35) * 15, Math.cos(a + 0.17) * 22, -17 + Math.sin(a + 0.17) * 22, cuerpo[i % 4]); }
    LP.blob(ctx, -13, -14 + bob * 0.4, 7, 6, 43, ["#b0b3bb", "#9fa2ab"]);                 // alita
    ctx.translate(mira * 4, bob);
    LP.blob(ctx, 4, -39, 13, 8, 42, ["#9b9aa3", "#aaa9b3", "#8c8b95"], T * 0.1);                   // cabeza
    LP.blob(ctx, 8, -36, 7, 6, 44, ["#d6a6a0", "#c99690"]);                                         // piel de la cara
    LP.tri(ctx, 13, -38, 23, -34, 13, -32, "#f1e9d3"); LP.tri(ctx, 13, -38, 21, -35, 15, -35, "#fff7e2");
    ctx.fillStyle = "#14161c"; ctx.beginPath(); ctx.arc(7, -41, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(8, -42.3, 1.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function corazon(x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a;
    LP.abanico(ctx, 0, -2, [[0, 7], [-9, -1], [-9, -8], [-4, -11], [0, -7], [4, -11], [9, -8], [9, -1]], ["#ff8fa8", "#ff6f91", "#ff9db4"]);
    ctx.restore();
  }
  function chispa(x, y, s, a, c) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.28, -s * 0.28); ctx.lineTo(s, 0); ctx.lineTo(s * 0.28, s * 0.28); ctx.lineTo(0, s); ctx.lineTo(-s * 0.28, s * 0.28); ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.28, -s * 0.28);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function emitir(x, y, n, tipo, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.ang !== undefined ? o.ang + (Math.random() - 0.5) * (o.abre || 1) : Math.random() * TAU, v = (o.vel || 60) * (0.4 + Math.random() * 0.8), vida = (o.vida || 1.6) * (0.7 + Math.random() * 0.6);
      particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g !== undefined ? o.g : -10, vida, max: vida, tipo, tam: (o.tam || 8) * (0.7 + Math.random() * 0.7), c: Math.random() < 0.5 ? "#ffe08a" : "#ffffff" });
    }
    if (particulas.length > 160) particulas.splice(0, particulas.length - 160);
  }
  function dibujarParticulas(dt) {
    for (let i = particulas.length - 1; i >= 0; i--) {
      const p = particulas[i]; p.vida -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vida <= 0) { particulas.splice(i, 1); continue; }
      const a = Math.min(1, p.vida / p.max * 1.6);
      if (p.tipo === "corazon") corazon(p.x, p.y, p.tam / 8, a); else chispa(p.x, p.y, p.tam, a, p.c);
    }
  }

  function lejanos() {                                                     // otros cóndores que vuelan a lo lejos
    const a = sua(t, 37, 39); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    [[0.55, 120, 0.28, 0], [0.8, 170, 0.22, 400], [0.4, 90, 0.2, 750]].forEach(([vel, yb, k, off], i) => {
      const x = ((T * 38 * vel + off) % (W + 360)) - 180;
      pajaro(x, yb + 10 * Math.sin(T * 0.8 + i), { macho: i !== 1, k, v: 1, spread: 1, psi: 0.05 * Math.sin(T * 1.5 + i), t: T + i, contorno: false });
    });
    ctx.restore();
  }

  function risco(dt) {
    const sunY = lerp(330, 190, suave(rampa(t, 16.5, DUR)));
    fondo(0, 700 + T * 2, sunY);
    lejanos();
    // cámara: se acerca al nido para el huevo y se aleja para el final
    const Z = t < 24 ? 1 : t < 37.5 ? lerp(1, 1.9, sua(t, 24, 26.2)) : lerp(1.9, 1.0, sua(t, 37.5, 40));
    const zf = (Z - 1) / 0.9;
    ctx.save(); ctx.translate(480, lerp(LEDGE, 350, zf)); ctx.scale(Z, Z); ctx.translate(-480, -LEDGE);
    // la peña
    LP.terreno(ctx, { cam: 0, par: 1, cw: 56, bottom: H + 260, hsl: [30, 14, 42], semilla: 12, filas: 3,
      top: (i) => { const k = clamp(Math.abs(i * 56 - 480) / 260, 0, 1); return LEDGE + k * (hash(i, 0, 4) - 0.5) * 22 + Math.sin(i * 0.6) * 6 * k; } });
    LP.pajonal(ctx, 130, LEDGE + 4, 1.1, [44, 48, 56]); LP.pajonal(ctx, 215, LEDGE + 3, 0.9, [44, 48, 56]); LP.pajonal(ctx, 770, LEDGE + 3, 1.0, [44, 48, 56]);
    LP.frailejon(ctx, 90, LEDGE + 4, 1.1, 3, null); LP.frailejon(ctx, 850, LEDGE + 4, 1.0, 7, null);
    LP.roca(ctx, 250, LEDGE + 6, 1.5, [30, 10, 40]); LP.roca(ctx, 725, LEDGE + 6, 1.3, [30, 10, 40]);

    // nido, huevo y pichón
    const NX = 480, NY = LEDGE + 6;
    const wob = sua(t, 25, 31) * (t < 31.5 ? 1 : 0), grieta = sua(t, 27.5, 31.4), abre = sua(t, 31.6, 33.2), cria = sua(t, 32.4, 34.2);
    brilloHuevo(NX, NY - 32, t < 31.5 ? 0.3 * wob : 0.3 * (1 - 0.7 * abre));
    nidoH(NX, NY);
    if (t < 31.5) huevo(NX, NY - 4, 1.35, wob, grieta, 0);
    else { huevo(NX, NY - 4, 1.35, 1 - abre * 0.6, 1, Math.max(0.01, abre)); if (cria > 0) pichon(NX, NY - 4 - (1 - cria) * 14, 1.25 * cria, 1); }
    nidoFrente(NX, NY);
    if (!marcas.eclosion && t >= 32.2) { marcas.eclosion = true; emitir(NX, NY - 40, 28, "chispa", { vel: 150, g: 40, tam: 8, vida: 1.2 }); sonido("nido"); }
    if (t > 34.5 && T - ultEmision > 0.35) { ultEmision = T; emitir(NX + (Math.random() - 0.5) * 120, NY - 70, 1, "corazon", { ang: -Math.PI / 2, abre: 0.6, vel: 40, tam: 9, vida: 2 }); }

    // la pareja de cóndores
    const mach = sexoJugador(), eJ = mach ? 1 : 0.9, eP = mach ? 0.9 : 1, k = 1.25;
    const centro = (e) => LEDGE + 8 - 0.85 * 72 * e * k;
    const bajar = t < 24 ? 0.2 + 0.05 * Math.sin(T * 1.3) : t < 31 ? 0.45 + 0.05 * Math.sin(T * 1.4) : 0.62 + 0.08 * Math.sin(T * 1.6);
    // pareja (siempre en el risco, mirando al nido)
    pajaro(640, centro(eP), { macho: !mach, acc: "ninguno", k, dir: -1, v: 0, spread: 0, nod: bajar, look: 0.04, tilt: 0.03 * Math.sin(T), t: T });
    // el cóndor del jugador: aterriza junto al nido
    const u = sua(t, 16.5, 22.4);
    if (t < 22.4) {
      const v = 1 - sua(u, 0.82, 1.0), x = lerp(-140, 330, u), y = lerp(150, centro(eJ), Math.pow(u, 2.2));
      const flare = Math.sin(Math.PI * rampa(u, 0.68, 1.0));
      pajaro(x, y, { macho: mach, acc: accJugador(), k, v, spread: clamp(v / 0.6, 0, 1), psi: 0.75 * Math.sin(T * 14) * flare + 0.04 * Math.sin(T * 1.6), t: T, ang: lerp(0.12, 0, u) * v });
    } else pajaro(330, centro(eJ), { macho: mach, acc: accJugador(), k, dir: 1, v: 0, spread: 0, nod: bajar, look: 0.04, tilt: 0.03 * Math.sin(T + 1), t: T });
    dibujarParticulas(dt);
    ctx.restore();
    // luz cálida sobre toda la escena
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,196,120,.14)"); g.addColorStop(1, "rgba(255,196,120,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- Cuadro a cuadro ---------- */
  function sonido(n) { if (typeof SND !== "undefined" && SND.play) SND.play(n); }

  function dibujar(dt) {
    ctx.clearRect(0, 0, W, H);
    if (t < 16.5) montaje(); else risco(dt);
    // fundido a negro entre el recuerdo y el risco, y al empezar
    const fade = Math.max(1 - Math.abs(t - 16.5) / 0.6, 1 - t / 0.8, 0);
    if (fade > 0) { ctx.fillStyle = `rgba(8,10,24,${clamp(fade, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
  }

  function actualizarTextos() {
    let i = TEXTOS.findIndex((x) => t >= x[0] && t < x[1]); if (i < 0) i = TEXTOS.length - 1;
    if (i !== textoIdx) {
      textoIdx = i; elTexto.textContent = TEXTOS[i][2];
      elTexto.style.animation = "none"; void elTexto.offsetWidth; elTexto.style.animation = "";
    }
    elTitulo.classList.toggle("oculto", t > 3.8 && !terminada);
  }

  function cuadro(ts) {
    if (!activa) return;
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, Math.max(0, (ts - ultimo) / 1000) || 0.016); ultimo = ts;
    T += dt;
    if (!terminada) {
      t += dt;
      if (t >= DUR) { t = DUR; terminada = true; llegarAlFinal(); }
    }
    dibujar(dt); actualizarTextos();
  }

  function llegarAlFinal() {
    elTitulo.textContent = "Fin"; elTitulo.classList.remove("oculto"); elTitulo.classList.add("fin");
    elBoton.textContent = "Continuar"; elBoton.classList.remove("suave"); elBoton.classList.add("principal"); elBoton.focus({ preventScroll: true });
  }

  function cerrar() {
    if (!activa) return; activa = false; cancelAnimationFrame(raf);
    document.removeEventListener("keydown", alTeclado, true);
    if (typeof SND !== "undefined" && SND.musica) SND.musica(false);
    const cb = alTerminar; alTerminar = null; if (cb) cb();
  }
  function alTeclado(e) { if (e.code === "Escape") { e.preventDefault(); cerrar(); } }

  /* Reproduce la historia y, al terminar o saltarla, llama a alTerminar(). */
  function reproducir(fn) {
    if (activa) return;
    alTerminar = fn; activa = true; terminada = false; t = 0; T = 0; textoIdx = -1; particulas = []; marcas = {}; ultEmision = 0;
    if (!R) R = { cielos: NIVELES.map((n) => LP.crearCielo(n.cielo, n.semilla)), volcanes: NIVELES.map((n) => LP.crearVolcan(n.paleta, n.semilla)) };
    UI.mostrar(`
      <div class="historia-marco">
        <canvas id="historia-lienzo" width="${W}" height="${H}" aria-label="Historia final: el cóndor llega al nido, nace un pichón y se recuerda que quedan entre 94 y 150 cóndores en Ecuador"></canvas>
        <h2 class="historia-titulo" id="historia-titulo">Un nuevo amanecer en el páramo</h2>
        <p class="historia-texto" id="historia-texto" role="status" aria-live="polite"></p>
        <button type="button" class="btn suave historia-saltar" id="historia-saltar" data-foco>Saltar historia</button>
      </div>`, "historia");
    cv = document.getElementById("historia-lienzo"); elTexto = document.getElementById("historia-texto");
    elTitulo = document.getElementById("historia-titulo"); elBoton = document.getElementById("historia-saltar");
    const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
    ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    elBoton.addEventListener("click", cerrar);
    document.addEventListener("keydown", alTeclado, true);
    if (typeof SND !== "undefined" && SND.musica) SND.musica(true);
    ultimo = performance.now(); raf = requestAnimationFrame(cuadro);
  }

  /* Salta a un segundo concreto (sirve para ensayar). */
  function irA(seg) { t = clamp(seg, 0, DUR); marcas = {}; particulas = []; terminada = false; }

  return { reproducir, irA, duracion: DUR };
})();
