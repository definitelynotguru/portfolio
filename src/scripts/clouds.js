const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform vec2 sky;
uniform float time;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
float billow(vec2 p) {
  float bank = noise(p * vec2(0.8, 1.3) + 7.0);
  float puff = fbm(p * vec2(1.5, 2.4) + vec2(0.0, time * 0.012));
  return puff * 0.72 + bank * 0.5;
}
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = vec2(uv.x * size.x / size.y, uv.y) * 2.3;
  p.x -= time * 0.035;
  float b = billow(p);
  float d = smoothstep(0.62, 0.88, b);
  float lit = clamp(0.66 + (b - billow(p + vec2(-0.04, 0.07))) * 4.0, 0.0, 1.0);
  vec3 color = mix(vec3(0.50, 0.49, 0.90), vec3(1.0), lit);
  // Keep the areas under text almost clear so white type stays readable.
  float open = (1.0 - smoothstep(sky.x - 0.3, sky.x, uv.x)) * smoothstep(sky.y - 0.06, sky.y + 0.12, uv.y);
  float alpha = d * mix(0.1, 0.92, open);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

/** Returns draw(seconds, sky), or null when the browser cannot render them. */
export function createClouds(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  const uniforms = { size: at('size'), sky: at('sky'), time: at('time') };

  return (seconds, sky) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform2f(uniforms.sky, sky.right, sky.bottom);
    gl.uniform1f(uniforms.time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
