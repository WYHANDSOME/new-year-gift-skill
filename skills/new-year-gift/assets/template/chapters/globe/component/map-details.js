(() => {
  const assets = new URL("../assets/map-details/", document.currentScript.src);
  const extents = {
    paris: [2.298, 48.829, 2.405, 48.895],
    istanbul: [28.920, 40.977, 29.041, 41.050],
    kyoto: [135.725, 34.972, 135.817, 35.049],
    vancouver: [-123.182, 49.247, -123.059, 49.321],
  };
  const loaded = new Set();
  window.MEMORY_STREET_MAPS = {};

  function load(name) {
    if (loaded.has(name)) return;
    loaded.add(name);
    const script = document.createElement("script");
    script.src = new URL(name + ".js", assets);
    script.onload = () => window.dispatchEvent(new Event("memory-map-data"));
    document.head.append(script);
  }

  function intersects([west, south, east, north], map, shift = 0) {
    return map.west <= east + shift && map.east >= west + shift && map.south <= north && map.north >= south;
  }

  function trace(path, coordinates, map, offset = 0) {
    path.moveTo(map.x(coordinates[0] + offset), map.y(coordinates[1]));
    for (let i = 2; i < coordinates.length; i += 2) {
      path.lineTo(map.x(coordinates[i] + offset), map.y(coordinates[i + 1]));
    }
  }

  function drawRegionalLines(context, map, lines, rank, color, width, dash = []) {
    const path = new Path2D();
    // Only one world copy is needed unless the viewport crosses the antimeridian.
    const shifts = map.west < -180 ? [-360, 0] : map.east > 180 ? [0, 360] : [0];
    for (const [level, box, coordinates] of lines) {
      if (level > rank) continue;
      for (const shift of shifts) {
        if (intersects(box, map, shift)) trace(path, coordinates, map, shift);
      }
    }
    context.lineWidth = width;
    context.strokeStyle = color;
    context.setLineDash(dash);
    context.stroke(path);
    context.setLineDash([]);
  }

  function drawLabels(context, map, labels, limit, style) {
    const used = [];
    const edge = Math.max(12, map.size * .035);
    context.font = style.font;
    context.textBaseline = "middle";
    context.strokeStyle = style.halo;
    context.lineWidth = 2.6;
    context.lineJoin = "round";
    context.fillStyle = style.color;
    for (const [name, lon, lat, rank] of labels) {
      if (style.rank != null && rank > style.rank) continue;
      const longitude = lon < map.west && map.east > 180 ? lon + 360 : lon > map.east && map.west < -180 ? lon - 360 : lon;
      if (longitude < map.west || longitude > map.east || lat < map.south || lat > map.north) continue;
      const px = map.x(longitude);
      const py = map.y(lat);
      const width = context.measureText(name).width;
      const box = [px + 6, py - 8, px + width + 10, py + 8];
      if (box[0] < edge || box[2] > map.size - edge || box[1] < edge || box[3] > map.size - edge) continue;
      if (py < 57 && (px < 125 || box[2] > map.size - 108)) continue;
      if (used.some((area) => box[0] < area[2] && box[2] > area[0] && box[1] < area[3] && box[3] > area[1])) continue;
      used.push(box);
      if (style.dot) {
        context.beginPath();
        context.arc(px, py, rank <= 3 ? 2.05 : 1.45, 0, Math.PI * 2);
        context.fill();
      }
      context.strokeText(name, px + 7, py);
      context.fillText(name, px + 7, py);
      if (used.length >= limit) break;
    }
  }

  function paintStreetLayer(context, map, layer, style) {
    const path = new Path2D();
    for (const [box, coordinates] of layer) {
      if (!intersects(box, map)) continue;
      trace(path, coordinates, map);
      if (style.fill) path.closePath();
    }
    if (style.fill) {
      context.fillStyle = style.fill;
      context.fill(path);
    }
    if (style.stroke) {
      context.strokeStyle = style.stroke;
      context.lineWidth = style.width;
      context.stroke(path);
    }
  }

  function drawStreets(context, map, data) {
    const [west, south, east, north] = data.extent;
    const x = map.x(west);
    const y = map.y(north);
    context.save();
    context.beginPath();
    context.rect(x, y, map.x(east) - x, map.y(south) - y);
    context.clip();
    context.globalAlpha *= Math.min(1, (.0018 - map.span) / .0006);
    const roadScale = Math.max(1, Math.min(2.2, .001 / map.span));
    paintStreetLayer(context, map, data.parks, { fill: "#a3a17c94" });
    paintStreetLayer(context, map, data.water, { fill: "#715263" });
    paintStreetLayer(context, map, data.streams, { stroke: "#856477a6", width: .85 * roadScale });
    paintStreetLayer(context, map, data.waterways, { stroke: "#856477", width: 2.4 * roadScale });
    paintStreetLayer(context, map, data.streets, { stroke: "#986c5768", width: .75 * roadScale });
    paintStreetLayer(context, map, data.major, { stroke: "#977259", width: 1.75 * roadScale });
    paintStreetLayer(context, map, data.major, { stroke: "#fff1cd", width: .89 * roadScale });
    if (map.span < .00105) {
      drawLabels(context, map, data.names, map.size > 430 ? 13 : 8, {
        font: '600 10px system-ui, "Microsoft YaHei", sans-serif', color: "#563543", halo: "#f4d7ad",
      });
    }
    context.restore();
  }

  function draw(context, map) {
    if (map.span > .8) return;
    load("regional");
    const regional = window.MEMORY_REGIONAL_MAP;
    context.save();
    if (regional) {
      if (map.span < .42 && map.span > .004) {
        drawRegionalLines(context, map, regional.borders, map.span < .15 ? 10 : 7, "#87594665", .85, map.labels === false ? [] : [2, 2]);
      }
      if (map.span < .29 && map.span > .0024) {
        drawRegionalLines(context, map, regional.rivers, map.span < .05 ? 10 : 5, "#866b8fa3", 1.2);
      }
      if (map.labels !== false && map.span > .0018) {
        drawLabels(context, map, regional.places, map.size > 430 ? 22 : 13, {
          rank: map.span > .44 ? 3 : map.span > .13 ? 6 : map.span > .04 ? 8 : 10,
          font: '650 11px system-ui, "Microsoft YaHei", sans-serif', color: "#573948", halo: "#f5dcb5", dot: true,
        });
      }
    }
    context.restore();
    if (map.span > .006) return;
    for (const [city, box] of Object.entries(extents)) {
      if (!intersects(box, map)) continue;
      load(city);
      const data = window.MEMORY_STREET_MAPS[city];
      if (data && map.span < .0018) drawStreets(context, map, data);
    }
  }

  function hasStreetMap({ lat, lon }) {
    return Object.values(extents).some(([west, south, east, north]) =>
      lon >= west && lon <= east && lat >= south && lat <= north);
  }

  window.MemoryMapDetails = { draw, hasStreetMap };
})();
