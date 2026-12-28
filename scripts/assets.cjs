const fs = require('node:fs');
const sharp = require('sharp');
async function run() {
  const [hero, catalog] = process.argv.slice(2);
  fs.mkdirSync('apps/web/public/images', {recursive:true});
  fs.mkdirSync('apps/mobile/assets', {recursive:true});
  await sharp(hero).resize({width:1600,withoutEnlargement:true}).webp({quality:86}).toFile('apps/web/public/images/hero.webp');
  await sharp(hero).resize({width:700}).jpeg({quality:86}).toFile('apps/mobile/assets/hero.jpg');
  const {width,height} = await sharp(catalog).metadata();
  const halfWidth=Math.floor(width/2), halfHeight=Math.floor(height/2);
  for (const [index,name] of ['esp32','pi','robot','printing'].entries()) {
    const area={left:index%2*halfWidth,top:Math.floor(index/2)*halfHeight,width:halfWidth,height:halfHeight};
    await sharp(catalog).extract(area).resize({width:680,height:380,fit:'cover'}).webp({quality:85}).toFile('apps/web/public/images/'+name+'.webp');
    await sharp(catalog).extract(area).resize({width:550,height:310,fit:'cover'}).jpeg({quality:85}).toFile('apps/mobile/assets/'+name+'.jpg');
  }
  const icon = '<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#0d233d"/><stop offset="1" stop-color="#07101e"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#a)"/><rect x="291" y="291" width="442" height="442" rx="104" fill="#102e4d" stroke="#2d79b0" stroke-width="12"/><path d="M414 620V404l196 216V404" stroke="#70ceff" fill="none" stroke-width="35" stroke-linecap="round" stroke-linejoin="round"/><path d="M370 292v-53m142 53v-53m142 53v-53M370 732v53m142-53v53m142-53v53M292 370h-53m53 142h-53m53 142h-53m493-284h53m-53 142h53m-53 142h53" stroke="#70ceff" stroke-width="19" stroke-linecap="round"/></svg>';
  await sharp(Buffer.from(icon)).png().toFile('apps/mobile/assets/icon.png');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
