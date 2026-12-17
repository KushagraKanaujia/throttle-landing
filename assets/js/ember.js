/* Throttle: the logo's red gradient, drawn live, and the scroll film on the home page.
   No libraries. If WebGL is missing or the visitor prefers less motion, the page shows its plain layout. */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var calm = w.matchMedia("(prefers-reduced-motion: reduce)");

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision highp float;",
    "uniform float night;",
    "uniform vec2 res;uniform float time,dpr,flood,radius,cut,shade,dim;uniform vec2 pivot;",
    "uniform vec2 ang[3];uniform float heat[3];uniform vec3 paper;uniform vec2 ptr;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);",
    " return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){return noise(p)*.62+noise(p*2.03+7.1)*.28+noise(p*4.1+3.7)*.1;}",
    /* the ramp is mixed in linear light, so the middle stays clean instead of turning brown */
    "vec3 lin(vec3 c){return pow(c,vec3(2.2));}",
    "vec3 ramp(float t){",
    " vec3 a=lin(vec3(.086,.055,.051)),b=lin(vec3(.29,.055,.039)),c=lin(vec3(.737,.153,.063)),",
    "      e=lin(vec3(.988,.286,.149)),f=lin(vec3(1.,.545,.333)),g=lin(vec3(1.,.847,.737));",
    " vec3 k=mix(a,b,smoothstep(0.,.3,t));k=mix(k,c,smoothstep(.22,.52,t));k=mix(k,e,smoothstep(.45,.7,t));",
    " k=mix(k,f,smoothstep(.68,.87,t));return mix(k,g,smoothstep(.84,1.08,t));}",
    "float edge(vec2 q,float a){return q.y*cos(a)-q.x*sin(a);}",
    "void main(){",
    " vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);",
    " vec2 q=vec2(pivot.x-px.x,pivot.y-px.y)/radius;",
    " float rr=length(q),an=atan(q.y,q.x);",
    " vec2 flow=vec2(time*.035,-time*.022);",
    " vec2 s=px/min(res.x,res.y);",
    " float n=fbm(s*1.15+flow+ptr*.12);",
    " float m=fbm(s*1.7-flow*1.3+n*1.4);",
    " float aa=1.2/radius;",
    /* night falls as a quarter disc growing out of the pivot, with a thin ember on its rim */
    " float far=length(res)/radius*1.06,nr=rr-night*far;",
    " vec3 bg=mix(paper,vec3(.063,.043,.039),smoothstep(aa,-aa,nr)*step(.0005,night));",
    " vec3 col=lin(bg);",
    " float live=step(.0005,night)*(1.-smoothstep(.8,1.,night))*step(nr,0.);",
    " col+=ramp(.62)*exp(min(nr,0.)*9.)*live*.7;",
    " for(int i=0;i<3;i++){",
    "  vec2 A=ang[i];float span=max(A.y-A.x,.0001);",
    "  float lo=A.x<=.0005?q.y+.5:edge(q,A.x)-cut;",
    "  float hi=A.y>=1.5702?q.x+.5:-edge(q,A.y)-cut;",
    "  if(A.x<=.0005)lo=q.y; if(A.y>=1.5702)hi=q.x;",
    "  float inside=min(min(lo,hi),1.-rr);",
    "  float mask=smoothstep(-aa,aa,inside)*step(.004,span);",
    /* each blade is lit like a fold: dark on its lower edge, glowing on its upper one */
    "  float t=clamp((an-A.x)/span,0.,1.);",
    "  float lit=pow(t,1.25)*.64+rr*.3+(m-.5)*.56+.045;",
    /* a quiet patch under the number on each blade, so white text always reads */
    "  float q0=smoothstep(.06,.3,length(vec2(rr-.7,(t-.5)*span*.9)));",
    "  lit=mix(lit,mix(min(lit,.45),lit,q0),dim);",
    "  lit=mix(lit,lit*.22+.015,1.-heat[i]);",
    "  float rim=(exp(-max(hi,0.)*95.)*.22+exp(-max(1.-rr,0.)*60.)*.1)*heat[i];",
    "  col=mix(col,ramp(lit+rim),mask);",
    " }",
    /* the flood: one blade opened until it is the whole screen */
    " if(flood>.001){",
    "  vec2 u=px/res;float diag=u.x*.62+(1.-u.y)*.1;",
    "  float l=diag+(m-.5)*.85+(n-.5)*.35+.04;",
    "  float hush=smoothstep(.1,.95,u.x)*(1.-.0*u.y);l=mix(l,l*mix(.34,1.,hush),shade);",
    "  l=min(l,mix(1.1,mix(.46,1.1,smoothstep(.42,.8,u.x)),shade));",
    "  col=mix(col,ramp(l),flood);",
    " }",
    " col=pow(col,vec3(1./2.2));",
    " float g=grain(floor(px)+floor(mod(time*12.,64.))*vec2(5.3,3.7))-.5;",
    " float lum=dot(col,vec3(.3,.59,.11));",
    " float onp=step(.012,distance(col,bg));",
    " col+=g*.105*onp*(.35+lum);",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  function Ember(canvas) {
    var gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power", preserveDrawingBuffer: false });
    if (!gl) return null;
    var make = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var u = {};
    ["res", "time", "dpr", "flood", "radius", "cut", "shade", "dim", "pivot", "ang", "heat", "paper", "night", "ptr"].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });
    var scale = 1, me = {
      w: 0, h: 0, lost: false,
      size: function () {
        var W = canvas.clientWidth, H = canvas.clientHeight;
        /* a soft gradient does not need every retina pixel */
        scale = Math.min(w.devicePixelRatio || 1, W * H > 900000 ? 1.5 : 2);
        canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
        me.w = W; me.h = H;
      },
      draw: function (s, time) {
        if (me.lost) return;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform1f(u.time, time); gl.uniform1f(u.dpr, scale);
        gl.uniform1f(u.flood, s.flood || 0); gl.uniform1f(u.shade, s.shade || 0); gl.uniform1f(u.dim, s.dim || 0);
        gl.uniform1f(u.radius, Math.max(1, (s.r || 1) * scale)); gl.uniform1f(u.cut, s.cut || 0);
        gl.uniform2f(u.pivot, (s.x || 0) * scale, (s.y || 0) * scale);
        gl.uniform2fv(u.ang, s.ang || [0, 0, 0, 0, 0, 0]); gl.uniform1fv(u.heat, s.heat || [1, 1, 1]);
        gl.uniform3f(u.paper, 242 / 255, 237 / 255, 236 / 255); gl.uniform1f(u.night, s.night || 0);
        gl.uniform2f(u.ptr, s.px || 0, s.py || 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
    canvas.addEventListener("webglcontextlost", function () { me.lost = true; canvas.classList.remove("on"); root.classList.remove("film-on"); });
    return me;
  }

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var part = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var io = function (t) { return t * t * t * (t * (t * 6 - 15) + 10); };
  var out = function (t) { return 1 - Math.pow(1 - t, 4); };

  /* ---------- bands: a plain gradient area that drifts while you can see it ---------- */
  function band(el) {
    var c = d.createElement("canvas"); c.setAttribute("aria-hidden", "true"); c.className = "ember-live";
    el.insertBefore(c, el.firstChild);
    var e = Ember(c); if (!e) { c.remove(); return; }
    var on = false, raf = 0, last = 0, shade = 1;
    var frame = function (t) {
      raf = 0; if (!on) return;
      if (t - last > 30) { last = t; e.draw({ flood: 1, shade: shade }, 20 + t / 1000); c.classList.add("on"); }
      raf = requestAnimationFrame(frame);
    };
    new ResizeObserver(function () { e.size(); e.draw({ flood: 1, shade: shade }, 20); }).observe(c);
    new IntersectionObserver(function (es) {
      on = es[0].isIntersecting && !calm.matches;
      if (es[0].isIntersecting && calm.matches) { e.draw({ flood: 1, shade: shade }, 24); c.classList.add("on"); }
      if (on && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: "80px" }).observe(el);
  }

  /* ---------- the film ---------- */
  var Q = Math.PI / 2, A1 = Q * 3 / 16, A2 = Q * 8 / 16;
  function film(sec) {
    var stage = sec.querySelector(".stage"), c = sec.querySelector("canvas");
    var e = Ember(c); if (!e) return;
    root.classList.add("film-on");
    var nav = d.querySelector(".nav");
    var beat = {}; [].forEach.call(sec.querySelectorAll("[data-beat]"), function (b) { beat[b.getAttribute("data-beat")] = b; });
    var tags = [].slice.call(sec.querySelectorAll(".tagged"));
    var heroEnd = 0, last = 0, top = 0, len = 1, p = 0, want = 0, t0 = performance.now(), on = true, raf = 0, ptr = [0, 0], ptrW = [0, 0];

    var measure = function () {
      e.size(); var act = beat.hero.querySelector(".act"); heroEnd = act.offsetTop + act.offsetHeight;
      top = sec.getBoundingClientRect().top + w.scrollY; len = Math.max(1, sec.offsetHeight - stage.offsetHeight);
      read(); kick();
    };
    var read = function () { want = clamp((w.scrollY - top) / len) * .92; };
    /* fade a block in over [a,b] and out over [c,d], with a small rise */
    var show = function (el, a, b, cc, dd) {
      if (!el) return;
      var i = a < 0 ? 1 : io(part(p, a, b)), o = cc > 1 ? 0 : io(part(p, cc, dd)), v = i * (1 - o);
      el.style.opacity = v.toFixed(3);
      el.style.transform = "translate3d(0," + ((1 - i) * 36 - o * 36).toFixed(1) + "px,0)";
      el.style.visibility = v < .01 ? "hidden" : "visible";
    };
    var frame = function (now) {
      raf = 0;
      var dt = Math.min(50, now - (last || now - 16.7)), k = 1 - Math.pow(.84, dt / 16.7), kp = 1 - Math.pow(.94, dt / 16.7); last = now;
      p += (want - p) * k; if (Math.abs(want - p) < .0004) p = want;
      ptr[0] += (ptrW[0] - ptr[0]) * kp; ptr[1] += (ptrW[1] - ptr[1]) * kp;
      var W = e.w, H = e.h, wide = W > 960, time = (now - t0) / 1000;
      var intro = out(clamp(time / 1.5)), in2 = out(clamp((time - .12) / 1.5)), in3 = out(clamp((time - .24) / 1.5));

      /* camera: the fan grows from the corner of the hero to fill the lower screen */
      var go = io(part(p, .03, .25)), night = io(part(p, .04, .15));
      var r0 = wide ? Math.min(W * .5, H * .86, 860) : Math.max(180, Math.min(W * .98, H - heroEnd - 24)), r1 = wide ? Math.min(W * .8, H - 92) : Math.min(W * 1.06, H * .62);
      var s = { r: mix(r0, r1, go), cut: 1 / 32, night: night, dim: go * (1 - io(part(p, .67, .74))), flood: 0, shade: 1, px: ptr[0], py: ptr[1] };
      s.x = W - mix(0, wide ? Math.max(0, (W - r1) * .36) : 0, go); s.y = H;

      /* 1: all three stand. 2 and 3: two fold shut. 4: the last one opens to the full quarter, then floods. */
      var f1 = io(part(p, .41, .5)), f2 = io(part(p, .59, .68)), open = io(part(p, .69, .8));
      var a1 = A1 * (1 - f1), a2 = mix(A2, 0, f2), lo2 = a1 * (1 - f2);
      var b1 = [0, a1 * intro], b2 = [lo2 * in2, a2 * in2], b3 = [a2 * in3, Q * in3];
      s.ang = b1.concat(b2, b3);
      s.heat = [1 - io(part(p, .31, .37)), 1 - io(part(p, .5, .55)), 1];
      s.r *= 1 + open * 3.4; s.x += open * W * .35; s.y += open * H * .2;
      s.flood = io(part(p, .73, .79));
      e.draw(s, 14 + time);

      /* the words sit on their blades */
      var mids = [A1 / 2 * (1 - f1), mix((A1 + A2) / 2, 0, f2), (A2 + Q) / 2], rad = [.72, .71, .66];
      tags.forEach(function (t, i) {
        var a = mids[i], x = s.x - Math.cos(a) * s.r * rad[i], y = s.y - Math.sin(a) * s.r * rad[i];
        var v = io(part(p, .17 + i * .025, .25 + i * .025)) * (1 - (i === 0 ? io(part(p, .37, .42)) : i === 1 ? io(part(p, .56, .61)) : io(part(p, .67, .72))));
        t.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(-50%,-50%)";
        t.style.opacity = v.toFixed(3); t.style.visibility = v < .01 ? "hidden" : "visible";
        t.classList.toggle("bad", p > (i === 0 ? .34 : i === 1 ? .52 : 2));
      });
      show(beat.hero, -1, 0, .015, .06);
      show(beat.three, .135, .18, .31, .35);
      show(beat.one, .34, .38, .48, .52);
      show(beat.two, .51, .55, .66, .7);
      show(beat.pass, .74, .81, 2, 2);
      if (nav) { var held = w.scrollY < top + sec.offsetHeight - nav.offsetHeight - 1; nav.classList.toggle("over-dark", night > .6 && held); nav.classList.toggle("logo-dark", night > .86 && held); }   /* the disc reaches the links first, the logo last */
      if (on && (p !== want || !calm.matches)) kick();
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };
    w.addEventListener("scroll", function () { read(); if (nav && w.scrollY >= top + sec.offsetHeight - nav.offsetHeight - 1) nav.classList.remove("over-dark", "logo-dark"); if (on) kick(); }, { passive: true });
    if (w.matchMedia("(hover: hover)").matches) stage.addEventListener("pointermove", function (ev) { ptrW = [ev.clientX / e.w - .5, ev.clientY / e.h - .5]; });
    new ResizeObserver(measure).observe(stage);
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; if (on) kick(); }).observe(sec);
    measure(); p = want; if (p > .02) t0 -= 3000;
    c.classList.add("on");
  }

  var f = d.querySelector(".film");
  if (f && !calm.matches && w.innerHeight >= 520) film(f);   /* a phone on its side gets the plain layout */
  [].forEach.call(d.querySelectorAll(".ember"), band);
  w.ThrottleEmber = Ember;
})();
