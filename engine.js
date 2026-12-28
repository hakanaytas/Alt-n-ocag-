const row=i=>Math.floor(i/7),col=i=>i%7,adj=(a,b)=>Math.abs(row(a)-row(b))+Math.abs(col(a)-col(b))===1
const cells=Array.from({length:49},(_,i)=>i)
class Mine{
 constructor(n){
  this.n=n;this.left=Math.max(22,24-Math.floor(n/6));this.gold=0;this.goal=Math.min(96,44+n*4)
  this.stock={pick:3,bomb:1,shuffle:2}
  this.a=cells.map(i=>({t:i===((n*3)%5+1)?-1:0}))
  this.mix()
 }
 get hero(){return this.a.findIndex(x=>x.t===-1)}
 get win(){return this.gold>=this.goal&&this.hero>=42}
 gem(){return Math.floor(Math.random()*(this.n<4?5:6))}
 mix(){
  do{
   for(let i of cells){
    let x=this.a[i];if(x.t===-1)continue
    do{x.t=this.gem()}while([1,7].some(d=>(d===1?col(i):row(i))>=2&&this.a[i-d].t===x.t&&this.a[i-2*d].t===x.t))
   }
  }while(!this.hint())
 }
 swap(i,j){[this.a[i],this.a[j]]=[this.a[j],this.a[i]]}
 matches(){
  let hit=new Set(),bonus=new Set()
  for(let d of [1,7])for(let i of cells){
   let k=d===1?col(i):row(i),t=this.a[i].t
   if(t<0||k>4||(k&&this.a[i-d].t===t))continue
   let len=1
   while(k+len<7&&this.a[i+d*len].t===t)len++
   if(len<3)continue
   for(let z=0;z<len;z++)hit.add(i+z*d)
   if(len>=4)for(let j of cells)if(len>=5?this.a[j].t===t:(d===1?row(i)===row(j):col(i)===col(j)))bonus.add(j)
  }
  for(let j of bonus)if(this.a[j].t>=0)hit.add(j)
  return [...hit]
 }
 hint(){
  let best=null,max=0,h=this.hero
  for(let i of cells)for(let j of [i+1,i+7]){
   if(j>=49||!adj(i,j)||this.a[i].t===this.a[j].t||i===h||j===h)continue
   this.swap(i,j);let m=this.matches();this.swap(i,j)
   let score=m.length+10*m.filter(k=>k>h&&col(k)===col(h)).length
   if(score>max){max=score;best=[i,j]}
  }
  return best
 }
 drop(hit){
  this.gold+=hit.length
  for(let c=0;c<7;c++){
   let to=c+42
   for(let i=to;i>=0;i-=7)if(!hit.includes(i)){this.a[to]=this.a[i];to-=7}
   for(;to>=0;to-=7)this.a[to]={t:this.gem()}
  }
 }
}
