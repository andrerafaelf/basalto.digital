// Black sand that forms Madeira, then writes the word in <body data-word>, with the orange grain as its full stop.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('canvas');
const spark = document.querySelector('.spark');
const button = document.querySelector('.blow');
const WORD = document.body.dataset.word;
const TRAIL = 10, DEPTH = 2600;
const FLY = 1900, HOLD = 900;

// ─── Shapes: n points in a box one unit wide, in random order ────────────────
const MAP = { w: 420, h: 200, aspect: 0.487 };
const FUNCHAL = [(-16.9086 + 17.275) / 0.625 - 0.5, (0.5 - (32.88 - 32.6496) / 0.255) * MAP.aspect, 0.004];

function beach(n) {
	const out = new Float32Array(n * 3);
	for (let i = 0; i < out.length; i++) out[i] = (Math.random() - 0.5) * (i % 3 === 2 ? 0.4 : 1.25);
	return out;
}

/** n points, denser where weight(cell) is higher. */
function scatter(n, cells, weight, place) {
	const sums = new Float32Array(cells);
	let sum = 0;
	for (let i = 0; i < cells; i++) sums[i] = sum += weight(i);
	const out = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const target = Math.random() * sum;
		let lo = 0, hi = cells - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (sums[mid] < target) lo = mid + 1;
			else hi = mid;
		}
		out.set(place(lo), i * 3);
	}
	return out;
}

/** Madeira in low sun: sand gathers on the slopes facing away from it and along the coast. */
function island(n, heights) {
	const { w, h, aspect } = MAP;
	const at = (x, y) => heights[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
	return scatter(n, w * h, (i) => {
		const x = i % w, y = Math.floor(i / w);
		if (!at(x, y)) return 0;
		const dx = (at(x + 1, y) - at(x - 1, y)) / 9, dy = (at(x, y + 1) - at(x, y - 1)) / 9;
		const shade = (dx * 0.75 + dy * 0.66 + 0.55) / Math.sqrt(1 + dx * dx + dy * dy);
		const coast = !at(x + 1, y) || !at(x - 1, y) || !at(x, y + 1) || !at(x, y - 1);
		return 0.16 + Math.max(0, Math.min(1, shade)) ** 2.1 * 3.4 + (coast ? 3 : 0);
	}, (i) => [((i % w) + Math.random()) / w - 0.5, (0.5 - (Math.floor(i / w) + Math.random()) / h) * aspect, ((heights[i] + Math.random() * 3) / 255) * 0.125]);
}

/** The word, and where its full stop goes. */
function word(n, text) {
	const c = document.createElement('canvas'), W = 900, H = 420, size = 300;
	c.width = W;
	c.height = H;
	const x = c.getContext('2d', { willReadFrequently: true });
	const font = (px) => { x.font = `800 ${px}px Archivo`; x.letterSpacing = `${-px * 0.045}px`; };
	font(size);
	const px = size * (W * 0.86) / x.measureText(text).width;
	font(px);
	const width = x.measureText(text).width, r = px * 0.095, all = width + r * 2.1;
	const left = (W - all) / 2, base = H * 0.72;
	x.fillText(text, left, base);
	const d = x.getImageData(0, 0, W, H).data;
	const points = scatter(n, W * H, (i) => d[i * 4 + 3] / 255, (i) => {
		const spill = Math.random() < 0.03 ? 0.05 : 0;
		return [((i % W) + Math.random()) / W - 0.5 + (Math.random() - 0.5) * spill, (H / 2 - Math.floor(i / W) - Math.random()) / W + (Math.random() - 0.5) * spill, (Math.random() - 0.5) * 0.03];
	});
	return { points, stop: [(left + width + r * 1.1) / W - 0.5, (H / 2 - base + r) / W, 0], r: r / W };
}

// ─── Where each shape sits on screen ─────────────────────────────────────────
let W = 0, H = 0, room;
/** The space between the header and the texts; beside them on a phone held sideways. */
function measure() {
	const box = (s) => document.querySelector(s).getBoundingClientRect();
	const top = box('header').bottom - box('.top').top;
	const below = box(low() ? 'h1' : 'main').top - box('.top').top;
	const right = low() ? box('.side').left - 16 : W;
	const left = low() ? box('h1').left : 0;
	room = { left, top, width: right - left, height: Math.max(60, below - top) };
}
const phone = () => W < 760;
const low = () => H <= 480 && W > H;
const lying = (yaw, pitch) => {
	const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.sin(pitch), b = Math.cos(pitch);
	return [c, s * a, -s * b, -s, c * a, -c * b, 0, b, a];
};
const FLAT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function frame(shape) {
	if (shape === 'beach') return { m: FLAT, o: [0, 0, Math.max(W, H)] };
	const m = shape === 'island' ? lying(-0.08, 0.92) : FLAT;
	const { left, top, width, height } = room;
	if (!phone() && !low()) {
		// how far down each shape reaches, so on a low window it never covers the texts
		const [up, wide, high, tall, down] = shape === 'island' ? [0.12, 0.8, 1.5, 0.46, 0.23] : [0.13, 0.92, 1.6, 0.27, 0.13];
		const size = Math.min(W * wide, H * high, height / tall);
		return { m, o: [0, Math.max(H * up, H / 2 - top - height + size * down), size] };
	}
	// small screens: whatever room the texts leave
	const tall = shape === 'island' ? 0.46 : 0.32;
	return { m, o: [left + width / 2 - W / 2, H / 2 - top - height / 2, Math.min(width * (shape === 'island' ? 0.96 : 1.02), height / tall)] };
}
function project({ m, o }, p) {
	const [x, y, z] = [0, 1, 2].map((r) => (m[r] * p[0] + m[r + 3] * p[1] + m[r + 6] * p[2]) * o[2]);
	return [x * (1 + z / DEPTH) + o[0], y * (1 + z / DEPTH) + o[1]];
}

// ─── Drawing ─────────────────────────────────────────────────────────────────
const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec4 r;
uniform mat3 uA, uB; uniform vec3 uOA, uOB, uSpark; uniform float uT, uD, uReach, uGrow; uniform vec2 uR; uniform vec3 uTrail[${TRAIL}];
out float vHeat; out float vTone;
void main() {
  float k = clamp(uT * 1.55 - r.x * .55, 0., 1.); k = k * k * (3. - 2. * k);
  vec3 pa = uA * a * uOA.z, pb = uB * b * uOB.z;
  pa.xy = pa.xy * (1. + pa.z / ${DEPTH}.) + uOA.xy; pb.xy = pb.xy * (1. + pb.z / ${DEPTH}.) + uOB.xy;
  vec3 p = mix(pa, pb, k);
  // in flight the sand curls like wind instead of travelling in straight lines
  float mid = sin(k * 3.14159);
  float an = sin(p.y * .0042 + r.w * 1.7) * 2.4 + cos(p.x * .0034 - r.w) * 2.1;
  p.xy += mid * vec2(cos(an), sin(an)) * uR.y * (.05 + .2 * r.z);
  float heat = 0.;
  for (int i = 0; i < ${TRAIL}; i++) {
    vec2 d = p.xy - uTrail[i].xy; float l = length(d), f = uTrail[i].z * exp(-l * l / (uReach * uReach));
    p.xy += d / (l + 6.) * f * uReach * (.22 + .3 * r.z); heat += f * .55;
  }
  vec2 d = p.xy - uSpark.xy; float l = length(d); p.xy += d / (l + .01) * max(0., uSpark.z - l) * .92;
  vHeat = clamp(heat * (.4 + r.z), 0., 1.); vTone = r.y;
  gl_Position = vec4(p.x / uR.x * 2., p.y / uR.y * 2., 0., 1.);
  gl_PointSize = (1.05 + 1.25 * r.y * r.y + vHeat * 1.3) * uD * uGrow * (1. + mid * .25);
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
in float vHeat; in float vTone; out vec4 o;
void main() {
  float m = 1. - smoothstep(.36, .5, length(gl_PointCoord - .5)); if (m < .02) discard;
  float al = m * mix(.72, 1., vTone); o = vec4(mix(vec3(.043, .055, .059), vec3(1., .322, 0.), vHeat) * al, al);
}`;

function build(gl, n) {
	const program = gl.createProgram();
	for (const [source, type] of [[VERTEX, gl.VERTEX_SHADER], [FRAGMENT, gl.FRAGMENT_SHADER]]) {
		const shader = gl.createShader(type);
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
	gl.useProgram(program);
	const buffer = (data) => {
		const b = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		return b;
	};
	buffer(Float32Array.from({ length: n * 4 }, Math.random));
	gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
	for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	const u = (name) => gl.getUniformLocation(program, name);
	return { buffer, u: { A: u('uA'), B: u('uB'), OA: u('uOA'), OB: u('uOB'), spark: u('uSpark'), t: u('uT'), d: u('uD'), reach: u('uReach'), grow: u('uGrow'), r: u('uR'), trail: u('uTrail') } };
}

async function start() {
	const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
	if (!gl) return;
	const [heights] = await Promise.all([
		fetch('/madeira.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no map')))),
		document.fonts.load('800 100px Archivo')
	]);
	const n = innerWidth < 760 ? 38000 : 80000;
	const { buffer, u } = build(gl, n);
	const { points, stop, r } = word(n, WORD);
	const shapes = { beach: buffer(beach(n)), island: buffer(island(n, new Uint8Array(heights))), word: buffer(points) };

	let from = 'beach', to = calm ? 'word' : 'island', begun = performance.now(), intro = !calm, last = 0, queued = 0;
	const trail = new Float32Array(TRAIL * 3);
	let head = 0;

	function resize() {
		const density = Math.min(devicePixelRatio || 1, 2);
		W = canvas.clientWidth;
		H = canvas.clientHeight;
		measure();
		canvas.width = Math.round(W * density);
		canvas.height = Math.round(H * density);
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.uniform2f(u.r, W, H);
		gl.uniform1f(u.d, density);
		// how far a finger or mouse pushes the sand
		gl.uniform1f(u.reach, phone() || low() ? 40 : 72);
		wake();
	}
	/** Centre and radius of the orange grain in a shape. */
	const grain = (shape) => {
		if (shape === 'beach') return [0, H * 0.5 + 60, phone() ? 7 : 9];
		const f = frame(shape);
		return shape === 'island' ? [...project(f, FUNCHAL), phone() ? 7 : 9] : [...project(f, stop), r * f.o[2]];
	};
	function draw(now) {
		queued = 0;
		const past = Math.min(50, now - last);
		last = now;
		const t = calm ? 1 : Math.min(1, (now - begun) / FLY);
		let heat = 0;
		for (let i = 2; i < trail.length; i += 3) heat = Math.max(heat, (trail[i] = trail[i] < 0.01 ? 0 : trail[i] * Math.exp(-past / 420)));

		const a = frame(from), b = frame(to), ga = grain(from), gb = grain(to);
		const k = t * t * (3 - 2 * t);
		const [x, y, size] = ga.map((v, i) => v + (gb[i] - v) * k);
		const hop = Math.sin(k * Math.PI) * H * (from === 'beach' ? 0 : 0.16);
		spark.style.transform = `translate(${W / 2 + x}px, ${H / 2 - y - hop}px) scale(${size / 50})`;

		for (const [i, shape] of [from, to].entries()) {
			gl.bindBuffer(gl.ARRAY_BUFFER, shapes[shape]);
			gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
		}
		gl.uniformMatrix3fv(u.A, false, a.m);
		gl.uniformMatrix3fv(u.B, false, b.m);
		gl.uniform3fv(u.OA, a.o);
		gl.uniform3fv(u.OB, b.o);
		gl.uniform3f(u.spark, x, y + hop, size + (to === 'island' ? 5 : 3));
		gl.uniform1f(u.t, t);
		// the word is wide on big screens, so its grains are coarser
		const coarse = (shape) => (shape === 'word' && !phone() && !low() ? 1.4 : 1);
		gl.uniform1f(u.grow, coarse(from) + (coarse(to) - coarse(from)) * k);
		gl.uniform3fv(u.trail, trail);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.drawArrays(gl.POINTS, 0, n);

		// Nothing is drawn while nothing moves.
		document.documentElement.dataset.shape = t < 1 ? '' : to;
		if (intro && now - begun > FLY + HOLD) blow();
		else if (t < 1 || heat || intro) wake();
	}
	function wake() {
		queued ||= requestAnimationFrame(draw);
	}
	function blow() {
		intro = false;
		from = to;
		to = to === 'word' ? 'island' : 'word';
		begun = performance.now();
		wake();
	}

	function touch(e) {
		if (calm) return;
		const box = canvas.getBoundingClientRect();
		trail.set([e.clientX - box.left - W / 2, H / 2 - (e.clientY - box.top), 1], head * 3);
		head = (head + 1) % TRAIL;
		wake();
	}
	addEventListener('pointermove', touch, { passive: true });
	canvas.addEventListener('pointerdown', touch, { passive: true });
	const again = () => { if (performance.now() - begun > FLY * 0.6) blow(); };
	canvas.addEventListener('click', again);
	button.addEventListener('click', again);
	canvas.addEventListener('webglcontextlost', () => { document.documentElement.classList.remove('sand'); spark.hidden = true; });
	new ResizeObserver(resize).observe(canvas);
	resize();
	document.documentElement.classList.add('sand');
}

// Without the sand the page still says everything.
start().catch((e) => console.warn(e.message));
