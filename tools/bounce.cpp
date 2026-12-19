// A deterministic, one diffuse bounce path integral over the static triangle soup.
// g++ -std=c++17 -O3 -fopenmp tools/bounce.cpp. See tools/bake.ts for stream layout.
#include <algorithm>
#include <cmath>
#include <iostream>
#include <cstdio>
#include <vector>
using namespace std;
struct V{
 float x,y,z;
 float operator[](int i)const{return i?i==1?y:z:x;}
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float k)const{return{x*k,y*k,z*k};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
};
istream& operator>>(istream&in,V&a){return in>>a.x>>a.y>>a.z;}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V unit(V v){return v*(1.f/sqrtf(dot(v,v)+1.e-23f));}
V low(V a,V b){return{min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V high(V a,V b){return{max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
const V infinity{1e8f,1e8f,1e8f};
struct B{
 V lo=infinity,hi=infinity*-1;
 void include(V p){lo=low(lo,p);hi=high(hi,p);}
 void enclose(const B&b){include(b.lo);include(b.hi);}
 float area()const{V d=hi-lo;return d.x*d.y+d.y*d.z+d.z*d.x;}
 float near(V o,V inv,float end)const{
  V a=(lo-o)*inv,b=(hi-o)*inv,u=low(a,b),v=high(a,b);
  float t=max(max(.0003f,u.x),max(u.y,u.z));
  return t<=min(min(end,v.x),min(v.y,v.z))?t:1e9f;
 }
};
struct Triangle{
 V a,e,f,n,c,mid;
 float rho;
 B box;
};
struct Node{B box;int start=0,end=0,l=-1,r=-1;};
struct Lamp{V p,c;float power;};
struct Chart{int x,y,w,h;V o,u,v,n;};
vector<Triangle> surf;
vector<Node> nodes;
vector<Lamp> lamps;
int build(int l,int r,int depth=0){
 int id=nodes.size();nodes.emplace_back();
 Node node;node.start=l;node.end=r;
 B centers;
 for(int j=l;j<r;j++){node.box.enclose(surf[j].box);centers.include(surf[j].mid);}
 if(r-l>5&&depth<50){
  constexpr int K=12;
  float cost=(r-l)*node.box.area(),split=0;int axis=-1;
  for(int k=0;k<3;k++){
   const float x0=centers.lo[k],span=centers.hi[k]-x0;
   if(span<.0005f)continue;
   int count[K]={};B boxes[K];
   for(int i=l;i<r;i++){
    int s=clamp(int((surf[i].mid[k]-x0)*K/span),0,K-1);
    count[s]++;boxes[s].enclose(surf[i].box);
   }
   float left[K]={};B a,b;
   int n=0;
   for(int j=0;j<K;j++){
    if(count[j])a.enclose(boxes[j]);
    n+=count[j];left[j]=n*a.area();
   }
   n=0;
   for(int j=K-1;j>0;j--){
    if(count[j])b.enclose(boxes[j]);
    n+=count[j];
    float v=left[j-1]+n*b.area();
    if(v<cost){cost=v;split=x0+j*span/K;axis=k;}
   }
  }
  if(axis>=0){
   int m=partition(surf.begin()+l,surf.begin()+r,[&](const Triangle&t){return t.mid[axis]<split;})-surf.begin();
   if(l<m&&m<r){node.l=build(l,m,depth+1);node.r=build(m,r,depth+1);}
  }
 }
 nodes[id]=node;return id;
}
template<bool any=false> int hit(V o,V d,float&t){
 const V iv{1.f/(d.x+1e-17f),1.f/(d.y+1e-17f),1.f/(d.z+1e-17f)};
 int stack[64],s=0,result=-1;
 stack[s++]=0;
 while(s){
  const auto& node=nodes[stack[--s]];
  if(node.l>=0){
   float a=nodes[node.l].box.near(o,iv,t),b=nodes[node.r].box.near(o,iv,t);
   if(a<b){if(b<t)stack[s++]=node.r;if(a<t)stack[s++]=node.l;}
   else{if(a<t)stack[s++]=node.l;if(b<t)stack[s++]=node.r;}
   continue;
  }
  for(int j=node.start;j<node.end;j++){
   const auto& f=surf[j];
   if(any&&f.rho<0)continue;
   V h=cross(d,f.f);float div=dot(f.e,h);
   if(abs(div)<1e-9f)continue;
   V b=o-f.a;float u=dot(b,h)/div;
   if(u<0||u>1)continue;
   V q=cross(b,f.e);float v=dot(d,q)/div;
   if(v<0||u+v>1)continue;
   float z=dot(f.f,q)/div;
   if(z<=.001f||z>=t)continue;
   t=z;result=j;if(any)return j;
  }
 }
 return result;
}
bool open(V o,V d,float limit){return hit<true>(o,d,limit)<0;}
struct Stream{
 unsigned seed;
 float draw(){seed=seed*1664525u+1013904223u;return (seed>>8)*(1.f/16777216.f);}
 V sphere(float z,float a){float r=sqrtf(max(.0f,1-z*z));return{r*cosf(a),z,r*sinf(a)};}
 V direction(){float a=draw()*6.283185f;return sphere(draw()*2-1,a);}
};
const V sun=unit({-.79f,.68f,.47f}),solar{2.38f,1.9754f,1.4994f};
V sky(V d){return V{.72f,.828f,1.f}*(1.37f*max(.12f,1+d.y));}
// Incoming radiance. A miss contributes to a reflection but NEVER to a
// diffuse return, since escape directions are already in the direct map.
V incoming(V o,V d,Stream &rng,float&distance,bool reflect=false){
 int id=hit(o,d,distance);
 if(id<0)return reflect?sky(d):V{};
 auto& f=surf[id];
 if(f.rho<0)return f.c*2.13f;
 if(dot(f.n,d)>0){distance=-distance;return{};}
 V p=o+d*distance+f.n*.006f;
 V light{.024f,.027f,.035f};
 for(auto &l:lamps){
  V v=l.p-p;float ds=dot(v,v);
  if(ds>36||dot(v,f.n)<=0)continue;
  float scale=l.power*3.2f*dot(v,f.n)/(sqrtf(ds+.006f)*(.93f+ds));
  if(scale>.002f&&open(p,v,max(.0f,1-.24f/sqrtf(ds))))light=light+l.c*scale;
 }
 const bool court=abs(p.x)<4.97f&&abs(p.z)<4.566f;
 const V key=court?unit({.96f,.444f,.81f}):p.x>16.3f&&p.x<23.f&&p.z>-4.59f&&p.z<7.74f?unit({.936f,.671f,-.043f}):sun;
 const float exposure=dot(f.n,key);
 if(exposure>0&&open(p,key,30))light=light+solar*(exposure*(court?1.42f:key.x>0?2.39f:1.f));
 const V skyRay=unit(f.n+rng.direction());
 if(open(p,skyRay,25))light=light+sky(skyRay);
 return light*f.c*f.rho;
}
using Byte=unsigned char;
Byte pack(float v){return Byte(255.0f*clamp(v,.0f,1.f)+.5f);}
void encode(Byte *p,V b,float scale){
 for(int k=0;k<3;k++)p[k]=pack(sqrtf(b[k]*scale));
}
static V oct(float a,float b){
 V d{a,1-abs(a)-abs(b),b};
 const float u=clamp(-d.y,.0f,1.f);
 d.x+=a>=0?-u:u;d.z+=b>=0?-u:u;
 return unit(d);
}
int main(){
 int w,h,octSize,samples,n;
 cin>>w>>h>>octSize>>samples>>n;
 for(int j=0;j<n;j++){
  Triangle f;V b,c;cin>>f.a>>b>>c>>f.c>>f.rho;
  f.box.include(f.a);f.box.include(b);f.box.include(c);
  f.mid=(f.a+b+c)*(1.f/3);f.e=b-f.a;f.f=c-f.a;
  V a=cross(f.e,f.f);
  if(dot(a,a)<1e-17f)continue;
  f.n=unit(a);surf.push_back(f);
 }
 cin>>n;lamps.resize(n);for(auto &l:lamps)cin>>l.p>>l.c>>l.power;
 cin>>n;vector<Chart> charts(n);
 for(auto &f:charts)cin>>f.x>>f.y>>f.w>>f.h>>f.o>>f.u>>f.v>>f.n;
 if(!cin||surf.empty())return 1;
 build(0,surf.size());
 const int side=octSize-2,cols=49,rows=28*3,total=cols*rows,width=cols*octSize;
 vector<Byte> atlas(w*h*4),reflection(total*octSize*octSize*4),avg(total*3);
 #pragma omp parallel for schedule(dynamic,1)
 for(int i=0;i<n;i++){
  const auto &c=charts[i];
  Stream rng{14423u+237541u*i};
  for(int y=0;y<c.h;y++)for(int x=0;x<c.w;x++){
   V p=c.o+c.u*((x+.5f)/c.w)+c.v*((y+.5f)/c.h)+c.n*.018f;
   V v{};int valid=0;float a=rng.draw()*6.283185f;
   for(int j=0;j<samples;j++){
    V d=unit(c.n+rng.sphere(-1+2*(j+.5f)/samples,a+2.3999632f*j));
    float dist=30;
    V q=incoming(p,d,rng,dist);
    if(dist>0){v=v+q;valid++;}
   }
   Byte* dst=&atlas[4*((c.y+y)*w+c.x+x)];
   encode(dst,v*(1.f/max(1,valid)),.5f);dst[3]=pack(float(valid)/samples);
  }
  for(int y=-1;y<=c.h;y++)for(int x=-1;x<=c.w;x++){
   if(x>=0&&y>=0&&x<c.w&&y<c.h)continue;
   int src=4*((c.y+clamp(y,0,c.h-1))*w+c.x+clamp(x,0,c.w-1));
   int dst=4*((c.y+y)*w+c.x+x);
   copy_n(&atlas[src],4,&atlas[dst]);
  }
 }
 #pragma omp parallel for schedule(dynamic,16)
 for(int i=0;i<total;i++){
  Stream rng{282472u+unsigned(i)*37547u};
  V o{i%cols-23.97f,.4f+i/(28*cols)*1.21f,(i/cols)%28-13.96f};
  int base=(i/cols*width+i%cols)*octSize;
  V sum{};int back=0;
  for(int y=0;y<side;y++)for(int x=0;x<side;x++){
   V d=oct(2*(x+.5f)/side-1,2*(y+.5f)/side-1);
   float range=30;
   V color=incoming(o,d,rng,range,true);
   if(range<0)back++;
   Byte* dst=&reflection[4*(base+(y+1)*width+x+1)];
   encode(dst,color,.25f);dst[3]=pack(range/5.f);
  }
  // Uniform solid-angle integral for moving objects. Keep it separate from
  // the octahedral parameterization, which has non-uniform solid angles.
  for(int k=0;k<96;k++){
   V d=rng.sphere(-1+2*(k+.5f)/96,2.3999632f*k);
   float t=30;sum=sum+incoming(o,d,rng,t,true);
  }
  for(int k=0;k<3;k++)avg[i*3+k]=pack(sum[k]/96);
  for(int y=0;y<octSize;y++)for(int x=0;x<octSize;x++){
   int dst=4*(base+y*width+x);
   if(back>side*side*.33f){reflection[dst+3]=0;continue;}
   bool a=x==0||x==octSize-1,b=y==0||y==octSize-1;
   if(!a&&!b)continue;
   int u=clamp(b?octSize-1-x:x,1,side),v=clamp(a?octSize-1-y:y,1,side);
   copy_n(&reflection[4*(base+v*width+u)],4,&reflection[dst]);
  }
 }
 for(auto* a:{&atlas,&reflection,&avg})fwrite(a->data(),1,a->size(),stdout);
}
