// The renderer owns the linked program. A failed build leaves no GPU resources.
export function createMilkyWayProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  if (gl.isContextLost()) return;
  const program = gl.createProgram();
  const shaders: WebGLShader[] = [];

  function fail(reason: string) {
    if (program) gl.deleteProgram(program);
    if (!gl.isContextLost()) console.warn(`Milky Way: ${reason}`);
    return undefined;
  }

  if (!program) return fail("Could not allocate a shader program.");
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return fail("Could not allocate a shader.");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }

    // Let both stages compile before synchronizing with the driver.
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      for (const shader of shaders) {
        if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) continue;
        const stage = gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? "Vertex" : "Fragment";
        return fail(`${stage} compilation failed. ${gl.getShaderInfoLog(shader) ?? ""}`);
      }
      return fail(`Linking failed. ${gl.getProgramInfoLog(program) ?? ""}`);
    }

    for (const shader of shaders) gl.detachShader(program, shader);
    return program;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}
