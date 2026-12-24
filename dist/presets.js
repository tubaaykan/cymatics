export const modes={
 NYX:{sub:'Metals & Light',title:'Aureate resonance',surface:['Black paper','Slate','Dark canvas','Smooth black board'],background:['#100f0d','#252627','#1d1a19','#111213'],materials:{Gold:'gold',Silver:'silver',Copper:'copper','White chalk':'chalk',Pastel:'pastel',Neon:'neon'},colors:['#d79c49','#f7d397','#a66d40','#ffe7b6'],alternate:['#cfcecb','#82929c','#f7f4e9','#b69272'],effects:['Particles','Scratches','Glow']},
 GAIA:{sub:'Paper & Pigment',title:'Pigment étude',surface:['Watercolor paper','Linen','Sketch paper','Kraft'],background:['#ece1cb','#d9cbb0','#f4eddf','#c9a67e'],materials:{Watercolor:'watercolor',Acrylic:'acrylic','Colored pencil':'pencil','Wax crayon':'crayon',Pastel:'softpastel',Graphite:'graphite'},colors:['#873849','#b96d68','#77805a','#9e783d'],alternate:['#3f655c','#be8b3c','#734a42','#7f916b'],effects:['Particles','Dry brush','Pigment pooling']},
 IRIS:{sub:'Color & Wonder',title:'Chromatic current',surface:['Smooth white paper','Textured white paper','White canvas'],background:['#faf8f6','#f5f0ea','#f0eef3'],materials:{'Colored ink':'ink','Spray paint':'spray','Poured acrylic':'poured',Watercolor:'wash',Opal:'opal','Pearlescent pigment':'iridescence'},colors:['#1cabca','#7141c3','#e94e92','#4067cd'],alternate:['#9ccddd','#9b81b8','#e5a8cd','#797bd0'],effects:['Spray','Magical sparkle','Gold leaf','Iridescence']}
};
export function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export const materials={
 NYX:{Silver:['#8e949d','#f1f3f5','#7f8e9c','#ccd7df'],Copper:['#ce8259','#ffd0a3','#985d47','#efae87'],'White chalk':['#dddcd5','#f9f8ef','#bbb8b1'],Neon:['#f93bcc','#23e6fa','#a369ff'],Pastel:['#e1abc5','#b3b3de','#a3ccc3']},
 GAIA:{
  Watercolor:['#642845','#c24f41','#bf9441','#276c64'],
  Acrylic:['#143854','#09847c','#e88737','#bf3724'],
  'Colored pencil':['#193d7b','#587543','#d34227','#722f4c'],
  'Wax crayon':['#c83726','#f18719','#267856','#193e80'],
  Pastel:['#b44967','#dc7751','#8263a3','#358981'],
  Graphite:['#151719','#3e4248','#65676b','#919598']
 },
 IRIS:{
  'Colored ink':['#006eb6','#7c18cf','#de106d','#ff662c'],
  'Spray paint':['#143cdb','#00b9cb','#ee008b','#8b1de7'],
  'Poured acrylic':['#321689','#0942db','#00cbb9','#f63382','#fd9a24'],
  Watercolor:['#1674d2','#00ae93','#7b49dd','#f71b62'],
  Opal:['#1665b7','#17bead','#96dbd4','#9765f4','#ff8294','#ffbd5b'],
  'Pearlescent pigment':['#9ebcd9','#8061a9','#db93ad','#84d3cf','#627caf']
 }
};
