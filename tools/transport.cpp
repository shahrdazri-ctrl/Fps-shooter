// Static diffuse visibility bake. Compile with a C++17 compiler, called from tools/transport.ts.
// Axis aligned building and furniture proxies, BVH, stratified samples. No renderer dependency.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <vector>
using namespace std;
struct V {
  float x,y,z;
  float axis(int i)const{return i==0?x:i==1?y:z;}
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
};
istream& operator>>(istream&s,V&v){return s>>v.x>>v.y>>v.z;}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V norm(V v){return v*(1.f/sqrtf(dot(v,v)+1.e-20f));}
struct Box{V a,b;};
struct Node{Box box;int left=-1,right=-1,start,count;};
struct Rect{V o,u,v,n;int x,y,w,h;};
struct Lamp{V p;float power;};
vector<Box> boxes;
vector<Node> nodes;
vector<Lamp> lamps;
int build(int l,int r){
  int i=nodes.size();nodes.emplace_back();
  V a{1e5,1e5,1e5},b=a*-1;
  for(int j=l;j<r;j++){
    auto &s=boxes[j];
    a={min(a.x,s.a.x),min(a.y,s.a.y),min(a.z,s.a.z)};
    b={max(b.x,s.b.x),max(b.y,s.b.y),max(b.z,s.b.z)};
  }
  nodes[i].box={a,b};nodes[i].start=l;nodes[i].count=r-l;
  if(r-l>5){
   V d=b-a;int k=d.x>d.y?(d.x>d.z?0:2):(d.y>d.z?1:2);
   int m=(l+r)/2;
   nth_element(boxes.begin()+l,boxes.begin()+m,boxes.begin()+r,[k](Box a,Box b){
    return (a.a+a.b).axis(k)<(b.a+b.b).axis(k);
   });
   int left=build(l,m),right=build(m,r);
   nodes[i].left=left;nodes[i].right=right;
  }
  return i;
}
inline bool intersects(const Box &b,V o,V inv,float range){
  V n=b.a-o,f=b.b-o;
  float ax=n.x*inv.x,bx=f.x*inv.x,ay=n.y*inv.y,by=f.y*inv.y,az=n.z*inv.z,bz=f.z*inv.z;
  float near=max(max(min(ax,bx),min(ay,by)),max(min(az,bz),.0001f));
  float far=min(min(max(ax,bx),max(ay,by)),min(max(az,bz),range));
  return near<=far;
}
inline bool blocked(V o,V d,float maxT){
 const V inv{1.f/(d.x+1e-12f),1.f/(d.y+1e-12f),1.f/(d.z+1e-12f)};
 int stack[64]={0},n=1;
 while(n>0){
  auto &node=nodes[stack[--n]];
  if(!intersects(node.box,o,inv,maxT))continue;
  if(node.left>=0){stack[n++]=node.left;stack[n++]=node.right;}
  else for(int i=node.start;i<node.start+node.count;i++)if(intersects(boxes[i],o,inv,maxT))return true;
 }
 return false;
}
unsigned char quantize(float v){return (unsigned char)roundf(255*clamp(v,0.f,1.f));}
int main(){
 int width,height,pad,n,rects,samples;
 cin>>width>>height>>pad>>samples>>n;
 boxes.resize(n);for(auto& b:boxes)cin>>b.a>>b.b;
 cin>>n;lamps.resize(n);for(auto& l:lamps)cin>>l.p>>l.power;
 cin>>rects;vector<Rect> faces(rects);
 for(auto& f:faces)cin>>f.x>>f.y>>f.w>>f.h>>f.o>>f.u>>f.v>>f.n;
 if(!cin)return 1;
 build(0,boxes.size());
 vector<unsigned char> data(width*height*4);
 const V east=norm({.936f,.671f,-.043f});
 const V sun=norm({-.79f,.68f,.47f});
 #pragma omp parallel for schedule(dynamic,1)
 for(int index=0;index<rects;index++){
  const auto&f=faces[index];
  unsigned seed=12177+index*9587;
  auto randSigned=[&](){seed=seed*1664525U+1013904223U;return (seed>>8)*(2.f/16777216.f)-1;};
  auto random3=[&](){return V{randSigned(),randSigned(),randSigned()};};
  for(int y=0;y<f.h;y++)for(int x=0;x<f.w;x++){
   V o=f.o+f.u*((x+.5f)/f.w)+f.v*((y+.5f)/f.h)+f.n*.012f;
   int k=((f.y+y)*width+f.x+x)*4;
   float glow=0,ambient=0,sky=0,day=0;
   for(auto&l:lamps){
    V d=l.p-o;
    float power=dot(d,d);
    if(power>36||dot(f.n,d)<=0)continue;
    const int n=power<8?12:3;
    float light=0;
    for(int j=0;j<n;j++){
     V dir=d+random3()*.116f;
     if(!blocked(o,dir,.963f))light+=max(.0f,dot(f.n,norm(dir)));
    }
    glow+=l.power*3.04f*light/n/(.93f+power);
   }
   // Art-directed bank of light coming back from the facing facade.
   // Keep the direction coherent within the room. Test full visibility.
   const bool watch=o.x>16.3f&&o.x<23.f&&o.z>-4.59f&&o.z<7.74f;
   // The open court receives a second, directional bank from above
   // the opposite roof. Match the projection used for indirect light.
   const bool court=abs(o.x)<4.97f&&abs(o.z)<4.566f;
   V key=court?norm({.96f,.444f,.81f}):watch?east:sun;
   const float exposure=dot(f.n,key);
   for(int j=0;j<samples;j++){
    const float z=(j+.5f)/samples*2-1,r=sqrtf(max(0.f,1.f-z*z)),t=j*2.3999632f+randSigned()*.14f;
    // Cosine distribution from normalized sum of normal and a uniform sphere point.
    V d=norm(f.n+V{r*cosf(t),z,r*sinf(t)});
    if(!blocked(o,d,.47f)){
     ambient++;
     if(!blocked(o,d,20.f))sky+=max(.12f,1.f+d.y);
    }
    if(exposure>0&&j<12&&!blocked(o,key+random3()*(court?.012f:watch?.014f:.054f),23))day+=exposure;
   }
   data[k]=quantize(sqrtf(glow*.27f));
   data[k+1]=quantize(sqrtf(sky/samples*.65f));
   data[k+2]=quantize(ambient/samples);
   data[k+3]=quantize(day/12.f);
  }
  for(int y=-pad;y<f.h+pad;y++)for(int x=-pad;x<f.w+pad;x++){
   if(y>=0&&y<f.h&&x>=0&&x<f.w)continue;
   int i=((f.y+y)*width+f.x+x)*4;
   int j=((f.y+clamp(y,0,f.h-1))*width+f.x+clamp(x,0,f.w-1))*4;
   for(int c=0;c<4;c++)data[i+c]=data[j+c];
  }
 }
 fwrite(data.data(),1,data.size(),stdout);
}
