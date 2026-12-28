// No dependencies. Rebuild a single-file game after editing its sources.
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const art=Object.fromEntries(['cast','places','garden','moves','extras'].map(name=>{
  const base64=fs.readFileSync(path.join(__dirname,'assets',name+'.png')).toString('base64');
  return [name,'data:image/png;base64,'+base64];
}));
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="(.+?)"><\/script>/g,(_,f)=>{
    const js=f==='src/sheets.js'?'VK.sheets='+JSON.stringify(art)+';':read(f);
    return '<script>\n'+js+'\n</script>';
  });
fs.writeFileSync(process.argv[2]||'Van-Kiem.html',html);
