export function createMilkyWayStars(gl: WebGL2RenderingContext, onReady: () => void) {
  const controller = new AbortController();
  const { signal } = controller;
  const stride = 10, total = 8920;
  let buffer: WebGLBuffer | null = null;
  let vao: WebGLVertexArrayObject | null = null;

  function dispose() {
    controller.abort();
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
    vao = buffer = null;
  }

  async function upload() {
    const response = await fetch("/assets/environments/milky-way/stars.bin", { signal });
    if (!response.ok) throw new Error(`Star catalogue HTTP ${response.status}`);
    const data = await response.arrayBuffer();
    if (signal.aborted || gl.isContextLost()) return;
    if (data.byteLength !== total * stride) throw new Error("Invalid star catalogue size");
    buffer = gl.createBuffer();
    vao = gl.createVertexArray();
    if (!buffer || !vao) throw new Error("Star buffer allocation failed");
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    // Normalized direction, then raw magnitude × 100 and B−V × 1000 (−32768 if unknown).
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.SHORT, false, stride, 6);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (gl.getError() !== gl.NO_ERROR) throw new Error("Star upload failed");
    onReady();
  }

  void upload().catch(error => {
    if (signal.aborted) return;
    dispose();
    if (!gl.isContextLost()) console.warn("Milky Way stars unavailable", error);
  });

  return { get vao() { return vao; }, count: (mobile: boolean) => mobile ? 2865 : total, dispose };
}
