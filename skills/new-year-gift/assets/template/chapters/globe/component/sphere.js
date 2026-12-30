(() => {
  const radians = Math.PI / 180;
  const wrap = (angle) => ((angle + 180) % 360 + 360) % 360 - 180;
  const mercator = (lat) => Math.asinh(Math.tan(Math.max(-85, Math.min(85, lat)) * radians));
  const fromMercator = (y) => Math.atan(Math.sinh(Math.max(-Math.PI, Math.min(Math.PI, y)))) / radians;
  const vertex = `
    attribute vec2 p;
    varying vec2 screen;
    void main() {
      screen = p;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;
  const fragment = `
    precision highp float;
    varying vec2 screen;
    uniform sampler2D geography;
    uniform vec3 east, north, forward;
    uniform float radius, feather, flatten, span;
    uniform vec2 center;
    const float PI = 3.14159265359;

    float heightAt(vec2 p) {
      return texture2D(geography, vec2(p.x, clamp(p.y, .0008, .9992))).r;
    }

    void main() {
      vec2 p = screen / radius;
      float distanceToCenter = length(p);
      if (distanceToCenter > 1.0 + feather) discard;
      float z = sqrt(max(.0, 1.0 - dot(p, p)));
      vec3 normal = normalize(vec3(p, z));
      vec3 n = east * p.x + north * p.y + forward * z;
      vec2 uv = vec2(atan(n.x, n.z) / (2.0 * PI) + .5, .5 - asin(clamp(n.y, -1.0, 1.0)) / PI);
      if (flatten > 0.0) {
        float m = center.y + screen.y * span;
        float latitudeOnPaper = atan(.5 * (exp(m) - exp(-m)));
        vec2 paperUV = vec2((center.x + screen.x * span) / (2.0 * PI) + .5, .5 - latitudeOnPaper / PI);
        float longitudeDelta = fract(paperUV.x - uv.x + .5) - .5;
        uv = vec2(fract(uv.x + longitudeDelta * flatten), mix(uv.y, paperUV.y, flatten));
      }
      vec3 shape = texture2D(geography, uv).rgb;
      float border = smoothstep(.15, .76, shape.b);
      float countryTone = (min(shape.b,.19) - .09) * shape.g;
      float west = heightAt(uv - vec2(.0011, .0));
      float eastHeight = heightAt(uv + vec2(.0011, .0));
      float up = heightAt(uv - vec2(.0, .0018));
      float down = heightAt(uv + vec2(.0, .0018));
      float bevel = (west - eastHeight) * .32 + (up - down) * .24;
      float coastShadow = max(eastHeight - shape.r, up - shape.r) * (1.0 - shape.g);

      vec3 key = normalize(vec3(-.53, .53, .68));
      vec3 fill = normalize(vec3(.78, -.35, .41));
      float diffuse = max(dot(normal, key), 0.0);
      float sideFill = max(dot(normal, fill), 0.0);
      float broadReflection = pow(max(dot(normal, normalize(key + vec3(0.0, 0.0, 1.0))), 0.0), 12.0);
      float rim = pow(1.0 - z, 2.3);
      float latitude = abs(uv.y - .5);
      float brushed = sin(uv.y * 1570.0 + sin(uv.x * 112.0) * 1.7) * .012
        + cos(uv.y * 435.0 + uv.x * 19.0) * .007;
      float grain = fract(sin(dot(floor(uv * vec2(1800.0, 870.0)), vec2(71.7, 19.53))) * 834.498) * .027;
      float reflectionBand = pow(max(0.0, 1.0 - abs(p.x + .45 + p.y * .23) / .39), 2.0) * max(0.0,z);

      vec3 sea = vec3(.59, .351, .155);
      vec3 land = vec3(.96, .715, .376);
      vec3 base = mix(sea, land, shape.g);
      vec3 result = base * (.53 + .57 * diffuse + .22 * sideFill + brushed + grain - latitude * .034);
      result += vec3(1.0, .78, .5) * (broadReflection * mix(.19, .27, shape.g) + .11 * reflectionBand);
      result += vec3(1.0, .79, .51) * (bevel * .65 + rim * (.09 + .28 * sideFill));
      result -= vec3(.53, .31, .17) * coastShadow * .55;
      result += vec3(.55,.42,.29) * countryTone;
      result -= vec3(.28,.19,.12) * border * shape.g;
      result = mix(result, vec3(.96, .73, .45), smoothstep(.989, 1.006, distanceToCenter) * .43);

      vec3 printColor = mix(vec3(.34, .24, .30), vec3(.93, .76, .56), shape.g);
      printColor -= vec3(.25, .16, .12) * border * shape.g;
      result = mix(result, printColor, flatten * .78);
      gl_FragColor = vec4(result, 1.0 - smoothstep(-feather, feather, distanceToCenter - 1.0));
    }
  `;

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const toUnit = (lat, lon) => {
    const phi = lat * radians;
    const theta = lon * radians;
    return [Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta)];
  };

  function viewBasis(lat, lon) {
    const phi = lat * radians;
    const theta = lon * radians;
    return {
      lat, lon,
      east: [Math.cos(theta), 0, -Math.sin(theta)],
      north: [-Math.sin(phi) * Math.sin(theta), Math.cos(phi), -Math.sin(phi) * Math.cos(theta)],
      forward: toUnit(lat, lon),
    };
  }

  function project(point, basis, radius, size, flat, span) {
    if (flat) {
      const lon = Math.atan2(point[0], point[2]) / radians;
      const lat = Math.asin(Math.max(-1, Math.min(1, point[1]))) / radians;
      const x = wrap(lon - basis.lon) * radians;
      const y = mercator(lat) - mercator(basis.lat);
      return { x: size * (.5 + x / (2 * span)), y: size * (.5 - y / (2 * span)), z: 1 };
    }
    const px = dot(point, basis.east);
    const py = dot(point, basis.north);
    const z = dot(point, basis.forward);
    return { x: size * (.5 + px * radius / 2), y: size * (.5 - py * radius / 2), z };
  }

  function worldAt(x, y, size, basis, radius) {
    const px = (2 * x / size - 1) / radius;
    const py = (1 - 2 * y / size) / radius;
    const depth = Math.sqrt(Math.max(0, 1 - px * px - py * py));
    const world = basis.forward.map((value, axis) =>
      value * depth + basis.east[axis] * px + basis.north[axis] * py);
    return {
      lat: Math.asin(Math.max(-1, Math.min(1, world[1]))) / radians,
      lon: Math.atan2(world[0], world[2]) / radians,
    };
  }

  function shader(gl, type, code) {
    const result = gl.createShader(type);
    gl.shaderSource(result, code);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(result));
    return result;
  }

  function hardware(canvas, gl, texture) {
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pointer = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(pointer);
    gl.vertexAttribPointer(pointer, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    const uniforms = {};
    for (const name of ["east", "north", "forward", "radius", "feather", "geography", "flatten", "span", "center"]) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(uniforms.geography, 0);
    canvas.dataset.renderer = "webgl";
    return {
      resize(css) {
        const extent = Math.max(1, Math.min(850, Math.round(css * Math.min(devicePixelRatio || 1, 1.9))));
        canvas.width = canvas.height = extent;
        gl.viewport(0, 0, extent, extent);
        gl.uniform1f(uniforms.feather, 2 / extent);
      },
      draw(view, radius, flatten = 0, span = .17) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform3fv(uniforms.east, view.east);
        gl.uniform3fv(uniforms.north, view.north);
        gl.uniform3fv(uniforms.forward, view.forward);
        gl.uniform1f(uniforms.radius, radius);
        gl.uniform1f(uniforms.flatten, flatten);
        gl.uniform1f(uniforms.span, span);
        gl.uniform2f(uniforms.center, view.lon * radians, mercator(view.lat));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  function software(canvas, texture) {
    const source = document.createElement("canvas");
    [source.width, source.height] = [texture.width, texture.height];
    const atlas = source.getContext("2d", { willReadFrequently: true });
    atlas.drawImage(texture, 0, 0);
    const map = atlas.getImageData(0, 0, source.width, source.height).data;
    const ctx = canvas.getContext("2d");
    let output;
    let size;
    canvas.dataset.renderer = "canvas";
    return {
      resize(css) {
        size = canvas.width = canvas.height = Math.max(1, Math.min(205, Math.round(css)));
        output = ctx.createImageData(size, size);
      },
      draw(view, radius, flatten = 0, span = .17) {
        const center = flatten ? mercator(view.lat) : 0;
        const data = output.data;
        for (let row = 0; row < size; row++) {
          const screenY = 1 - (row + .5) * 2 / size;
          const py = screenY / radius;
          const paperLat = flatten ? fromMercator(center + screenY * span) : 0;
          for (let col = 0; col < size; col++) {
            const screenX = (col + .5) * 2 / size - 1;
            const px = screenX / radius;
            const squared = px * px + py * py;
            const i = (row * size + col) * 4;
            const ray = Math.sqrt(squared);
            const edge = ray - 1;
            const opacity = Math.min(255, Math.max(0, 128 - edge * size * 128));
            if (opacity <= 0) { data[i + 3] = 0; continue; }
            const pz = Math.sqrt(Math.max(0, 1 - squared));
            let lon = Math.atan2(
              view.east[0] * px + view.north[0] * py + view.forward[0] * pz,
              view.east[2] * px + view.north[2] * py + view.forward[2] * pz,
            ) / radians;
            let lat = Math.asin(Math.max(-1, Math.min(1, view.north[1] * py + view.forward[1] * pz))) / radians;
            if (flatten) {
              lon = wrap(lon + wrap(view.lon + screenX * span / radians - lon) * flatten);
              lat += (paperLat - lat) * flatten;
            }
            const u = Math.min(source.width - 1, Math.floor((lon / 360 + .5) * source.width));
            const v = Math.max(0, Math.min(source.height - 1, Math.floor((.5 - lat / 180) * source.height)));
            const offset = (v * source.width + u) * 4;
            const land = map[offset + 1] / 255;
            const ridge = (map[Math.max(0, offset - 8)] - map[Math.min(map.length - 4, offset + 8)]) / 255 * 25;
            const glow = Math.max(0, -.48 * px + .48 * py + .72 * pz);
            const light = .59 + .56 * glow + .16 * Math.max(0, .78 * px - .35 * py + .41 * pz);
            const specular = 39 * Math.max(0, -.31 * px + .31 * py + .9 * pz) ** 12;
            const border = Math.max(0, map[offset + 2] - 48) * .28 * land;
            data[i] = (158 + 81 * land) * light + specular + ridge - border;
            data[i + 1] = (93 + 84 * land) * light + specular * .77 + ridge * .7 - border * .7;
            data[i + 2] = (43 + 55 * land) * light + specular * .46 + ridge * .48 - border * .5;
            data[i + 3] = opacity;
          }
        }
        ctx.putImageData(output, 0, 0);
      },
    };
  }

  window.MemorySphere = {
    toUnit, viewBasis, project, worldAt, dot, mercator, fromMercator,
    create(canvas, texture) {
      const gl = canvas.getContext("webgl", { alpha: true, depth: false, antialias: false, premultipliedAlpha: false });
      if (!gl) return software(canvas, texture);
      try {
        return hardware(canvas, gl, texture);
      } catch {
        const replacement = canvas.cloneNode();
        canvas.replaceWith(replacement);
        return software(replacement, texture);
      }
    },
  };
})();
