/* Form Coach – motion simulator for testing rep counting.
   Builds a 3D body doing each exercise (including walking in, setting up and walking away),
   films it with a virtual phone/laptop camera, and adds the kinds of tracking errors
   MediaPipe makes: jitter, a guessed far side, left/right swaps, glitch frames and dropouts.
   Output frames use MediaPipe's format: 33 landmarks {x, y, visibility} in 0–1 image units. */
(function (root) {
  'use strict';
  const rad = d => d * Math.PI / 180;
  const V = (x, y, z) => ({ x, y, z });
  const add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z);
  const sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);
  const mul = (a, k) => V(a.x * k, a.y * k, a.z * k);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const len = a => Math.sqrt(dot(a, a));
  const norm = a => mul(a, 1 / (len(a) || 1));
  const lerpV = (a, b, t) => add(a, mul(sub(b, a), t));
  const sag = deg => V(0, Math.cos(rad(deg)), Math.sin(rad(deg))); // angle from vertical, + = forward (+z)
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);

  function rng(seed) { let s = (seed >>> 0) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const uni = (r, a, b) => a + (b - a) * r();

  // MediaPipe indices; subject's left = +x
  const IDX = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, hipL: 23, hipR: 24, knL: 25, knR: 26, anL: 27, anR: 28, heL: 29, heR: 30, toL: 31, toR: 32 };
  const SWAP = [[7, 8], [11, 12], [13, 14], [15, 16], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]];

  function makeBody(r) {
    const h = uni(r, 1.6, 1.95), j = () => 1 + (r() - .5) * .08;
    return { h, shin: .246 * h * j(), thigh: .245 * h * j(), torso: .29 * h * j(), upper: .186 * h * j(), fore: .146 * h * j(),
      hipHalf: .085 * h, shHalf: .115 * h * j(), neck: .12 * h, ankleH: .045 * h };
  }

  /* ---------- poses: each returns a map of named 3D joints ---------- */
  // legs + torso in the sagittal plane: a = shin lean (deg fwd), k = knee bend, l = torso lean fwd
  function standChain(B, a, k, l, x0 = 0, z0 = 0) {
    const J = {};
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const an = V(x0 + sx * B.hipHalf * .9, B.ankleH, z0);
      const kn = add(an, mul(sag(a), B.shin));
      const hp = add(kn, mul(sag(a - k), B.thigh));
      J['an' + s] = an; J['kn' + s] = kn; J['hip' + s] = V(x0 + sx * B.hipHalf, hp.y, hp.z);
      J['he' + s] = add(an, V(0, -B.ankleH * .8, -.04 * B.h)); J['to' + s] = add(an, V(0, -B.ankleH * .9, .1 * B.h));
    }
    const hc = mul(add(J.hipL, J.hipR), .5), sc = add(hc, mul(sag(l), B.torso));
    J.shL = V(sc.x + B.shHalf, sc.y, sc.z); J.shR = V(sc.x - B.shHalf, sc.y, sc.z);
    head(J, B, l * .7);
    return J;
  }
  function head(J, B, tilt) {
    const sc = mul(add(J.shL, J.shR), .5), up = sag(tilt), fwd = sag(tilt + 90);
    const ec = add(sc, mul(up, B.neck));
    J.earL = add(ec, V(.045 * B.h, 0, -.01 * B.h)); J.earR = add(ec, V(-.045 * B.h, 0, -.01 * B.h));
    J.nose = add(add(ec, mul(fwd, .06 * B.h)), mul(up, -.01 * B.h));
  }
  function armsHang(J, B, fwdDeg = 0) {
    for (const s of ['L', 'R']) { const el = add(J['sh' + s], mul(sag(180 - fwdDeg), B.upper)); J['el' + s] = el; J['wr' + s] = add(el, mul(sag(180 - fwdDeg), B.fore)); }
  }
  // two-link IK: elbow placed using a preferred bend direction
  function ik(S, Wt, a, b, bend) {
    let d = sub(Wt, S), L = len(d); const maxL = (a + b) * .999;
    if (L > maxL) { Wt = add(S, mul(norm(d), maxL)); d = sub(Wt, S); L = maxL; }
    const u = norm(d), x = (a * a - b * b + L * L) / (2 * L), hgt = Math.sqrt(Math.max(0, a * a - x * x));
    let n = sub(bend, mul(u, dot(bend, u))); n = norm(n);
    return { el: add(add(S, mul(u, x)), mul(n, hgt)), wr: Wt };
  }
  const POSES = {
    standing: (B) => { const J = standChain(B, 0, 2, 2); armsHang(J, B, 3); return J; },
    squat: (B, f, o) => {
      const J = standChain(B, 26 * f, (o.kmax || 112) * f, 8 + (o.lean || 32) * f);
      if (o.out) { // knees out: swing each knee around the hip-ankle line, so limb lengths and the knee angle stay the same
        for (const [s, sx] of [['L', 1], ['R', -1]]) { const h = J['hip' + s], n = norm(sub(J['an' + s], h)), v = sub(J['kn' + s], h), t = rad(o.out) * sx * Math.min(1, f * 1.5), c = Math.cos(t), k = cross(n, v), d = dot(n, v) * (1 - c);
          const g = sgn => add(h, add(add(mul(v, c), mul(k, Math.sin(t) * sgn)), mul(n, d))), a1 = g(1), a2 = g(-1); J['kn' + s] = a1.x * sx > a2.x * sx ? a1 : a2; }
      }
      if (o.shift) for (const k in J) if (!/^(an|he|to)/.test(k)) J[k] = V(J[k].x - o.shift * B.hipHalf * .9 * Math.min(1, f * 1.5) * (/^kn/.test(k) ? .5 : 1), J[k].y, J[k].z); // + = towards the right foot
      for (const [s, sx] of [['L', 1], ['R', -1]]) { const sh = J['sh' + s]; J['wr' + s] = add(sh, V(sx * .1 * B.h, .03 * B.h, -.03 * B.h)); J['el' + s] = add(sh, V(sx * .13 * B.h, -.09 * B.h, -.06 * B.h)); }
      return J;
    },
    trapdl: (B, f, o) => { const J = standChain(B, 12 * f, (o.kmax || 85) * f, 3 + (o.lean || 50) * f); armsHang(J, B, 0); return J; },
    rdl: (B, f, o) => { const J = standChain(B, 3 * f, 8 + 12 * f, 3 + (o.lean || 75) * f); armsHang(J, B, 0); for (const s of ['L', 'R']) J['wr' + s] = add(J['wr' + s], V(0, 0, .02 * B.h * f)); return J; },
    curl: (B, f, o) => {
      const J = standChain(B, 0, 2, 2 + (o.swing || 0) * f);
      const e = 8 + (o.emax || 135) * f;
      for (const s of ['L', 'R']) { const el = add(J['sh' + s], mul(sag(180 - (o.drift || 0) * f), B.upper)); J['el' + s] = el; J['wr' + s] = add(el, mul(sag(180 - e), B.fore)); }
      return J;
    },
    incline: (B, f, o) => { // bench at o.tilt degrees, dumbbells pressed straight up
      const J = {}, t = rad(o.tilt || 35), hy = .27 * B.h;
      for (const [s, sx] of [['L', -1], ['R', 1]]) {
        const hip = V(sx * B.hipHalf, hy, -B.torso * Math.cos(t)), sh = V(sx * B.shHalf, hy + B.torso * Math.sin(t), 0); J['hip' + s] = hip; J['sh' + s] = sh;
        J['kn' + s] = add(hip, V(0, .03 * B.h, -B.thigh)); J['an' + s] = V(sx * B.hipHalf * 1.2, .045 * B.h, J['kn' + s].z + .03 * B.h); J['he' + s] = add(J['an' + s], V(0, -.03 * B.h, .03 * B.h)); J['to' + s] = add(J['an' + s], V(0, -.035 * B.h, -.09 * B.h));
        const top = add(sh, V(sx * .04 * B.h, (B.upper + B.fore) * .96, .01 * B.h)), bot = add(sh, V(sx * .12 * B.h, .09 * B.h, -.05 * B.h)), a = ik(sh, lerpV(top, bot, f), B.upper, B.fore, V(sx * .6, -.8, -.2)); J['el' + s] = a.el; J['wr' + s] = a.wr; }
      const sc = mul(add(J.shL, J.shR), .5), u = V(0, Math.sin(t), Math.cos(t)); J.earL = add(sc, add(mul(u, B.neck), V(-.045 * B.h, .02 * B.h, 0))); J.earR = add(sc, add(mul(u, B.neck), V(.045 * B.h, .02 * B.h, 0))); J.nose = add(sc, add(mul(u, B.neck), V(0, .07 * B.h, -.02 * B.h))); return J;
    },
    fly: (B, f, o) => { // arms wide, hands meet in front
      const J = standChain(B, 2, 6, o.lean || 6), arm = (B.upper + B.fore) * .95, g = rad((o.g0 || -4) + ((o.g1 || 106) - (o.g0 || -4)) * f);
      for (const [s, sx] of [['L', 1], ['R', -1]]) { const w = add(J['sh' + s], V(sx * arm * Math.cos(g), -arm * (o.drop || .15), arm * Math.sin(g))), a = ik(J['sh' + s], w, B.upper, B.fore, V(sx, .1, -.6)); J['el' + s] = a.el; J['wr' + s] = a.wr; }
      return J;
    },
    latraise: (B, f, o) => { // left arm, or both
      const J = standChain(B, 0, 3, 2); armsHang(J, B, 3); const g = rad(8 + ((o.top || 86) - 8) * f);
      for (const [s, sx] of o.two ? [['L', 1], ['R', -1]] : [['L', 1]]) { const d = V(sx * Math.sin(g), -Math.cos(g), .15), n = norm(d); J['el' + s] = add(J['sh' + s], mul(n, B.upper)); J['wr' + s] = add(J['el' + s], mul(norm(add(n, V(0, 0, .15))), B.fore)); }
      return J;
    },
    revfly: (B, f, o) => { // left arm sweeps from across the body to straight out
      const J = standChain(B, 0, 3, 2); armsHang(J, B, 3); const arm = (B.upper + B.fore) * .96, g = rad((o.g0 || 128) * (1 - f) + 6 * f), w = add(J.shL, V(arm * Math.cos(g), -arm * (o.drop || .1), arm * Math.sin(g))), a = ik(J.shL, w, B.upper, B.fore, V(.4, -.6, .5)); J.elL = a.el; J.wrL = a.wr; return J;
    },
    sapd: (B, f, o) => { const J = standChain(B, 4, 14, o.lean || 18); const g = (o.g0 || 118) * (1 - f) + 8 * f; armsHang(J, B, g); return J; },
    row: (B, f, o) => { // hinged, bar from hanging to the belly
      const J = standChain(B, 6, 32, (o.lean || 58) - (o.heave || 0) * f);
      for (const s of ['L', 'R']) { const sh = J['sh' + s], hang = add(sh, V(0, -(B.upper + B.fore) * .985, 0)), top = add(lerpV(J['hip' + s], sh, .32), V(sh.x - J['hip' + s].x, -.08 * B.h, .02 * B.h)), a = ik(sh, lerpV(hang, top, f), B.upper, B.fore, V(0, .6, -1)); J['el' + s] = a.el; J['wr' + s] = a.wr; }
      return J;
    },
    kneeraise: (B, f, o) => { // hanging still, knees come up
      const J = POSES.pullup(B, 0, {});
      for (const [s, sx] of [['L', 1], ['R', -1]]) { const hip = J['hip' + s]; J['kn' + s] = add(hip, mul(sag(176 - (o.up || 98) * f), B.thigh)); J['an' + s] = add(J['kn' + s], mul(sag(184 + 12 * f), B.shin)); J['he' + s] = add(J['an' + s], V(0, -.03 * B.h, -.03 * B.h)); J['to' + s] = add(J['an' + s], V(0, -.05 * B.h, .06 * B.h)); }
      return J;
    },
    bayes: (B, f, o) => { // one arm, upper arm held behind the body, cable from behind; the other arm hangs
      const J = standChain(B, 4, 10, (o.lean || 6) + (o.swing || 0) * f), e = 6 + (o.emax || 128) * f, back = o.back || 25;
      armsHang(J, B, 3); const el = add(J.shL, mul(sag(180 + back * (1 - .35 * f)), B.upper)); J.elL = el; J.wrL = add(el, mul(sag(180 + back * (1 - .35 * f) - e), B.fore));
      return J;
    },
    pushdown: (B, f, o) => { // both hands on a rope, elbows by the sides, forearms swing down
      const J = standChain(B, 4, 10, o.lean || 8), e = (o.e0 || 105) * (1 - f) + 6 * f;
      for (const s of ['L', 'R']) { const el = add(J['sh' + s], mul(sag(180 - (o.up || 8)), B.upper)); J['el' + s] = el; J['wr' + s] = add(el, mul(sag(180 - (o.up || 8) - e), B.fore)); }
      return J;
    },
    press: (B, f) => {
      const J = standChain(B, 0, 2, 2);
      const g = rad(78 + 97 * f);
      for (const [s, sx] of [['L', 1], ['R', -1]]) {
        const sh = J['sh' + s], el = add(sh, mul(norm(V(sx * Math.sin(g), -Math.cos(g), .25)), B.upper));
        J['el' + s] = el; J['wr' + s] = add(el, mul(norm(V(-sx * .12 * f, 1, .05)), B.fore));
      }
      return J;
    },
    shrug: (B, f) => {
      const J = standChain(B, 0, 2, 2); const ears = [J.earL, J.earR, J.nose];
      const up = .033 * B.h * f; J.shL = add(J.shL, V(0, up, 0)); J.shR = add(J.shR, V(0, up, 0));
      armsHang(J, B, 0); J.earL = ears[0]; J.earR = ears[1]; J.nose = ears[2]; return J;
    },
    pushup: (B, f, o) => {
      const J = {}, e = 8 + (o.emax || 95) * f, leg = B.shin + B.thigh, L = leg + B.torso, yw = .03 * B.h;
      const anY = .07 * B.h;
      const shFor = ee => { const el = V(0, yw + B.fore, 0); return add(el, mul(sag(ee), B.upper)); };
      const top = shFor(8), dz = Math.sqrt(Math.max(.01, L * L - (top.y - anY) ** 2)) - top.z;
      const sh0 = add(shFor(e), V(0, 0, dz));
      for (const [s, sx] of [['L', 1], ['R', -1]]) {
        J['wr' + s] = V(sx * B.shHalf * 1.15, yw, dz); J['el' + s] = V(sx * B.shHalf * 1.25, yw + B.fore, dz);
        J['sh' + s] = V(sx * B.shHalf, sh0.y, sh0.z);
        const an = V(sx * B.hipHalf * .8, anY, 0), hip = add(lerpV(an, J['sh' + s], leg / L), V(sx * .0, -(o.sag || 0), 0));
        J['an' + s] = an; J['hip' + s] = V(sx * B.hipHalf, hip.y, hip.z); J['kn' + s] = lerpV(an, J['hip' + s], .5);
        J['to' + s] = V(an.x, .01 * B.h, an.z - .03 * B.h); J['he' + s] = V(an.x, an.y + .03 * B.h, an.z + .03 * B.h);
      }
      const sc = mul(add(J.shL, J.shR), .5);
      J.earL = add(sc, V(.045 * B.h, .03 * B.h, .1 * B.h)); J.earR = add(sc, V(-.045 * B.h, .03 * B.h, .1 * B.h)); J.nose = add(sc, V(0, -.005 * B.h, .16 * B.h));
      return J;
    },
    bench: (B, f) => {
      const J = {}, yb = .25 * B.h, sy = yb + .06 * B.h;
      for (const [s, sx] of [['L', -1], ['R', 1]]) {
        const sh = V(sx * B.shHalf, sy, 0); J['sh' + s] = sh;
        J['hip' + s] = V(sx * B.hipHalf, yb + .05 * B.h, -B.torso);
        J['kn' + s] = add(J['hip' + s], V(0, .02 * B.h, -B.thigh));
        J['an' + s] = V(sx * B.hipHalf * 1.2, .045 * B.h, J['kn' + s].z + .05 * B.h);
        J['he' + s] = add(J['an' + s], V(0, -.03 * B.h, -.03 * B.h)); J['to' + s] = add(J['an' + s], V(0, -.035 * B.h, .09 * B.h));
        const wTop = add(sh, V(sx * .07 * B.h, (B.upper + B.fore) * .96, -.02 * B.h)), wBot = add(sh, V(sx * .1 * B.h, .1 * B.h, -.09 * B.h));
        const w = lerpV(wTop, wBot, f), a = ik(sh, w, B.upper, B.fore, V(sx * .6, -.8, -.2));
        J['el' + s] = a.el; J['wr' + s] = a.wr;
      }
      const sc = mul(add(J.shL, J.shR), .5);
      J.earL = add(sc, V(-.045 * B.h, .03 * B.h, .11 * B.h)); J.earR = add(sc, V(.045 * B.h, .03 * B.h, .11 * B.h)); J.nose = add(sc, V(0, .09 * B.h, .13 * B.h));
      return J;
    },
    pullup: (B, f, o) => {
      const J = {}, yb = B.ankleH + B.shin + B.thigh + B.torso + (B.upper + B.fore) * .97 + .12 * B.h;
      const d = (B.upper + B.fore) * .97 + ((o.top || .08) * B.h - (B.upper + B.fore) * .97) * f;
      const sw = (o.swing || 0);
      for (const [s, sx] of [['L', 1], ['R', -1]]) {
        const wr = V(sx * (B.shHalf + .07 * B.h), yb, 0), sh = V(sx * B.shHalf, yb - d, 0);
        const a = ik(sh, wr, B.upper, B.fore, V(sx, -.2, .3)); J['sh' + s] = sh; J['el' + s] = a.el; J['wr' + s] = a.wr;
      }
      const sc = mul(add(J.shL, J.shR), .5), down = sag(180 + sw);
      for (const [s, sx] of [['L', 1], ['R', -1]]) {
        const hip = add(V(sx * B.hipHalf, sc.y, sc.z), mul(down, B.torso)); J['hip' + s] = hip;
        J['kn' + s] = add(hip, mul(sag(180 + sw + 10), B.thigh)); J['an' + s] = add(J['kn' + s], mul(sag(180 + sw - 25), B.shin));
        J['he' + s] = add(J['an' + s], V(0, -.03 * B.h, -.03 * B.h)); J['to' + s] = add(J['an' + s], V(0, -.05 * B.h, .06 * B.h));
      }
      head(J, B, 0); return J;
    },
    dip: (B, f, o) => { // hands fixed on bars at hip height, body lowers and leans a little, knees bent behind
      const J = {}, yb = .62 * B.h, arm = (B.upper + B.fore) * .985, d = arm - (o.drop || .2) * B.h * f, ln = 6 + (o.lean || 20) * f;
      for (const [s, sx] of [['L', 1], ['R', -1]]) { const wr = V(sx * (B.shHalf + .04 * B.h), yb, 0), sh = V(sx * B.shHalf, yb + d, .05 * B.h * f), a = ik(sh, wr, B.upper, B.fore, V(sx * .25, 0, -1)); J['sh' + s] = sh; J['el' + s] = a.el; J['wr' + s] = a.wr; }
      const sc = mul(add(J.shL, J.shR), .5);
      for (const [s, sx] of [['L', 1], ['R', -1]]) { const hip = add(V(sx * B.hipHalf, sc.y, sc.z), mul(sag(180 + ln), B.torso)); J['hip' + s] = hip; J['kn' + s] = add(hip, mul(sag(175), B.thigh)); J['an' + s] = add(J['kn' + s], mul(sag(250), B.shin)); J['he' + s] = add(J['an' + s], V(0, .02 * B.h, -.03 * B.h)); J['to' + s] = add(J['an' + s], V(0, -.06 * B.h, -.03 * B.h)); }
      head(J, B, ln * .6); return J;
    },
    // transitions / setup helpers
    kneel: (B) => { const J = POSES.pushup(B, 0, {}); for (const s of ['L', 'R']) { J['kn' + s] = V(J['kn' + s].x, .03 * B.h, J['hip' + s].z - .1 * B.h); J['hip' + s] = add(J['kn' + s], V(0, B.thigh * .9, .05 * B.h)); } return J; },
    sitting: (B) => { const J = standChain(B, 0, 90, 5); for (const k in J) J[k] = add(J[k], V(0, -(B.thigh * .95), -B.thigh * .2)); armsHang(J, B, 10); return J; },
    lyingArmsDown: (B) => { const J = POSES.bench(B, 0); for (const [s, sx] of [['L', 1], ['R', -1]]) { const sh = J['sh' + s]; J['el' + s] = add(sh, V(sx * .03 * B.h, -.02 * B.h, -B.upper)); J['wr' + s] = add(J['el' + s], V(0, .01 * B.h, -B.fore)); } return J; },
    hangBelowBar: (B) => { const J = POSES.standing(B); for (const s of ['L', 'R']) { J['el' + s] = add(J['sh' + s], V(0, B.upper * .3, .05)); J['wr' + s] = add(J['el' + s], V(0, B.fore, 0)); } return J; },
  };

  /* ---------- scenario timeline ---------- */
  // Each segment: {dur, pose:(t)=>joints, rep?:bool, full?:bool}
  function buildTimeline(ex, B, r, opt) {
    const segs = [], P = POSES, o = opt.o;
    const exPose = f => P[ex](B, f, o);
    const hold = (pf, dur, sway = .01) => segs.push({ dur, pose: t => { const J = pf(); const dx = Math.sin(t * 2.1) * sway * B.h * .3; for (const k in J) J[k] = add(J[k], V(dx, 0, 0)); return J; } });
    const blend = (pa, pb, dur) => segs.push({ dur, pose: t => { const A = pa(), Bp = pb(), J = {}; const e = ease(t / dur); for (const k in A) J[k] = lerpV(A[k], Bp[k], e); return J; } });
    const wd = opt.walkDir || V(1, 0, 0);
    const walk = (pf, dur, from) => segs.push({ dur, pose: t => { const J = pf(); const dx = from * (1 - ease(t / dur)); const bob = Math.abs(Math.sin(t * 6)) * .02 * B.h; for (const k in J) J[k] = add(J[k], add(mul(wd, dx), V(0, bob, 0))); return J; } });
    const standingLike = ['squat', 'trapdl', 'rdl', 'curl', 'press', 'shrug', 'bayes', 'pushdown', 'fly', 'latraise', 'revfly', 'sapd', 'row'].includes(ex);
    const startPose = () => exPose(0), stand = () => P.standing(B);
    // --- setup
    if (opt.setup) {
      if (standingLike) { walk(stand, uni(r, 1, 2), uni(r, 1.2, 1.8) * (r() < .5 ? -1 : 1)); hold(stand, uni(r, .3, 1.2)); }
      if (ex === 'press') { blend(stand, startPose, .8); hold(startPose, uni(r, .4, 1)); }
      else if (ex === 'trapdl') { blend(stand, () => exPose(1), uni(r, .8, 1.3)); hold(() => exPose(1), uni(r, .5, 1.2)); }
      else if (standingLike) { blend(stand, startPose, .4); hold(startPose, uni(r, .3, .8)); }
      if (ex === 'pushup') { walk(stand, 1.2, 1.4); blend(stand, () => P.kneel(B), 1.4); hold(() => P.kneel(B), .5); blend(() => P.kneel(B), startPose, .8); hold(startPose, uni(r, .4, 1)); }
      if (ex === 'bench') { walk(stand, 1.2, 1.4); blend(stand, () => P.sitting(B), 1); blend(() => P.sitting(B), () => P.lyingArmsDown(B), 1.2); hold(() => P.lyingArmsDown(B), .6); blend(() => P.lyingArmsDown(B), startPose, .9); hold(startPose, uni(r, .4, 1)); }
      if (ex === 'dip') { walk(stand, 1.2, 1.4); hold(stand, .6); blend(stand, startPose, .8); hold(startPose, uni(r, .4, 1)); }
      if (ex === 'incline') { walk(stand, 1.2, 1.4); blend(stand, () => P.sitting(B), 1); blend(() => P.sitting(B), () => exPose(1), 1.2); hold(() => exPose(1), .6); blend(() => exPose(1), startPose, .9); hold(startPose, uni(r, .4, 1)); }
      if (ex === 'pullup' || ex === 'kneeraise') { walk(stand, 1.2, 1.4); hold(stand, .6); blend(() => P.hangBelowBar(B), startPose, .5); hold(startPose, uni(r, .4, 1)); }
    } else hold(ex === 'trapdl' ? () => exPose(1) : startPose, 1);
    // --- reps
    let truth = 0;
    const startsAtBottom = ex === 'trapdl';
    const plan = Array.from({ length: opt.reps }, (_, i) => { const half = i > 0 && r() < opt.halfRate; return { half, depth: half ? uni(r, .3, .48) : uni(r, .86, 1.03) }; });
    for (let i = 0; i < opt.reps; i++) {
      const { half, depth } = plan[i];
      const down = uni(r, opt.tempo[0], opt.tempo[1]), up = uni(r, opt.tempo[0] * .6, opt.tempo[1] * .7);
      const pb = r() < .5 ? uni(r, 0, ex === 'trapdl' ? 1.1 : .5) : 0, pt = r() < .55 ? uni(r, 0, opt.topPause) : 0;
      const bounce = !startsAtBottom && opt.bounce && r() < .4;
      if (!half) truth++;
      if (startsAtBottom) {
        // lift from where the last lowering ended; a "half" rep = didn't lower all the way to the floor before it
        segs.push({ dur: up, lab: (half ? 'HALF' : 'REP') + (i + 1), pose: t => exPose(depth * (1 - ease(t / up))) });
        hold(startPose, pt + .15, .004);
        const next = i < opt.reps - 1 ? plan[i + 1].depth : 1;
        if (i < opt.reps - 1 || !opt.setup) { segs.push({ dur: down, pose: t => exPose(next * ease(t / down)) }); hold(() => exPose(next), pb + .2, .003); }
      } else {
        segs.push({ dur: down, lab: (half ? 'half' : 'rep') + (i + 1), pose: t => exPose(depth * ease(t / down)) });
        if (bounce) segs.push({ dur: .35, pose: t => exPose(depth * (1 - .12 * Math.sin(Math.PI * t / .35))) });
        if (pb) hold(() => exPose(depth), pb, .003);
        segs.push({ dur: up, pose: t => exPose(depth * (1 - ease(t / up))) });
        hold(startPose, pt + .05, .006);
      }
    }
    // --- deep half reps at the end of the set (only when asked for)
    if (opt.pulses) {
      if (['curl', 'pullup', 'press'].includes(ex)) for (let i = 0; i < opt.pulses; i++) { segs.push({ dur: .9, pose: t => exPose(.42 * ease(t / .9)) }); segs.push({ dur: .9, pose: t => exPose(.42 * (1 - ease(t / .9))) }); hold(startPose, .25, .006); }
      else { truth++; segs.push({ dur: 1.2, pose: t => exPose(ease(t / 1.2)) });
        for (let i = 0; i < opt.pulses; i++) { segs.push({ dur: .8, pose: t => exPose(1 - .5 * ease(t / .8)) }); segs.push({ dur: .8, pose: t => exPose(.5 + .5 * ease(t / .8)) }); }
        segs.push({ dur: 1.5, pose: t => exPose(1 - ease(t / 1.5)) }); hold(startPose, .4, .006); }
    }
    // --- finish / walk off
    if (opt.setup) {
      const endP = () => exPose(0);
      if (ex === 'trapdl') { blend(endP, () => exPose(1), uni(r, .9, 1.3)); hold(() => exPose(1), uni(r, 1.2, 2.5)); blend(() => exPose(1), stand, uni(r, .8, 1.2)); hold(stand, .6); walk(stand, 1, 1.5); }
      else if (ex === 'rdl') { blend(endP, () => P.trapdl(B, 1, {}), 1.2); hold(() => P.trapdl(B, 1, {}), 1); blend(() => P.trapdl(B, 1, {}), stand, 1); walk(stand, 1, 1.5); }
      else if (ex === 'press') { blend(endP, stand, .8); hold(stand, .5); walk(stand, 1, 1.5); }
      else if (ex === 'pushup') { blend(endP, () => P.kneel(B), 1); blend(() => P.kneel(B), stand, 1.3); walk(stand, 1.2, 1.5); }
      else if (ex === 'bench') { blend(endP, () => P.lyingArmsDown(B), .8); blend(() => P.lyingArmsDown(B), () => P.sitting(B), 1.2); blend(() => P.sitting(B), stand, 1); walk(stand, 1, 1.5); }
      else if (ex === 'dip') { blend(endP, stand, .8); hold(stand, .6); walk(stand, 1, 1.5); }
      else if (ex === 'incline') { blend(endP, () => P.sitting(B), 1.4); blend(() => P.sitting(B), stand, 1); walk(stand, 1, 1.5); }
      else if (ex === 'pullup' || ex === 'kneeraise') { blend(endP, () => P.hangBelowBar(B), .5); hold(stand, .6); walk(stand, 1, 1.5); }
      else { hold(endP, .6); walk(stand, 1.2, 1.5); }
    } else hold(startPose, 1);
    return { segs, truth };
  }

  /* ---------- camera ---------- */
  function makeCamera(ex, B, r, opt) {
    const portrait = opt.portrait, Wd = portrait ? 720 : 1280, Ht = portrait ? 1280 : 720;
    const vfov = rad(portrait ? 66 : 46), F = (Ht / 2) / Math.tan(vfov / 2);
    const lying = ex === 'pushup' || ex === 'bench';
    const target = ex === 'shrug' && opt.near ? V(0, .84 * B.h, 0) : ex === 'shrug' && opt.tight ? V(0, .72 * B.h, 0) : lying ? V(0, .2 * B.h, ex === 'pushup' ? .35 * B.h : -.15 * B.h) : ex === 'pullup' || ex === 'kneeraise' ? V(0, .65 * B.h, 0) : ex === 'dip' ? V(0, .6 * B.h, 0) : V(0, .5 * B.h, 0);
    const span = lying ? 1.35 * B.h : ex === 'pullup' || ex === 'kneeraise' ? 1.45 * B.h : ex === 'shrug' && opt.near ? .42 * B.h : ex === 'shrug' && opt.tight ? .62 * B.h : 1.15 * B.h;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * Wd / Ht);
    const D = Math.max(span / 2 / Math.tan(Math.min(vfov, lying ? hfov : vfov) / 2) * uni(r, 1.05, 1.3), opt.near ? .8 : 1.8);
    const hc = lying ? uni(r, .15, .6) : ex === 'pullup' || ex === 'kneeraise' ? uni(r, .9, 1.4) : opt.near ? uni(r, 1.1, 1.5) : uni(r, .6, 1.2);
    const psi = rad(opt.yaw), C = V(D * Math.sin(psi), hc, D * Math.cos(psi) + (ex === 'pushup' ? .35 * B.h : 0));
    const f = norm(sub(target, C)), roll = rad(uni(r, -3, 3));
    let rt = norm(cross(f, V(0, 1, 0))), up = cross(rt, f);
    const rt2 = add(mul(rt, Math.cos(roll)), mul(up, Math.sin(roll))), up2 = cross(rt2, f);
    return { W: Wd, H: Ht, right: norm(V(rt.x, 0, rt.z)), project: p => { const d = sub(p, C), z = dot(d, f); return { x: (Wd / 2 + F * dot(d, rt2) / z) / Wd, y: (Ht / 2 - F * dot(d, up2) / z) / Ht, z }; }, C };
  }

  /* ---------- tracker noise (MediaPipe-like) ---------- */
  function makeTracker(r, cam, opt) {
    const n = opt.noise, sideView = Math.abs(Math.sin(rad(opt.yaw))) > .7, nearLeft = Math.sin(rad(opt.yaw)) > 0;
    const err = Array.from({ length: 33 }, () => ({ x: 0, y: 0 })), bias = Array.from({ length: 33 }, () => ({ x: 0, y: 0 }));
    let swap = 0, drop = 0, frame = 0;
    const isLeft = i => [7, 11, 13, 15, 23, 25, 27, 29, 31].includes(i), isRight = i => [8, 12, 14, 16, 24, 26, 28, 30, 32].includes(i);
    return (J, dt) => {
      frame++;
      if (drop > 0) { drop--; return null; }
      if (r() < .005 * n * (dt / 33)) { drop = 1 + Math.floor(r() * 12); return null; }
      if (sideView && swap <= 0 && r() < .004 * n * (dt / 33)) swap = 3 + Math.floor(r() * 12);
      if (frame % 45 === 0) for (const b of bias) { b.x = gauss(r) * .012 * n; b.y = gauss(r) * .01 * n; }
      const lm = Array.from({ length: 33 }, () => ({ x: .5, y: .5, visibility: .05 }));
      for (const [name, i] of Object.entries(IDX)) {
        const p = cam.project(J[name]), far = sideView && (nearLeft ? isRight(i) : isLeft(i));
        const s = (far ? 2.6 : 1) * .0035 * n;
        if (p.z < .2) { lm[i] = { x: .5, y: .5, visibility: .02 }; continue; }
        err[i].x = .6 * err[i].x + gauss(r) * s; err[i].y = .6 * err[i].y + gauss(r) * s * (cam.W / cam.H);
        let x = p.x + err[i].x + (far ? bias[i].x : 0), y = p.y + err[i].y + (far ? bias[i].y : 0);
        let vis = far ? uni(r, .45, .85) : uni(r, .86, .99);
        if (!sideView) vis = uni(r, .82, .98);
        if (x < -.02 || x > 1.02 || y < -.02 || y > 1.02) vis = uni(r, .05, .3);
        lm[i] = { x, y, visibility: vis };
      }
      if (r() < .02 * n) { const i = pick(r, [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]); lm[i] = { ...lm[i], x: lm[i].x + (r() - .5) * .12, y: lm[i].y + (r() - .5) * .08 }; }
      if (swap > 0) { swap--; for (const [a, b] of SWAP) { const t = lm[a]; lm[a] = lm[b]; lm[b] = t; } }
      return lm;
    };
  }

  /* ---------- public: make a scenario ---------- */
  const NATURAL = { squat: [90, 60], pushup: [90, 60], curl: [90, 60, 20], press: [0, 25], trapdl: [90, 60], shrug: [0, 20], bench: [90, 65], rdl: [90, 60], pullup: [0, 180, 30], dip: [90, 60], bayes: [90, 60], pushdown: [90, 60], incline: [90, 65], fly: [0, 15], latraise: [0, 20], revfly: [0, 15], sapd: [90, 60], row: [90, 60], kneeraise: [90, 60] };
  function scenario(ex, seed, over = {}) {
    const r = rng(seed * 7919 + 13);
    const B = makeBody(r);
    const views = NATURAL[ex];
    const opt = Object.assign({
      yaw: pick(r, views) + uni(r, -12, 12) * (r() < .5 ? 1 : -1),
      portrait: r() < .65, fps: pick(r, [30, 30, 24, 15]), noise: pick(r, [.7, 1, 1, 1.5, 2.2]),
      reps: 5 + Math.floor(r() * 8), tempo: pick(r, [[.7, 1.2], [1, 2], [1.5, 3]]), topPause: pick(r, [.2, .8, 2]),
      bounce: true, halfRate: .08, setup: r() < .85, tight: r() < .7,
      o: { out: over && over.out || 0, shift: over && over.shift || 0, kmax: uni(r, 95, 125), lean: uni(r, 25, 45), emax: uni(r, 120, 140) }
    }, over);
    if (ex === 'trapdl') opt.o = { kmax: uni(r, 70, 95), lean: uni(r, 40, 55) };
    if (ex === 'rdl') opt.o = { lean: uni(r, 60, 85) };
    if (ex === 'pushup') opt.o = { emax: uni(r, 85, 105) };
    if (ex === 'dip') opt.o = { drop: uni(r, .15, .21), lean: uni(r, 10, 30) };
    if (ex === 'pullup') opt.o = { top: uni(r, .05, .1) };
    if (ex === 'incline') opt.o = { tilt: uni(r, 28, 45) };
    if (ex === 'fly') opt.o = { g0: uni(r, -8, 6), g1: uni(r, 98, 108), drop: uni(r, .05, .35), lean: uni(r, 3, 14) };
    if (ex === 'latraise') opt.o = { two: r() < .4, top: uni(r, 78, 96) };
    if (ex === 'revfly') opt.o = { g0: uni(r, 112, 138), drop: uni(r, 0, .2) };
    if (ex === 'sapd') opt.o = { g0: uni(r, 100, 135), lean: uni(r, 10, 30) };
    if (ex === 'row') opt.o = { lean: uni(r, 45, 72) };
    if (ex === 'kneeraise') opt.o = { up: uni(r, 84, 112) };
    if (ex === 'bayes') opt.o = { emax: uni(r, 112, 135), back: uni(r, 15, 35), lean: uni(r, 2, 14) };
    if (ex === 'pushdown') opt.o = { e0: uni(r, 90, 118), up: uni(r, 0, 18), lean: uni(r, 3, 18) };
    if (ex === 'curl') opt.o = { emax: uni(r, 120, 140) };
    Object.assign(opt.o, over.form || {}); // force a kind of bad form
    const cam = makeCamera(ex, B, r, opt); opt.walkDir = cam.right;
    const tl = buildTimeline(ex, B, r, opt), track = makeTracker(r, cam, opt);
    const frames = []; let t = 0;
    const wErr = Array.from({ length: 33 }, () => [0, 0, 0]);
    const dtMs = 1000 / opt.fps;
    let si = 0, segT = 0;
    const total = tl.segs.reduce((a, s) => a + s.dur, 0);
    while (t < total * 1000) {
      while (si < tl.segs.length - 1 && segT > tl.segs[si].dur) { segT -= tl.segs[si].dur; si++; }
      const J = tl.segs[si].pose(Math.min(segT, tl.segs[si].dur));
      const dt = dtMs * uni(r, .8, 1.2);
      const lm = track(J, dt);
      const hc = mul(add(J.hipL, J.hipR), .5);
      // 3D points like MediaPipe's world landmarks: hip-centred, lined up with the camera, worst in depth, errors that drift
      const right = norm(cam.right), away = cross(V(0, 1, 0), right);
      let wl = null;
      if (lm) {
        const raw = Array.from({ length: 33 }, () => V(0, 0, 0)); Object.entries(IDX).forEach(([k, n]) => { raw[n] = sub(J[k], hc); });
        const keep = Math.exp(-dt / 120), fresh = Math.sqrt(1 - keep * keep);
        wl = raw.map((p, n) => { const e = wErr[n], g = [gauss(r), gauss(r), gauss(r)]; [.015, .015, .04].forEach((s, a) => { e[a] = e[a] * keep + g[a] * fresh * s * opt.noise; });
          return { x: dot(p, right) + e[0], y: -p.y + e[1], z: dot(p, away) + e[2] }; });
      }
      frames.push({ t: Math.round(t), lm, wl, lab: tl.segs[si].lab || '', truth: J });
      t += dt; segT += dt / 1000;
    }
    // over.hide: body parts out of the picture. The tracker still guesses them, badly and with low confidence
    if (over.hide) { const q = rng(seed + 99); for (const f of frames) if (f.lm) for (const i of over.hide) { f.lm[i] = { x: f.lm[i].x + gauss(q) * .06, y: f.lm[i].y + gauss(q) * .06, visibility: uni(q, .02, .3) }; const w = f.wl[i]; f.wl[i] = { x: w.x + gauss(q) * .08, y: w.y + gauss(q) * .08, z: w.z + gauss(q) * .15 }; } }
    return { ex, seed, W: cam.W, right: norm(cam.right), H: cam.H, truth: tl.truth, opt: { yaw: Math.round(opt.yaw), fps: opt.fps, noise: opt.noise, portrait: opt.portrait, setup: opt.setup, reps: opt.reps }, frames };
  }
  root.FCSim = { scenario, POSES, makeBody, rng };
})(typeof window !== 'undefined' ? window : globalThis);
