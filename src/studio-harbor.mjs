import { project,newMap,indexAt,setGround,putEvent } from './studio-world.mjs';
import { artKey,townKey } from './studio-library.mjs';
import { storyPoint,emptyScenario } from './studio-story.mjs';

// A small starting project. Every interaction is an ordinary editable event.
export function harbor(title){
  const m=newMap('harbor','夕凪の港','town',19,13),p=project(m);
  p.title=title||'ふたつの灯';p.frameSize=32;
  const art=m.studioArt={theme:true,ground:{},events:{},props:{}};
  const at=(x,y)=>indexAt(m,x,y);
  m.gameplay.start_position={x:7,y:7,facing:'N'};
  for(const c of m.cells){
    const {x,y}=c;
    if(x>=13||y>=10||x>=11&&y<4)setGround(c,'water');
    else if(x===0||y===0||y===1||x===1&&y>3||x===10&&y<4)setGround(c,'forest');
    else if(y===7&&x>2||x===5&&y>=5&&y<7||x===10&&y>4&&y<10)setGround(c,'floor');
    if(y===7&&x>=13&&x<=17)setGround(c,'bridge');
  }
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const k=at(3+i,2+j);
    setGround(m.cells[k],'wall');
    art.ground[k]=townKey('house_'+(j<2?'roof_':'wall_')+(j%2?'s':'n')+(i===0?'w':i===4?'e':''));
  }
  art.ground[at(5,5)]=townKey('house_door_closed');
  for(const x of [4,6])art.ground[at(x,4)]=townKey('house_window_middle');
  for(const [x,y] of [[3,6],[4,8],[8,6],[9,4],[11,8],[2,4],[7,9],[11,5]])art.props[at(x,y)]=townKey('flower');
  for(const x of [3,4,5,6,7])art.props[at(x,9)]=townKey('fence_'+(x===3?'02':x===7?'08':'10'));
  const keeper=at(5,6),light=at(17,7);
  putEvent(p,m,keeper,{type:'npc',npc_id:'灯台守のセナ'},{
    text:'沖に父さんの舟が見える。灯が消える前に、桟橋の灯籠に油を足して。',give:'灯油',
    tree:[{say:'一度なら「おかえり」、二度なら「私も乗せて」。どっちを伝えよう？',
      answers:[{label:'一度。港で迎えよう',need:'',flag:'迎える',to:-1},{label:'二度。一緒に海へ行こう',need:'',flag:'乗船',to:-1}]}]
  });
  art.events[keeper]=artKey('villager-female','villager_female_down_0');
  putEvent(p,m,light,{type:'sign',text_id:'港の灯',caption:'桟橋の灯籠'},{text:'桟橋の先の灯籠。灯油とセナの合図が要る。'});
  art.events[light]=artKey('brazier','brazier_f0');
  const a=storyPoint(m,keeper),b=storyPoint(m,light),t=(kind,key,num=0)=>({kind,key,num});
  const sc=p.scenario=emptyScenario();
  Object.assign(sc,{kicker:'夕凪の港',tagline:'沖に、小さな白い帆が見えた。\n桟橋で合図を待っている。',intro:'家の前でセナが手を振っている。まずは合図を決めよう。',sky:'harbor'});
  sc.goals=[{name:'セナと合図を決める',target:a,when:[t('var','合図',1)]},{name:'桟橋の先の灯籠を調べる',target:b,when:[t('flags','点灯')]}];
  sc.rules=['迎える','乗船'].map((key,i)=>({name:'合図を'+(i?'二':'一')+'度にする',id:'signal'+i,trigger:'choice',at:a,once:false,
    when:[t('flags',key)],actions:[t('set','合図',i+1),t('off',key),t('say','セナ「じゃあ、'+(i?'二':'一')+'度ね。東の桟橋の先にある灯籠をお願い！」')]}));
  sc.rules.push({id:'light',name:'灯籠に油を足す',trigger:'use',at:b,once:true,when:[t('item','灯油'),t('var','合図',1)],actions:[t('take','灯油'),t('on','点灯')]});
  sc.ends=[{name:'二度の合図',title:'明日は、ふたりで',scene:'plain',when:[t('flags','点灯'),t('var','合図',2)],
    text:'灯を二度、手で覆った。\n舟からも二度、灯が返ってきた。\n\n「返事、早いなあ。反対されると思ってた」\nセナはもう、桟橋に片足をかけていた。'},
    {name:'一度の合図',title:'おかえり',scene:'plain',when:[t('flags','点灯')],
    text:'灯を一度、手で覆った。\n舟のへさきが、ゆっくりとこちらを向く。\n\n「よし。スープ、まだ温かいよね」\nセナは父の分の椅子を、窓辺から食卓に戻した。'}];
  return p;
}

// The cover is rendered with the same pixels in preview and standalone play.
export function harborSky(canvas){
  const g=canvas.getContext('2d');
  g.save();g.scale(canvas.width/160,canvas.height/120);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const band=(y,c)=>rect(0,y,160,120-y,c);
  for(const [y,c] of [[0,'#333960'],[12,'#56527b'],[25,'#92618b'],[35,'#c47187'],[43,'#ec8980'],[53,'#ffad77'],[61,'#ffd085']])band(y,c);
  for(const [x,y,w] of [[95,26,26],[126,20,18],[138,36,24],[70,46,36],[118,12,17],[110,41,13]]){
    rect(x,y,w,1,'#ffbc91');rect(x+3,y-2,w-6,2,'#ed9c9a');rect(x+6,y-3,w-11,1,'#dd8499');
  }
  for(let y=-11;y<=11;y++){
    const dx=Math.round(Math.sqrt(121-y*y));rect(130-dx,53+y,dx*2+1,1,'#fff1b1');
  }
  for(let x=0;x<160;x++){
    const h=Math.max(0,Math.round(3+3*Math.sin(x/5)+3*Math.sin(x/11)));
    rect(x,66-h,1,h,'#805776');
  }
  for(const [y,c] of [[66,'#f4a380'],[69,'#c17980'],[76,'#825c7b'],[84,'#57537a'],[96,'#2f4364'],[109,'#20344d']])band(y,c);
  for(let y=66;y<120;y++){
    for(let j=0;j<6;j++)rect((y*37+j*59)%160,y,(y*j+3)%11+1,1,y<87?'#f3aaa565':'#7992b64d');
    const w=Math.round((Math.sin(y*9)+2)*(5-(y-66)*.063));
    if(y%4)rect(130-w+(y*3)%7-3,y,2*w,1,y<78?'#ffde92':'#ffbb8580');
  }
  for(const [x,y] of [[115,32],[107,35],[135,26]]){
    rect(x,y,2,1,'#3c374d');rect(x+2,y+1,2,1,'#3c374d');rect(x+4,y,2,1,'#3c374d');
  }
  rect(125,56,1,22,'#302e45');
  for(let j=1;j<=15;j++)rect(126,57+j,Math.ceil(j*.66),1,'#ffefc5');
  for(let j=1;j<12;j++)rect(124-Math.ceil(j*.6),61+j,Math.ceil(j*.6),1,'#e3a789');
  for(let j=0;j<4;j++)rect(115+j,75+j,23-2*j,1,'#342d44');
  for(let j=0;j<4;j++)rect(116+2*j,80+2*j,17-3*j,1,'#412f4d88');
  for(const x of [99,119,139,157]){rect(x,98,4,22,'#1e263e');rect(x,96,4,2,'#e29a70')}
  rect(91,101,69,5,'#18223a');rect(91,100,69,1,'#b7776b');
  rect(141,81,2,20,'#27223a');rect(138,82,8,9,'#32293e');rect(139,83,6,6,'#fda459');rect(140,84,4,5,'#fff59d');
  rect(137,81,10,2,'#2a293f');rect(139,79,6,2,'#2a293f');rect(141,77,2,2,'#2a293f');
  g.restore();
}
