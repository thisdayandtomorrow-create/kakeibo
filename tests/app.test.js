// 単独アプリを模擬のGoogleで動かす。実行前に: npm install && npx playwright install chromium
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),eq=require('node:assert').strictEqual,test=require('node:test'),D=path.join(__dirname,'../docs');
const T={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'},b64=s=>Buffer.from(s).toString('base64url');
test('2つのGmailを登録し、まとめて読み、オフラインと復元も動く',async()=>{
  const sv=http.createServer((q,r)=>{let u=q.url.split('?')[0].replace('/kakeibo','');if(u.endsWith('/'))u+='index.html';const f=path.join(D,u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(fs.readFileSync(f))}).listen(0);
  const U=`http://localhost:${sv.address().port}/kakeibo/`,b=await chromium.launch(),errs=[];
  try{
    const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true}),p=await c.newPage(),z=n=>p.waitForTimeout(n),log=[];p.on('pageerror',e=>errs.push(e.message));let pickMail='one@example.com',deny=false;
    await c.route('https://accounts.google.com/**',r=>{const q=new URL(r.request().url()).searchParams;log.push(q.get('login_hint')||q.get('prompt'));const m=q.get('login_hint')||pickMail;r.fulfill({contentType:'text/html',body:`<script>location.href=${JSON.stringify(q.get('redirect_uri')+'#state='+q.get('state')+(deny&&m.startsWith('two')?'&error=access_denied':'&access_token='+m+'&expires_in=3599'))}</script>`})});
    const msg=(id,from,subj,t)=>({id,messages:[{id,internalDate:String(Date.now()),snippet:'',payload:{mimeType:'text/plain',body:{data:b64(t)},headers:[{name:'From',value:from},{name:'Subject',value:subj}]}}]}),dt=new Date().getFullYear()+'/'+(new Date().getMonth()+1)+'/1';
    const M={'one@example.com':{a:msg('a1','statement@vpass.ne.jp','ご利用のお知らせ【三井住友カード】',`◇利用日：${dt}\n◇利用先：例の店\n◇利用金額：233円`)},'two@example.com':{b:msg('b1','x@shop.example','ご注文ありがとうございます',`注文日 ${dt}\n合計金額\n3,480円`),d:msg('d1','me@yahoo.co.jp','Fwd: ご利用のお知らせ',`----- 転送メッセージ -----\nFrom: 三井住友カード <statement@vpass.ne.jp>\nSubject: ご利用のお知らせ【三井住友カード】\n\n◇利用日：${dt}\n◇利用先：転送の店\n◇利用金額：777円`),c:msg('c1','statement@vpass.ne.jp','ご利用のお知らせ【三井住友カード】',`◇利用日：${dt}\n◇利用先：例の店\n◇利用金額：233円`)}};
    await c.route('https://gmail.googleapis.com/**',r=>{const u=new URL(r.request().url()),m=r.request().headers().authorization.slice(7),id=u.pathname.split('/threads/')[1];r.fulfill({headers:{'access-control-allow-origin':'*'},json:u.pathname.endsWith('/profile')?{emailAddress:m}:id?M[m][id]:{threads:Object.keys(M[m]).map(id=>({id}))}})});
    await p.goto(U);await z(500);await p.click('#n-budget');await p.fill('#cid','1-a.apps.googleusercontent.com');await p.press('#cid','Tab');await z(200);
    for(pickMail of['one@example.com','two@example.com']){await p.click('#n-budget');await p.click('[data-a=acc]');await z(1200)}
    await p.click('#n-budget');eq(await p.locator('.acc').count(),2);
    await p.click('#syn');await z(800);const m=await p.innerText('main');eq(/確認待ち 4件/.test(m),true,m.slice(0,200));eq(/重複の可能性/.test(m),true);eq(/推定しました/.test(m),true);eq(/転送の店/.test(m),true);
    // 期限切れ: 2つを順に接続し直す
    log.length=0;await p.evaluate(()=>sessionStorage.removeItem('gts'));await p.reload();await z(500);await p.click('#syn');await z(2200);eq(log.join(),'one@example.com,two@example.com');eq(/新しい対象メールはありません/.test(await p.innerText('main')),true);
    // 片方だけ拒否しても、もう片方は読む
    deny=true;log.length=0;await p.evaluate(()=>sessionStorage.removeItem('gts'));await p.reload();await z(500);await p.click('#syn');await z(2200);eq(log.length,2);eq(/two@example.com.*未接続/.test(await p.innerText('main')),true);
    await p.click('[data-a=accept]');await z(200);const total=await p.innerText('#big');eq(total,'¥1,010');
    await p.click('#n-budget');const[dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-a=backup]')]),f=await dl.path(),t=fs.readFileSync(f,'utf8');eq(/apps\.googleusercontent/.test(t),false);const bk=path.join(require('os').tmpdir(),'bk.json');fs.writeFileSync(bk,t);
    await c.setOffline(true);await p.reload();await z(500);eq(await p.innerText('#big'),total);await c.setOffline(false);
    const c2=await b.newContext(),q=await c2.newPage();await q.goto(U);await q.waitForTimeout(400);const[fc]=await Promise.all([q.waitForEvent('filechooser'),q.click('[data-a=pick]')]);await fc.setFiles(bk);await q.waitForTimeout(400);eq(await q.innerText('#big'),total);
    eq(errs.join(),'');
  }finally{await b.close();sv.close()}
});
