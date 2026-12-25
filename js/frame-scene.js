// Frame the day • one 384 × 192 pixel scene, shared by the viewfinder and prints.
// Classic script so the camera works when index.html is opened directly from disk.
class FrameScene {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 384;
    this.canvas.height = 192;
    this.ctx = this.canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    this.ctx.imageSmoothingEnabled = false;
  }

  paint({ hour, film, building, weather, time: t, event, age }) {
    const ctx = this.ctx;
    const { sin, cos, PI, round, floor, abs, min, max } = Math;
    const clamp = (x, lo = 0, hi = 1) => max(lo, min(x, hi));
    const mix = (a, b, u) => a + (b - a) * u;
    const wave = (q) => sin(q * PI * 2);
    const noise = (i) => { const v = sin(i * 27.43 + 8) * 41811; return v - floor(v); };
    const subjects = [];
    const subject = (id, x, y, w, h) => subjects.push({ id, x, y, w, h });

    function box(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(round(x), round(y), round(w), round(h));
    }
    function line(x, y, x2, y2, color, size = 1) {
      const n = max(1, Math.ceil(max(abs(x2 - x), abs(y2 - y))));
      for (let j = 0; j <= n; j++) box(mix(x,x2,j/n), mix(y,y2,j/n), size, size, color);
    }
    function oval(x, y, w, h, color) {
      for (let dy = -h; dy <= h; dy++) {
        const dx = round(w * Math.sqrt(1 - dy * dy / (h * h)));
        box(x - dx, y + dy, 2 * dx + 1, 1, color);
      }
    }
    // Integer scan lines keep diagonal edges crisp, including moving fins.
    function poly(points, color) {
      const ys = points.map(p => p[1]);
      for (let y = round(min(...ys)); y <= max(...ys); y++) {
        const hits = [];
        for (let i = 0; i < points.length; i++) {
          const [ax, ay] = points[i], [bx, by] = points[(i+1) % points.length];
          if ((ay > y) !== (by > y)) hits.push(round(mix(ax, bx, (y - ay) / (by - ay))));
        }
        hits.sort((a,b) => a-b);
        for (let i = 0; i < hits.length; i += 2) box(hits[i], y, hits[i+1]-hits[i]+1, 1, color);
      }
    }
    function blend(a, b, u) {
      const rgb = [1,3,5].map(i => round(mix(parseInt(a.slice(i,i+2),16), parseInt(b.slice(i,i+2),16), clamp(u))));
      return '#' + rgb.map(n => n.toString(16).padStart(2,'0')).join('');
    }

    // Interpolate the sky, horizon, offshore water, shallows, sand and highlights.
    const midnight = ['#142044','#384578','#192d54','#315e81','#655478','#a4ddff'];
    const dawn = ['#757ac1','#ffcfad','#687fb2','#8bcac7','#edb78f','#fff6cd'];
    const day = ['#419bea','#b8f0ff','#1578bf','#56d6cf','#ffdf9f','#fff9d6'];
    const dusk = ['#806ab5','#ffac77','#5a619e','#c58099','#e99a6d','#ffec9c'];
    const keys = [[0,midnight],[4.5,midnight],[6,dawn],[10,day],[15,day],
      [17.5,['#5984cc','#ffcb84','#357dab','#56b7bc','#ffc680','#fff0ac']],
      [18.5,dusk],[20.5,midnight],[24.1,midnight]];
    const k = keys.findIndex(([end]) => end > hour);
    const [start, from] = keys[k-1], [end, to] = keys[k];
    const [zenith, horizon, deep, shore, sand, light] = from.map((c,i) => blend(c,to[i],(hour-start)/(end-start)));
    const dark = clamp(max(6.8 - hour, hour - 18.4) / 1.6);
    const ink = '#152e50', cream = '#fff4dc', white = '#fffdf4';
    const foam = blend('#fff8da','#98cbee',dark);
    const mountain = blend(horizon,ink,.43);
    const cliff = blend('#396880',ink,.66*dark);
    const grass = blend('#50a074','#203756',dark);
    const grassTop = blend('#99c963','#3a5570',dark);
    const wall = blend('#fff1cd','#8392bd',dark);
    const tile = blend('#e15b44','#703c56',dark);
    const panes = dark > .25 ? '#ffdf72' : ink;
    const sunX = round(286 - clamp((hour-5)/14) * 200);
    const sunY = round(95 - 70 * sin(PI * (hour-5)/14));
    const moonX = round(275 - ((hour + 5) % 24) * 15);
    const moonY = round(92 - 63 * sin(PI * ((hour+5)%24)/10));
    const reflection = dark > .5 ? moonX : sunX;
    const seaLevel = 89;
    for (let y = 0; y < seaLevel; y += 6) box(0, y, 384, 6, blend(zenith,horizon,y/84));
    if (dark > 0) {
      ctx.globalAlpha = dark;
      for (let i = 0; i < 58; i++) {
        const x = noise(i)*384, y = noise(i+81)*75;
        box(x, y, 1, 1, white);
        if (i % 8 === 0 && sin(t*1.4+i) > .35) {
          box(x-1,y,3,1,light); box(x,y-1,1,3,light);
        }
      }
      oval(moonX,moonY,11,11,light);
      oval(moonX+4,moonY-3,10,10,blend(zenith,horizon,moonY/84));
      ctx.globalAlpha = 1;
    }
    if (hour > 4.4 && hour < 19.6) {
      ctx.globalAlpha = .15;
      oval(sunX,sunY,23,23,light);
      ctx.globalAlpha = 1;
      oval(sunX,sunY,15,15,light);
      box(sunX-12,sunY+5,25,2,blend(horizon,light,.67));
    }

    function cloud(x,y,s) {
      const tint = blend(cream,zenith,dark*.7);
      for (const [dx,w,h] of [[0,74,3],[9,54,7],[17,24,12],[22,13,16],[41,12,10]]) {
        box(x+dx*s,y-h*s,w*s,h*s,tint);
      }
      box(x+7*s,y-3*s,50*s,3*s,blend(tint,zenith,.34));
      box(x+35*s,y+2,45*s,1,tint);
    }
    ctx.globalAlpha = .83 - .48*dark;
    cloud((t*1.5+84)%478-86,40,.86);
    cloud((t*.75+302)%478-86,33,1.06);
    cloud((t*.9+177)%478-86,69,.46);
    cloud((t*1.18+431)%478-86,53,.78);
    ctx.globalAlpha = 1;
    if (event === 'rainbow') {
      ctx.globalAlpha = .72 * clamp(min(age, 10-age));
      ['#ff7474','#ffb869','#fff588','#69dbb0','#60aff6','#b099f8'].forEach((c,i) => {
        const r = 72 - i*3;
        for (let j = 0; j <= 235; j++) {
          const a = j * PI / 235;
          box(172+r*cos(a),99-r*sin(a),3,3,c);
        }
      });
      ctx.globalAlpha = 1;
      if (age > .5 && age < 9.5) subject('rainbow',172,54,133,46);
    }
    if (event === 'meteor') {
      for (let i=0; i<3; i++) {
        const f = (age - i*2.35)/2.3;
        if (f < 0 || f > 1) continue;
        const x = round(259 - 104*f - 18*i), y = round(3+64*f+5*i);
        for (let j=1; j<=36; j++) {
          ctx.globalAlpha = (1-j/37)*.9;
          box(x+j,y-j*.62,2,1,'#ffde93');
        }
        ctx.globalAlpha = 1;
        box(x-2,y,5,1,white); box(x,y-2,1,5,white);
        subject('meteor',x,y,7,6);
      }
    }

    // Broken headlands and a moving ribbon of light on the bay.
    poly([[0,64],[19,70],[29,67],[59,82],[72,79],[104,90],[0,90]],mountain);
    poly([[231,90],[268,77],[285,80],[321,63],[348,72],[384,61],[384,90]],mountain);
    for (let y = 89; y < 184; y += 6) box(0,y,384,6,blend(deep,shore,(y-89)/67));
    const glint = blend(shore,light,.47);
    for (let i=0; i<100; i++) {
      const y = 91 + noise(i+310)*64;
      box(384*noise(i+20)+3*sin(t+i),y,5+4*sin(t*1.5+i),1,i%4 ? glint : deep);
    }
    for (let j=0; j<31; j++) {
      const x = reflection + (noise(401+j)-.5)*(28+j*1.2) + 5*sin(t*1.4+j);
      box(x-6,90+j*2,12+7*cos(j+t*1.6),1,j%3===0 ? glint : light);
    }

    function pine(x,y,h) {
      box(x-1,y-h,2,h,ink);
      for (let i=0; i<3; i++) {
        const w = 3+i*2, top = y-h+i*h*.23;
        poly([[x,top],[x+w,top+h*.41],[x-w,top+h*.41]],cliff);
        poly([[x,top],[x,top+h*.41],[x-w,top+h*.41]],grass);
      }
    }
    function house(x,y) {
      box(x,y-14,30,14,wall);
      box(x,y-14,12,14,blend(wall,ink,.34));
      box(x+4,y-10,4,5,panes); box(x+17,y-9,5,9,ink);
      box(x+24,y-10,4,5,panes); box(x+3,y-26,4,9,ink);
      poly([[x-3,y-13],[x+4,y-23],[x+23,y-23],[x+33,y-13]],tile);
      box(x+4,y-23,19,2,'#ffab69');
      poly([[x+13,y-13],[x+23,y-23],[x+33,y-13]],wall);
    }
    function landmark(x,y) {
      if (building === 0) {
        house(x-31,y);
        for (let i=0; i<38; i++) {
          const w = 5+floor(i/10), stripe = floor(i/9)%2;
          box(x-w,y-38+i,w*2,1,stripe ? tile : wall);
          box(x+1,y-38+i,w-1,1,stripe ? '#a83e47' : blend(wall,ink,.36));
        }
        for (let i=0; i<3; i++) box(x-3,y-35+i*10,2,4,ink);
        box(x-2,y-7,4,7,ink);
        box(x-10,y-41,20,3,ink); box(x-6,y-51,12,10,ink);
        box(x-4,y-50,8,8,'#ffad43'); box(x-3,y-49,5,6,light);
        box(x-9,y-45,18,1,ink);
        for (let i=-9;i<=9;i+=3) box(x+i,y-45,1,5,ink);
        box(x-8,y-53,16,2,ink); box(x,y-62,1,8,ink); box(x+1,y-62,6,3,tile);
        poly([[x-7,y-53],[x-2,y-58],[x+3,y-58],[x+7,y-53]],tile);
        if (dark > .3) {
          ctx.globalAlpha = .16 * dark;
          const by = y - 47 + 10*sin(t*.72);
          poly([[x,y-47],[x-114,by-10],[x-114,by+10]],light);
          ctx.globalAlpha = 1;
        }
      } else if (building === 1) {
        house(x-29,y); house(x-6,y-7); box(x-6,y-7,30,7,wall);
        box(x-11,y-7,41,2,ink);
        for (let i=0; i<4; i++) box(x-11+i*12,y-7,2,7,ink);
      } else if (building === 2) {
        box(x-29,y-30,58,29,wall);
        box(x-26,y-25,52,25,cliff);
        for (let j=-25;j<=25;j+=10) box(x+j,y-27,4,27,wall);
        poly([[x-34,y-29],[x,y-43],[x+34,y-29]],tile);
        box(x-33,y-30,66,3,wall); box(x-32,y-4,64,4,wall);
      } else {
        oval(x,y-25,22,22,cliff);
        oval(x-3,y-25,17,21,blend(cliff,wall,.52));
        line(x,y-41,x+18,y-57,ink,5);
        box(x-23,y-26,46,26,wall); box(x-26,y-27,52,4,ink);
        box(x-4,y-13,8,13,ink);
        for (let i=-18;i<=18;i+=12) box(x+i,y-20,4,5,panes);
      }
    }
    poly([[245,111],[253,102],[273,98],[279,89],[299,83],[349,83],[384,89],[384,112]],cliff);
    poly([[268,106],[281,94],[300,94],[312,103],[329,94],[361,96],[384,100],[384,112],[251,112]],ink);
    poly([[269,99],[286,85],[339,82],[358,88],[384,84],[384,96],[347,94],[330,91],[304,96],[290,93]],grass);
    box(296,84,48,4,grassTop);
    pine(351,90,28); pine(363,87,37); pine(377,89,23);
    landmark(319,85);
    box(241,112,143,1,foam); box(274,115,34,1,glint);
    pine(20,91,31); pine(33,92,24);
    poly([[0,79],[37,88],[61,100],[0,100]],cliff);
    poly([[0,77],[35,85],[51,95],[0,87]],grass);
    box(0,100,66,1,foam);
    const boatX = (t*3.5+104)%434-25, boatY = round(116+sin(t*1.8));
    box(boatX-23,boatY+2,26,1,foam);
    poly([[boatX-12,boatY-4],[boatX+12,boatY-4],[boatX+8,boatY],[boatX-7,boatY]],ink);
    box(boatX,boatY-29,1,25,ink);
    poly([[boatX-1,boatY-28],[boatX-1,boatY-6],[boatX-10,boatY-6]],wall);
    poly([[boatX+2,boatY-24],[boatX+11,boatY-6],[boatX+2,boatY-6]],foam);
    box(boatX+1,boatY-29,6,2,tile);
    subject('sail',boatX,boatY-11,22,25);

    function whale() {
      const water = 134;
      const u = clamp((age - 1.4)/5.8);
      const cx = 113 + 168*u;
      const cy = 210 - 148 * (4*u*(1-u));
      const angle = Math.atan((u-.54)*4.1);
      const ca = cos(angle), sa = sin(angle);
      const body = blend('#37638a','#232f59',dark);
      const back = blend('#559abd','#495694',dark);
      const belly = blend('#d8e8dd','#9aa8d0',dark);

      // Local coordinates run from the flukes to the rostrum. Bend the
      // peduncle independently so the flukes trail the turn at the apex.
      function joint(x, y) {
        const flex = Math.pow(max(0,-x)/64,2) * (13 + 12*sin(PI*u*3 - 1.2));
        return [round(cx + x*ca - (y+flex)*sa), round(cy + x*sa + (y+flex)*ca)];
      }
      const shape = (points,color) => poly(points.map(([x,y]) => joint(x,y)),color);
      const stroke = (a,b,color,w=1) => line(...joint(...a),...joint(...b),color,w);
      const bubble = (x,y,r,c) => oval(...joint(x,y),r,r,c);

      // A blow, a swirling patch of water, then a ballistic leap.
      const wakeX = 139 + 113 * u;
      for (let i=0; i<7; i++) {
        const dx = (noise(i) - .5)*96;
        box(wakeX+dx-13,water+noise(i+17)*6,20+7*sin(age*2+i),1,i%2 ? foam : deep);
      }
      if (age < 1.9) {
        for (let i=0; i<60; i++) {
          const q = (age - i*.014)/1.04;
          if (q < 0 || q > 1) continue;
          box(144+(noise(i)-.5)*40*q,water-4*q*(1-q)*(13+noise(i+5)*18),2,2,foam);
        }
      }
      if (u > 0 && u < 1) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0,0,384,water); ctx.clip();
        // Far flipper, two lobes of the tail and the small dorsal fin.
        const sweep = 10*sin(u*PI*2);
        shape([[8,9],[-3,25],[-21,34+sweep],[-27,33+sweep],[-17,23],[0,7]],ink);
        shape([[-48,-2],[-54,-11],[-65,-18],[-76,-20],[-70,-14],[-65,-5],
          [-58,0],[-70,5],[-75,13],[-79,17],[-67,16],[-56,11],[-48,3]],ink);
        shape([[-52,-4],[-62,-14],[-73,-18],[-67,-12],[-62,-5]],back);
        shape([[-52,1],[-65,8],[-72,14],[-63,12]],body);
        shape([[-28,-8],[-35,-18],[-27,-17],[-16,-12],[-10,-10]],ink);
        // Rounded forehead, broad throat, tapered tail stock.
        shape([[-57,-3],[-44,-6],[-29,-11],[-14,-16],[3,-19],[21,-20],
          [37,-18],[50,-14],[59,-9],[63,-4],[63,1],[58,8],[46,14],
          [29,19],[7,20],[-12,16],[-24,10],[-40,6],[-56,3]],ink);
        shape([[-54,-2],[-32,-8],[-14,-14],[6,-18],[23,-18],[41,-15],
          [54,-10],[61,-4],[59,1],[47,5],[26,7],[9,13],[-17,11],
          [-38,4],[-51,2]],body);
        shape([[-43,-5],[-13,-15],[8,-18],[25,-18],[43,-15],[54,-10],
          [29,-14],[9,-13],[-17,-9]],back);
        stroke([8,-18],[23,-18],glint);
        // Lower jaw and throat grooves.
        shape([[-22,9],[-4,10],[10,9],[24,6],[39,7],[53,4],[61,0],
          [57,7],[45,13],[28,18],[8,19],[-10,15]],belly);
        for (let i=0; i<4; i++) {
          const stripe = blend(belly,body,.42);
          stroke([1+i*6,12+i],[30+i*3,9+i],stripe);
          stroke([30+i*3,9+i],[53+i,6+i],stripe);
        }
        stroke([33,5],[48,4],ink); stroke([48,4],[60,-1],ink);
        bubble(29,1,3,ink); bubble(30,0,1,white);
        for (let i=0;i<18;i++) bubble(-42+noise(i)*63,-3-noise(i+50)*5,1,back);
        for (let i=0;i<5;i++) bubble(44+i*3,-12+i,1,glint);
        // Foreshortening and sweep of the near pectoral fin.
        const tip = 34 - sweep;
        shape([[14,4],[4,6],[-7,14],[-26,tip-8],[-33,tip],[-25,tip],
          [-6,23],[7,18],[15,11]],ink);
        shape([[12,5],[2,8],[-16,tip-11],[-29,tip-2],[-22,tip-4],[7,14]],back);
        stroke([-28,tip-1],[-10,tip-10],belly,2);
        ctx.restore();
        // Check the visible head, torso and tail separately as they cross the water.
        for (const x of [37, 0, -43]) {
          const [sx,sy] = joint(x,0);
          if (sy < water - 5) subject('whale',sx,sy,30,18);
        }
        // Water runs off the lower fin and the tail during the leap.
        for (let i=0;i<40;i++) {
          const [x,y] = joint(-50+noise(i)*80,15+noise(i+3)*5);
          const fall = (age*1.65+noise(i+9))%1;
          if (y+fall*fall*49 < water) box(x-4*fall,y+fall*fall*49,1,1+2*fall,foam);
        }
      }

      function splash(x, at, duration, height) {
        const f = (age-at)/duration;
        if (f<0 || f>1) return;
        const radius = 13+64*f;
        for (const d of [-1,1]) {
          box(x+d*radius-10,water+2+f*3,21,1,foam);
          for (let i=0; i<76; i++) {
            const q = (f-noise(i+110)*.26)*1.45;
            if (q<0 || q>1) continue;
            const distance = 4+noise(i+13)*22 + q*(9+noise(i)*64);
            const rise = 4*q*(1-q)*height*(.1+.9*noise(i+74));
            const size = 1+floor(3*noise(i+52));
            box(x+d*distance,water-rise,size,size,i%5 ? foam : glint);
          }
          for (let j=0; j<9; j++) {
            const h = round((1-f)*sin(f*PI)*height*.43*(.3+noise(j)));
            if (h>0) oval(x+d*(3*j+radius*.25),water,5,h,foam);
          }
        }
      }
      splash(141,1.42,2.25,31);
      splash(257,5.42,2.45,54);
      splash(225,6.41,1.85,35);
    }
    if (event === 'whale') whale();
    if (event === 'gulls') {
      for (let i=0;i<5;i++) {
        const x = round(-22+age*47-i*16);
        const y = round(39+abs(i-2)*6+sin(age*1.5+i)*5);
        const flap = round(sin(age*5+i)*3);
        for (const d of [-1,1]) {
          line(x,y,x+d*3,y-2+flap,ink);
          line(x+d*3,y-2+flap,x+d*7,y-2+2*flap,ink);
          line(x,y-1,x+d*3,y-3+flap,white);
        }
        subject('gulls',x,y,12,6);
      }
    }

    // The foam advances along the sloping beach, leaving wet sand behind it.
    const wet = blend(sand,ink,.19);
    for (let x=0; x<384; x++) {
      const edge = round(152 + 6*sin(x/72) + 3.3*sin(x/20-t*.9) + 1.6*cos(x/7+t));
      box(x,edge,1,192-edge,sand);
      box(x,edge,1,4+2*cos(x/20-t*.9),wet);
      box(x,edge-2,1,3+cos(t+x/5),foam);
      if (sin(x/11+t) > -.4) box(x,edge-8,1,1,glint);
    }
    for (let j=0; j<36; j++) box(noise(j)*384,168+noise(j+35)*23,1+j%4,1,wet);
    // Weather and film affect the photographed pixels, never the viewfinder.
    if (weather === 'mist') {
      ctx.globalAlpha = .28;
      box(0,0,384,192,foam);
      for (let i=0;i<12;i++) box((t*5+noise(i)*580)%580-190,62+6*i,185,4+i%5,foam);
      ctx.globalAlpha = 1;
    } else if (weather === 'rain') {
      ctx.globalAlpha = .22;
      box(0,0,384,192,ink);
      ctx.globalAlpha = .57;
      for (let i=0;i<138;i++) {
        const x = (noise(i)*384 - (t*24)%384 + 384)%384;
        const y = (noise(i+201)*192+t*109)%192;
        line(x,y,x-1,y+4,foam);
      }
      ctx.globalAlpha = 1;
    }

    if (film !== 'natural') {
      const image = ctx.getImageData(0,0,384,192), data = image.data;
      for (let i=0;i<data.length;i+=4) {
        const r=data[i], g=data[i+1], b=data[i+2];
        if (film === 'mono') {
          data[i]=data[i+1]=data[i+2]=.27*r+.68*g+.11*b-9;
        } else if (film === 'breeze') {
          data[i]=r*.84+30; data[i+1]=g*.90+37; data[i+2]=b*.82+48;
        } else {
          data[i]=r*.99+24; data[i+1]=g*.87+13; data[i+2]=b*.68+25;
        }
      }
      ctx.putImageData(image,0,0);
    }
    return subjects;
  }
}
