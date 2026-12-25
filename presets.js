export const modes={
 NYX:{sub:'Metals & Light',title:'Aureate resonance',surface:['Black paper','Slate','Dark canvas','Smooth black board'],background:['#100f0d','#252627','#1d1a19','#111213'],materials:{Gold:'gold',Silver:'silver',Copper:'copper','White chalk':'chalk',Pastel:'pastel',Neon:'neon'},colors:['#d79c49','#f7d397','#a66d40','#ffe7b6'],alternate:['#cfcecb','#82929c','#f7f4e9','#b69272'],effects:['Particles','Scratches','Glow']},
 GAIA:{sub:'Paper & Pigment',title:'Pigment étude',surface:['Watercolor paper','Linen','Sketch paper','Kraft'],background:['#ece1cb','#d9cbb0','#f4eddf','#c9a67e'],materials:{Watercolor:'watercolor',Acrylic:'acrylic','Colored pencil':'pencil','Wax crayon':'crayon',Pastel:'softpastel',Graphite:'graphite'},colors:['#873849','#b96d68','#77805a','#9e783d'],alternate:['#3f655c','#be8b3c','#734a42','#7f916b'],effects:['Particles','Dry brush','Pigment pooling']},
 IRIS:{sub:'Color & Wonder',title:'Chromatic current',surface:['Smooth white paper','Textured white paper','White canvas'],background:['#faf8f6','#f5f0ea','#f0eef3'],materials:{'Colored ink':'ink','Spray paint':'spray','Poured acrylic':'poured',Watercolor:'wash',Opal:'opal','Pearlescent pigment':'iridescence'},colors:['#1cabca','#7141c3','#e94e92','#4067cd'],alternate:['#9ccddd','#9b81b8','#e5a8cd','#797bd0'],effects:['Spray','Magical sparkle','Gold leaf','Iridescence']}
};
export function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export const materials={
 NYX:{Silver:['#8e949d','#f1f3f5','#7f8e9c','#ccd7df'],Copper:['#ce8259','#ffd0a3','#985d47','#efae87'],'White chalk':['#dddcd5','#f9f8ef','#bbb8b1'],Neon:['#ff005b','#ff00c8','#830aff','#005bff','#00fcff'],Pastel:['#97caff','#b5a2ff','#ff9ebc','#ffbe95','#ffe4a8']},
 GAIA:{
  Watercolor:['#532059','#b8214b','#f25826','#eca33e','#14746c','#183c65'],
  Acrylic:['#102856','#006780','#009889','#f9af40','#f4571e','#a51a25'],
  'Colored pencil':['#193d7b','#587543','#d34227','#722f4c'],
  'Wax crayon':['#c83726','#f18719','#267856','#193e80'],
  Pastel:['#6655ad','#bb71a7','#f47d68','#ffbb77','#53aaa8','#396ea6'],
  Graphite:['#151719','#3e4248','#65676b','#919598']
 },
 IRIS:{
  'Colored ink':['#051796','#00acfa','#331ec7','#9600ac','#f50070','#ff4700'],
  'Spray paint':['#00ddf6','#003dff','#6900ec','#ff0078','#ff5714'],
  'Poured acrylic':['#1f1057','#2732b8','#00d1df','#2441ac','#630d8f','#ff357c'],
  Watercolor:['#04856b','#01c998','#00b5e3','#0053c0','#6c12b5','#ee1362'],
  Opal:['#4667bc','#24e5cc','#a7dafa','#ad86f1','#ff87ac','#ffcf69'],
  'Pearlescent pigment':['#60c3ca','#6663a1','#d089b1','#ffdeb9','#e799be','#9476b9']
 }
};
export const isMetal=look=>look.mode==='NYX'&&['Gold','Silver','Copper'].includes(look.material);
export const stockColor=(look,index=look.surface)=>look.stocks?.[index]||modes[look.mode].background[index];
