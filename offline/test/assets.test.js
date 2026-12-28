'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
test('build is self-contained and every embedded sheet matches the source PNG',t=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'vk-local-'));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  const target=path.join(folder,'test.html');
  execFileSync(process.execPath,[path.resolve(__dirname,'../embed.cjs'),target]);
  const html=fs.readFileSync(target,'utf8');
  const release=fs.readFileSync(path.resolve(__dirname,'../../Van-Kiem.html'),'utf8');
  assert.ok(html===release,'Run npm run build:offline to refresh Van-Kiem.html');
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"|fetch\(|new WebSocket/);
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1].trim());
  assert.ok(scripts.length>=9);
  for(const script of scripts)new vm.Script(script);
  const assignment=scripts.find(s=>s.startsWith('VK.sheets='));
  const sheets=JSON.parse(assignment.slice('VK.sheets='.length,-1));
  assert.equal(Object.keys(sheets).length,5);
  for(const [id,uri] of Object.entries(sheets)){
    const png=fs.readFileSync(path.join(__dirname,'../assets',id+'.png'));
    assert.ok(png.equals(Buffer.from(uri.split(',')[1],'base64')),id);
  }
});
