export const vertexShader = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// Parede lisa cor de pérola com 16 lâmpadas de vidro. O vidro é translúcido, reflete
// a janela e as vizinhas, e projeta uma sombra colorida. Aceso, tinge a parede.
// As cores são compostas direto em sRGB para os tons continuarem limpos e suaves.
export const fragmentShader = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uDpr;
uniform float uRadius;
uniform vec3 uLamp[16];   // x, y (px do canvas, origem no topo), intensidade
uniform vec3 uColor[16];  // sRGB

out vec4 outColor;

const float RIM = 1.16;
const vec2 KEY = vec2(-0.6, -0.8); // direção da luz do ambiente

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

// filamento em forma de coração, como no logotipo (coordenadas em raios do bulbo)
float filament(vec2 q) {
  vec2 m = vec2(abs(q.x), q.y);
  float d = segment(m, vec2(0.13, 0.70), vec2(0.08, 0.06));
  d = min(d, segment(m, vec2(0.08, 0.06), vec2(0.24, -0.12)));
  d = min(d, segment(m, vec2(0.24, -0.12), vec2(0.22, -0.22)));
  d = min(d, segment(m, vec2(0.22, -0.22), vec2(0.12, -0.26)));
  return min(d, segment(m, vec2(0.12, -0.26), vec2(0.0, -0.15)));
}

vec3 screenBlend(vec3 base, vec3 light) {
  return 1.0 - (1.0 - base) * (1.0 - clamp(light, 0.0, 1.0));
}

vec3 wall(vec2 p) {
  vec2 uv = p / uRes;
  float far = smoothstep(0.0, 1.25, distance(uv, vec2(0.22, 0.02)));
  vec3 color = mix(vec3(0.905, 0.872, 0.848), vec3(0.690, 0.655, 0.702), far);

  // faixa de luz de janela, bem difusa
  vec2 w = (p - uRes * vec2(0.56, 0.44)) / max(uRes.x, uRes.y);
  w.x += w.y * 0.55;
  float beam = smoothstep(0.34, 0.08, abs(w.x)) * smoothstep(0.42, 0.12, abs(w.y));
  beam *= 0.55 + 0.45 * smoothstep(0.0, 0.05, abs(w.x));
  color += vec3(0.055, 0.042, 0.026) * beam;

  // textura quase imperceptível de pintura fosca
  color += (noise(p / (uDpr * 2.2)) - 0.5) * 0.010;
  return color;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float R = uRadius;
  float px = uDpr / R;

  int own = 0;
  float ownDist = 1e9;
  float total = 0.0;
  for (int i = 0; i < 16; i++) {
    float d = distance(p, uLamp[i].xy);
    if (d < ownDist) { ownDist = d; own = i; }
    total += uLamp[i].z;
  }
  vec2 c = uLamp[own].xy;
  vec2 q = (p - c) / R;
  float r = length(q);

  // o ambiente escurece um pouco quando há lâmpada acesa, para ela se destacar
  vec3 dim = mix(vec3(1.0), vec3(0.935, 0.915, 0.925), min(total, 1.0));
  vec3 color = wall(p) * dim;

  // ---- sombras translúcidas e luz colorida que atravessa o vidro ----
  for (int j = 0; j < 16; j++) {
    vec2 o = uLamp[j].xy;
    float sd = distance(p, o + vec2(0.38, 0.55) * R) / R;
    float shade = 1.0 - smoothstep(0.55, 1.75, sd);
    color *= 1.0 - 0.17 * shade;
    color *= mix(vec3(1.0), uColor[j] * 1.3, 0.28 * shade);
    vec2 k = (p - o - vec2(0.62, 0.92) * R) / R;
    color = screenBlend(color, uColor[j] * 0.20 * exp(-dot(k, k) * 5.0) * (1.0 - uLamp[j].z));
  }
  color *= 1.0 - 0.16 * exp(-max(ownDist / R - RIM, 0.0) * 9.0);

  // ---- luz das lâmpadas acesas sobre a parede ----
  for (int i = 0; i < 16; i++) {
    float I = uLamp[i].z;
    if (I < 0.003) continue;
    vec2 a = uLamp[i].xy;
    float d = distance(p, a) / R;
    float f = I / (1.0 + d * d * 0.075);

    float shadow = 1.0;
    vec2 ray = a - p;
    float len2 = max(dot(ray, ray), 1.0);
    for (int j = 0; j < 16; j++) {
      if (j == i) continue;
      vec2 o = uLamp[j].xy;
      float t = dot(o - p, ray) / len2;
      if (t <= 0.0 || t >= 1.0) continue;
      float miss = distance(p + ray * t, o);
      float soft = R * (0.25 + 1.1 * t);
      shadow *= mix(0.62, 1.0, smoothstep(R - soft, R + soft, miss));
    }

    vec3 tint = uColor[i];
    color *= mix(vec3(1.0), tint * 1.28, min(f * shadow * 1.15, 1.0));
    color = screenBlend(color, tint * f * shadow * 0.30);
    color = screenBlend(color, tint * I * 0.55 * exp(-max(d - 1.0, 0.0) * 2.1));
  }

  // ---- vidro ----
  float glassMask = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  if (glassMask > 0.0) {
    float I = uLamp[own].z;
    vec3 tint = uColor[own];
    float nz = sqrt(max(1.0 - r * r, 0.0));
    vec2 dir = r > 0.001 ? q / r : vec2(0.0);

    // o que se vê através: a parede ampliada e invertida pela esfera, tingida
    vec3 glass = wall(c - q * R * (0.5 + 0.9 * (1.0 - nz))) * dim;
    glass *= mix(vec3(1.0), tint, 0.50 + 0.45 * r * r * r);
    glass *= 1.0 - 0.20 * smoothstep(0.1, 1.0, dot(q, KEY)) - 0.22 * smoothstep(0.72, 1.0, r);
    vec2 k = q - vec2(0.26, 0.44);
    glass = screenBlend(glass, mix(tint, vec3(1.0), 0.45) * 0.55 * exp(-dot(k, k) * 7.0));

    float f = filament(q);
    float wire = 1.0 - smoothstep(0.014, 0.014 + 1.4 * px, f);
    float collar = (1.0 - smoothstep(0.17 - px, 0.17 + px, abs(q.x))) * smoothstep(0.66 - px, 0.66 + px, q.y);
    glass = mix(glass, vec3(0.50, 0.37, 0.28), wire * 0.65);
    glass = mix(glass, mix(vec3(0.60, 0.46, 0.30), vec3(0.97, 0.87, 0.66), exp(-pow((q.x + 0.06) * 12.0, 2.0))), collar * 0.8);

    // aceso: o vidro se enche de cor, com miolo morno em volta do filamento
    vec3 lit = tint * (1.02 + 0.10 * nz - 0.10 * r * r);
    lit = screenBlend(lit, vec3(1.0, 0.93, 0.80) * (0.62 * exp(-dot(q, q) * 3.6) + 0.45 * exp(-f * 9.0)));
    lit = mix(lit, vec3(1.0, 0.99, 0.94), wire);
    glass = mix(glass, lit, smoothstep(0.0, 1.0, I));

    // reflexo das vizinhas acesas
    for (int j = 0; j < 16; j++) {
      if (j == own || uLamp[j].z < 0.01) continue;
      vec2 to = uLamp[j].xy - c;
      float dist = length(to) / R;
      vec2 h = q - to / length(to) * 0.74;
      float spot = exp(-dot(h, h) * 30.0) + 0.35 * smoothstep(0.55, 0.98, dot(dir, normalize(to))) * smoothstep(0.7, 0.98, r);
      glass = screenBlend(glass, uColor[j] * spot * uLamp[j].z * 2.2 / (1.0 + dist * dist * 0.08));
    }

    // superfície: reflexo da janela, ponto de brilho e contorno de Fresnel
    vec2 h = mat2(0.80, -0.60, 0.60, 0.80) * (q - vec2(-0.34, -0.46));
    float window = 1.0 - smoothstep(0.75, 1.1, length(h / vec2(0.36, 0.19)));
    glass = screenBlend(glass, vec3(1.0) * window * (0.80 - 0.55 * smoothstep(-0.2, 0.2, h.y)));
    vec2 dot1 = q - vec2(-0.62, -0.12);
    glass = screenBlend(glass, vec3(0.9) * exp(-dot(dot1, dot1) * 260.0));
    float edge = smoothstep(0.84, 0.955, r) * (1.0 - smoothstep(0.955, 1.0, r));
    float side = 0.20 + 0.55 * pow(max(dot(dir, KEY), 0.0), 2.0) + 0.75 * pow(max(dot(dir, -KEY), 0.0), 3.0);
    glass = screenBlend(glass, mix(tint, vec3(1.0), 0.7) * edge * side);

    color = mix(color, glass, glassMask);
  }

  // ---- aro fino em ouro champanhe ----
  float ring = smoothstep(1.0 - px, 1.0 + px, r) * (1.0 - smoothstep(RIM - px, RIM + px, r));
  if (ring > 0.0) {
    float u = clamp((r - 1.0) / (RIM - 1.0), 0.0, 1.0);
    vec2 dir = q / r;
    float bevel = sin(u * 3.14159);
    float facing = dot(dir * (u * 2.0 - 1.0), KEY);
    vec3 gold = mix(vec3(0.56, 0.43, 0.30), vec3(0.86, 0.73, 0.52), 0.5 + 0.5 * facing);
    gold += vec3(0.30, 0.27, 0.20) * pow(abs(dot(dir, KEY)), 8.0) * bevel;
    gold += vec3(0.08) * bevel;
    gold = screenBlend(gold, uColor[own] * uLamp[own].z * 0.65);
    color = mix(color, gold, ring);
  }

  color += (hash(gl_FragCoord.xy) - 0.5) / 200.0;
  outColor = vec4(color, 1.0);
}`;
