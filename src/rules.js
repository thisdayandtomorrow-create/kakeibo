/* 通知メールと明細の定型読み取り。Claudeを使わずに読めるものはここで読む */
const R={};
R.norm=s=>String(s||'').normalize('NFKC').replace(/セブン.?イレブン/g,'セブン-イレブン').replace(/([ァ-ヶー])[-−‐–—]([ァ-ヶ])/g,(m,a,b,i,w)=>w.startsWith('セブン-イレブン',i-2)?m:a+'ー'+b).replace(/\s+/g,' ').trim();
R.num=s=>Math.round(+String(s||'').normalize('NFKC').replace(/[,¥円\s]|JPY/g,''))||0;
R.date=s=>{const m=String(s||'').normalize('NFKC').match(/(20\d\d)\s*[年\/.-]\s*(\d{1,2})\s*[月\/.-]\s*(\d{1,2})/);if(!m||+m[2]<1||+m[2]>12||+m[3]<1||+m[3]>31)return'';return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0')};
R.guess=s=>{for(const[c,r]of[
 ['サブスク',/月額|年額|Subscription|サブスク|Netflix|Spotify|YouTube|iCloud|ChatGPT|Claude|Gemini|プライム会費/i],
 ['水道・光熱',/電気|電力|デンリヨク|デンリョク|スイドウ|ガス|水道|エネルギー|でんき/],['通信',/ドコモ|docomo|KDDI|au |ソフトバンク|楽天モバイル|ahamo|povo|LINEMO|NTT|携帯|通信料/i],
 ['住まい',/家賃|管理費|不動産|住宅ローン/],['保険',/保険|共済/],['税金',/税|年金|ふるさと納税/],
 ['交通',/JR|鉄道|Suica|PASMO|モバイルスイカ|タクシー|バス|ETC|駐車|ENEOS|出光|ガソリン|航空|ANA|JAL/i],
 ['医療・健康',/医薬|薬局|クリニック|病院|歯科|目薬|サプリ|プロテイン|クレアチン|ジム|フィットネス/],
 ['日用品',/ドラッグ|マツモトキヨシ|ウエルシア|スギ薬|洗剤|ティッシュ|シャンプー|カーテン|収納|ダイソー|セリア|ニトリ|無印|カインズ|ホームセンター/],
 ['外食',/マクドナルド|スターバックス|ドトール|コーヒー店|カフェ|喫茶|居酒屋|レストラン|食堂|すき家|吉野家|松屋|サイゼリヤ|ガスト|寿司|ラーメン|Uber ?Eats|出前館/i],
 ['食費',/セブン-イレブン|ローソン|ファミリーマート|ミニストップ|スーパー|イオン|西友|ライフ|マルエツ|ヤオコー|業務スーパー|食品|ビール|飲料|コーヒー|茶|米|肉|果物|みかん|パウダー|菓子/],
 ['衣服・美容',/ユニクロ|GU|ZARA|しまむら|ZOZO|靴|シャツ|美容|理容|化粧/i],['本・学び',/書店|Kindle|文庫|書籍|ブック|講座|Udemy/i],
 ['趣味・娯楽',/画材|世界堂|映画|チケット|ゲーム|Steam|任天堂|PlayStation|美術館|ホビー|USB|カメラ|家電/i]])if(r.test(s))return c;return'その他'};
R.ad=s=>/ポイント最大|倍！|％?還元|[%％]OFF|半額|クーポン|キャンペーン|エントリー|割引|セール|初売り|メルマガ|ニュース】|通信】|\(PR\)|獲得♪|お届けラスト|予約はもう|ご存知ですか/i.test(s);
R.money=s=>/[¥￥]\s*\d|\d\s*(円|JPY)/.test(s);
/* mail:{from,subj,date,text}。配列=読めた（空なら対象なし）、null=定型外 */
R.mail=m=>{
  const t=m.text.normalize('NFKC').replace(/\r/g,''),s=m.subj.normalize('NFKC'),f=m.from,g=(r,x=t)=>(x.match(r)||[])[1]?.trim()||'',o=[];
  const add=x=>o.push({date:m.date,type:'expense',cat:'その他',pay:'',memo:'',ref:'',...x,shop:R.norm(x.shop)});
  if(/dn\.smbc\.co\.jp$/.test(f)){
    if(!/引き落とし/.test(s)||/未済/.test(s))return R.money(t.split('※')[0])&&!/未済/.test(s)?null:[];
    const d=R.date(g(/口座引落(?:予定)?日\s*[::]\s*(.+)/));
    for(const b of t.split(/◆明細\d*/).slice(1)){const a=R.num(g(/引落金額\s*[::]\s*([\d,]+)/,b)),c=R.norm(g(/内容\s*[::]\s*(.+)/,b)),k=/カ-?ド|カード|クレジット/.test(c);if(a)add({date:d||m.date,amt:a,type:k?'transfer':'expense',shop:/ミツイスミトモカ/.test(c)?'三井住友カード':c.replace(/\s*\(カ\)?$/,''),cat:k?'その他':R.guess(c),pay:'三井住友銀行',memo:k?'カード代金の引き落とし':'口座引き落とし'})}
    return o.length?o:null}
  if(/vpass\.ne\.jp$/.test(f)){
    if(!/ご利用のお知らせ/.test(s))return[];
    const card=R.norm(g(/ご利用カード\s*[::]\s*(.+)/)).replace(/\/クレジット$/,'');
    for(const b of t.split('◇利用日').slice(1)){const shop=R.norm(g(/利用先\s*[::]\s*(.+)/,b)),a=R.num(g(/利用金額\s*[::]\s*([\d,]+)\s*円/,b)),k=g(/利用取引\s*[::]\s*(.+)/,b),inv=/証券|投信積立/.test(shop);if(a&&shop)add({date:R.date(b)||m.date,amt:a,shop,type:inv?'invest':/返品|取消/.test(k)?'refund':'expense',cat:R.guess(shop),pay:card})}
    return o.length?o:null}
  if(/rakuten-card\.co\.jp$/.test(f)){
    if(/ご請求金額のご案内/.test(s)){const a=R.num(g(/ご請求金額\]\s*([\d,]+)\s*円/));if(a)return add({date:R.date(g(/お支払い日\]\s*(\S+)/))||m.date,amt:a,type:'transfer',shop:'楽天カード',pay:g(/ご請求口座\]\s*(\S+)/),memo:'カード代金の引き落とし'}),o}
    return /カード利用お知らせ/.test(s)?null:[]}
  if(/moneyforward\.com$/.test(f)){
    const c=g(/対象カード\s+(\S+)/),a=R.num(g(/(?:引き落とし(?:予定)?金?額|入金額)\s*[::]?\s*([\d,]+)\s*円/)),d=R.date(g(/(?:引き落とし予定日|入金日)\s*[::]?\s*(\S+)/))||m.date,b=g(/金融機関\s+(\S+)/);
    if(a&&/引き落とし/.test(s)&&c)add({date:d,amt:a,type:'transfer',shop:c,memo:'カード代金の引き落とし'});
    if(a&&/入金/.test(s)&&/銀行|信用金庫|信金|信組|農協/.test(b))add({date:d,amt:a,type:'income',shop:b+' 入金',pay:b});
    return o}
  if(/(^|\.)amazon\.co\.jp$/.test(f)){
    if(!/^注文済み|ご注文の確認/.test(s))return /返金/.test(s)?null:[];
    for(const b of t.split(/注文番号/).slice(1)){const ref=g(/([\dD]\d\d-\d{7}-\d{7})/,b),a=R.num(g(/合計\s*(?:[¥]\s*)?([\d,]+)/,b)),n=[...b.matchAll(/^\* (.+)/gm)].map(x=>x[1]).join('、');if(a&&ref)add({amt:a,shop:'Amazon.co.jp',memo:R.norm(n).slice(0,60),cat:R.guess(n),ref})}
    return o.length?o:null}
  if(/apple\.com$/.test(f)){
    if(!/領収書/.test(s))return[];
    const h=t.split('請求とお支払い')[0],n=R.norm(g(/^\|\s*\|?\s*([^|¥]+?)\s*\|\s*¥/m,h)),A=[...h.matchAll(/\|\s*¥([\d,]+)/g)].map(x=>R.num(x[1])),a=A.reduce((x,y)=>x+y,0);
    if(!a)return null;add({date:R.date(h)||m.date,amt:a,shop:'Apple',memo:n.replace(/\s*更新日.*/,'').slice(0,60),cat:/額\)|サブスク|Subscription/.test(n)?'サブスク':'趣味・娯楽',ref:g(/注文番号\s*[::]\s*(\w+)/),pay:/アカウント残高/.test(t)?'Apple Account残高':''});return o}
  if(/mail\.yahoo\.co\.jp$/.test(f)){
    if(!/ご注文の確認/.test(s))return /ショッピング】/.test(s)?[]:R.ad(s)?[]:null;
    const a=R.num(g(/^合計金額\s*[::]\s*([\d,]+)/m)),shop=g(/ストア名\s*[::]\s*(.+)/),n=[...t.matchAll(/^\(\d+\)\s*(.+)/gm)].map(x=>x[1]).join('、');
    if(!a)return null;add({date:R.date(g(/注文日時\s*[::]\s*(.+)/))||m.date,amt:a,shop,type:/商品券/.test(shop)?'transfer':'expense',cat:R.guess(n),memo:n.slice(0,60),ref:g(/注文ID\s*[::]\s*(\S+)/),pay:g(/支払方法\s*[::]\s*(.+)/)});return o}
  if(/biccamera\.com$/.test(f)&&/注文/.test(s)){const a=R.num(g(/お支払い金額\s*[::]\s*([\d,]+)/));if(!a)return null;const n=g(/ご注文商品\s*[::]\s*(.+)/);add({date:R.date(g(/注文日時\s*[::]\s*(.+)/))||m.date,amt:a,shop:'ビックカメラ.com',cat:R.guess(n),memo:n.slice(0,60),ref:g(/注文番号\s*[::]\s*(\S+)/),pay:g(/お支払い方法\s*[::]\s*(.+)/)});return o}
  if(/sbisec\.co\.jp$/.test(f)){
    if(!/約定通知/.test(s))return[];const v=k=>g(new RegExp(k+'[\\s|]*[::][\\s|]*([^|\\n]+)')),k=v('取引種別'),a=R.num(v('約定価格'))*R.num(v('株数'));
    if(!/現物/.test(k)||!a)return[];add({date:R.date(v('約定日時'))||m.date,amt:a,type:'invest',shop:'SBI証券',memo:v('銘柄名')+' '+k+' '+v('株数')+'株',ref:g(/注文番号\s*[::]\s*(\d+)/,s),pay:'SBI証券'});return o}
  if(/sbishinseibank\.co\.jp$|jrebank-rakuten-bank\.jp$|dpoint\.docomo|viewsnet\.jp$|cr\.mufg\.jp$/.test(f)&&!/利用(金|代金)額\s*[::]?\s*[\d,]+/.test(t))return[];
  if(R.ad(s)||!R.money(t))return[];
  return null;
};
/* 定型外のメール向け。合計らしい金額を拾い、要確認にする */
R.generic=m=>{
  const t=m.text.normalize('NFKC');if(!/注文|領収|購入|決済|ご?利用(の|に|通知|明細)|請求|支払|receipt|order|invoice/i.test(m.subj)||/発送|配送|お届け|出荷/.test(m.subj))return[];
  for(const k of['お?支払い?(?:金額|総額|合計)','ご?請求(?:金額|額|合計)','ご?利用金額','合計(?:金額)?(?:\\(税込\\))?','Total']){const x=t.match(new RegExp(k+'[^\\d¥]{0,12}¥?\\s*([\\d,]{2,})\\s*(?:円|JPY)?','i')),a=x&&R.num(x[1]);
    if(a>0&&a<1e8){const shop=R.norm((t.match(/(?:利用先|利用店舗|加盟店|店舗名?|ショップ名|ストア名)\s*[:\]]?\s*(.+)/)||[])[1]||m.name||m.from).slice(0,60);return[{date:R.date(t)||m.date,amt:a,type:'expense',shop,cat:R.guess(shop+m.subj),pay:'',memo:'',ref:(t.match(/注文(?:番号|ID)\s*[::]?\s*([\w-]{5,})/)||[])[1]||'',chk:1}]}}
  return[];
};
/* CSV・表の貼り付け */
R.table=s=>{
  const rows=[],sep=(s.split('\n')[0]||'').includes('\t')?'\t':',';let r=[],c='',q=false;
  for(let i=0;i<s.length;i++){const x=s[i];if(q){if(x==='"'){if(s[i+1]==='"'){c+=x;i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===sep){r.push(c);c=''}else if(x==='\n'){r.push(c.replace(/\r$/,''));rows.push(r);r=[];c=''}else c+=x}
  if(c||r.length){r.push(c);rows.push(r)}
  const H=rows.findIndex(r=>r.some(c=>/日/.test(c))&&r.some(c=>/金額|支払|出金|入金|お引出/.test(c))&&!r.some(c=>R.date(c)));
  let d=-1,a=-1,n=-1,i=-1,p=-1;
  if(H>=0){const h=rows[H].map(c=>c.normalize('NFKC').replace(/\s/g,'')),f=(...R)=>{for(const r of R){const k=h.findIndex(c=>r.test(c));if(k>=0)return k}return-1};
    d=f(/利用日|取引日|購入日|注文日/,/日付|年月日|日$/);a=f(/^ご?利用金額/,/出金|お引出/,/支払総額|支払金額/,/金額/);i=f(/入金|お預入/);n=f(/店名|利用先|商品名|内容|摘要|お取り扱い|名称/);p=f(/支払方法|カード|口座/)}
  else{const e=rows.find(r=>r.length>=3&&r.some(c=>R.date(c)));if(!e)return null;d=e.findIndex(c=>R.date(c));n=e.findIndex((c,k)=>k!==d&&c.trim()&&!/^[\d,¥\-\/ .円]+$/.test(c.normalize('NFKC')));a=e.findIndex((c,k)=>k>d&&k!==n&&/^[¥]?-?[\d,]+円?$/.test(c.normalize('NFKC').trim()))}
  if(d<0||a<0||n<0)return null;const o=[];
  for(const r of rows.slice(H+1)){const D=R.date(r[d]),raw=R.num(r[a]),inc=i>=0&&i!==a?R.num(r[i]):0;if(!D||!(raw||inc))continue;const shop=R.norm(r[n]).slice(0,60);
    o.push({date:D,amt:Math.abs(raw||inc),type:!raw&&inc?'income':raw<0?'refund':/カード.*(引落|支払)|チャージ/.test(shop)?'transfer':/証券|投信/.test(shop)?'invest':'expense',shop,cat:R.guess(shop),pay:p>=0&&p!==n&&p!==a?R.norm(r[p]).slice(0,30):'',memo:'',ref:''})}
  return o.length?o:null;
};
