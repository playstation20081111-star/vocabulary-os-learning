import { useEffect, useRef } from 'react';

const vertex = `
  attribute vec2 position;
  void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;
const fragment = `
  precision mediump float;
  uniform vec2 resolution;
  uniform float time;
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    float t = time * 0.18;
    float x = uv.x;
    float y = uv.y;
    float wave = 0.47 + 0.19 * sin(x * 5.2 + t) + 0.07 * sin(x * 10.0 - t * 0.7);
    float distanceToWave = abs(y - wave);
    float ribbon = exp(-distanceToWave * 17.0);
    float edge = exp(-abs(y - wave - 0.035) * 115.0);
    float veil = exp(-abs(y - wave + 0.05) * 5.0);
    float fade = smoothstep(0.28, 0.85, x);
    vec3 violet = vec3(0.48, 0.27, 0.95);
    vec3 aqua = vec3(0.19, 0.82, 0.88);
    vec3 color = mix(violet, aqua, smoothstep(0.45, 1.0, x));
    color = mix(color, vec3(0.85, 0.89, 1.0), edge * 0.5);
    gl_FragColor = vec4(color, fade * (0.20 * veil + 0.24 * ribbon + 0.22 * edge));
  }
`;

export function HeroAtmosphere() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const gl = element.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    function compile(type: number, source: string) {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, source); gl!.compileShader(shader);
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) { gl!.deleteShader(shader); return null; }
      return shader;
    }
    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (program) gl.deleteProgram(program);
      return;
    }
    gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
    const buffer = gl.createBuffer();
    if (!buffer || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program); gl.deleteShader(vs); gl.deleteShader(fs); return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const resolution = gl.getUniformLocation(program, 'resolution');
    const clock = gl.getUniformLocation(program, 'time');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, last = 0, visible = true;
    function draw(now: number) {
      if (!element || !gl) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(element.clientWidth * ratio));
      const height = Math.max(1, Math.round(element.clientHeight * ratio));
      if (element.width !== width || element.height !== height) { element.width = width; element.height = height; }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height); gl.uniform1f(clock, motion.matches ? 0 : now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function tick(now: number) {
      if (!visible || document.hidden || motion.matches) { frame = 0; return; }
      if (now - last >= 33) { draw(now); last = now; }
      frame = requestAnimationFrame(tick);
    }
    function update() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (!visible || document.hidden) return;
      draw(0);
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    resize?.observe(element);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true; update();
    });
    observer?.observe(element);
    document.addEventListener('visibilitychange', update); motion.addEventListener('change', update);
    update();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      resize?.disconnect(); observer?.disconnect();
      document.removeEventListener('visibilitychange', update); motion.removeEventListener('change', update);
      gl.deleteBuffer(buffer); gl.deleteProgram(program); gl.deleteShader(vs); gl.deleteShader(fs);
    };
  }, []);
  return <canvas ref={canvas} className="hero-atmosphere" aria-hidden="true" />;
}
