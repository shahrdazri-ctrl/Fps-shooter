export const dt=1/120
export const tune={height:[1.8,1.24,.70],eye:[1.62,1.07,.52],radius:.32,walk:3.55,run:6.25,crawl:1.21,accel:29,brake:36,gravity:18,jump:5.55,slide:.54,drag:1.38,dive:4.45,step:.21,fov:70}
export const guns=[
 {name:'Kestrel 35',type:'CARBINE',mag:35,res:140,rpm:720,ads:.196,damage:27,reload:1.73,insert:1.12,kick:.017,spread:.041,auto:true},
 {name:'Morrow 5',type:'BOLT ACTION',mag:5,res:30,rpm:57,ads:.385,damage:112,reload:2.4,insert:1.63,kick:.081,spread:.075,auto:false},
 {name:'Lark 12',type:'PISTOL',mag:12,res:60,rpm:405,ads:.147,damage:39,reload:1.31,insert:.82,kick:.033,spread:.032,auto:false}
]
export const rules={size:6,limit:50,seconds:360,hp:100,respawn:2.3,regenDelay:3.2,regen:35}
export const K={fire:1,aim:2,run:4,jump:8,low:16,prone:32,reload:64,throw:128,slide:256,dive:512}
export type Input=Readonly<{seq:number,x:number,z:number,yaw:number,pitch:number,held:number,press:number,slot:number}>
export const idle:Input={seq:0,x:0,z:0,yaw:0,pitch:0,held:0,press:0,slot:-1}
