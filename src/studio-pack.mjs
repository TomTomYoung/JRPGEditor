// Pack only the shipped, local modules. Imported project data always stays JSON.
export const bundleParts=['studio.html','src/studio.css','src/unified-map.mjs','src/studio-logic.mjs','src/studio-combat.mjs','src/studio-library.mjs','src/studio-world.mjs','src/studio-demo.mjs','src/studio-play.mjs','src/studio-analysis.mjs','src/studio-adventure.mjs','src/studio-post.mjs','src/studio-art.mjs','src/studio-battle-view.mjs','src/studio-pack.mjs','src/studio-gallery.mjs','src/studio.mjs','assets/characters/hero-generated-r001/generated-32/atlas.png','assets/characters/villager-generated-r001/generated-32/atlas.png'];
export function pack(files){
  const [page,style,...sources]=files;
  const sprites=sources.splice(-2);
  const script=sources.map(source=>source.replace(/^import .*;$/gm,'').replace(/^export /gm,'')).join('\n');
  return page.replace('<link rel="stylesheet" href="./src/studio.css">',()=>'<style>'+style+'</style>')
    .replace(/src="\.\/assets\/characters\/[^"]+atlas.png"/g,()=> 'src="data:image/png;base64,'+sprites.shift()+'"')
    .replace(/<section id="legacy">[\s\S]*?<\/section>/,'')
    .replace('<script type="module" src="./src/studio.mjs"></script>',()=>'<script type="module">'+script.replace(/<\/script/gi,'<\\/script')+'<\/script>');
}
export function seedGame(html,projectText){
  const marker='<script type="application/json" id="seed">null</script>';
  if(!html.includes(marker))throw Error('配布用テンプレートが見つかりません。');
  return html.replace(marker,()=>marker.replace('null',()=>projectText.replaceAll('<','\\u003c')));
}

// The payload is separate from the project. Never embed user-controlled HTML.
export function installArt(html,library){
  const data=JSON.stringify(library).replaceAll('&','\\u0026').replaceAll('<','\\u003c');
  return html.replace(/(<div hidden(?:="")? id="artData">)<\/div>/,(_,open)=>open+data+'</div>');
}
