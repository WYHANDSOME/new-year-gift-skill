(() => {
  const steps = 52;
  const left = [
    [[.50,.203],[.432,.067],[.343,0],[.251,0]],
    [[.251,0],[.097,0],[0,.121],[0,.275]],
    [[0,.275],[0,.515],[.206,.774],[.480,.982]],
  ];
  const reflect = ([x,y]) => [1-x,y];
  const segments = [...left,
    [[.480,.982],[.494,1],[.506,1],[.520,.982]],
    ...left.slice().reverse().map((curve)=>curve.slice().reverse().map(reflect)),
  ];

  const outline = segments.flatMap((curve) => Array.from({ length: 40 }, (_, i) => {
    const n = i/40, m = 1-n;
    const [a,b,c,d] = curve;
    const bezier = (axis) => m**3*a[axis]+3*m*m*n*b[axis]+3*m*n*n*c[axis]+n**3*d[axis];
    return { x:bezier(0), y:bezier(1) };
  }));
  outline.push(outline[0]);

  function bounds(points) {
    const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
    const left = Math.min(...xs), top = Math.min(...ys);
    return { left,top,width:Math.max(...xs)-left,height:Math.max(...ys)-top };
  }

  function reference(rect) {
    return outline.map((p) => ({ x:rect.left+p.x*rect.width, y:rect.top+p.y*rect.height }));
  }

  function resample(points) {
    const lengths = [0];
    for (let i=1;i<points.length;i++) {
      lengths.push(lengths[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
    }
    let segment = 1;
    return Array.from({ length:steps }, (_, i) => {
      const target = lengths.at(-1)*i/steps;
      while (lengths[segment] < target) segment++;
      const p = points[segment-1], q = points[segment];
      const t = (target-lengths[segment-1])/Math.max(.0001,lengths[segment]-lengths[segment-1]);
      return { x:p.x+(q.x-p.x)*t, y:p.y+(q.y-p.y)*t };
    });
  }

  function normalize(points) {
    const {left,top,width,height} = bounds(points);
    return points.map((p) => ({ x:(p.x-left)/width-.5, y:(p.y-top)/height-.5 }));
  }

  const shape = normalize(resample(outline));

  function recognize(points, guide) {
    if (points.length < 10) return false;
    const { left,top,width,height } = bounds(points);
    const start = points[0], end = points.at(-1);
    const sizeFits = width/guide.width >= .69 && width/guide.width <= 1.30
      && height/guide.height >= .69 && height/guide.height <= 1.30;
    const centered = Math.abs(left+width*.5-guide.left-guide.width*.5) < guide.width*.16
      && Math.abs(top+height*.5-guide.top-guide.height*.5) < guide.height*.17;
    if (!sizeFits || !centered) return false;
    if (Math.hypot(start.x-end.x,start.y-end.y) > Math.hypot(width,height)*.29) return false;
    const samples = resample([...points,start]);
    // Orient either drawing direction, with tolerance for the starting point and a tilted heart.
    for (const tilt of [0,-.23,.23,-.4,.4]) {
      const c = Math.cos(tilt), s = Math.sin(tilt);
      const normalized = normalize(samples.map(({x,y}) => ({ x:x*c-y*s, y:x*s+y*c })));
      for (const direction of [1,-1]) {
        for (let offset=0;offset<steps;offset++) {
          let error = 0;
          for (let i=0;i<steps;i++) {
            const point = normalized[(offset+i*direction+steps)%steps];
            error += (point.x-shape[i].x)**2+(point.y-shape[i].y)**2;
          }
          if (error < steps*.084**2) return true;
        }
      }
    }
    return false;
  }

  function trace(path, points) {
    if (!points.length) return;
    path.moveTo(points[0].x,points[0].y);
    for (let i=1;i<points.length-1;i++) {
      const p = points[i], q = points[i+1];
      path.quadraticCurveTo(p.x,p.y,(p.x+q.x)*.5,(p.y+q.y)*.5);
    }
    path.lineTo(points.at(-1).x,points.at(-1).y);
  }

  window.HeartGesture = { reference, recognize, trace };
})();
