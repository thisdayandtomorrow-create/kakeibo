// 通知メールの読み取り規則。メール本文はすべて架空の例
const fs=require('fs'),path=require('path'),test=require('node:test'),eq=require('node:assert').deepStrictEqual;
const R=new Function(fs.readFileSync(path.join(__dirname,'../src/rules.js'),'utf8')+';return R')();
const mail=(from,subj,text)=>R.mail({from,subj,text,date:'2026-12-20'}),pick=(a,...k)=>a.map(x=>k.map(i=>x[i]));
test('三井住友カードの利用通知',()=>eq(pick(mail('vpass.ne.jp','ご利用のお知らせ【三井住友カード】','ご利用カード：カードA\n◇利用日：2026/12/21 16:50\n◇利用先：セブン－イレブン\n◇利用取引：買物\n◇利用金額：233円'),'date','amt','type','shop','cat'),[['2026-12-21',233,'expense','セブン-イレブン','食費']]));
test('投信積立は投資',()=>eq(mail('vpass.ne.jp','ご利用のお知らせ','◇利用日：2026/12/13\n◇利用先：ＳＢＩ証券投信積立サ－ビス\n◇利用金額：60,000円')[0].type,'invest'));
test('銀行の事前案内。カード代金は振替、電気は支出',()=>eq(pick(mail('dn.smbc.co.jp','口座引き落としの事前お知らせ','口座引落予定日： 2026年12月28日\n◆明細１\n引落金額：　12,496円\n内容　　：　ミツイスミトモカード　(カ\n◆明細２\n引落金額：　8,200円\n内容　　：　トウキヨウデンリヨク'),'amt','type'),[[12496,'transfer'],[8200,'expense']]));
test('引き落とし未済は二重になるので除く',()=>eq(mail('dn.smbc.co.jp','口座引き落とし未済のお知らせ','引落金額：60,000円'),[]));
test('Amazonの複数注文',()=>eq(pick(mail('amazon.co.jp','注文済み: 「例」','注文番号\n250-0000001-0000001\n* 目薬\n合計\n1274 JPY\n注文番号\n250-0000002-0000002\n* ビール\n合計\n1784 JPY'),'amt','ref'),[[1274,'250-0000001-0000001'],[1784,'250-0000002-0000002']]));
test('Appleの領収書',()=>eq(pick(mail('email.apple.com','Apple からの領収書です','2026年12月1日\n注文番号：\nABC123\n| | アプリ名（年額） | ¥20,000 JCT（10%）を含む ¥1,818 |\n## 請求とお支払い\n小計 ¥18,182'),'amt','cat','ref'),[[20000,'サブスク','ABC123']]));
test('株の約定は投資',()=>eq(pick(mail('sbisec.co.jp','【国内株式】約定通知｜注文番号：1','| 約定日時 | ： | 2026/12/11 09:00 |\n| 銘柄名 | ： | 例社 |\n| 取引種別 | ： | 現物売 |\n| 株数 | ： | 100 |\n| 約定価格 | ： | 1,770 |'),'amt','type'),[[177000,'invest']]));
test('広告は除く',()=>eq(mail('shop.example','クーポン利用で半額 100円','100円'),[]));
test('知らない形式は定型外',()=>eq(mail('shop.example','ご注文ありがとうございます','合計 3,480円'),null));
test('CSV',()=>eq(pick(R.table('利用日,利用店名,利用金額\n2026/12/03,"例の店","1,200"\n2026/12/04,返品,-300'),'amt','type'),[[1200,'expense'],[300,'refund']]));
