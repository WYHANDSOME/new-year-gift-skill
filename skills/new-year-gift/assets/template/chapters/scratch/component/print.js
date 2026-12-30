(() => {
  // The board uses a fixed logical space so foil, brush and progress share coordinates.
  const edge = 100;
  const resolution = 240;

  function pen(canvas) {
    canvas.width = canvas.height = resolution;
    const context = canvas.getContext("2d");
    context.scale(resolution / edge, resolution / edge);
    context.lineCap = context.lineJoin = "round";
    return context;
  }

  function foil(context, number) {
    const metal = context.createLinearGradient(11, 4, 92, 95);
    for (const [position, color] of [[0,"#8f9bb3"],[.17,"#bbc7d8"],[.34,"#edf3f9"],[.46,"#d8e1ea"],[.59,"#adb7c7"],[.8,"#e7e4ed"],[1,"#a1acc0"]]) {
      metal.addColorStop(position, color);
    }
    context.fillStyle = metal;
    context.fillRect(0, 0, edge, edge);

    let seed = 428 + number * 83;
    function grain() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const pixels = context.getImageData(0, 0, resolution, resolution);
    for (let y = 0; y < resolution; y++) {
      for (let x = 0; x < resolution; x++) {
        const i = (y * resolution + x) * 4;
        const noise = (grain() - .5) * 29 + Math.sin((x + y * .63) * .89) * 2.7;
        pixels.data[i] += noise;
        pixels.data[i + 1] += noise;
        pixels.data[i + 2] += noise * .85;
      }
    }
    context.putImageData(pixels, 0, 0);
    context.strokeStyle = "#f9f8ffcf";
    context.lineWidth = .75;
    context.beginPath();
    context.arc(50, 50, 43.4, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = "#415474b3";
    context.lineWidth = .98;
    context.setLineDash([.58, 2.45]);
    context.beginPath();
    context.arc(50, 50, 46.45, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "20px Georgia, serif";
    context.fillStyle = "#fff7ffcb";
    context.fillText("✦", 50, 44.75);
    context.fillStyle = "#3d5275";
    context.fillText("✦", 50, 44);
    context.font = "bold 9.6px 'Courier New', monospace";
    context.fillText(String(number).padStart(2, "0"), 50, 62);
  }

  function heartPath(context) {
    context.beginPath();
    context.moveTo(50, 75);
    context.bezierCurveTo(45, 71, 20, 57, 20, 42);
    context.bezierCurveTo(20, 25, 42, 23, 50, 37);
    context.bezierCurveTo(57, 22, 80, 25, 80, 42);
    context.bezierCurveTo(80, 57, 56, 72, 50, 75);
    context.closePath();
  }

  function heart(context, variant) {
    const schemes = [
      ["#fff4e1", "#ed8593", "#ca425d", "#922648"],
      ["#fff4e6", "#ef9c96", "#d75b69", "#a83659"],
      ["#feeade", "#ec8399", "#c14468", "#81224f"],
    ];
    const colors = schemes[variant];
    const glaze = context.createLinearGradient(33, 27, 62, 76);
    [0, .32, .68, 1].forEach((stop, i) => glaze.addColorStop(stop, colors[i]));
    context.save();
    context.translate(50, 50);
    context.rotate((variant - 1) * .105);
    context.translate(-50, -50);
    heartPath(context);
    context.shadowColor = "#89234582";
    context.shadowBlur = 4;
    context.shadowOffsetY = 3;
    context.fillStyle = glaze;
    context.fill();
    context.shadowColor = "transparent";
    context.lineWidth = .85;
    context.strokeStyle = colors[3];
    context.stroke();
    context.beginPath();
    context.moveTo(26, 40);
    context.bezierCurveTo(30, 31, 38, 30, 43, 35);
    context.strokeStyle = "#fff6eac9";
    context.lineWidth = 1.28;
    context.stroke();
    context.beginPath();
    context.moveTo(54, 68);
    context.quadraticCurveTo(73, 54, 75, 44);
    context.strokeStyle = "#fda3bc80";
    context.stroke();
    context.restore();
  }

  function charm(context, kind) {
    context.strokeStyle = "#966951";
    context.lineWidth = 1.7;
    context.fillStyle = "#e8bd9a86";
    context.beginPath();
    if (kind === "star") {
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5 - Math.PI / 2;
        const r = i % 2 ? 9 : 20;
        const x = 50 + r * Math.cos(angle), y = 50 + r * Math.sin(angle);
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
    } else if (kind === "moon") {
      context.moveTo(59, 32);
      context.bezierCurveTo(40, 36, 39, 61, 61, 65);
      context.bezierCurveTo(45, 80, 25, 62, 32, 45);
      context.bezierCurveTo(35, 34, 47, 27, 59, 32);
      context.closePath();
    } else {
      context.moveTo(48, 47);
      context.bezierCurveTo(30, 29, 24, 42, 31, 49);
      context.quadraticCurveTo(38, 55, 47, 51);
      context.moveTo(53, 47);
      context.bezierCurveTo(70, 29, 76, 42, 70, 49);
      context.quadraticCurveTo(64, 55, 54, 51);
    }
    context.fill();
    context.stroke();
    if (kind === "bow") {
      context.beginPath();
      context.roundRect(46.8, 44.5, 7.5, 8.6, 2);
      context.fill();
      context.stroke();
      context.beginPath();
      context.moveTo(49, 53);
      context.quadraticCurveTo(42, 65, 37, 66);
      context.moveTo(52, 53);
      context.quadraticCurveTo(59, 65, 65, 66);
      context.stroke();
    }
  }

  window.ScratchPrint = { edge, pen, foil, heart, charm };
})();
