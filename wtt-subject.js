import {identities, roster} from './engine/wtt/catalog.mjs';
const assets='/pack-studio-iphone/assets/wtt-print/subjects/';
const poses={
 base:'portrait', variation:'drive', chronicle:'portrait', motion:'drive', master:'drive',
 stellar:'portrait', celadon:'drive', facsimile:'drive', dual:'portrait', champions:'cup',
 dimensional:'portrait', auto:'portrait', relic:'portrait'
};
const genderFor=name=>({男:'m',女:'w'}[identities[name]?.gender]);
// The first set of cover plates was engraved in this fixed order. Card
// numbers changed in V4, but each portrait stays with its original subject.
const coverPlateNames=[
  '王楚钦','雨果·卡尔德拉诺','张本智和','林诗栋','费利克斯·勒布伦','梁靖崑','松岛辉空','莫雷加德',
  '林昀儒','邱党','户上隼辅','张禹珍','周启豪','林高远','孙颖莎','张本美和','早田希娜',
  '王曼昱','大藤沙月','王艺迪','伊藤美诚','陈幸同','蒯曼','朱雨玲','木原美悠','长崎美柚','马龙','波尔','奥恰洛夫'
];
const coverFiles=new Map(coverPlateNames.map((name,i)=>[name,'ac-'+String(i+1).padStart(3,'0')]));
// Each additional plate is a distinct, fictional profile painted for this
// edition. These are not photographs of the checklist subjects.
const newCoverStudies={
  '弗朗西斯卡':'franziska','陈熠':'chen-yi','向鹏':'xiang-peng','佐藤瞳':'sato',
  '吴晙诚':'oh-junsung','西多连科':'sidorenko','温瑞博':'wen-ruibo','温特':'winter',
  '李尚洙':'lee-sang-su','安东·卡尔伯格':'kallberg','钱天一':'qian-tianyi'
};
for(const [name,study] of Object.entries(newCoverStudies))coverFiles.set(name,'study-'+study);

function coverFile(card){
  if(card.name)return coverFiles.get(card.name);
  const index=Number(card.design || /^AC-(\d+)$/.exec(card.code)?.[1])-1;
  if(!Number.isInteger(index)||index<0)return;
  const legacy=card.productVersion==='2.9'||card.rulesVersion?.startsWith('wtt-29');
  return coverFiles.get((legacy?coverPlateNames:roster.cover)[index]);
}

export function wttSubject(card,type){
  if(type === 'cover'){
    const plate=coverFile(card);
    if(!plate)return '';
    const file=plate+'.webp';
    return '<div class="wp-picture wp-cover-portrait"><img class="wp-artwork" alt="" draggable="false" decoding="async" src="/pack-studio-iphone/assets/wtt-print/covers/' + file + '"></div>';
  }
  const members=card.members?.length ? card.members : [card.name];
  const genders=members.map(genderFor);
  if(!genders.length||genders.some(v=>!v)||genders.length>2)return '';
  const pair=genders.length===2;
  const images=genders.map((gender,i)=>{
    if(type==='celadon'){
      const index=Math.max(1, Number(card.design)||Number(String(card.code||'').split('-').pop())||1);
      const key='canvas-'+gender+'-'+(1+(index-1)%2);
      return '<img alt="" draggable="false" decoding="async" src="'+assets+key+'.webp">';
    }
    const lead=type==='variation'?'drive':'portrait';
    const second=type==='variation'?'portrait':'drive';
    const pose=pair?(i===0?lead:second):(poses[type]||'portrait');
    return '<img alt="" draggable="false" decoding="async" src="'+assets+pose+'-'+gender+'.webp">';
  });
  return '<div aria-hidden="true" class="wp-subject'+(pair?' wp-subject-pair':'')+'">'+images.join('')+'</div>';
}
