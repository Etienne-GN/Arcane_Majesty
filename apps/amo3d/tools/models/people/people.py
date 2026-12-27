import json,os
M,F,EM,EF,CM,CF='adult_male','adult_female','elder_male','elder_female','child_male','child_female'
out='src/content/people'; os.makedirs(out,exist_ok=True)
for f in os.listdir(out):
    if f.endswith('.json'): os.remove(out+'/'+f)   # (all written by this script)
def c(p,d=None,t='#b89a5a',**k): return {'primary':p,'dark':d or p,'collar':d or p,'trim':t,**k}
def P(id,preset,skin,eyes,hair,hc,beard=None,shape=None,scar=None,h=None,bw=None,parts=None,elven=False,**T):
    b={'preset':preset,'skin':skin}
    if shape: b['shape']=shape
    if h: b['height']=h
    if bw: b['width']=bw
    f={'eyes':eyes,'sculpt':{**T,**({'elven':1} if elven else {})}}
    if scar: f['scar']=scar
    lk={'body':b,'face':f,'hair':{'style':hair,'color':hc},'facialHair':{'style':beard or 'none','color':hc}}
    tr=(parts or {}).get('torso')
    if isinstance(tr,dict) and tr['id'] in ('apron','vest','doublet') and 'legs' not in parts: parts={**parts,'legs':{'id':'trousers','colors':{'primary':'#4a3a2e','dark':'#2e241c'}}}
    if isinstance(tr,dict) and 'arms' not in parts:   # the sleeves go with what is worn: the garment's own cloth, or a shirt's under a vest or an apron
        k=tr.get('colors',{}); own=tr['id'] in ('robe','gown','longcoat','mage_robe','doublet','peasant_dress'); q=k.get('primary') if own else '#cfc2a4'
        parts={**parts,'arms':{'id':'sleeves','colors':{'primary':q,'sleeve':q,'dark':k.get('dark',q) if own else '#a89c80','trim':k.get('trim','#b89a5a')}}}
    if parts: lk['parts']={k:(v if isinstance(v,dict) else {'id':v}) for k,v in parts.items()}
    p=f'{out}/{id}.json'
    json.dump({'id':id,'look':lk},open(p,'w'),indent=1)
g=lambda id,col=None:{'id':id,**({'colors':col} if col else {})}
APR=lambda c1:g('apron',c(c1)); POU=g('pouches',c('#5a3a22'))
# ---- Coldhearth: wind-burnt, wrapped up
P('coldhearth_old_brenna',EF,'#d8a78c','#7a98a8','bun','#d8d4cc',shape='female_elder',ruddy=1,nose=.25,noseL=.08,smile=.7,len=-.03,cheek=.6,parts={'shoulders':g('fur_mantle',c('#7a6a58')),'torso':g('peasant_dress',c('#5a4a5e','#3a2e40'))})
P('coldhearth_hunter_joss',M,'#c89270','#5a7050','tousled','#7a3a1e','beard',shape='male_skinny',scar='cheek',len=.09,nose=.15,hump=.8,ruddy=.8,hollow=.6,browT=.2,parts={'torso':g('hooded_jerkin',c('#5a4a34','#3a2e20')),'headgear':g('fur_hat',c('#6a5a48')),'feet':'fur_boots'})
P('coldhearth_watch_sergeant_hale',M,'#d0a080','#6a8aa0','cropped','#8a8a8a','long_moustache',jaw=.12,chin=.2,brow=.7,nose=.1,w=.03,age=1,hood=.4)
P('coldhearth_child',CF,'#ecc0a4','#5a8ab0','braids','#c89a50',shape='female_kid_fat',freckles=1,ruddy=.9,smile=.8,parts={'headgear':g('fur_hat',c('#9a8a72')),'feet':'fur_boots'})
# ---- Duskmeet: pale, watchful
P('duskmeet_keeper_of_the_last_lamp',M,'#d8b498','#4a4a3a','fringe','#5a4a3a','muttonchops',shape='male_fat',nose=.35,bulb=1,hood=.5,age=1,mouth=.1,parts={'torso':APR('#c8bca0')})
P('duskmeet_chandler',F,'#e0b898','#6a5a3a','crown_braid','#2a1c14',len=.06,noseL=.12,hump=.5,browA=.08,lips=-.15,parts={'torso':APR('#6a4a34'),'waist':POU})
P('duskmeet_lamplighter',M,'#c8a084','#3a5a6a','long','#3a3028','stubble',shape='male_skinny',len=.12,eyeX=-.001,hollow=.8,hood=.5,noseL=.15,parts={'headgear':g('wide_hat',c('#3a3430')),'torso':g('longcoat',c('#3a4048','#24282e'))})
P('duskmeet_old_woman',EF,'#c8a088','#8aa0a8','long','#b8b8b8',shape='female_elder_skinny',eye=.1,nose=.4,noseL=.16,hump=1,chinF=.006,chin=-.2,hollow=.5,parts={'torso':g('gown',c('#3a3440','#241f2a')),'headgear':g('cowl',c('#3a3440'))})
# ---- The Emerald Fields: the welcome of the game
P('emerald_fields_innkeeper',F,'#e8b896','#5a7a3a','bun','#a8522a',shape='female_fat',smile=1,ruddy=.9,freckles=1,cheek=.5,nose=-.1,bulb=.5,parts={'torso':APR('#e0d4b8'),'neck':g('scarf',c('#4a7a4a'))})
P('emerald_fields_storekeeper',M,'#a8704a','#3a2a1a','curly','#1a1210','goatee',smile=.6,noseW=.3,lips=.25,w=.03,browT=.15,parts={'torso':g('vest',c('#3a6a5a','#24443a')),'waist':POU})
P('emerald_fields_village_armourer',F,'#c8906c','#4a3a2a','warrior_braid','#4a2a18',shape='female_buff',jaw=.12,chin=.15,nose=.1,scar='lip',browT=.3,parts={'torso':APR('#4a3424'),'arms':g('bracers',c('#5a3a22',sleeve='#8a7452'))})
P('emerald_fields_yard_trainer',M,'#b8805c','#5a6a4a','bald','#2a2018','boxed_beard',shape='male_buff',scar='eye',jaw=.1,brow=.8,nose=.2,hump=1,w=.03)
P('emerald_fields_village_elder',EM,'#d8ac8c','#6a8a9a','fringe','#e4e0d8','full_beard',shape='male_elder',smile=.5,noseL=.1,bulb=.5,browT=.6,parts={'torso':g('longcoat',c('#3a5a3e','#26402a','#c8a85a'))})
P('emerald_fields_farmer',M,'#c88a62','#6a5a2a','short','#a86a34','muttonchops',ruddy=1,w=.05,nose=.2,bulb=.8,smile=.3,mouth=.1,parts={'headgear':g('wide_hat',c('#c8a860')),'waist':'rope_belt'})
P('emerald_fields_farmer_2',F,'#d89c74','#4a6a4a','braids','#d0a050',ruddy=.9,freckles=1,w=.03,smile=.4,nose=-.15,parts={'headgear':g('wide_hat',c('#b89850')),'waist':'rope_belt'})
# ---- Graywatch: a tired garrison
P('graywatch_quartermaster',M,'#c89878','#5a5a5a','cropped','#6a5a4a','full_beard',shape='male_fat',browA=.06,nose=.25,hood=.4,age=1,parts={'waist':POU,'torso':g('gambeson',c('#4a5a5e','#2e3a3e'))})
P('graywatch_sergeant_of_the_watch',F,'#a87452','#3a3a2a','cropped','#1c1614',jaw=.1,chin=.1,scar='cheek',cheek=.8,browT=.2,hood=.2,lips=.1)
P('graywatch_sentry',M,'#e0b090','#6a8ab0','short','#c8a060','stubble',len=.05,ear=.25,nose=.2,smile=-.3)
P('graywatch_sentry_2',M,'#8a5a3c','#2a1e14','short','#120e0c','moustache',w=.03,noseW=.45,lips=.35,jaw=.05,browT=.2)
# ---- Iron Hollow: soot and muscle
P('iron_hollow_keeper_of_the_grinding_wheel',F,'#c08a68','#4a5a3a','topknot','#6a6058',shape='female_fat',age=2,browA=-.05,nose=.2,hood=.3,smile=-.4,parts={'torso':APR('#5a5048')})
P('iron_hollow_ore_trader',M,'#d0a07c','#5a4a2a','undercut','#2a1c12','forked_beard',nose=.3,hump=1,eyeX=-.0015,browT=.35,browA=-.06,parts={'torso':g('vest',c('#6a3a24','#40241a','#c8a050')),'headgear':'goggles','waist':POU})
P('iron_hollow_foreman',M,'#b07a56','#3a3a3a','bald','#3a2a1e','long_moustache',shape='male_buff',jaw=.15,w=.05,brow=.9,nose=.2,bulb=.6,age=1,parts={'headgear':g('leather_cap',c('#5a3a22')),'torso':g('studded_coat',c('#4a3a2c','#2e241c'))})
P('iron_hollow_miner',M,'#a87a5c','#5a7a8a','tousled','#3a2a20','stubble',ear=.3,len=.05,hollow=.4,smile=.4,noseL=.08,parts={'headgear':g('leather_cap',c('#4a3a2a'))})
P('iron_hollow_miner_2',F,'#8a5e42','#3a2a1a','topknot','#1a1412',shape='female_buff',noseW=.35,lips=.3,jaw=.08,scar='cheek',smile=.5)
# ---- New Ravenspire: Seraphina's people, out of the dark — pale, violet-eyed, long-eared
nv=dict(elven=True)
P('new_ravenspire_innkeeper_of_the_black_ra',F,'#c8b4c0','#8a5ab8','wavy','#2a1c30',cheek=.8,lips=.25,smile=.5,eyeT=.002,parts={'torso':g('gown',c('#3a1c34','#241024','#a87ab8')),'neck':'necklace'},**nv)
P('new_ravenspire_legion_quartermaster',M,'#b8a4b0','#a86ad0','cropped','#d8d4e0','boxed_beard',scar='cross',jaw=.1,brow=.7,hollow=.4,browA=-.05,**nv)
P('new_ravenspire_the_map_maker',EF,'#c4b0b8','#7a6ac0','bun','#c8c4d0',shape='female_elder_skinny',eye=.12,noseL=.12,smile=.3,parts={'torso':g('mage_robe',c('#2e2a4a','#1c1a30','#b8a0d8')),'headgear':'goggles'},**nv)
P('new_ravenspire_exchange_factor',M,'#cab8c0','#9a5a9a','long','#1c1620','goatee',shape='male_skinny',len=.1,browA=-.09,smile=.7,eyeT=.002,noseL=.12,cheek=.8,parts={'torso':g('doublet',c('#4a1c3a','#2e1024','#d8b060')),'neck':'necklace','cape':g('short_cape',c('#1c1420'))},**nv)
P('new_ravenspire_herald_of_the_legion',F,'#ccb8c4','#b06ae0','warrior_braids','#e0dce8',cheek=.6,chin=.1,browA=-.05,lips=.1,parts={'headgear':'circlet'},**nv)
P('new_ravenspire_market_trader',M,'#d0a484','#5a6a3a','curly','#5a3a22','beard',shape='male_fat',smile=.8,bulb=.8,parts={'torso':APR('#6a5a7a'),'waist':POU})
P('new_ravenspire_palace_guard',F,'#c0acb8','#c04a6a','short','#1c1420',cheek=.7,jaw=.05,browA=-.06,**nv)
P('new_ravenspire_palace_guard_2',M,'#b4a0ac','#c04a6a','short','#1c1420',len=.08,jaw=.05,hollow=.5,browA=-.06,**nv)
# ---- Port Silver: salt and sun
P('port_silver_keeper_of_the_salt_cask',M,'#b87a54','#3a7a8a','fringe','#c8b8a0','full_beard',shape='male_elder_fat',ruddy=1,nose=.35,bulb=1,smile=.6,parts={'torso':APR('#3a5a6a'),'accessory':'earrings'})
P('port_silver_fishwife',F,'#c8845c','#4a8a8a','topknot','#8a3a1e',shape='female_fat',ruddy=1,mouth=.2,browT=.3,nose=.1,smile=.6,age=1,parts={'torso':APR('#5a7a84'),'arms':'bare'})
P('port_silver_sailmaker',EM,'#a8704c','#5a8aa0','ponytail','#b8b4a8','goatee',shape='male_elder_skinny',noseL=.14,hump=.7,parts={'torso':g('vest',c('#d0c4a4','#8a8068')),'accessory':'earrings'})
P('port_silver_harbour_master',F,'#8a5638','#3a2a1a','bun','#2a2220',age=1,cheek=.6,noseW=.25,lips=.25,browA=-.04,chin=.1,parts={'torso':g('longcoat',c('#22385a','#14243c','#d8b860')),'headgear':g('feathered_cap',c('#22385a'))})
P('port_silver_dockhand',M,'#9a623e','#2a2018','mohawk','#1a1210','chinstrap',shape='male_buff',noseW=.4,lips=.3,jaw=.1,scar='lip',parts={'arms':'bare','accessory':'earrings'})
P('port_silver_net_mender',EF,'#b07850','#6a9aa8','braids','#d0ccc4',shape='female_elder',smile=.6,ruddy=.9,nose=.2,bulb=.6,parts={'headgear':g('wide_hat',c('#a89868'))})
# ---- Thaloria's Lower Town: ink and errands
P('thaloria_lower_keeper_of_the_inkwell',M,'#e4c0a4','#4a6a8a','bob','#6a5a50','moustache',shape='male_skinny',len=.08,browA=.08,noseL=.1,smile=.4,parts={'torso':g('vest',c('#2e3a5a','#1c243a')),'neck':'scarf'})
P('thaloria_lower_bookseller',EF,'#e0bca0','#6a8a5a','crown_braid','#c0bcb8',shape='female_elder',eye=.1,smile=.6,len=-.04,parts={'torso':g('robe',c('#5a2e3a','#3a1c26','#c8a86a')),'neck':'amulet'})
P('thaloria_lower_tailor',M,'#7a4e34','#3a2414','cropped','#14100e','boxed_beard',cheek=.7,noseW=.3,lips=.35,browA=-.03,smile=.5,parts={'torso':g('doublet',c('#8a5a1e','#5a3a14','#e8c878')),'neck':'scarf','accessory':'earrings'})
P('thaloria_lower_market_trader',F,'#d0a078','#5a4a2a','ponytail','#7a4a28',smile=.8,nose=-.1,freckles=1,w=.02,parts={'torso':APR('#7a8a4a'),'waist':POU})
P('thaloria_lower_scribe',F,'#e8c8b0','#3a5a7a','bob','#1c1616',shape='female_skinny',len=.05,noseL=.08,eye=.08,hood=.2,parts={'headgear':g('none'),'torso':g('mage_robe',c('#34406a','#222a48','#c8b46a'))})
P('thaloria_lower_student',M,'#eac4a8','#5a8a5a','messy','#b8642c',shape='male_skinny',freckles=1,ear=.3,eye=.1,brow=-.5,jaw=-.06,smile=.5,ruddy=.7,parts={'torso':g('robe',c('#4a5a7a','#303c54','#a8a8b0')),'neck':'scarf'})
P('thaloria_lower_watchman',M,'#b88460','#4a4a3a','short','#4a3a2a','full_beard',jaw=.1,nose=.2,bulb=.5,w=.04,age=1)
P('thaloria_lower_lamplighter',F,'#c89878','#5a7a9a','undercut','#8a8078',len=.04,cheek=.5,smile=.3,hump=.4,parts={'headgear':g('feathered_cap',c('#4a4438')),'neck':g('scarf',c('#b8862a'))})
# ---- The Crossroads: a face from every road
P('the_crossroads_innkeeper_of_the_worn_sto',M,'#d8a078','#5a4a30','curly','#8a6a4a','muttonchops',shape='male_fat',smile=1,ruddy=.9,nose=.2,bulb=1,parts={'torso':APR('#7a5236')})
P('the_crossroads_pedlar',M,'#8a5a3a','#5a3a1a','topknot','#1a1210','braided_beard',shape='male_skinny',nose=.25,hump=.9,browT=.3,smile=.6,parts={'torso':g('longcoat',c('#7a3a2a','#4a221a','#d8a84a')),'headgear':g('wide_hat',c('#5a4a34')),'accessory':'earrings'})
P('the_crossroads_clothier',F,'#6e4630','#4a2e18','crown_braid','#120e0c',cheek=.8,lips=.4,noseW=.25,browA=-.05,smile=.5,parts={'torso':g('gown',c('#1e6a62','#144640','#e0b85a')),'neck':'necklace','accessory':'earrings'})
P('the_crossroads_smith',M,'#a86c48','#4a3a2a','bald','#2a1a12','full_beard',shape='male_buff',w=.05,jaw=.12,nose=.3,brow=.6,ruddy=.9,parts={'torso':APR('#3e2c20'),'arms':'bare','headgear':'none','neck':'none'})
P('the_crossroads_carter',M,'#d0966e','#6a7a4a','messy','#c8a468','stubble',ear=.25,len=.06,noseL=.1,ruddy=1,smile=.2,parts={'headgear':g('wide_hat',c('#8a7448')),'torso':g('leather_jerkin',c('#6a4a2e','#40301e'))})
P('the_crossroads_well_keeper',EM,'#caa084','#7a8a90','fringe','#d8d4cc','long_moustache',shape='male_elder_skinny',eye=.1,nose=.35,ear=.4,smile=.7)
P('the_crossroads_guard',F,'#d0a486','#6a5a3a','short','#8a4a24',freckles=1,jaw=.06,chin=.08,nose=.1,smile=-.1)
# ---- Thaloria
T=lambda id,*a,**k:P('thaloria_'+id,*a,**k)
T('innkeeper',F,'#deae8a','#5a7a4a','crown_braid','#6a3a1e',shape='female_fat',smile=1,ruddy=.8,nose=-.05,bulb=.4)
T('thaloria_trader',M,'#b47c56','#4a3a20','ponytail','#2e1e14','forked_beard',nose=.25,hump=.6,smile=.4,browA=-.05,parts={'neck':g('scarf',c('#2a6a6a')),'accessory':'earrings'})
T('thaloria_merchant',M,'#e8bc98','#5a5a3a','fringe','#7a5230','boxed_beard',shape='male_fat',mouth=.1,smile=.8,hood=.3,cheek=.4,parts={'torso':g('doublet',c('#6a2a2a','#421a1a','#d8b060')),'neck':'necklace'})
T('thaloria_cartographer',F,'#d8b094','#3a6a7a','bun','#a89a88',shape='female_skinny',age=2,len=.08,noseL=.14,hump=.4,browA=.05,eye=.06)
T('hall_keeper',EM,'#d4a888','#5a6a7a','fringe','#c8c4bc','muttonchops',shape='male_elder_fat',nose=.3,bulb=.8,browT=.5)
T('alchemist',EF,'#c8ac8c','#6ab08a','wavy','#d4d0c8',shape='female_elder',eye=.18,nose=.2,chin=-.15,smile=.8,browA=.1,parts={'headgear':'goggles'})
T('smith',M,'#94603e','#3a2a1c','bald','#1c1410','braided_beard',shape='male_buff',w=.06,jaw=.15,brow=.8,nose=.25,scar='cheek')
T('sergeant',M,'#c08c6a','#6a8a9a','cropped','#9a948c','moustache',scar='eye',jaw=.12,chin=.2,age=2,brow=.6,len=.03)
T('priest',EM,'#dcb89c','#7a9ab8','tonsure','#e8e4dc','none',shape='male_elder',len=.08,noseL=.1,smile=.5,browT=.4,parts={'arms':g('sleeves',c('#e8e0d0','#c8c0b0','#c8a050',sleeve='#e8e0d0'))})
T('archivist_master',EM,'#b88c6c','#4a5a6a','long','#d8d4d0','full_beard',shape='male_elder_skinny',noseL=.15,hump=.8,browT=.7,eye=.05)
T('archivist_a',F,'#7a5036','#3a2616','braids','#181210',cheek=.6,lips=.35,noseW=.25,eye=.08)
T('archivist_b',M,'#eac8ae','#5a7a9a','bob','#c8a468',shape='male_skinny',jaw=-.05,len=.05,eye=.08,brow=-.3)
T('bell_ringer',M,'#c89a7a','#5a4a3a','messy','#4a3a2e','stubble',shape='male_fat',ear=.45,noseW=.3,bulb=.6,eyeX=.002,smile=.5)
T('lord',M,'#e4baa0','#4a6a8a','undercut','#8a7a6a','goatee',len=.07,noseL=.13,hump=.4,browA=-.07,cheek=.6,age=1,chin=.1)
T('lady',F,'#f0ccb4','#4a8a6a','crown_braid','#c8944a',parts={'torso':g('gown',c('#2a3a6a','#1c284a','#d8b84a')),'neck':'necklace'},cheek=.9,lips=.25,chin=-.08,noseL=-.05,eyeT=.0015,smile=.2)
T('noble_b',EF,'#e4c0a8','#6a7a9a','bun','#dcd8d4',shape='female_elder_fat',browA=.08,smile=-.4,noseL=.08,bulb=.5)
T('noble_c',M,'#8e5c3e','#3a2816','curly','#1a1210','chinstrap',cheek=.7,noseW=.25,lips=.3,smile=.5)
T('stallholder_a',F,'#b87e58','#5a4a28','topknot','#3a2618',shape='female_fat',mouth=.15,smile=.7,noseW=.2)
T('stallholder_b',M,'#e0b08c','#5a7a8a','tousled','#a8542a','beard',freckles=1,nose=.15,ear=.2,smile=.4,ruddy=.9)
T('stallholder_c',EF,'#d0a486','#6a5a4a','braids','#c4c0b8',shape='female_elder',nose=.3,hump=.6,chinF=.005,smile=.4)
T('beggar_square',EM,'#b89478','#8a9aa0','messy','#a8a298','full_beard',shape='male_elder_skinny',eye=.08,nose=.2,scar='eye')
T('beggar_gate',F,'#a88060','#5a6a4a','messy','#5a4a3a',shape='female_skinny',age=2,hollow=1.1,browA=.1)
T('drunk_one',M,'#d49a7c','#6a7a6a','messy','#7a5a3a','stubble',shape='male_fat',ruddy=1.6,nose=.4,bulb=1.4,hood=1,smile=.7)
T('drunk_two',M,'#cc9474','#5a4a3a','fringe','#4a3426','moustache',shape='male_skinny',ruddy=1.5,nose=.25,bulb=.9,hood=1.1,browA=.1)
T('child_noble',CF,'#f0ccb6','#4a7a9a','wavy','#d0a058',smile=.2,chin=-.05)
T('child_market',CM,'#8a5a3c','#3a2416','curly','#14100e',shape='male_kid_fat',smile=1,noseW=.3,lips=.2)
# ---- the story
P('story_oren',M,'#d8b08a','#6a5a3a','short','#6a5a4a','beard',hollow=.4,browA=.07,noseL=.08,hood=.3,age=1,len=.03)
P('story_oren_road',M,'#d8b08a','#6a5a3a','short','#6a5a4a','beard',hollow=.4,browA=.07,noseL=.08,hood=.3,age=1,len=.03)
P('story_hermit',EM,'#7a5a3e','#5aa8b0','long','#c8c4b8','full_beard',shape='male_elder_skinny',noseW=.25,browT=.6,smile=.4,cheek=.6)
P('story_xarathos',M,'#a89c94','#ff6a30','long','#2a2420',None,h=1.1,cheek=1.1,hollow=1,browA=-.13,brow=.8,len=.08,noseL=.1,chin=-.1,chinF=.004)
P('story_voraun',M,'#8a8490','#d8d8e0','short','#1a1a1e',None,h=1.08,hollow=1.2,cheek=.9,brow=1,browT=-.6,jaw=.06,len=.08,lips=-.5,smile=-.6)
P('story_vorgos',EM,'#b8b8c0','#e8f0ff','long','#c8c8d0','full_beard',shape='male_elder_skinny',h=1.12,hollow=1.1,noseL=.12,browA=-.08,browT=.5)
print(len(os.listdir(out)),'people')
