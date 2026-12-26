// Only publish the explicit application source tree, never the build environment.
import {mkdirSync,writeFileSync,copyFileSync,existsSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const paths=['README.md','package.json','package-lock.json','index.html','vercel.json','.env.example','.gitignore',...['scripts','src','tests'].flatMap(dir=>readdirSync(dir).filter(f=>/^[a-zA-Z]+\.(js|jsx|ts|mjs|css)$/.test(f)).map(f=>dir+'/'+f))].filter(p=>existsSync(p))
const images=['after.webp','before.webp','icon.svg',...readdirSync('public/vision').map(f=>'vision/'+f)]
for(const file of paths){
 const target='dist/files/'+file+'.txt'
 mkdirSync(target.slice(0,target.lastIndexOf('/')),{recursive:true})
 copyFileSync(file,target)
}
const repo=existsSync('dist/git/info/refs')
if(repo){
 mkdirSync('dist/git/refs/heads',{recursive:true})
 execFileSync('git',['--git-dir=dist/git','archive','--format=zip','--prefix=civicguard-ai/','--output=dist/civicguard-ai.zip','main'])
}
writeFileSync('dist/source.html',`<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CivicGuard AI · Source</title>
<style>body{background:#f6f8fb;color:#10243a;font:16px/1.6 system-ui;margin:48px auto;max-width:880px;padding:0 20px}h1{letter-spacing:-1px}a{color:#047857;font-weight:600}main{background:white;padding:28px;border:1px solid #ddd;border-radius:16px}code{overflow-wrap:anywhere}li{margin:6px 0;overflow-wrap:anywhere}ul{padding-left:22px}</style><a href="/">← CivicGuard AI</a><h1>Public source repository</h1><main>
${repo?'<p><code>git clone https://civicguard-ai-ztl.vercel.app/git civicguard-ai</code></p><a href="/civicguard-ai.zip" download>Download source ZIP</a> · ':''}<a href="/features">Feature registry</a>
<h2>Application &amp; tests</h2><ul>${paths.map(file=>'<li><a href="/files/'+file+'.txt">'+file+'</a></li>').join('')}</ul>
<h2>Evidence &amp; vision assets</h2><ul>${images.map(file=>'<li><a href="/'+file+'">public/'+file+'</a></li>').join('')}</ul></main></html>`)
