import { fragmentShader, vertexShader } from './shader';

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Retorna null se o navegador não suportar WebGL2 (o jogo usa o visual em CSS). */
export function createRenderer(canvas, colors) {
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const uniform = (name) => gl.getUniformLocation(program, name);
  const u = {
    res: uniform('uRes'),
    dpr: uniform('uDpr'),
    radius: uniform('uRadius'),
    lamp: uniform('uLamp'),
    color: uniform('uColor'),
  };
  gl.uniform3fv(u.color, new Float32Array(colors.flatMap(toRgb)));
  const lamps = new Float32Array(colors.length * 3);

  return {
    draw({ layout, levels, width, height, scale }) {
      const w = Math.round(width * scale);
      const h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      layout.lamps.forEach(({ x, y }, i) => {
        lamps.set([x * scale, y * scale, levels[i]], i * 3);
      });
      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.dpr, scale);
      gl.uniform1f(u.radius, layout.radius * scale);
      gl.uniform3fv(u.lamp, lamps);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
