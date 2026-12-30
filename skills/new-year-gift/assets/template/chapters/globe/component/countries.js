(() => {
  const topology = window.MEMORY_COUNTRY_TOPOLOGY;
  const { scale, translate } = topology.transform;
  const displayNames = {
    124: "加拿大", 156: "中国", 250: "法国", 276: "德国", 356: "印度",
    380: "意大利", 392: "日本", 410: "韩国", 724: "西班牙", 792: "土耳其",
    826: "英国", 840: "美国",
  };
  const wrap = (value) => ((value + 180) % 360 + 360) % 360 - 180;
  const arcs = topology.arcs.map((points) => {
    let x = 0;
    let y = 0;
    return points.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });
  const owners = new Map();

  function decodeRing(refs, country) {
    const ring = [];
    for (const ref of refs) {
      const id = ref < 0 ? ~ref : ref;
      if (!owners.has(id)) owners.set(id, new Set());
      owners.get(id).add(country);
      const points = ref < 0 ? arcs[id].slice().reverse() : arcs[id];
      ring.push(...(ring.length ? points.slice(1) : points));
    }
    return ring;
  }

  function bounds(ring) {
    const result = { west: 180, east: -180, south: 90, north: -90 };
    for (const [lon, lat] of ring) {
      result.west = Math.min(result.west, lon);
      result.east = Math.max(result.east, lon);
      result.south = Math.min(result.south, lat);
      result.north = Math.max(result.north, lat);
    }
    return result;
  }

  const countries = topology.objects.countries.geometries.map((geometry, index) => {
    const parts = geometry.type === "Polygon" ? [geometry.arcs] : geometry.arcs;
    const polygons = parts.map((part) => {
      const rings = part.map((refs) => decodeRing(refs, index));
      return { rings, bounds: bounds(rings[0]) };
    });
    return { name: displayNames[geometry.id] ?? geometry.properties.name, polygons };
  });

  function insideRing(ring, lon, lat) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > lat) === (yj > lat)) continue;
      if (lon < xi + (xj - xi) * (lat - yi) / (yj - yi)) inside = !inside;
    }
    return inside;
  }

  function pick({ lon, lat }) {
    const x = wrap(lon);
    for (const country of countries) {
      for (const { rings, bounds: b } of country.polygons) {
        if (x < b.west || x > b.east || lat < b.south || lat > b.north) continue;
        if (!insideRing(rings[0], x, lat)) continue;
        if (rings.slice(1).some((hole) => insideRing(hole, x, lat))) continue;
        return { name: country.name, bounds: b };
      }
    }
  }

  function withBorders(land) {
    const canvas = document.createElement("canvas");
    canvas.width = land.width;
    canvas.height = land.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(land, 0, 0);
    const atlas = context.getImageData(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    function trace(points) {
      points.forEach(([lon, lat], i) => {
        const x = (lon + 180) / 360 * canvas.width;
        const y = (90 - lat) / 180 * canvas.height;
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
    }
    countries.forEach(({ polygons }, index) => {
      const shade = 12 + (index * 19) % 38;
      context.fillStyle = `rgb(${shade} ${shade} ${shade})`;
      for (const { rings } of polygons) {
        context.beginPath();
        for (const ring of rings) {
          trace(ring);
          context.closePath();
        }
        context.fill("evenodd");
      }
    });
    context.beginPath();
    for (const [id, sharing] of owners) {
      if (sharing.size > 1) trace(arcs[id]);
    }
    context.lineWidth = 2.1;
    context.lineJoin = context.lineCap = "round";
    context.strokeStyle = "#fff";
    context.stroke();
    const cells = context.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 0; i < cells.length; i += 4) atlas.data[i + 2] = cells[i];
    context.putImageData(atlas, 0, 0);
    return canvas;
  }

  const degrees = 180 / Math.PI;
  const paper = ["#d5a679", "#dbb084", "#e2b98c", "#d4a483", "#deb38a", "#cda183"];

  function drawMap(context, view, span, size, selected, { story = false } = {}) {
    const { mercator, fromMercator } = window.MemorySphere;
    const center = mercator(view.lat);
    const halfWidth = span * degrees;
    const scale = size / (2 * span);
    const west = view.lon - halfWidth;
    const east = view.lon + halfWidth;
    const south = fromMercator(center - span);
    const north = fromMercator(center + span);
    const x = (lon) => size / 2 + (lon - view.lon) / degrees * scale;
    const y = (height) => size / 2 - (height - center) * scale;
    context.save();
    context.beginPath();
    context.roundRect(size * .023, size * .023, size * .954, size * .954, size * .021);
    context.clip();
    const water = context.createLinearGradient(0, 0, size, size);
    water.addColorStop(0, "#71525c");
    water.addColorStop(1, "#493247");
    context.fillStyle = water;
    context.fillRect(0, 0, size, size);

    const highlight = new Path2D();
    countries.forEach((country, index) => {
      context.fillStyle = paper[index % paper.length];
      context.strokeStyle = "#885b4d";
      context.lineWidth = .8;
      for (const polygon of country.polygons) {
        const b = polygon.bounds;
        if (south > b.north || north < b.south) continue;
        for (const offset of [-360, 0, 360]) {
          if (west > b.east + offset || east < b.west + offset) continue;
          polygon.projected ??= polygon.rings.map((ring) => ring.map(([lon, lat]) => [lon, mercator(lat)]));
          const selectedCountry = country.name === selected;
          const outline = selectedCountry ? highlight : new Path2D();
          for (const ring of polygon.projected) {
            ring.forEach(([lon, height], i) => {
              if (i === 0) outline.moveTo(x(lon + offset), y(height));
              else outline.lineTo(x(lon + offset), y(height));
            });
            outline.closePath();
          }
          if (selectedCountry) continue;
          context.fill(outline, "evenodd");
          context.stroke(outline);
        }
      }
    });
    context.fillStyle = "#f1c994";
    context.strokeStyle = "#8b574a";
    context.lineWidth = 1.25;
    context.fill(highlight, "evenodd");
    context.stroke(highlight);

    if (!story) {
      const gridStep = halfWidth > 32 ? 15 : halfWidth > 13 ? 10 : halfWidth > 5 ? 5 : 2;
      context.beginPath();
      for (let lon = Math.ceil(west / gridStep) * gridStep; lon < east; lon += gridStep) {
        context.moveTo(x(lon), 0);
        context.lineTo(x(lon), size);
      }
      for (let lat = Math.ceil(south / gridStep) * gridStep; lat < north; lat += gridStep) {
        const row = y(mercator(lat));
        context.moveTo(0, row);
        context.lineTo(size, row);
      }
      context.lineWidth = .65;
      context.strokeStyle = "#fff1d229";
      context.stroke();
    }
    window.MemoryMapDetails.draw(context, {
      west, south, east, north, size, span, x, labels: !story,
      y: (latitude) => y(mercator(latitude)),
    });
    context.restore();
  }

  window.MemoryCountries = { pick, withBorders, drawMap };
})();
