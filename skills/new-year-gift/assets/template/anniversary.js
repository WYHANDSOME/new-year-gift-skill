// Shared artwork for the editor and recipient. Keep user copy out of HTML.
(() => {
  const texture = new URL('chapters/letter/assets/paper.png',document.currentScript.src);
  window.yearFireworks=()=>{
    const flower=(x,y,r,c)=>`<g transform="translate(${x} ${y}) scale(${r/100})" stroke="${c}" fill="${c}">${Array.from({length:48},(_,i)=>{
      const length=60+38*Math.sin(i*11)**2;
      return `<g transform="rotate(${i*7.5})"><path d="M0 9 Q2 42 0 ${length}" stroke-width="${i%3?1:2}" stroke-dasharray="${i%2?'6 4 1 3':'17 3 4 4'}" fill="none"/><circle cy="${length+6}" r="1.8"/></g>`;
    }).join("")}</g>`;
    return `<svg class="year-sky" aria-hidden="true" viewBox="0 0 500 420" preserveAspectRatio="xMidYMid slice">${flower(42,94,130,"#efbd83")}${flower(445,312,145,"#ffc88b")}${flower(378,37,70,"#f6a49a")}${flower(96,391,85,"#c2d3ff")}</svg>`;
  };
  customElements.define('anniversary-card', class extends HTMLElement {
    connectedCallback(){
      if(this.shadowRoot)return;
      const root=this.attachShadow({mode:'open'});
      root.innerHTML=`<style>
        :host{display:block;container-type:inline-size;background:#f9eddb;color:#692331;font-family:Georgia,'Songti SC',SimSun,serif}
        *{box-sizing:border-box}
        section{position:relative;text-align:center;padding:6% 7%;background:url("${texture}"),linear-gradient(125deg,#fff6e6,#f4e1ca);outline:1px solid #b58757;outline-offset:-2cqw}
        header{display:flex;justify-content:space-between;align-items:center;letter-spacing:.18em;font:600 max(10px,2.35cqw) Georgia;border-bottom:1px solid #cda778;padding-bottom:3cqw}
        time{font:italic 3.9cqw Georgia;letter-spacing:.08em}
        h1{font:italic 12.7cqw/.98 Georgia;letter-spacing:-.065em;margin:2cqw 0 4cqw}
        small{display:block;font:600 3cqw Georgia;letter-spacing:.24em;margin:5cqw 0 0}
        figure{margin:0 auto;position:relative;width:78%;padding:1.3cqw;background:#fcf3e4;border:1px solid #be955d;box-shadow:0 1.4cqw 3cqw #50201324}
        img{width:100%;height:53cqw;display:block;object-fit:contain;background:#eadcca}
        svg{position:absolute;width:24cqw;right:-10cqw;bottom:-6cqw;transform:rotate(12deg);filter:drop-shadow(0 .8cqw .6cqw #36121744)}
        b{display:block;margin:5cqw auto 1cqw;font:italic bold 4.6cqw Georgia;overflow-wrap:anywhere}
        p{font:max(15px,4cqw)/1.65 'Songti SC',SimSun,serif;margin:0;white-space:pre-wrap;overflow-wrap:anywhere;text-wrap:balance}
        @container(min-width:560px){
          section{display:grid;grid-template-columns:1fr 1fr;gap:0 5%;padding:4% 5% 5%;align-items:center}
          header{grid-column:1/-1;font-size:1.25cqw;padding-bottom:1.6cqw;margin-bottom:3cqw}time{font-size:2.2cqw}
          figure{grid-column:1;grid-row:2;width:94%;padding:.8cqw;transform:rotate(-3deg)}img{height:36cqw}svg{width:13cqw;right:-5cqw;bottom:-3cqw}
          main{grid-column:2;grid-row:2}h1{font-size:7.1cqw;margin:1cqw 0 3cqw}small{font-size:1.45cqw;margin:0}b{font-size:3cqw;margin:1cqw}p{font-size:max(16px,2cqw)}
        }
        @container card-proof (min-width:1px){
          section{display:grid;grid-template-columns:42% 54%;gap:0 4%;padding:5%;align-items:center}
          header{grid-column:1/-1;font-size:max(9px,1.65cqw);padding-bottom:1cqw;margin-bottom:3cqw;letter-spacing:.03em}
          time{font-size:max(10px,2cqw)}
          figure{width:96%;transform:rotate(-3deg)}img{height:35cqw}svg{width:12cqw;right:-3cqw;bottom:-3cqw}
          h1{font-size:7cqw;margin:1cqw 0 2cqw}small{font-size:max(11px,1.8cqw);margin:0}b{font-size:max(13px,3cqw);margin:1cqw}p{font-size:max(13px,2.2cqw);line-height:1.4}
        }
      </style><section><header>GIFT MOMENT　✦　OUR STORY <time></time></header>
      <figure><img alt="纪念日照片"><svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="#f5d28d"><circle cx="50" cy="50" r="47" fill="#86273b"/><circle cx="50" cy="50" r="42"/><g stroke-width="2.6"><circle cx="39" cy="51" r="18"/><circle cx="61" cy="51" r="18"/></g><path fill="#ffe5a5" d="M50 13l2 8 7 2-7 2-2 8-2-8-7-2 7-2Z"/></svg></figure>
      <main><small>我们的纪念日</small><h1>Anniversary</h1><b></b><p></p><slot></slot></main></section>`;
      if(this.hasAttribute("newyear")){
        root.innerHTML=`<style>
        :host{display:block;container-type:inline-size}
        *{box-sizing:border-box}
        section{color:#741d33;background:url("${texture}"),linear-gradient(125deg,#fff5df,#f5e4c8);padding:3.2% 5% 5%;font-family:Georgia,serif}
        header{display:flex;justify-content:space-between;align-items:center;font:bold max(10px,2.45cqw) Georgia;letter-spacing:.13em;border-bottom:1px solid #87334a4a;padding-bottom:2cqw}
        time{font:italic 3cqw Georgia;letter-spacing:.01em}
        main{text-align:center;display:grid;justify-items:center;grid-template-columns:100%;align-items:center}
        h1{font:bold italic 14cqw/.96 Georgia;letter-spacing:-.075em;margin:4cqw 0 2cqw}
        small{display:flex;justify-content:center;gap:.18em;margin-bottom:.2em;font:bold 5.8cqw/1.1 Georgia}
        small i{font-style:normal;letter-spacing:0;background:#9e2c3c;color:#fff4df;padding:.04em .15em;transform:rotate(-7deg);box-shadow:.03em .06em .08em #3e182637}
        small i:nth-child(even){background:#f4cb67;color:#4b2530;transform:rotate(6deg)}
        small i:nth-child(3){background:#203f7b;transform:rotate(-3deg)}
        figure{position:relative;width:55%;margin:4cqw auto 6cqw;padding:1.5cqw 1.5cqw 5cqw;background:#fffcf1;box-shadow:0 1cqw 2.5cqw #56372b40;transform:rotate(-6deg)}
        img{width:100%;height:50cqw;display:block;background:#eee3ce}
        figure:before{content:"";position:absolute;top:-2cqw;left:28%;width:44%;height:6cqw;background:repeating-linear-gradient(90deg,#c8983f33 0 1px,transparent 1px 3px),#edcd82bd;transform:rotate(10deg)}
        strong svg{overflow:visible;display:block;width:100%;height:auto}
        .hand{transform-box:view-box;transform-origin:50% 50%}
        :host([waiting]) strong{opacity:0}
        :host([waiting]) .hour{transform:rotate(-90deg)}
        :host([playing]) .hand{animation:midnight 2.2s cubic-bezier(.35,.04,.28,1) both}
        .hour{--start:-90deg}
        .minute{--start:-1080deg}
        @keyframes midnight{from{transform:rotate(var(--start))}to{transform:rotate(0deg)}}
        :host([playing]) strong{animation:year-drop 820ms 2.4s both}
        @keyframes year-drop{
          0%{opacity:0;transform:translateY(-290%) rotate(5deg);animation-timing-function:ease-in}
          16%{opacity:1;animation-timing-function:cubic-bezier(.42,0,.88,.62)}
          61%{transform:translateY(4%) rotate(14deg) scale(1.04,.93);animation-timing-function:ease-out}
          78%{transform:translateY(-15%) rotate(10deg);animation-timing-function:ease-in}
          91%{transform:translateY(1%) rotate(12.5deg)}
          100%{opacity:1;transform:rotate(12deg)}
        }
        @media(prefers-reduced-motion:reduce){
          :host([playing]) .hand,:host([playing]) strong{animation:none}
        }
        strong{position:absolute;right:-23%;bottom:-5%;width:68%;transform:rotate(12deg);filter:drop-shadow(0 .45cqw .34cqw #33264255)}
        figure>svg{position:absolute;width:38%;bottom:0;left:-24%;transform:rotate(6deg);filter:drop-shadow(0 .6cqw .6cqw #41242c45)}
        figure:after{content:"✦";position:absolute;right:-20%;top:8%;font:11cqw Georgia;color:#c28b2e;text-shadow:1px 1px #fff}
        b{display:block;font:bold italic 5.5cqw Georgia;overflow-wrap:anywhere}
        p{font:normal max(17px,4.6cqw)/1.5 "Kaiti SC",STKaiti,KaiTi,"Yuanti SC",cursive;margin:.35em auto 0;white-space:pre-wrap;text-wrap:balance;overflow-wrap:anywhere;color:#633540;transform:rotate(-1deg)}
        b{width:fit-content;max-width:96%;margin:auto;transform:rotate(-3deg);background:linear-gradient(174deg,transparent 62%,#ffd47899 63% 84%,transparent 85%)}
        b:before,b:after{content:"✦";font:normal .7em Georgia;color:#c57d22;margin:0 .55em;vertical-align:middle}
        b:after{content:"♡";color:#ac2940;font-size:.9em}
        footer{width:100%}
        @container(min-width:560px){
          main{grid-template-columns:50% 50%;grid-template-rows:1fr auto 1fr}
          header{font-size:1.18cqw;padding-bottom:1.2cqw}time{font-size:1.7cqw}
          figure{grid-area:1/2/4/3;width:72%;padding:1cqw 1cqw 3.1cqw;margin:5cqw auto 2cqw}
          img{height:31cqw}figure:before{height:3.7cqw;top:-1.4cqw}figure:after{font-size:7cqw}
          h1{grid-area:2/1;font-size:8.55cqw;margin:0 0 1.7cqw}small{font-size:4cqw}
          strong{width:76%;right:-16%}
          footer{grid-area:3/1;align-self:start}b{font-size:2.6cqw}p{font-size:2.13cqw}
          h1{grid-row:1/3;align-self:end}
        }
        @media(max-height:620px) and (max-width:480px){
          figure{width:46%;margin:3cqw auto 4cqw}img{height:40cqw}
        }
        @container card-proof (min-width:1px){
          header{font-size:max(9px,1.4cqw);letter-spacing:.05em;padding-bottom:1.2cqw}
          time{font-size:max(10px,1.8cqw)}
          main{grid-template-columns:52% 48%;grid-template-rows:auto auto;padding-top:3cqw}
          h1{grid-area:1/1;margin:1cqw 0 2cqw;font-size:8.5cqw}small{font-size:4cqw}
          footer{grid-area:2/1;align-self:start}
          figure{grid-area:1/2/3/3;width:74%;margin:2cqw auto;padding:1cqw 1cqw 3cqw}
          img{height:32cqw}figure:after{font-size:7cqw}
          strong{width:76%;right:-15%}b{font-size:max(13px,3cqw)}p{font-size:max(13px,2.2cqw);line-height:1.4}
        }
        </style><section><header>✳ GIFT MOMENT <time></time></header>
        <main><h1><small><i>H</i><i>A</i><i>P</i><i>P</i><i>Y</i></small>New Year!</h1>
        <figure><img alt="新年照片"><svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="47" fill="#a22d43" stroke="#fff8df" stroke-width="5"/>
        <circle cx="50" cy="50" r="38" fill="#fff0cb" stroke="#dba444" stroke-width="3"/>
        <circle cx="50" cy="50" r="32" fill="none" stroke="#7c2940" stroke-width="6" stroke-dasharray="1.7 15.055"/>
        <g stroke-linecap="round"><path class="hand hour" d="M50 50V30" stroke="#27385d" stroke-width="6"/><path class="hand minute" d="M50 50V23" stroke="#a22d43" stroke-width="3"/></g><circle cx="50" cy="50" r="4" fill="#bd723b"/></svg>
        <strong aria-label="2027"><svg aria-hidden="true" viewBox="0 0 330 108">
          <defs>
            <pattern id="navy" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="10" height="10" fill="#1c355a"/><path d="M0 2H10M2 0V10" stroke="#526d92" stroke-width="3" opacity=".7"/>
            </pattern>
            <pattern id="check" width="19" height="19" patternUnits="userSpaceOnUse">
              <rect width="19" height="19" fill="#fff1c9"/><path d="M0 5H19M5 0V19" stroke="#ab2941" stroke-width="9.5" opacity=".72"/>
            </pattern>
            <pattern id="denim" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
              <rect width="5" height="5" fill="#2b487a"/><path d="M1 0V5" stroke="#6885ac" stroke-width="1.3"/>
            </pattern>
            <path id="two" d="M6 36Q6 6 41 6Q75 6 75 34C75 54 58 61 37 78H75V101H6V84C6 66 50 49 50 35Q50 26 40 26Q30 26 30 38Z"/>
            <path id="seam" d="M12 31Q14 11 41 11Q70 11 70 34C70 53 49 59 24 83H70V96H11V84C11 69 55 52 55 35Q55 21 40 21Q27 21 25 32Z"/>
          </defs>
          <g stroke="#192f51" stroke-width="3" stroke-linejoin="round">
            <use href="#two" transform="translate(-6 3) rotate(-9 40 53)" fill="url(#navy)"/>
            <path transform="translate(0 -7) rotate(8 122 54)" fill="#edac38" stroke="#a05b20" d="M122 12L135 40L166 44L143 66L149 97L122 82L94 97L100 66L78 44L109 40Z"/>
            <use href="#two" x="163" transform="translate(2 5) rotate(3 204 53)" fill="url(#check)" stroke="#822137"/>
            <path transform="translate(7 -4) rotate(-5 285 54)" fill="url(#denim)" stroke-width="5" d="M248 9H323V29L286 100H258L296 31H270V40H248Z"/>
          </g>
          <g fill="none" stroke="#fff3d9" stroke-width="2.35" stroke-linecap="round" stroke-dasharray="4 5">
            <use href="#seam" transform="translate(-6 3) rotate(-9 40 53)"/><use href="#seam" x="163" transform="translate(2 5) rotate(3 204 53)"/>
            <path transform="translate(0 -7) rotate(8 122 54)" d="M122 25L131 45L154 48L137 64L141 86L122 76L102 86L106 64L90 48L113 45Z"/>
          </g>
        </svg></strong></figure><footer><b></b><p></p><slot></slot></footer></main></section>`;
      }
      const get=k=>this.getAttribute(k)||'';
      root.querySelector('time').textContent=this.hasAttribute('newyear')?'Happy New Year':get('date').replaceAll('-',' . ')||'Always';
      root.querySelector('b').textContent='To '+(get('recipient')||'You');
      root.querySelector('p').textContent=get('message').trim()||(this.hasAttribute('newyear')?'愿新的一年，有好消息，也有好天气。':'和你一起，平常的日子也值得纪念。');
      const img=root.querySelector('img');
      if(window.Journey)img.loading='lazy';
      img.src=get('photo');
      img.style.objectFit=get('fit')==='cover'?'cover':'contain';
      img.style.objectPosition=get('position')||'50% 50%';
    }
  });
})();
