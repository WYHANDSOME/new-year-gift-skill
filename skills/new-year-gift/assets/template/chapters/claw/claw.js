window.createClawRenderer = (canvas) => {
  const context = canvas.getContext("2d");
  const pivotX = .428;
  const tipX = .154;
  const tipY = .889;
  const gripDepth = .29;
  const contactChord = Math.sqrt(1 - (2 * gripDepth) ** 2);
  let scale = 1;
  let ratio = 1;
  let width = 1;
  let previousPose;
  const y = (fraction) => fraction * ratio;

  function measure() {
    width = Math.max(1, canvas.offsetWidth);
    const height = Math.max(1, canvas.offsetHeight);
    const resolution = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * resolution);
    canvas.height = Math.round(height * resolution);
    scale = canvas.width;
    ratio = canvas.height / scale;
    previousPose = undefined;
  }

  // Solve the angle of the rigid finger from the capsule's contact chord.
  function angleAtGrip(size) {
    const x = tipX - pivotX;
    const vertical = y(tipY - .386);
    const length = Math.hypot(x, vertical);
    const contactX = (1 - size / width * contactChord) / 2 - pivotX;
    const limit = Math.max(-1, Math.min(1, contactX / length));
    return Math.max(-.39, Math.min(0, Math.acos(limit) - Math.atan2(vertical, x)));
  }

  function contactY(size) {
    const angle = angleAtGrip(size);
    return y(.386) + (tipX - pivotX) * Math.sin(angle) + y(tipY - .386) * Math.cos(angle);
  }

  function ballCenterY(size) {
    return contactY(size) - size / width * gripDepth;
  }

  function stroke(weight, color) {
    context.lineWidth = weight;
    context.strokeStyle = color;
    context.stroke();
  }

  function metal(x1, y1, x2, y2) {
    const finish = context.createLinearGradient(x1, y(y1), x2, y(y2));
    finish.addColorStop(0, "#846777");
    finish.addColorStop(.27, "#f9dec3");
    finish.addColorStop(.47, "#ccaa9e");
    finish.addColorStop(.7, "#856b80");
    finish.addColorStop(1, "#e2bca8");
    return finish;
  }

  function finger(angle, mirrored) {
    context.save();
    if (mirrored) {
      context.translate(1, 0);
      context.scale(-1, 1);
    }
    context.translate(pivotX, y(.386));
    context.rotate(angle);
    context.translate(-pivotX, -y(.386));
    context.beginPath();
    context.moveTo(pivotX, y(.386));
    context.bezierCurveTo(.318, y(.423), .151, y(.464), .077, y(.592));
    context.bezierCurveTo(.017, y(.689), .028, y(.788), .095, y(.851));
    context.quadraticCurveTo(.122, y(.88), tipX, y(tipY));
    stroke(.058, "#362b3e");
    stroke(.045, metal(.13, .86, .39, .49));
    context.beginPath();
    context.moveTo(.381, y(.413));
    context.bezierCurveTo(.298, y(.456), .164, y(.491), .105, y(.573));
    stroke(.009, "#fff0deaf");
    context.beginPath();
    context.moveTo(.111, y(.866));
    context.quadraticCurveTo(.132, y(.882), tipX, y(tipY));
    stroke(.051, "#453746");
    stroke(.028, "#997987");
    context.restore();
  }

  function rearFinger(grip, occluder) {
    context.save();
    if (occluder) {
      context.beginPath();
      context.rect(0, 0, 1, ratio);
      context.arc(.5 + occluder.x / width, occluder.y / width, occluder.radius / width, 0, Math.PI * 2);
      context.clip("evenodd");
    }
    context.beginPath();
    context.moveTo(.515, y(.393));
    context.bezierCurveTo(.552, y(.475), .596 - grip * .012, y(.566), .575 - grip * .025, y(.67));
    context.quadraticCurveTo(.562 - grip * .034, y(.737), .523 - grip * .045, y(.785));
    stroke(.043, "#413449");
    stroke(.029, "#9b7c8f");
    context.restore();
  }

  function casting(x, top, w, h, radius, color) {
    context.beginPath();
    context.roundRect(x, y(top), w, y(h), radius);
    context.fillStyle = color;
    context.fill();
    stroke(.01, "#3b2a3c");
  }

  function housing(grip) {
    casting(.475, .007, .05, .101, .012, metal(.475, .01, .525, .01));
    casting(.377, .085, .246, .223, .035, metal(.377, .12, .618, .15));
    context.beginPath();
    context.moveTo(.401, y(.13));
    context.lineTo(.596, y(.13));
    stroke(.012, "#ffe9d2c9");
    casting(.386, .259, .228, .061, .009, metal(.393, .27, .61, .30));
    casting(.480, .31, .04, .115 + grip * .015, .01, "#9e7e90");

    context.beginPath();
    context.moveTo(.445, y(.31));
    context.lineTo(.409 + grip * .018, y(.436));
    context.moveTo(.555, y(.31));
    context.lineTo(.591 - grip * .018, y(.436));
    stroke(.026, "#483748");
    stroke(.014, "#e1bca8");
    casting(.396, .371, .208, .075, .017, metal(.40, .38, .59, .44));
    for (const x of [pivotX, 1 - pivotX]) {
      context.beginPath();
      context.arc(x, y(.409), .014, 0, Math.PI * 2);
      context.fillStyle = "#ffeece";
      context.fill();
      stroke(.009, "#77586c");
    }
  }

  function paint(grip, size, ball) {
    const occluder = ball && ball.y - ball.radius < ratio * width && ball.y + ball.radius > 0 ? ball : null;
    const pose = occluder
      ? `${grip}/${size}/${occluder.x}/${occluder.y}/${occluder.radius}`
      : `${grip}/${size}`;
    if (pose === previousPose) return;
    previousPose = pose;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, 1, ratio);
    context.lineCap = "round";
    context.lineJoin = "round";
    const angle = angleAtGrip(size) * grip;
    rearFinger(grip, occluder);
    finger(angle, false);
    finger(angle, true);
    housing(grip);
  }

  return {
    measure,
    paint,
    centerHeight: (size) => ballCenterY(size) * width,
    swayOrigin: () => y(.03) * width,
  };
};
