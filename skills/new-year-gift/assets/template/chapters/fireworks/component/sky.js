(() => {
  const starlight = new URL("../assets/starlight.webp",document.currentScript.src).href;
  const tau = Math.PI * 2;
  const cap = (value) => Math.min(1, Math.max(0, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const palette = [
    ["#fff1d9","#edc893","#d89778"],
    ["#fff1d9","#e9b8a8","#b77d8d"],
    ["#fff6e0","#e7c5a7","#b89aab"],
  ];
  // Transparent pigment families. Adjacent shades avoid metallic edge highlights.
  const inks = [
    ["#753e51","#a75863","#cf7d74","#e69d80"],
    ["#965b47","#bf825d","#dfaa76","#f2cc94"],
    ["#454360","#655579","#90708a","#bc8b97"],
    ["#75435e","#a85e76","#c8868d","#ebafa0"]
  ];

  function seeded(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function create(scene, layers, reduced) {
    const [terrain, stains, pigment, glass, sky] = layers.map((canvas) => canvas.getContext("2d"));
    let w = 1, h = 1, unit = 1, frame = 0;
    let fuse, burning, celebration;
    let camera = 0;
    let previousCamera = -1;
    let rockets = [];
    let groups = [];
    let strokes = [];
    let wet = [];
    let washes = [];
    let washDirty = false;
    let seed = 10;
    const fit = (point) => ({ x: point.x * w, y: point.y * h });
    const point = (x, y) => ({ x, y });

    function hill(color, start, points) {
      terrain.fillStyle = color;
      terrain.beginPath();
      terrain.moveTo(0, h * start);
      for (const [x, y, endX, endY] of points) terrain.quadraticCurveTo(x*w, y*h, endX*w, endY*h);
      terrain.lineTo(w, h);
      terrain.lineTo(0, h);
      terrain.fill();
    }

    const artwork = new Image();
    artwork.addEventListener("load", () => { landscape(); request(); }, {once:true});
    artwork.src = starlight;

    function landscape() {
      terrain.clearRect(0,0,w,h);
      terrain.save();
      terrain.translate(0,camera*h);
      if (artwork.naturalWidth) {
        const scale = Math.max(w/artwork.width,2.17*h/artwork.height);
        const aw = scale*artwork.width,ah = scale*artwork.height;
        terrain.drawImage(artwork,(w-aw)/2,h-ah,aw,ah);
      }
      const rand = seeded(414);
      for (let i = 0; i < 61; i++) {
        const x = rand()*w, y = (.04 + rand()*.69)*h;
        terrain.fillStyle = `rgba(255,222,190,${.14 + rand()*.49})`;
        const dot = rand() < .12 ? 1.45 : .52 + rand()*.48;
        terrain.beginPath();
        terrain.arc(x,y,dot,0,tau);
        terrain.fill();
      }
      hill("#7861a247", .82, [[.12,.77,.29,.826],[.43,.86,.57,.806],[.72,.726,.86,.792],[.95,.818,1,.78]]);
      hill("#463763bd", .874, [[.15,.82,.34,.873],[.48,.921,.62,.857],[.83,.791,1,.851]]);
      hill("#282644d8", .926, [[.16,.876,.32,.929],[.47,.963,.63,.901],[.78,.847,1,.892]]);
      for (let i = 0; i < 32; i++) {
        terrain.fillStyle = rand() > .6 ? "#e8a28195" : "#c9828560";
        const x = w*(.013+rand()*.963), y = h*(.88+rand()*.06);
        terrain.fillRect(x,y,rand()*1.8+.6,.65+rand()*.7);
      }
      for (let i = 0; i < 128; i++) {
        const x = rand()*w, y = (-1.22+rand()*1.22)*h;
        const radius = .38+rand()*1.19;
        terrain.fillStyle = `rgba(251,222,212,${.18+rand()*.52})`;
        const streak = rockets.some((rocket) => rocket.track) ? Math.max(0,camera-previousCamera)*h*.84 : 0;
        if (streak > 2) terrain.fillRect(x,y,radius*.9,Math.min(15,streak));
        else {
          terrain.beginPath(); terrain.arc(x,y,radius,0,tau); terrain.fill();
        }
      }
      terrain.restore();
      previousCamera = camera;
    }

    function measure() {
      const width = scene.clientWidth, height = scene.clientHeight;
      if (!width || !height || (width === w && height === h)) return;
      w = width; h = height; unit = Math.min(w,h);
      const dp = Math.min(window.devicePixelRatio || 1, 1.75);
      [terrain,pigment,glass,sky].forEach((context) => {
        context.canvas.width = Math.round(w*dp);
        context.canvas.height = Math.round(h*dp);
        context.setTransform(dp,0,0,dp,0,0);
      });
      // Broad, soft pools are composited below the sharply edged paint strokes.
      stains.canvas.width = Math.round(w*.55);
      stains.canvas.height = Math.round(h*.55);
      stains.setTransform(.55,0,0,.55,0,0);
      washDirty = true;
      landscape();
      strokes.forEach((stroke) => paint(pigment,stroke,1));
      request();
    }

    function glow(x,y,r,color,opacity) {
      const gradient = sky.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,color);
      gradient.addColorStop(1,color+"00");
      sky.globalAlpha = cap(opacity);
      sky.fillStyle = gradient;
      sky.fillRect(x-r,y-r,r*2,r*2);
      sky.globalAlpha = 1;
    }

    function fusePoint(a,b,t) {
      const inv = 1-t;
      const c = {x:a.x+8,y:a.y+34};
      const d = {x:b.x-20,y:b.y+9};
      return {x: inv**3*a.x+3*inv*inv*t*c.x+3*inv*t*t*d.x+t**3*b.x,
        y: inv**3*a.y+3*inv*inv*t*c.y+3*inv*t*t*d.y+t**3*b.y};
    }

    function drawFuse(now) {
      const [root, tip] = fuse();
      const t = burning ? 1-cap((now-burning.start)/burning.duration) : 1;
      if (!t) return;
      sky.strokeStyle = burning ? "#f3a477" : "#d9a69b";
      sky.lineWidth = 2;
      sky.lineCap = "round";
      sky.beginPath();
      sky.moveTo(root.x,root.y);
      for (let i = 1; i <= 22; i++) {
        const p = fusePoint(root,tip,t*i/22);
        sky.lineTo(p.x,p.y);
      }
      sky.stroke();
      if (!burning) return;
      const end = fusePoint(root,tip,t);
      glow(end.x,end.y,24,"#ffad62",.69);
      const rand = seeded(Math.round(now/32));
      sky.lineWidth = .9;
      for (let i = 0; i < 10; i++) {
        const angle = rand()*tau, distance = 5+rand()*17;
        sky.strokeStyle = i%3 ? "#ffc678" : "#fff2be";
        sky.beginPath();
        sky.moveTo(end.x+Math.cos(angle)*3,end.y+Math.sin(angle)*3);
        sky.lineTo(end.x+Math.cos(angle)*distance,end.y+Math.sin(angle)*distance+3);
        sky.stroke();
      }
    }

    function easeLaunch(t) { return .18*t+.82*t*t; }

    function drawRocket(rocket, now) {
      const t = cap((now-rocket.start)/rocket.duration);
      const pos = (time) => {
        const q = easeLaunch(time);
        return fit(point(mix(rocket.from.x,rocket.to.x,q)+Math.sin(time*Math.PI)*rocket.drift,
          mix(rocket.from.y,rocket.to.y,q)));
      };
      const head = pos(t);
      const exhaust = rocket.exhaust ?? 0;
      const [core, tint] = palette[(rocket.color ?? 0)%palette.length];
      if (rocket.track) {
        camera = easeLaunch(t)*1.07;
        rocket.track(head,t);
      }
      for (let i = 16; i > 0; i--) {
        const last = pos(Math.max(0,t-i*.019)), next = pos(Math.max(0,t-(i-1)*.019));
        sky.globalAlpha = .85*(1-i/18);
        sky.strokeStyle = i < 5 ? core : tint;
        sky.lineWidth = 1 + (1-i/17)*3;
        sky.beginPath();
        sky.moveTo(last.x,last.y+exhaust+i*.52);
        sky.lineTo(next.x,next.y+exhaust+(i-1)*.52);
        sky.stroke();
        const noise = Math.sin(i*4.9+now*.054);
        sky.fillStyle = tint;
        sky.fillRect(last.x+noise*i*.76,last.y+exhaust+i*.73,1.3,1.4);
      }
      glow(head.x,head.y+exhaust, unit*(rocket.track ? .081 : .048),tint,.56);
      sky.fillStyle = core;
      sky.beginPath(); sky.arc(head.x,head.y+exhaust,rocket.track ? 4 : 2.5,0,tau); sky.fill();
      return t >= 1;
    }

    function bloom(x,y,size,pick,main = false, now = performance.now(), region) {
      const rand = seeded(seed++);
      const colors = palette[pick%palette.length];
      const count = main ? 89 : 58;
      const rays = Array.from({ length: count }, (_, i) => {
        const angle = i/count*tau+(rand()-.5)*.10;
        const pools = region && i === 1;
        const length = pools ? size*.25 : size*(.31+rand()*.79)*(i%4===0 ? .66 : 1);
        const fall = size*(.09+rand()*.32);
        const life = main ? 1.30+rand()*.88 : .86+rand()*.66;
        const impact = i%7 === 0 ? Infinity : life*(.50+rand()*.29);
        return { angle,length,fall,life,impact,pools,width:.71+rand()*.61,flicker:rand()*13,color:colors[i%3],salt:seed*133+i*19 };
      });
      const lifetime = Math.max(...rays.map((ray) => ray.life))*1000;
      groups.push({x,y,main,now,rays,region,lifetime,paint:inks[pick%inks.length]});
      request();
    }

    function sparkPoint(group,spark,age) {
      const travel = spark.length*unit*(1-Math.exp(-age*1.43));
      return point(group.x*w+Math.cos(spark.angle)*travel,
        group.y*h+Math.sin(spark.angle)*travel+unit*spark.fall*age*age*.33);
    }

    function drawBloom(group, age) {
      const base = fit(point(group.x,group.y));
      if (age < .39) glow(base.x,base.y,unit*(group.main ? .21 : .11),"#ffdbac",.51*(1-age/.39));
      for (const spark of group.rays) {
        if (!spark.landed && spark.impact < Infinity && (age >= spark.impact || reduced.matches)) {
          spark.landed = true;
          splash(group,spark);
        }
        if (age > spark.life) continue;
        const headAge = Math.min(age,spark.impact);
        const tailAge = Math.max(0,headAge-.39);
        const {x,y} = sparkPoint(group,spark,headAge);
        const middle = sparkPoint(group,spark,(headAge+tailAge)/2);
        const tail = sparkPoint(group,spark,tailAge);
        const after = cap((age-spark.impact)/.29);
        const alpha = (1-age/spark.life*.8) * (1-after) * (.91+.09*Math.sin(age*18+spark.flicker));
        const width = (group.main ? 1.85 : 1.18)*spark.width*Math.min(1.35,Math.max(.85,unit/540));
        if (alpha <= 0) continue;
        sky.lineCap = "round";
        sky.strokeStyle = spark.color;
        sky.globalAlpha = cap(alpha*.14);
        sky.lineWidth = width*2.7;
        sky.beginPath(); sky.moveTo(tail.x,tail.y); sky.quadraticCurveTo(middle.x,middle.y,x,y); sky.stroke();
        sky.globalAlpha = cap(alpha);
        sky.lineWidth = width;
        sky.beginPath(); sky.moveTo(middle.x,middle.y); sky.lineTo(x,y); sky.stroke();
        sky.fillStyle = after > 0 ? spark.color : "#fff3dc";
        sky.beginPath(); sky.arc(x,y,width*(.34+after*.45),0,tau); sky.fill();
      }
      sky.globalAlpha = 1;
    }

    function splash(group,spark) {
      const t = spark.impact;
      const hit = sparkPoint(group,spark,t);
      const past = sparkPoint(group,spark,t-.14);
      const x = hit.x/w, y = hit.y/h;
      if (x < -.1 || x > 1.1 || y < -.1 || y > 1.1) return;
      const rand = seeded(spark.salt);
      const textZone = x > .20 && x < .8 && y > .34 && y < .49;
      const width = .007 + rand()**1.6*.027;
      const length = .024+rand()*.078;
      const stroke = {
        x,y,width,length,
        angle:Math.atan2(hit.y-past.y,hit.x-past.x)+(rand()-.5)*.45,
        curl:(rand()-.5)*.091,
        color:group.paint[Math.floor(rand()*group.paint.length)],
        rim: group.paint[1+Math.floor(rand()*(group.paint.length-1))],
        light:spark.color,
        opacity:(.46+rand()*.34)*(textZone ? .42 : 1),
        start:group.now+t*1000,
        duration:540+rand()*470,
        droplets:Array.from({length:2+(rand()>.6 ? 1 : 0)},() => ({
          x:(rand()-.29)*1.64,y:(rand()-.5)*2.1,r:.045+rand()*.12,
        })),
      };
      wet.push(stroke);
      if (spark.pools && group.region) {
        washes.push({
          x,y, xRadius: group.region.xRadius, yRadius: group.region.yRadius,
          colors:group.paint, start:stroke.start, duration:stroke.duration+90,
        });
        washDirty = true;
      }
    }

    function paint(context,stroke,t) {
      const swell = 1-(1-t)**1.64;
      const flow = cap((t-.07)/.9);
      const width = stroke.width*unit*(.10+.90*swell);
      const length = stroke.length*unit*(.055+.945*flow);
      const curl = stroke.curl*unit*flow;
      context.save();
      context.translate(stroke.x*w,stroke.y*h);
      context.rotate(stroke.angle+.11*flow);

      // The first contact is a pinhead drop; inertia pulls it into an asymmetric wet smear.
      const ink = stroke.color;
      context.globalAlpha = stroke.opacity*(.30+.70*swell);
      context.fillStyle = ink;
      context.beginPath();
      context.moveTo(-width*.26,-width*.19);
      context.bezierCurveTo(width*.07,-width*.64,length*.30,curl*.05-width*.51,length*.62,curl*.59-width*.32);
      context.bezierCurveTo(length*1.04,curl-width*.26,length*1.12,curl+width*.16,length*.87,curl+width*.27);
      context.bezierCurveTo(length*.58,curl*.65+width*.43,length*.12,width*.63,-width*.20,width*.31);
      context.quadraticCurveTo(-width*.49,width*.09,-width*.26,-width*.19);
      context.fill();

      context.globalAlpha = stroke.opacity*.46*(.25+.75*swell);
      context.fillStyle = stroke.rim;
      for (const drop of stroke.droplets) {
        context.beginPath();
        context.ellipse(drop.x*length,drop.y*width,drop.r*width*1.35,drop.r*width*.78,drop.y,0,tau);
        context.fill();
      }

      // Light from the ember is visible on the paint only while it spreads.
      if (t < 1) {
        context.globalAlpha = (.40*(1-t)**2.8+.035)*swell+.20*(1-t)**6;
        context.strokeStyle = stroke.light;
        context.lineWidth = Math.max(.75,width*.08);
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(-width*.13,-width*.22);
        context.quadraticCurveTo(length*.37,curl*.15-width*.34,length*.64,curl*.55-width*.17);
        context.stroke();
      }
      context.restore();
    }

    function dryPaint(now) {
      wet = wet.filter((stroke) => {
        const t = reduced.matches ? 1 : cap((now-stroke.start)/stroke.duration);
        if (t < 1) {
          paint(glass,stroke,t);
          return true;
        }
        strokes.push(stroke);
        paint(pigment,stroke,1);
        return false;
      });
    }

    function paintWashes(now) {
      if (!washDirty) return;
      stains.clearRect(0,0,w+2,h+2);
      washDirty = false;
      for (const wash of washes) {
        const t = reduced.matches ? 1 : cap((now-wash.start)/wash.duration);
        washDirty ||= t < 1;
        const spread = .06+.94*(1-(1-t)**1.65);
        stains.save();
        stains.translate(wash.x*w,wash.y*h);
        stains.scale(wash.xRadius*w*spread,wash.yRadius*h*spread);
        const pool = stains.createRadialGradient(0,0,0,0,0,1);
        pool.addColorStop(0,wash.colors[2]);
        pool.addColorStop(.44,wash.colors[1]);
        pool.addColorStop(.70,wash.colors[0]+"e0");
        pool.addColorStop(1,wash.colors[0]+"00");
        stains.fillStyle = pool;
        stains.globalAlpha = t*.38;
        stains.fillRect(-1,-1,2,2);
        stains.restore();
      }
    }

    function burstCues() {
      const rand = seeded(847);
      const [columns,rows] = w >= h ? [5,3] : [3,5];
      const cues = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const x = (col+.36+rand()*.28)/columns, y = (row+.34+rand()*.28)/rows;
          const color = (row*2+col*3+(row+col)%3)%palette.length;
          const size = Math.hypot(w/columns,h/rows)/unit*(.70+rand()*.12);
          cues.push({ x,y,color,size, order:rand(), region:{ xRadius:1.66/columns,yRadius:1.66/rows } });
        }
      }
      cues.sort((a,b) => a.order-b.order);
      cues.splice(4,0,{x:.42,y:.41,color:4,size:.37});
      cues.splice(9,0,{x:.56,y:.67,color:3,size:.42});
      cues.splice(14,0,{x:.73,y:.28,color:1,size:.39});
      return cues;
    }

    function sendFirework(now) {
      const {x,y,color,size,region} = celebration.cues[celebration.index];
      const duration = 520+celebration.index%4*54;
      const arrive = (at) => {
        bloom(x,y,size,color,false,at,region);
        if(!reduced.matches)window.Journey?.cue?.("spark");
      };
      if (reduced.matches) arrive(now);
      else rockets.push({from:point(.15+x*.7,1.04),to:point(x,y),drift:(x-.5)*.12,
        color,duration,start:now,arrive});
      celebration.index++;
      celebration.next += 105+celebration.index%4*22;
    }

    function draw(now) {
      frame = 0;
      sky.clearRect(0,0,w,h);
      glass.clearRect(0,0,w,h);
      if (fuse) drawFuse(now);
      rockets = rockets.filter((rocket) => {
        if (!(reduced.matches && !rocket.track) && !drawRocket(rocket,now)) return true;
        rocket.arrive(now);
        return false;
      });
      if (camera !== previousCamera) landscape();
      if (celebration) {
        while (celebration.index < celebration.cues.length && (reduced.matches || now >= celebration.next)) {
          sendFirework(reduced.matches ? now : celebration.next);
        }
      }
      groups = groups.filter((group) => {
        const age = reduced.matches ? group.lifetime/1000+.01 : Math.max(0,(now-group.now)/1000);
        drawBloom(group,age);
        return !reduced.matches && now-group.now < group.lifetime;
      });
      paintWashes(now);
      dryPaint(now);
      const airborne = rockets.length || groups.length;
      if (celebration && celebration.index === celebration.cues.length && !airborne && !wet.length && !washDirty) {
        celebration.resolve();
        celebration = undefined;
      }
      if (airborne || (burning && now-burning.start < burning.duration) || wet.length || washDirty || celebration) request();
    }

    function request() { if (!frame) frame = requestAnimationFrame(draw); }

    function setFuse(getPoints) { fuse = getPoints; burning = undefined; request(); }
    function burn(duration) { burning = { start:performance.now(), duration }; request(); }
    function launch(from,to,duration,exhaust,track) {
      return new Promise((arrive) => {
        rockets.push({from,to,duration,exhaust,track,drift:.022,start:performance.now(),arrive});
        request();
      });
    }

    function celebrate() {
      return new Promise((resolve) => {
        celebration = { next:performance.now()+230, index:0, cues:burstCues(), resolve };
        request();
      });
    }

    function reset() {
      fuse = burning = celebration = undefined;
      camera = 0;
      rockets = []; groups = []; strokes = []; wet = []; washes = [];
      washDirty = false;
      stains.clearRect(0,0,w+2,h+2);
      pigment.clearRect(0,0,w,h);
      glass.clearRect(0,0,w,h);
      request();
    }
    new ResizeObserver(measure).observe(scene);
    measure();
    return { setFuse, burn, launch, bloom, celebrate, reset, request };
  }
  window.WishSky = { create };
})();
