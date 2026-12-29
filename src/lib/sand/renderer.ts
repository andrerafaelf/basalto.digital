import { DEPTH, type Frame } from './camera.ts';
import { SCENES, type Scene } from './shapes.ts';

export const TRAIL = 12;

export interface SandState {
	from: Scene;
	to: Scene;
	/** 0 shows `from`, 1 shows `to` */
	t: number;
	a: Frame;
	b: Frame;
	time: number;
	/** 0 keeps every grain still */
	live: number;
	/** x, y and heat of the last places the pointer passed */
	trail: Float32Array;
	/** x, y and radius of the clearing around the orange grain */
	spark: [number, number, number];
}

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec4 r;
uniform mat3 uA, uB; uniform vec3 uOA, uOB; uniform float uT, uTime, uD, uLive; uniform vec2 uR; uniform vec3 uTrail[${TRAIL}]; uniform vec3 uSpark;
out float vHeat; out float vTone;
void main() {
  float k = clamp(uT * 1.55 - r.x * .55, 0., 1.); k = k * k * (3. - 2. * k);
  vec3 pa = uA * a * uOA.z, pb = uB * b * uOB.z;
  pa.xy *= 1. + pa.z / ${DEPTH}.; pb.xy *= 1. + pb.z / ${DEPTH}.;
  pa.xy += uOA.xy; pb.xy += uOB.xy;
  vec3 p = mix(pa, pb, k);
  // in flight the sand turns with a slow curl instead of travelling in straight lines
  float mid = sin(k * 3.14159);
  float an = sin(p.y * .0042 + r.w * 1.7) * 2.4 + cos(p.x * .0034 - r.w) * 2.1;
  p.xy += mid * vec2(cos(an), sin(an)) * uR.y * (.05 + .2 * r.z);
  p.xy += uLive * vec2(sin(uTime * .7 + r.w * 20.), cos(uTime * .6 + r.w * 33.)) * .9;
  float heat = 0.;
  for (int i = 0; i < ${TRAIL}; i++) {
    vec2 d = p.xy - uTrail[i].xy; float l = length(d), f = uTrail[i].z * exp(-l * l / 5200.);
    p.xy += d / (l + 6.) * f * (16. + 22. * r.z); heat += f * .55;
  }
  vec2 d = p.xy - uSpark.xy; float l = length(d); p.xy += d / (l + .01) * max(0., uSpark.z - l) * .92;
  vHeat = clamp(heat * (.4 + r.z), 0., 1.); vTone = r.y;
  gl_Position = vec4(p.x / uR.x * 2., p.y / uR.y * 2., 0., 1.);
  gl_PointSize = (1.05 + 1.25 * r.y * r.y + vHeat * 1.3) * uD * (1. + mid * .25);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in float vHeat; in float vTone; out vec4 o;
const vec3 ink = vec3(.043, .055, .059), hot = vec3(1., .322, 0.);
void main() {
  float m = 1. - smoothstep(.36, .5, length(gl_PointCoord - .5)); if (m < .02) discard;
  float al = m * mix(.72, 1., vTone); o = vec4(mix(ink, hot, vHeat) * al, al);
}`;

const UNIFORMS = ['uA', 'uB', 'uOA', 'uOB', 'uT', 'uTime', 'uD', 'uLive', 'uR', 'uTrail', 'uSpark'] as const;
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

export class Renderer {
	#gl: WebGL2RenderingContext;
	#canvas: HTMLCanvasElement;
	#u: Uniforms;
	#shapes: WebGLBuffer[] = [];

	constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, grains: number) {
		this.#canvas = canvas;
		this.#gl = gl;
		const program = gl.createProgram();
		for (const [source, type] of [[VERTEX, gl.VERTEX_SHADER], [FRAGMENT, gl.FRAGMENT_SHADER]] as const) {
			const shader = gl.createShader(type)!;
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'sand: no program');
		gl.useProgram(program);
		this.#u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Uniforms;

		const chance = new Float32Array(grains * 4);
		for (let i = 0; i < chance.length; i++) chance[i] = Math.random();
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, chance, gl.STATIC_DRAW);
		gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
		for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		this.resize();
	}

	add(points: Float32Array) {
		const gl = this.#gl;
		const buffer = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
		this.#shapes.push(buffer);
	}

	resize() {
		const gl = this.#gl, c = this.#canvas;
		const density = Math.min(devicePixelRatio || 1, 2);
		c.width = Math.round(c.clientWidth * density);
		c.height = Math.round(c.clientHeight * density);
		gl.viewport(0, 0, c.width, c.height);
		gl.uniform2f(this.#u.uR, c.clientWidth, c.clientHeight);
		gl.uniform1f(this.#u.uD, density);
	}

	draw(s: SandState, grains: number) {
		const gl = this.#gl, u = this.#u;
		for (const [i, scene] of [s.from, s.to].entries()) {
			gl.bindBuffer(gl.ARRAY_BUFFER, this.#shapes[SCENES.indexOf(scene)]);
			gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
		}
		gl.uniformMatrix3fv(u.uA, false, s.a.m);
		gl.uniformMatrix3fv(u.uB, false, s.b.m);
		gl.uniform3fv(u.uOA, s.a.o);
		gl.uniform3fv(u.uOB, s.b.o);
		gl.uniform1f(u.uT, s.t);
		gl.uniform1f(u.uTime, s.time);
		gl.uniform1f(u.uLive, s.live);
		gl.uniform3fv(u.uTrail, s.trail);
		gl.uniform3fv(u.uSpark, s.spark);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.drawArrays(gl.POINTS, 0, grains);
	}
}
