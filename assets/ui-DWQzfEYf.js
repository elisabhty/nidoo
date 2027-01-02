const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./traduits-D9Z19nqm.js","./texte-Dd2msRdv.js","./etranger-CcZoFmkG.js","./agendaLu-SEWglmTs.js","./vieilIphone-BS7vOJty.js","./vieilIphone-BV0KrFvd.css","./boutonGuide-BcafXzme.js","./recette-CdSJIRNl.js","./facture-BqnRz0_G.js","./lien-D3qRl_mX.js","./evenement-CmsA-_bl.js","./ticket-KDZkW-Dy.js","./search-Dvl2z5ve.js","./lecteur-CfnmymD7.js","./envie-DGCUW81Q.js","./lectureLangue-BHv58-rS.js","./lexique-CC8FrNdG.js","./teleHls-B7DZ8tDP.js","./vignette-dWm_TpMg.js","./filtres-CXj95liR.js"])))=>i.map(i=>d[i]);
import{O as fl,b as K,j as P,r as S,a1 as Ct,aN as Lc,ep as Bc,cO as Nc,a2 as Ic,bs as $c,U as gl,bm as vl,N as os,aG as vt,cU as bl,cT as yl,gc as zc,gd as Mr,eq as vi,bf as bi,cW as Ha,ge as Uc,bg as Vc,bb as Hc,eg as Gc,cY as Qc,a6 as Wc,gf as Kc,gg as Jc,a5 as Yc,g as Oe,c1 as yi,R as Xc,bc as Zc,aY as ed,Q as wl,aH as Mn,a8 as _l,d5 as td,aw as rd,aM as Ln,_ as ql,gh as sd,ab as ad,X as nd}from"./vieilIphone-BS7vOJty.js";import{q as _t,d as qe,z as ke,D as ma,t as fa,am as id,al as od,an as wi,ar as ld,aB as _i,u as hs,s as ud,aV as cd,aW as dd,aX as jl,v as pd,a as oa,B as Pl,aO as hd,aY as md,aR as fd,K as gd,ae as vd,S as bd,aD as yd,I as wd,T as _d}from"./boutonGuide-BcafXzme.js";import{$ as Sl,g as qd,O as jd,i as Cl,h as Pd,v as Us,J as El,w as Sd,u as Cd,l as xl,L as Ed,X as xd,c as ce,a0 as kl,k as Fs,a1 as ga,a2 as qi,p as ji,a3 as kd,a4 as Pi,a5 as Si,D as va}from"./agendaLu-SEWglmTs.js";import{S as Ad}from"./search-Dvl2z5ve.js";/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Al={name:"circle-exclamation-point",size:24,node:[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]],aliases:["alert-circle","circle-alert"]};Al.node;const Td=fl(Al);/**
 * @license lucide-react v1.73.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Tl={name:"house",size:24,node:[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],aliases:["home"]};Tl.node;const Rd=fl(Tl);var Bn={};(function t(e,r,s,a){var n=!!(e.Worker&&e.Blob&&e.Promise&&e.OffscreenCanvas&&e.OffscreenCanvasRenderingContext2D&&e.HTMLCanvasElement&&e.HTMLCanvasElement.prototype.transferControlToOffscreen&&e.URL&&e.URL.createObjectURL),i=typeof Path2D=="function"&&typeof DOMMatrix=="function",o=function(){if(!e.OffscreenCanvas)return!1;try{var m=new OffscreenCanvas(1,1),g=m.getContext("2d");g.fillRect(0,0,1,1);var _=m.transferToImageBitmap();g.createPattern(_,"no-repeat")}catch{return!1}return!0}();function l(){}function c(m){var g=r.exports.Promise,_=g!==void 0?g:e.Promise;return typeof _=="function"?new _(m):(m(l,l),null)}var p=function(m,g){return{transform:function(_){if(m)return _;if(g.has(_))return g.get(_);var q=new OffscreenCanvas(_.width,_.height),x=q.getContext("2d");return x.drawImage(_,0,0),g.set(_,q),q},clear:function(){g.clear()}}}(o,new Map),f=function(){var m=Math.floor(16.666666666666668),g,_,q={},x=0;return typeof requestAnimationFrame=="function"&&typeof cancelAnimationFrame=="function"?(g=function(D){var B=Math.random();return q[B]=requestAnimationFrame(function $(O){x===O||x+m-1<O?(x=O,delete q[B],D()):q[B]=requestAnimationFrame($)}),B},_=function(D){q[D]&&cancelAnimationFrame(q[D])}):(g=function(D){return setTimeout(D,m)},_=function(D){return clearTimeout(D)}),{frame:g,cancel:_}}(),v=function(){var m,g,_={};function q(x){function D(B,$){x.postMessage({options:B||{},callback:$})}x.init=function($){var O=$.transferControlToOffscreen();x.postMessage({canvas:O},[O])},x.fire=function($,O,M){if(g)return D($,null),g;var F=Math.random().toString(36).slice(2);return g=c(function(V){function G(J){J.data.callback===F&&(delete _[F],x.removeEventListener("message",G),g=null,p.clear(),M(),V())}x.addEventListener("message",G),D($,F),_[F]=G.bind(null,{data:{callback:F}})}),g},x.reset=function(){x.postMessage({reset:!0});for(var $ in _)_[$](),delete _[$]}}return function(){if(m)return m;if(!s&&n){var x=["var CONFETTI, SIZE = {}, module = {};","("+t.toString()+")(this, module, true, SIZE);","onmessage = function(msg) {","  if (msg.data.options) {","    CONFETTI(msg.data.options).then(function () {","      if (msg.data.callback) {","        postMessage({ callback: msg.data.callback });","      }","    });","  } else if (msg.data.reset) {","    CONFETTI && CONFETTI.reset();","  } else if (msg.data.resize) {","    SIZE.width = msg.data.resize.width;","    SIZE.height = msg.data.resize.height;","  } else if (msg.data.canvas) {","    SIZE.width = msg.data.canvas.width;","    SIZE.height = msg.data.canvas.height;","    CONFETTI = module.exports.create(msg.data.canvas);","  }","}"].join(`
`);try{m=new Worker(URL.createObjectURL(new Blob([x])))}catch(D){return typeof console<"u"&&typeof console.warn=="function"&&console.warn("🎊 Could not load worker",D),null}q(m)}return m}}(),b={particleCount:50,angle:90,spread:45,startVelocity:45,decay:.9,gravity:1,drift:0,ticks:200,x:.5,y:.5,shapes:["square","circle"],zIndex:100,colors:["#26ccff","#a25afd","#ff5e7e","#88ff5a","#fcff42","#ffa62d","#ff36ff"],disableForReducedMotion:!1,scalar:1};function w(m,g){return g?g(m):m}function y(m){return m!=null}function j(m,g,_){return w(m&&y(m[g])?m[g]:b[g],_)}function C(m){return m<0?0:Math.floor(m)}function A(m,g){return Math.floor(Math.random()*(g-m))+m}function k(m){return parseInt(m,16)}function N(m){return m.map(I)}function I(m){var g=String(m).replace(/[^0-9a-f]/gi,"");return g.length<6&&(g=g[0]+g[0]+g[1]+g[1]+g[2]+g[2]),{r:k(g.substring(0,2)),g:k(g.substring(2,4)),b:k(g.substring(4,6))}}function U(m){var g=j(m,"origin",Object);return g.x=j(g,"x",Number),g.y=j(g,"y",Number),g}function H(m){m.width=document.documentElement.clientWidth,m.height=document.documentElement.clientHeight}function te(m){var g=m.getBoundingClientRect();m.width=g.width,m.height=g.height}function ee(m){var g=document.createElement("canvas");return g.style.position="fixed",g.style.top="0px",g.style.left="0px",g.style.pointerEvents="none",g.style.zIndex=m,g}function ne(m,g,_,q,x,D,B,$,O){m.save(),m.translate(g,_),m.rotate(D),m.scale(q,x),m.arc(0,0,1,B,$,O),m.restore()}function we(m){var g=m.angle*(Math.PI/180),_=m.spread*(Math.PI/180);return{x:m.x,y:m.y,wobble:Math.random()*10,wobbleSpeed:Math.min(.11,Math.random()*.1+.05),velocity:m.startVelocity*.5+Math.random()*m.startVelocity,angle2D:-g+(.5*_-Math.random()*_),tiltAngle:(Math.random()*(.75-.25)+.25)*Math.PI,color:m.color,shape:m.shape,tick:0,totalTicks:m.ticks,decay:m.decay,drift:m.drift,random:Math.random()+2,tiltSin:0,tiltCos:0,wobbleX:0,wobbleY:0,gravity:m.gravity*3,ovalScalar:.6,scalar:m.scalar,flat:m.flat}}function de(m,g){g.x+=Math.cos(g.angle2D)*g.velocity+g.drift,g.y+=Math.sin(g.angle2D)*g.velocity+g.gravity,g.velocity*=g.decay,g.flat?(g.wobble=0,g.wobbleX=g.x+10*g.scalar,g.wobbleY=g.y+10*g.scalar,g.tiltSin=0,g.tiltCos=0,g.random=1):(g.wobble+=g.wobbleSpeed,g.wobbleX=g.x+10*g.scalar*Math.cos(g.wobble),g.wobbleY=g.y+10*g.scalar*Math.sin(g.wobble),g.tiltAngle+=.1,g.tiltSin=Math.sin(g.tiltAngle),g.tiltCos=Math.cos(g.tiltAngle),g.random=Math.random()+2);var _=g.tick++/g.totalTicks,q=g.x+g.random*g.tiltCos,x=g.y+g.random*g.tiltSin,D=g.wobbleX+g.random*g.tiltCos,B=g.wobbleY+g.random*g.tiltSin;if(m.fillStyle="rgba("+g.color.r+", "+g.color.g+", "+g.color.b+", "+(1-_)+")",m.beginPath(),i&&g.shape.type==="path"&&typeof g.shape.path=="string"&&Array.isArray(g.shape.matrix))m.fill(u(g.shape.path,g.shape.matrix,g.x,g.y,Math.abs(D-q)*.1,Math.abs(B-x)*.1,Math.PI/10*g.wobble));else if(g.shape.type==="bitmap"){var $=Math.PI/10*g.wobble,O=Math.abs(D-q)*.1,M=Math.abs(B-x)*.1,F=g.shape.bitmap.width*g.scalar,V=g.shape.bitmap.height*g.scalar,G=new DOMMatrix([Math.cos($)*O,Math.sin($)*O,-Math.sin($)*M,Math.cos($)*M,g.x,g.y]);G.multiplySelf(new DOMMatrix(g.shape.matrix));var J=m.createPattern(p.transform(g.shape.bitmap),"no-repeat");J.setTransform(G),m.globalAlpha=1-_,m.fillStyle=J,m.fillRect(g.x-F/2,g.y-V/2,F,V),m.globalAlpha=1}else if(g.shape==="circle")m.ellipse?m.ellipse(g.x,g.y,Math.abs(D-q)*g.ovalScalar,Math.abs(B-x)*g.ovalScalar,Math.PI/10*g.wobble,0,2*Math.PI):ne(m,g.x,g.y,Math.abs(D-q)*g.ovalScalar,Math.abs(B-x)*g.ovalScalar,Math.PI/10*g.wobble,0,2*Math.PI);else if(g.shape==="star")for(var W=Math.PI/2*3,oe=4*g.scalar,re=8*g.scalar,pe=g.x,be=g.y,L=5,X=Math.PI/L;L--;)pe=g.x+Math.cos(W)*re,be=g.y+Math.sin(W)*re,m.lineTo(pe,be),W+=X,pe=g.x+Math.cos(W)*oe,be=g.y+Math.sin(W)*oe,m.lineTo(pe,be),W+=X;else m.moveTo(Math.floor(g.x),Math.floor(g.y)),m.lineTo(Math.floor(g.wobbleX),Math.floor(x)),m.lineTo(Math.floor(D),Math.floor(B)),m.lineTo(Math.floor(q),Math.floor(g.wobbleY));return m.closePath(),m.fill(),g.tick<g.totalTicks}function le(m,g,_,q,x){var D=g.slice(),B=m.getContext("2d"),$,O,M=c(function(F){function V(){$=O=null,B.clearRect(0,0,q.width,q.height),p.clear(),x(),F()}function G(){s&&!(q.width===a.width&&q.height===a.height)&&(q.width=m.width=a.width,q.height=m.height=a.height),!q.width&&!q.height&&(_(m),q.width=m.width,q.height=m.height),B.clearRect(0,0,q.width,q.height),D=D.filter(function(J){return de(B,J)}),D.length?$=f.frame(G):V()}$=f.frame(G),O=V});return{addFettis:function(F){return D=D.concat(F),M},canvas:m,promise:M,reset:function(){$&&f.cancel($),O&&O()}}}function he(m,g){var _=!m,q=!!j(g||{},"resize"),x=!1,D=j(g,"disableForReducedMotion",Boolean),B=n&&!!j(g||{},"useWorker"),$=B?v():null,O=_?H:te,M=m&&$?!!m.__confetti_initialized:!1,F=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion)").matches,V;function G(W,oe,re){for(var pe=j(W,"particleCount",C),be=j(W,"angle",Number),L=j(W,"spread",Number),X=j(W,"startVelocity",Number),me=j(W,"decay",Number),ue=j(W,"gravity",Number),ae=j(W,"drift",Number),fe=j(W,"colors",N),ut=j(W,"ticks",Number),Ze=j(W,"shapes"),Ge=j(W,"scalar"),je=!!j(W,"flat"),et=U(W),ct=pe,De=[],tt=m.width*et.x,ze=m.height*et.y;ct--;)De.push(we({x:tt,y:ze,angle:be,spread:L,startVelocity:X,color:fe[ct%fe.length],shape:Ze[A(0,Ze.length)],ticks:ut,decay:me,gravity:ue,drift:ae,scalar:Ge,flat:je}));return V?V.addFettis(De):(V=le(m,De,O,oe,re),V.promise)}function J(W){var oe=D||j(W,"disableForReducedMotion",Boolean),re=j(W,"zIndex",Number);if(oe&&F)return c(function(X){X()});_&&V?m=V.canvas:_&&!m&&(m=ee(re),document.body.appendChild(m)),q&&!M&&O(m);var pe={width:m.width,height:m.height};$&&!M&&$.init(m),M=!0,$&&(m.__confetti_initialized=!0);function be(){if($){var X={getBoundingClientRect:function(){if(!_)return m.getBoundingClientRect()}};O(X),$.postMessage({resize:{width:X.width,height:X.height}});return}pe.width=pe.height=null}function L(){V=null,q&&(x=!1,e.removeEventListener("resize",be)),_&&m&&(document.body.contains(m)&&document.body.removeChild(m),m=null,M=!1)}return q&&!x&&(x=!0,e.addEventListener("resize",be,!1)),$?$.fire(W,pe,L):G(W,pe,L)}return J.reset=function(){$&&$.reset(),V&&V.reset()},J}var Se;function ve(){return Se||(Se=he(null,{useWorker:!0,resize:!0})),Se}function u(m,g,_,q,x,D,B){var $=new Path2D(m),O=new Path2D;O.addPath($,new DOMMatrix(g));var M=new Path2D;return M.addPath(O,new DOMMatrix([Math.cos(B)*x,Math.sin(B)*x,-Math.sin(B)*D,Math.cos(B)*D,_,q])),M}function d(m){if(!i)throw new Error("path confetti are not supported in this browser");var g,_;typeof m=="string"?g=m:(g=m.path,_=m.matrix);var q=new Path2D(g),x=document.createElement("canvas"),D=x.getContext("2d");if(!_){for(var B=1e3,$=B,O=B,M=0,F=0,V,G,J=0;J<B;J+=2)for(var W=0;W<B;W+=2)D.isPointInPath(q,J,W,"nonzero")&&($=Math.min($,J),O=Math.min(O,W),M=Math.max(M,J),F=Math.max(F,W));V=M-$,G=F-O;var oe=10,re=Math.min(oe/V,oe/G);_=[re,0,0,re,-Math.round(V/2+$)*re,-Math.round(G/2+O)*re]}return{type:"path",path:g,matrix:_}}function h(m){var g,_=1,q="#000000",x='"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", "EmojiOne Color", "Android Emoji", "Twemoji Mozilla", "system emoji", sans-serif';typeof m=="string"?g=m:(g=m.text,_="scalar"in m?m.scalar:_,x="fontFamily"in m?m.fontFamily:x,q="color"in m?m.color:q);var D=10*_,B=""+D+"px "+x,$=new OffscreenCanvas(D,D),O=$.getContext("2d");O.font=B;var M=O.measureText(g),F=Math.ceil(M.actualBoundingBoxRight+M.actualBoundingBoxLeft),V=Math.ceil(M.actualBoundingBoxAscent+M.actualBoundingBoxDescent),G=2,J=M.actualBoundingBoxLeft+G,W=M.actualBoundingBoxAscent+G;F+=G+G,V+=G+G,$=new OffscreenCanvas(F,V),O=$.getContext("2d"),O.font=B,O.fillStyle=q,O.fillText(g,J,W);var oe=1/_;return{type:"bitmap",bitmap:$.transferToImageBitmap(),matrix:[oe,0,0,oe,-F*oe/2,-V*oe/2]}}r.exports=function(){return ve().apply(this,arguments)},r.exports.reset=function(){ve().reset()},r.exports.create=he,r.exports.shapeFromPath=d,r.exports.shapeFromText=h})(function(){return typeof window<"u"?window:typeof self<"u"?self:this||{}}(),Bn,!1);const Rl=Bn.exports;Bn.exports.create;const ls=["#FFC94D","#FF8FB1","#A98BFF","#7A5AE0","#6FD3A8","#FFFFFF"],Xe=()=>typeof window>"u"||window.matchMedia("(prefers-reduced-motion: reduce)").matches,Ga=()=>typeof window>"u"?1:Math.min(3,Math.max(1,window.devicePixelRatio||1)),Ci=t=>t>=1?1:Math.max(0,Math.min(1,t/.4));let Lr=null,Dt=null;function ot(){if(!Lr||!Dt){const a=document.createElement("canvas");a.setAttribute("aria-hidden","true"),a.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000",document.body.appendChild(a);const n=a.getContext("2d"),i=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,"globalAlpha"),o=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,"fillStyle");n&&(i!=null&&i.set)&&i.get&&(o!=null&&o.set)&&o.get&&(Object.defineProperty(n,"globalAlpha",{configurable:!0,get(){return i.get.call(this)},set(l){i.set.call(this,Ci(l))}}),Object.defineProperty(n,"fillStyle",{configurable:!0,get(){return o.get.call(this)},set(l){o.set.call(this,typeof l=="string"?l.replace(/^rgba\((\d+), (\d+), (\d+), ([-+.\deE]+)\)$/,(c,p,f,v,b)=>`rgba(${p}, ${f}, ${v}, ${Ci(Number(b))})`):l)}})),Dt=a,Lr=Rl.create(a,{resize:!1,useWorker:!1})}const t=Ga(),e=Math.round(window.innerWidth*t),r=Math.round(window.innerHeight*t);(Dt.width!==e||Dt.height!==r)&&(Lr.reset(),Dt.width=e,Dt.height=r);const s=Lr;return a=>void s({...a,scalar:(a.scalar??1)*t,startVelocity:(a.startVelocity??45)*t,gravity:(a.gravity??1)*t,drift:(a.drift??0)*t})}function us(t,e=.5,r=.45){if(!t)return{x:e,y:r};const s=t instanceof Element?t.getBoundingClientRect():t;return{x:(s.left+s.width/2)/window.innerWidth,y:(s.top+s.height/2)/window.innerHeight}}const ms=new Map;function fr(t,e){const r=`${t}|${e}|${Ga()}`;if(!ms.has(r))try{ms.set(r,Rl.shapeFromText({text:t,scalar:e*Ga()}))}catch{ms.set(r,null)}return ms.get(r)??null}function B0(t){Xe()||ot()({particleCount:16,spread:75,startVelocity:17,ticks:70,gravity:.85,scalar:.7,decay:.9,origin:us(t),colors:ls,shapes:["circle","star"]})}function N0(t){Xe()||ot()({particleCount:34,spread:88,startVelocity:23,ticks:95,gravity:.9,scalar:.82,decay:.9,origin:us(t),colors:ls,shapes:["circle","square"]})}const Od={heureux:{emojis:["☀️","✨","😄"],tir:{spread:75,startVelocity:22,gravity:.7,ticks:110}},serein:{emojis:["🍃","🌿","🫧"],tir:{spread:100,startVelocity:9,gravity:.22,drift:.4,ticks:170}},motive:{emojis:["⚡","🔥","💪"],tir:{spread:55,startVelocity:28,gravity:.9,ticks:100}},fete:{emojis:["🎉","🎊","🥳"],tir:{spread:90,startVelocity:25,gravity:.75,ticks:120}},fatigue:{emojis:["💤","😴","🌙"],tir:{spread:40,startVelocity:7,gravity:-.18,drift:.25,ticks:160,angle:90}},stresse:{emojis:["💦","😬","🌀"],tir:{spread:140,startVelocity:16,gravity:.8,ticks:90}},nostalgique:{emojis:["🍂","💭","📷"],tir:{spread:80,startVelocity:10,gravity:.35,drift:-.4,ticks:170}},triste:{emojis:["🌧️","💧","☁️"],tir:{spread:50,startVelocity:5,gravity:.9,ticks:120,angle:270}}};function I0(t,e,r=7){if(Xe())return;const s=Od[e];if(!s)return Ol(t,r);const a=s.emojis.map(n=>fr(n,1.7)).filter(n=>!!n);ot()({particleCount:r,decay:.92,scalar:1.7,flat:!0,origin:us(t),...s.tir,shapes:a.length?a:["circle"]})}function Ol(t,e=9,r=20){if(Xe())return;const s=fr("💗",1.5);ot()({particleCount:e,spread:60,startVelocity:r,ticks:90,gravity:.55,scalar:1.5,decay:.92,flat:!0,origin:us(t),shapes:s?[s]:["circle"],colors:["#FF6F9C"]})}function $0(t){if(Xe())return;const e=us(t),r=ot();r({particleCount:14,spread:360,startVelocity:8,ticks:58,gravity:.3,decay:.89,scalar:.62,flat:!0,origin:e,shapes:["circle"],colors:["#FF6F9C","#FFA3BE","#A98BFF","#FFC94D","#7A5AE0"]});const s=fr("💗",1.5);r({particleCount:5,spread:60,startVelocity:12,ticks:90,gravity:.55,scalar:1.5,decay:.92,flat:!0,origin:e,shapes:s?[s]:["circle"],colors:["#FF6F9C"]})}function z0(){if(Xe())return;const t=ot(),e={particleCount:55,spread:62,startVelocity:52,ticks:220,gravity:1,scalar:.95,colors:ls};t({...e,angle:60,origin:{x:0,y:.8}}),t({...e,angle:120,origin:{x:1,y:.8}});const r=fr("✨",1.6);r&&window.setTimeout(()=>t({particleCount:12,spread:100,startVelocity:30,ticks:140,scalar:1.6,flat:!0,shapes:[r],origin:{x:.5,y:.4}}),180)}function U0(){const t=Dt,e=Lr;if(!(t!=null&&t.animate)||!e)return;const r=t.animate([{opacity:1},{opacity:0}],{duration:180,fill:"forwards"});r.onfinish=()=>(e.reset(),r.cancel())}function V0(){if(Xe())return;const t=ot(),e={particleCount:22,spread:55,startVelocity:36,ticks:170,gravity:.9,scalar:.8,colors:ls};t({...e,angle:62,origin:{x:0,y:.72}}),t({...e,angle:118,origin:{x:1,y:.72}})}function H0(t){if(Xe()||!t)return;const e=t.getBoundingClientRect(),r={x:(e.left+e.width/2)/window.innerWidth,y:(e.top+e.height*.12)/window.innerHeight},s={ticks:170,gravity:.85,scalar:.78,colors:ls,origin:r},a=ot();a({...s,particleCount:26,spread:62,startVelocity:27,angle:68}),a({...s,particleCount:26,spread:62,startVelocity:27,angle:112})}function G0(t,e){if(Xe()||!t||!t.animate)return;const r=t.getBoundingClientRect();if(!r.width||!r.height)return;const s=URL.createObjectURL(e),a=document.createElement("div");a.setAttribute("aria-hidden","true");const n=getComputedStyle(t).borderRadius||"22px";a.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:2147482990;pointer-events:none;border-radius:${n};overflow:hidden;background:#fff center/cover no-repeat;box-shadow:0 0 0 6px #fff,0 18px 36px -14px rgba(36,16,110,.5);will-change:transform`,a.style.backgroundImage=`url("${s}")`,document.body.appendChild(a),t.style.visibility="hidden";const i=-(r.top+r.height+80),o=a.animate([{transform:"translateY(0) scale(1) rotate(0deg)",offset:0},{transform:"translateY(12px) scale(1.06, .86) rotate(0deg)",offset:.16,easing:"cubic-bezier(.3,0,.2,1.4)"},{transform:"translateY(-22px) scale(.94, 1.1) rotate(-4deg)",offset:.3,easing:"cubic-bezier(.5,0,.9,.5)"},{transform:`translateY(${i*.45}px) scale(.74) rotate(5deg)`,offset:.62,easing:"cubic-bezier(.4,0,1,1)"},{transform:`translateY(${i}px) scale(.4) rotate(-8deg)`,offset:1}],{duration:1150,fill:"forwards"}),l=fr("✨",1.15),c=(f,v)=>window.setTimeout(()=>{const b=a.getBoundingClientRect();ot()({particleCount:v,angle:270,spread:55,startVelocity:14,ticks:70,gravity:.45,decay:.9,scalar:1.15,flat:!0,origin:{x:(b.left+b.width/2)/window.innerWidth,y:Math.min(1,b.bottom/window.innerHeight)},shapes:l?[l,"circle"]:["circle"],colors:["#FFC94D","#A98BFF","#FFFFFF"]})},f);c(330,10),c(520,8),c(700,6);const p=()=>{var f;a.remove(),URL.revokeObjectURL(s),t.isConnected&&(t.style.visibility="",(f=t.animate)==null||f.call(t,[{opacity:0,transform:"scale(.94)"},{opacity:1,transform:"scale(1)"}],{duration:320,easing:"cubic-bezier(.3,1.3,.5,1)"}))};o.onfinish=p,o.oncancel=p}let Br=null;typeof window<"u"&&window.addEventListener("pointerdown",t=>{Br={x:t.clientX,y:t.clientY,t:performance.now()}},{capture:!0,passive:!0});const Wr=Xe;function Dd(){if(Xe())return;const t=Br&&performance.now()-Br.t<8e3,e=t?Br.x:window.innerWidth/2,r=t?Br.y:Math.min(window.innerHeight*.3,220),s={x:e/window.innerWidth,y:r/window.innerHeight};for(const[i,o]of[["0","#FFC94D"],["1","#A98BFF"]]){const l=document.createElement("div");l.setAttribute("aria-hidden","true"),l.style.cssText=`position:fixed;left:${e-30}px;top:${r-30}px;width:60px;height:60px;border-radius:50%;border:3px solid ${o};pointer-events:none;z-index:2147482999;box-shadow:0 0 18px ${o}`,document.body.appendChild(l),l.animate([{transform:"scale(.2)",opacity:.95},{transform:`scale(${i==="0"?1.9:2.6})`,opacity:0}],{duration:i==="0"?520:700,delay:i==="0"?0:90,easing:"cubic-bezier(.2,.8,.3,1)",fill:"both"}).onfinish=()=>l.remove()}const a=ot();a({particleCount:30,spread:360,startVelocity:23,ticks:95,gravity:.5,decay:.89,scalar:1.15,origin:s,colors:["#FFC94D","#FFE08A","#FF8FB1","#A98BFF","#FFFFFF"],shapes:["star"]});const n=fr("✨",1.6);n&&window.setTimeout(()=>a({particleCount:8,angle:90,spread:90,startVelocity:15,ticks:120,gravity:-.12,decay:.93,scalar:1.6,flat:!0,origin:s,shapes:[n]}),110)}const Fd={fait:"accueil/mochi-confettis",repos:"accueil/mochi-rire",dort:"accueil/mochi-dort",note:"accueil/mochi-crayon",ici:"accueil/mochi-ami",photo:"mochi-photo",cherche:"accueil/mochi-sursaute",chut:"accueil/mochi-oreille",coeur:"accueil/mochi-coeur",idee:"accueil/mochi-etoile",attend:"accueil/mochi-sablier",biscuit:"accueil/mochi-biscuit",lettre:"accueil/mochi-enveloppe",chef:"panda-regal-fin",gateau:"mochi-gateau"};function Dl({pose:t,taille:e=148}){const[r,s]=S.useState(0);return P("span",{className:"mochi-la",style:{"--mochi":`${e}px`},children:P("button",{type:"button","data-saute":r>0||void 0,"aria-label":"Caresser Mochi",onClick:a=>{Ct(),Ol(a.currentTarget,7),Lc("geste-calin",.5),s(n=>n+1)},children:P("img",{src:`./art/${Fd[t]}.webp`,alt:"",draggable:!1})},r)})}function Q0({pose:t,titre:e,texte:r,petit:s=!1,className:a="",children:n}){return K("div",{role:"status",className:`mochi-vide ${a}`,"data-petit":s||void 0,children:[P(Dl,{pose:t,taille:s?96:148}),e&&P("p",{className:`font-rond ${s?"text-titre3":"text-titre2"} text-encre [text-wrap:balance]`,children:e}),r&&P("p",{className:`${e?"mt-1":""} max-w-[290px] text-sous text-brume [text-wrap:balance]`,children:r}),n]})}const Md=t=>!!t&&t!=="none",Ei=t=>t.position!=="static"||[t.transform,t.translate,t.scale,t.rotate,t.filter,t.backdropFilter,t.perspective].some(Md)||/transform|translate|scale|rotate|filter|perspective/.test(t.willChange??"")||/paint|layout|strict|content/.test(t.contain??"");function Ld(t,e,r){const s=i=>/(auto|scroll)/.test(e(i).overflowY)||i.classList.contains("nidoo-scroll-verrouille");let a=!1,n;for(let i=(t==null?void 0:t.parentElement)??null;i&&i!==r;i=i.parentElement){const o=e(i);if(s(i)){(a||Ei(o))&&(n=null);continue}if(o.position==="absolute"||o.position==="fixed")return n===void 0?null:n??i;Ei(o)&&(a=!0,n===null&&o.position!=="static"&&(n=i))}return n??null}const Bd="cubic-bezier(0.32, 0.72, 0, 1)",Nd=280,Id=460,$d=900;function Fl(t,e){const r=setTimeout(()=>{t.playState!=="finished"&&t.cancel()},e),s=()=>clearTimeout(r);return t.addEventListener("finish",s),t.addEventListener("cancel",s),t}function xi(t,e,r,s){var c;const a=performance.now();if(document.visibilityState==="hidden"||s&&a-s.glisse.depuis>$d)return null;const n=!!s&&Math.abs(s.glisse.a-r)<2,i=n?s.glisse.de:e,o=t.animate([{height:`${i}px`},{height:`${r}px`}],{duration:Nd,easing:Bd,fill:"backwards"}),l=(c=document.timeline)==null?void 0:c.currentTime;return s&&typeof l=="number"&&(o.startTime=l-(n?s.temps:0)),Fl(o,Id),o.addEventListener("finish",()=>{t.style.minHeight="1px",requestAnimationFrame(()=>t.style.removeProperty("min-height"))}),{anim:o,de:i,a:r,depuis:s?s.glisse.depuis:a}}function W0(){const t=e=>[...document.querySelectorAll(e)].some(r=>r.getClientRects().length>0);return t("[data-nidoo-sheet]")?"feuille":t("[data-nidoo-page]")?"page":null}let Ml=-1e9,Nn=-1e9;const K0=()=>{Ml=Nn=performance.now()},J0=()=>{Nn=performance.now()},ki=()=>performance.now()-Ml<700,zd=()=>performance.now()-Nn<700,Ud="nidoo-cache",Qa="etats";function Vd(){return new Promise((t,e)=>{const r=indexedDB.open(Ud,1);r.onupgradeneeded=()=>r.result.createObjectStore(Qa),r.onsuccess=()=>t(r.result),r.onerror=()=>e(r.error)})}async function In(t,e){const r=await Vd();try{return await new Promise((s,a)=>{const n=e(r.transaction(Qa,t).objectStore(Qa));n.onsuccess=()=>s(n.result),n.onerror=()=>a(n.error)})}finally{r.close()}}async function Ll(t,e){try{const r=await In("readonly",s=>s.get(t));return r&&r.uid===e?r:null}catch{return null}}async function Bl(t,e,r){try{await In("readwrite",s=>s.put({at:Date.now(),uid:e,valeur:r},t))}catch{}}async function Wa(){try{await In("readwrite",t=>t.clear())}catch{}}function Ka(t){if(Array.isArray(t))return t.map(Ka);if(t&&typeof t=="object"){const e={};for(const[r,s]of Object.entries(t))e[r]=/_url$/.test(r)&&typeof s=="string"?null:Ka(s);return e}return t}const $n=t=>(t.visibilite??"famille")==="famille";function Hd(t,e){var r;return $n(t)||t.created_by===e||t.visibilite==="selection"&&!!((r=t.visible_par)!=null&&r.includes(e))}function Gd(t,e){if($n(t))return{visibilite:"famille",visible_par:[]};const r=[t.created_by,...t.visibilite==="selection"?t.visible_par??[]:[]].filter(s=>!!s&&s!==e);return{visibilite:r.length?"selection":"prive",visible_par:[...new Set(r)]}}function Y0(t,e){return Gd({...t,created_by:e},e)}const X0=(t,e)=>{if($n(t))return"Toute la maison";const r=t.visible_par.map(e).filter(Boolean);return t.visibilite==="prive"||!r.length?"Moi uniquement":r.length<=2?["Moi",...r].join(", "):`Moi et ${r.length} proches`};function Ja(t){var s,a;const e=t.match(/\bhttps?:\/\/[^\s<>"']+/i)??t.match(/(?:^|\s)((?:www\.[^\s<>"']+|(?:vm\.tiktok\.com|tiktok\.com|youtu\.be|(?:m\.)?youtube\.com|instagram\.com|maps\.app\.goo\.gl|maps\.apple\.com|goo\.gl|pin\.it|pinterest\.com|fb\.watch|bit\.ly|tinyurl\.com)(?=[:/?#\s]|$)[^\s<>"']*))/i);let r=((e==null?void 0:e[1])??(e==null?void 0:e[0])??"").trim().replace(/[.,;!?»]+$/,"");for(;r.endsWith(")")&&(((s=r.match(/\)/g))==null?void 0:s.length)??0)>(((a=r.match(/\(/g))==null?void 0:a.length)??0);)r=r.slice(0,-1).replace(/[.,;!?»]+$/,"");if(!r)return null;try{const n=new URL(/^https?:\/\//i.test(r)?r:`https://${r}`);return!["http:","https:"].includes(n.protocol)||!n.hostname.includes(".")||n.username||n.password||Sl(n.href)?null:n.href}catch{return null}}function Z0(t){const e=t.trim();if(Sl(e))return"";const r=Ja(e);return r&&(/^https?:\/\//i.test(e)||/^www\./i.test(e))?r:/^(?:[a-z\d-]+\.)+[a-z]{2,24}(?:\/\S*)?$/i.test(e)&&(/\//.test(e)||/\.(?:fr|com|net|org|eu|be|ch|ca|io|app|shop|paris|bzh|re)$/i.test(e))?Ja("https://"+e)??"":""}function ey(t){try{const e=new URL(t),r=e.hostname.toLowerCase();return r==="maps.app.goo.gl"||r==="maps.apple.com"||r==="maps.apple"||r==="goo.gl"&&e.pathname.startsWith("/maps")||/^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/.test(r)&&(r.startsWith("maps.")||/^\/maps(?:\/|$)/.test(e.pathname))}catch{return!1}}const Ya=["shared_url","shared_text","shared_title"];function Nl(t){for(const e of Ya)for(const r of t.getAll(e)){if(r.length>2e4)continue;const s=Ja(r);if(!s||s.length>2e3)continue;const a=new URL(s);if(!(a.username||a.password))return s}return null}function ty(t){const[e,r]=t.split("/");if(e!=="partage")return null;try{const s=Uint8Array.from(atob((r??"").replace(/-/g,"+").replace(/_/g,"/")),a=>a.charCodeAt(0));return Nl(new URLSearchParams({shared_url:new TextDecoder("utf-8",{fatal:!0}).decode(s)}))??""}catch{return""}}function ry(t){const e=t.searchParams;if(!Ya.some(s=>e.has(s)))return null;const r=Nl(e);return Ya.forEach(s=>e.delete(s)),{url:r,chemin:t.pathname+t.search+t.hash}}function Il(t,e=""){for(const r of[e,t])try{const s=new URL(r),a=s.hostname.toLowerCase();if(/(^|\.)tiktok\.com$/.test(a)){const i=s.pathname.match(/^\/(@[\w.-]*)\/(video|photo)\/(\d{15,})/),o=s.pathname.match(/^\/v\/(\d{15,})/);if(i)return`https://www.tiktok.com/${i[1]}/${i[2]}/${i[3]}`;if(o)return`https://www.tiktok.com/@/video/${o[1]}`}const n=/(^|\.)instagram\.com$/.test(a)&&s.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]{6,})/);if(n)return`https://www.instagram.com/${n[1]}/${n[2]}/`}catch{}return t}function sy(t){const e=t.replace(/^(www|m|vm|fr)\./,"").toLowerCase();return/(^|\.)tiktok\.com$/.test(e)?"TikTok":/(^|\.)instagram\.com$/.test(e)?"Instagram":/(^|\.)(youtube\.com|youtu\.be)$/.test(e)?"YouTube":/(^|\.)pinterest\./.test(e)?"Pinterest":e}const Qd=t=>t&&t.charAt(0).toUpperCase()+t.slice(1),Wd=/c\.?\s?à|cuill|pinc|filet|trait|noisette|pointe|zeste|poign|soupçon|\bqs\b|au goût|selon|\b(?:tbsp|tsp|cups?|oz)\b/i,Ai=/^\s*(?:[\d½¼¾/.,]+\s*|une?\s+)?(?:c\.?\s?à\s?(?:s|c|soupe|café)\.?|cuill[eè]res?(?:\s+à\s+(?:soupe|café))?|pinc[ée]es?|filets?|traits?|noisettes?|pointes?|zestes?|poign[ée]es?|soupçons?)\s*(?:de\s+|d['’]\s*)?/i;function ay(t){const e=[];for(const r of t.articles){let s=r.nom.replace(/\s*\([^)]*\)/g,"").replace(/\s+/g," ").trim(),a=r.qte.trim();if(Ai.test(s)&&(s=s.replace(Ai,"").trim(),a=""),Wd.test(a)&&(a=""),!s)continue;const n=!a&&/^\s*(\d|un\b|une\b|deux\b|trois\b|quatre\b|cinq\b|six\b|½|¼)/i.test(s)?qd(s):{nom:s,qte:a},i=jd(Qd(n.nom.replace(/^(?:de |d['’]|du |des )/i,"").trim())).slice(0,60);if(!i)continue;const o=e.find(l=>Cl(l.nom,i));if(o){o.qte=o.qte&&n.qte?Pd(o.qte,n.qte)??o.qte:o.qte||n.qte;continue}e.push({nom:i,qte:n.qte.slice(0,20)})}return e.slice(0,60)}const ny={lien:"Ce lien ne semble pas valide.",page:"Cette page ne se laisse pas lire, mais Nidoo garde le lien.",rien:"Nidoo garde le lien.",limite:"Limite d’import atteinte. Réessaie plus tard.",reseau:"Vérifie ta connexion et réessaie.",connexion:"Vérifie ta connexion et réessaie."},iy="Cette vidéo est privée, supprimée ou bloquée par TikTok. Nidoo garde le lien.",oy=t=>{const e=t instanceof Error?t.message:String(t);return["lien","page","rien","limite","connexion"].find(r=>r===e)??"reseau"};function ly(t,e,r){const s={...t??{}};return r?s[e]=r:delete s[e],s}function uy(t,e,r,s){const a=t.filter(n=>n.wish_id!==e.id||n.member_id!==r);return s==="retirer"?a:a.some(n=>n.wish_id===e.id&&!(n.a_plusieurs&&s==="plusieurs"))?null:[...a,{wish_id:e.id,family_id:e.family_id,member_id:r,a_plusieurs:s==="plusieurs"}]}async function cy(t,e,r,s){const{owner_id:a,...n}=s;if(a===r.owner_id)return await t.modifierEnvie(e,r.id,n),r.id;const i=await t.ajouterEnvie(e,s);try{r.received&&await t.modifierEnvie(e,i,{received:!0}),await t.retirerEnvie(e,r.id)}catch(o){const l=await t.envies(e).catch(()=>null);if(l&&!l.wishes.some(c=>c.id===r.id))return i;throw l&&await t.retirerEnvie(e,i).catch(()=>{}),o}return i}function $l(t){var a;const e=t.replace(/[\d\s\u00a0\u202f.,]+/g," ").trim();if(!e||e===Sd())return Cd();const r=n=>{var i;try{return(i=new Intl.NumberFormat("fr-FR",{style:"currency",currency:n}).formatToParts(1).find(o=>o.type==="currency"))==null?void 0:i.value}catch{return""}},s=Object.entries(Bc);return((a=s.find(([n,i])=>i.s===e||n===e.toUpperCase())??s.find(([n])=>r(n)===e))==null?void 0:a[0])??null}function dy(t,e){const r=$l(t),s=t.replace(/(\d)[\s\u00A0\u202F](?=\d{3}(?!\d))/g,"$1").match(/\d+(?:[.,]\d+)?/g);if(e<2||!r||(s==null?void 0:s.length)!==1)return null;const a=Number(s[0].replace(",","."));return a>0?Us(Math.ceil(a/e)*100,!0,r):null}const zl=[{key:"noel",label:"Noël",art:"avent-sapin-mini",color:"#E8F1E7",ink:"#325D49"},{key:"anniversaire",label:"Anniversaire",art:"mochi/anniversaire",color:"#F0E6FA",ink:"#65449A"},{key:"quotidien",label:"Toute l’année",art:"mochi/cadeaux",color:"#FCEFD9",ink:"#855B29"}];function zn(t){const e=t.trim();if(!e||/\s/.test(e)||/^[a-z][a-z\d+.-]*:/i.test(e)&&!/^https?:\/\//i.test(e))return"";try{const r=new URL(/^https?:\/\//i.test(e)?e:"https://"+e);return!["http:","https:"].includes(r.protocol)||!r.hostname.includes(".")||r.username||r.password?"":r.href}catch{return""}}const Kd=zl.filter(t=>t.key!=="quotidien"),Jd=t=>[...new Set(t.map(e=>e.occasion).filter(e=>!Kd.some(r=>r.key===e)))],py=(t,e)=>Jd([...((t==null?void 0:t.listes)??[]).filter(r=>r.owner_id===e&&!r.masquee).map(r=>({occasion:r.cle})),...((t==null?void 0:t.wishes)??[]).filter(r=>r.owner_id===e)]),hy=(t,e)=>((t==null?void 0:t.listes)??[]).filter(r=>r.owner_id===e&&r.masquee).map(r=>r.cle),my=t=>t==="noel"||t==="anniversaire",Yd=[{k:"a",art:"mochi/cadeaux",label:"Cadeau"},{k:"b",art:"avent-cadeau",label:"Paquet",cache:!0},{k:"c",art:"mochi/fetes",label:"Fête"},{k:"d",art:"mochi/anniversaire",label:"Gâteau"},{k:"e",art:"mochi/vacances",label:"Voyage"},{k:"f",art:"mochi/bijoux",label:"Bijoux"},{k:"g",art:"mochi/champion",label:"Champion"},{k:"h",art:"accueil/mochi-confettis",label:"Bravo"},{k:"i",art:"mochi/sport",label:"Sport"},{k:"j",art:"mochi/sorties",label:"Sortie"},{k:"k",art:"mochi/photo",label:"Photo"},{k:"l",art:"mochi/noel",label:"Noël"},{k:"m",art:"mochi/shopping",label:"Shopping"},{k:"n",art:"mochi/livres",label:"Livres"},{k:"o",art:"mochi/loisirs",label:"Jeux"},{k:"p",art:"mochi/hightech",label:"High-tech"},{k:"q",art:"mochi/beaute",label:"Beauté"},{k:"r",art:"mochi/deco",label:"Déco"},{k:"s",art:"mochi/bebe",label:"Bébé"},{k:"t",art:"mochi/enfants",label:"Enfants"},{k:"u",art:"mochi/animaux",label:"Animaux"},{k:"v",art:"mochi/jardin",label:"Jardin"},{k:"w",art:"mochi/cuisine",label:"Cuisine"},{k:"x",art:"mochi/mariage",label:"Mariage"},{k:"y",art:"mochi/musique",label:"Musique"},{k:"z",art:"mochi/velo",label:"Vélo"}],Ul=/\|([a-z])$/,fy=t=>{var r;const e=t.startsWith("autre:")?(r=Ul.exec(t))==null?void 0:r[1]:void 0;return Yd.find(s=>s.k===e)??null},gy=(t,e)=>"autre:"+t.replace(/\|/g," ").trim().slice(0,e?38:40).trim()+(e&&e!=="a"?"|"+e:""),vy=t=>{var e;return((e=zl.find(r=>r.key===t))==null?void 0:e.label)??t.replace(/^autre:/,"").replace(Ul,"")};function Xd(t=new Date){const e=new Date(t.getFullYear(),11,25);return new Date(t.getFullYear(),t.getMonth(),t.getDate())>e&&e.setFullYear(e.getFullYear()+1),e}const Zd=(t=new Date)=>Xd(t).getTime()-t.getTime()<45*864e5?"noel":"anniversaire";function by(t,e,r=new Date){const s=Zd(r);return[s,s==="noel"?"anniversaire":"noel"].find(a=>!t.includes(a))??e.find(a=>!t.includes(a))??"quotidien"}function yy(t){const e=Il(zn(t));if(!e)return"";const r=new URL(e),s=r.hostname==="www.tiktok.com"&&r.pathname.match(/\/(?:video|photo)\/(\d{15,})$/);if(s)return`tiktok.com/${s[1]}`;for(const a of[...r.searchParams.keys()])/^utm_|^(gclid|fbclid|msclkid)$/i.test(a)&&r.searchParams.delete(a);return r.searchParams.sort(),r.hostname.replace(/^www\./,"")+r.pathname.replace(/\/$/,"")+r.search}function ep(t){const e=zn(t);if(!e)return!1;try{return/(?:^|\.)(?:tiktok\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|fb\.watch|pinterest\.com|pin\.it)$/i.test(new URL(e).hostname)}catch{return!1}}function wy(t){var r;if(ep(t))return"";const e=zn(t);if(!e)return"";try{const s=new URL(e),a=s.pathname.split("/").filter(Boolean).map(decodeURIComponent).filter(o=>!/^(fr|en|de|es|it|fr-fr|pd|p|product|products|item|dp|shop|buy)$/i.test(o));if(/^(www\.)?newbalance\.[a-z.]+$/i.test(s.hostname)&&/^\d{2,4}$/.test(a[0]??""))return"New Balance "+a[0];const n=[...a].reverse().find(o=>/[a-z]{3}/i.test(o)&&/[-_ ]/.test(o));if(!n)return"";const i=n.replace(/\.(html?|php)$/i,"").replace(/[-_]+/g," ").trim();return(((r=i[0])==null?void 0:r.toUpperCase())+i.slice(1)).slice(0,100)}catch{return""}}function _y(t){const e=t.trim();if(!e)return"";const r=$l(e),s=e.replace(/[^\d.,]/g,"");if(!r)return null;if(/^0+(?:[.,]0*)?$/.test(s))return Us(0,!1,r,"fr");const a=El(s,r);return a===null?null:Us(a,!1,r,"fr")}const qy={cadeau:{label:"Cadeaux",court:"Cadeau",art:"mochi/cadeaux",fond:"#FCEFD9",encre:"#855B29"},resto:{label:"Restos",court:"Resto",art:"mochi/resto",fond:"#FDE6DC",encre:"#8A3F22"},lieu:{label:"Sorties",court:"Sortie",art:"mochi/sorties",fond:"#E2F1E4",encre:"#2F6B3F"}},Ti=/\b(resto|restau|restaurant|brunch|café|cafe|coffee|boulangerie|pâtisserie|patisserie|pizz|burger|ramen|sushi|bistro|brasserie|bar à|cocktail|glacier|crêperie|creperie|food|street ?food|cantine|déjeuner|dîner|diner|gastro|tapas|bouchon|où manger|ou manger|miam|foodie|healthy|bao|kebab|tacos|trattoria|terrasse|matcha|bubble tea|italien|japonais|coréen|coreen|libanais|goûter|gouter|dim sum|pho)/i,tp=/\b(musée|musee|expo|exposition|parc|jardin|plage|balade|randonnée|rando|visite|château|chateau|week-?end|road ?trip|voyage|hôtel|hotel|spa|piscine|zoo|aquarium|cinéma|spectacle|concert|escape game|atelier|activité|activite|sortie|à faire|a faire|lieux? secrets?|pépite|pepite|vue|rooftop|marché|marche|village|île|ile|cascade|lac|visiter|promenade|galerie|thermes|escapade|monument|céramique|ceramique|spot|parc d'attractions)/i,rp=/\b(cadeau|offrir|idée cadeau|wishlist|ikea|amazon|fnac|lego|decathlon|zara|etsy|sephora|nike|adidas|promo|achat|haul|unboxing|produit|€)/i;function jy(...t){const e=t.filter(Boolean).join(" ");return e?/(^|\.)(amazon|ikea|fnac|etsy|zara|decathlon|darty|boulanger|cultura|sephora)\./i.test(e)||rp.test(e)&&!Ti.test(e)?"cadeau":Ti.test(e)?"resto":tp.test(e)?"lieu":null:null}const Py=[{cle:"pepite",emoji:"😍",label:"Pépite",fond:"#FFF3D6",encre:"#7F5200",bord:"#F2D58E",plein:"#F6C54A",surPlein:"#3F2A00"},{cle:"sympa",emoji:"👍",label:"Sympa",fond:"#EEE9FB",encre:"#5B3FB8",bord:"#D8CDF5",plein:"#6840cc",surPlein:"#FFFFFF"},{cle:"bof",emoji:"😐",label:"Bof",fond:"#F1EFF4",encre:"#5F5A6E",bord:"#E1DEE7",plein:"rgba(38,36,48,0.82)",surPlein:"#FFFFFF"}],Sy=t=>[...new Set([t.added_by,...t.aussi??[]].filter(e=>!!e))],Cy=(t,e)=>{const r=n=>n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\b(le|la|les|l|chez|restaurant|resto|cafe|bar|paris)\b/g," ").replace(/[^\p{L}\p{N}]+/gu,""),s=r(t),a=r(e);return s.length>=(/[^a-z0-9]/.test(s)?2:4)&&s===a};function Ey(t){return t===null||!Number.isFinite(t)||t<0?"":t===0?"aujourd’hui":t===1?"demain":`dans ${t} jours`}const Ms=(t,e)=>{var r;return Ic(new Date(e),t.fuseau??((r=$c())==null?void 0:r.maison))},Ri=t=>{const e=new Date(t);return Number.isNaN(e.getTime())?"":e.toISOString().slice(0,10)},Xa={examen:{nom:"Examen",emoji:"📝"},devoir:{nom:"À rendre",emoji:"📌"},reunion:{nom:"Réunion",emoji:"👥"},sortie:{nom:"Sortie",emoji:"🚌"},sport:{nom:"Journée sportive",emoji:"🏅"},vacances:{nom:"Vacances",emoji:"🏖️"},ferme:{nom:"École fermée",emoji:"🏡"},evenement:{nom:"Toute la journée",emoji:"📅"}},xy=(t,e)=>t.user_id===null||t.id===e.id,sp=t=>t.length<2?t.join(""):`${t.slice(0,-1).join(", ")} et ${t[t.length-1]}`;function ky(t,e){if((t==null?void 0:t.mode)==="famille")return"Toute la maison";const r=(t==null?void 0:t.mode)==="selection"?t.avec.map(e).filter(s=>!!s):[];return r.length?r.length<=2?`Avec ${sp(r)}`:`Avec ${r.length} personnes`:"Privé"}const Ay=["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"],Ty=["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"],Ry=(t,e)=>new Set([...t.cours.filter(r=>r.member_id===e).map(r=>r.jour),...t.seances.filter(r=>r.member_id===e&&!r.journee).map(r=>Un(Ms(r,r.debut)))]),Ut=t=>String(t).padStart(2,"0"),wt=t=>`${t.getFullYear()}-${Ut(t.getMonth()+1)}-${Ut(t.getDate())}`,ap=t=>{const[e,r,s]=t.split("-").map(Number);return new Date(e,r-1,s)},Ne=t=>{const[e,r]=t.split(":");return`${Ut(Number(e)||0)}:${Ut(Number(r)||0)}`},Kt=t=>{const[e,r]=Ne(t).split(":");return Nc(+e,+r)??`${Number(e)}h${r==="00"?"":r}`},Pe=t=>{const[e,r]=Ne(t).split(":").map(Number);return e*60+r},Un=t=>(t.getDay()+6)%7+1;function Kr(t){const e=new Date(t.getFullYear(),t.getMonth(),t.getDate());return e.setDate(e.getDate()-(Un(e)-1)),e}function Vn(t,e){const r=new Date(t.getFullYear(),t.getMonth(),t.getDate());return r.setDate(r.getDate()+e),r}function np(t){const e=t.getMonth()>=7?t.getFullYear():t.getFullYear()-1;return Kr(new Date(e,8,1))}function Vl(t,e){const r=e?Kr(ap(e)):np(t);return(Math.round((Kr(t).getTime()-r.getTime())/(7*864e5))%2+2)%2===0?"A":"B"}function Oy(t,e){const r=Kr(t);return wt(Vl(t,e)==="A"?Vn(r,7):r)}const cs=t=>t.normalize("NFD").replace(/[̀-ͯ]/g,"").normalize("NFC").toLowerCase(),Dy={violet:{fond:"#EAE3FA",texte:"#4C28A8",trait:"rgba(108, 66, 214, 0.25)",plein:"#6C42D6"},bleu:{fond:"#E3F1FD",texte:"#1E5C9E",trait:"rgba(47, 127, 208, 0.25)",plein:"#2F7FD0"},vert:{fond:"#E3F6EC",texte:"#146941",trait:"rgba(30, 142, 90, 0.25)",plein:"#1E8E5A"},miel:{fond:"#FDF0D5",texte:"#8A4B0E",trait:"rgba(217, 130, 43, 0.25)",plein:"#D9822B"},corail:{fond:"#FDE9E1",texte:"#A63D1C",trait:"rgba(217, 96, 58, 0.25)",plein:"#D9603A"}},ip=[[/piscine|natation|swim|natacion|natacao|nuoto|schwimm|水泳|수영|游泳|سباحة/,"🏊","bleu"],[/badminton/,"🏸","vert"],[/\beps\b|sport|gym|education physique|athletisme|\bhand|basket|foot|judo|escalade|\bp\.?e\.?\b|physical education|educacion fisica|educacao fisica|educazione fisica|motoria|体育|체육|رياضة|بدنية/,"👟","vert"],[/danse|\bdance|danza|\btanz/,"🩰","corail"],[/travail|bureau|boulot|reunion|\bwork\b|meeting|trabajo|trabalho|lavoro|arbeit\b/,"💼","bleu"],[/formation|alternance/,"🎓","violet"],[/cantine|dejeuner|repas|refectoire|lunch|almuerzo|comedor|almoco|pranzo|mensa|mittagessen|給食|昼食|급식|점심|午餐|غداء/,"🍽️","miel"],[/garderie|periscolaire|etude|accueil|recess|playtime|recreo|intervalo|ricreazione|\bpause\b|hort\b/,"🧩","bleu"],[/math|calcul|geometrie|algebra|geometry|calculus|matemat|数学|算数|수학|數學|رياضيات|गणित/,"📐","violet"],[/anglais|english|ingles|inglese|englisch|英語|영어|英语|انجليزي|إنجليزي|अंग्रेज/,"🇬🇧","violet"],[/espagnol|spanish|spagnolo|spanisch/,"🇪🇸","miel"],[/allemand|german|aleman|alemao|tedesco/,"🇩🇪","miel"],[/italien|\bitalian/,"🇮🇹","miel"],[/chinois|chinese|mandarin|语文|語文/,"🇨🇳","miel"],[/arabe|arabic|عربي|عربية/,"🌙","miel"],[/latin|grec/,"🏺","miel"],[/svt|biologie|sciences de la vie|biolog|生物|생물|أحياء/,"🧬","vert"],[/physique|chimie|physic|chemi|fisica|quimica|chimica|物理|化学|化學|물리|화학|فيزياء|كيمياء/,"⚗️","bleu"],[/techno|informati|snt|nsi|numerique|comput|coding|programaci|情報|技術|컴퓨터|정보|حاسب/,"💻","bleu"],[/scien|ciencia|scienz|naturwissen|sachkunde|sachunterricht|理科|科学|科學|과학|علوم|विज्ञान/,"🔬","bleu"],[/histoire|geo|emc|civique|histor|storia|geschichte|erdkunde|social stud|humanit|歴史|地理|社会|社會|역사|지리|사회|历史|تاريخ|جغرافيا|اجتماعيات/,"🌍","corail"],[/musique|chorale|\bchant|music|musik|orchest|choir|音楽|음악|音乐|音樂|موسيقى/,"🎵","miel"],[/arts? plastiques?|dessin|\barts?\b|\barte\b|plastica|kunst|drawing|図工|美術|図画|미술|美术|فنية|رسم/,"🎨","corail"],[/philo|filosof/,"💭","violet"],[/\bses\b|economi|wirtschaft|business stud/,"📊","bleu"],[/vie de classe|heure de vie|homeroom|tutor|advisory|assembly|学活|조회|班会/,"💬","miel"],[/francais|french|frances|francese|franzosisch|lecture|dictee|litterature|ecriture|grammaire|reading|writing|spelling|literature|language arts|phonics|lengua|lectura|portugues|italiano|deutsch|国語|국어|독서|لغتي/,"📚","corail"],[/classe|ecole|matin|apres-midi/,"📖","violet"]];function Fy(t,e){if(e&&e!=="cours")return{emoji:Xa[e].emoji,couleur:e==="examen"||e==="devoir"?"miel":e==="sport"?"vert":e==="sortie"?"corail":"bleu"};const r=cs(t);for(const[s,a,n]of ip)if(s.test(r))return{emoji:a,couleur:n};return{emoji:"📘",couleur:"violet"}}function Hl(t){const e=cs(t);return/piscine|natation/.test(e)?["Maillot de bain","Bonnet","Serviette"]:/badminton/.test(e)?["Raquette","Baskets"]:/\beps\b|sport|education physique|gym|athletisme/.test(e)?["Baskets","Gourde"]:/danse/.test(e)?["Tenue de danse"]:/\btp\b|labo/.test(e)?["Blouse"]:/arts? plastiques?|dessin/.test(e)?["Pochette à dessin"]:/bibliotheque|bcd/.test(e)?["Livre de bibliothèque"]:[]}const op=t=>/cantine|dejeuner|repas|refectoire/.test(cs(t)),lp=t=>/garderie|periscolaire|accueil|etude/.test(cs(t));function up(t,e,r){const s=wt(r);return t.seances.filter(a=>a.member_id===e&&!!a.journee&&Ri(a.debut)<=s&&s<=Ri(a.fin))}const cp=(t,e,r)=>up(t,e,r).find(s=>!s.annule&&(s.genre==="ferme"||s.genre==="vacances"))??null;function dp(t,e,r){var f;const s=wt(r),a=t.enfants.find(v=>v.member_id===e),i=t.seances.filter(v=>v.member_id===e&&!v.journee&&wt(Ms(v,v.debut))===s).map(v=>{const b=Ms(v,v.debut),w=Ms(v,v.fin),y=j=>`${Ut(j.getHours())}:${Ut(j.getMinutes())}`;return{cle:`s-${v.id}`,...v.fuseau?{instants:{debut:v.debut,fin:v.fin,zone:v.fuseau}}:{},member_id:e,debut:y(b),fin:y(w),titre:v.titre,salle:v.salle,annule:v.annule,motif:v.motif,preparatifs:v.annule?[]:Hl(v.titre),pronote:!0,...v.genre&&v.genre!=="cours"?{genre:v.genre}:{}}}),o=Vl(r,a==null?void 0:a.semaine_a),l=Un(r),c=new Set(i.map(v=>v.debut)),p=!!(a!=null&&a.ical_sync)&&t.seances.some(v=>v.member_id===e&&!v.journee);if(cp(t,e,r))return i.filter(v=>v.genre).sort((v,b)=>Pe(v.debut)-Pe(b.debut));for(const v of t.cours){if(v.member_id!==e||v.jour!==l||v.semaine!=="toutes"&&v.semaine!==o)continue;const b=Ne(v.debut);if(p&&c.has(b)){const y=i.find(j=>j.debut===b);y&&!y.annule&&v.preparatifs.length&&(y.preparatifs=[...new Set([...y.preparatifs,...v.preparatifs])]);continue}const w=(f=t.exceptions)==null?void 0:f.find(y=>y.cours_id===v.id&&y.jour===s);if(w){i.push({cle:`c-${v.id}`,member_id:e,debut:Ne(w.debut??v.debut),fin:Ne(w.fin??v.fin),titre:w.titre??v.titre,salle:w.salle!==null?w.salle||null:v.salle,annule:w.annule,motif:w.annule?"Pas ce jour-là":null,preparatifs:w.annule?[]:w.preparatifs??v.preparatifs,cours:v,exception:w,pronote:!1});continue}i.push({cle:`c-${v.id}`,member_id:e,debut:b,fin:Ne(v.fin),titre:v.titre,salle:v.salle,annule:!1,motif:null,preparatifs:v.preparatifs,cours:v,pronote:!1})}return i.sort((v,b)=>Pe(v.debut)-Pe(b.debut)||v.titre.localeCompare(b.titre))}function Oi(t){const e=t.filter(o=>!o.annule&&!lp(o.titre)),r=e.length?e:t.filter(o=>!o.annule),s=r.length?r.reduce((o,l)=>Pe(l.debut)<Pe(o)?l.debut:o,r[0].debut):null,a=r.length?r.reduce((o,l)=>Pe(l.fin)>Pe(o)?l.fin:o,r[0].fin):null,n=t.filter(o=>!o.annule&&(o.genre==="examen"||o.genre==="sortie"||/piscine|natation|\beps\b|sport|badminton|danse|sortie|\btp\b|evaluation|controle|devoir/.test(cs(o.titre)))),i=[...new Set(t.filter(o=>!o.annule).flatMap(o=>o.preparatifs))];return{debut:s,fin:a,cantine:t.some(o=>!o.annule&&op(o.titre)),phares:n.filter((o,l)=>n.findIndex(c=>c.titre===o.titre)===l).slice(0,2),annules:t.filter(o=>o.annule),preparatifs:i}}const My=t=>t.some(e=>!e.annule&&["ferme","vacances","sortie","sport"].includes(e.genre??"")),Ly=t=>t.some(e=>!e.annule&&(e.genre==="ferme"||e.genre==="vacances"));function By(t,e){const r=["ferme","vacances","examen","sortie"].find(s=>e.some(a=>!a.annule&&a.genre===s)||t.some(a=>!a.annule&&a.genre===s));return r?{emoji:Xa[r].emoji,dit:Xa[r].nom}:t.some(s=>s.annule)?{dit:"un cours annulé"}:null}function Ny(t){const e=Oi(t),r=Oi(t.map(n=>({...n,annule:!1})));if(!e.debut||!e.fin)return null;const s=r.debut!==e.debut,a=r.fin!==e.fin;return{heures:`${Kt(e.debut)} – ${Kt(e.fin)}`,avant:s&&a?`${Kt(r.debut)} – ${Kt(r.fin)}`:s?Kt(r.debut):a?Kt(r.fin):null}}const pp=(t,e)=>{const r=wt(t);return e.find(s=>s.debut<=r&&r<s.fin)??null};function Iy(t,e){const r=Math.max(0,Pe(e)-Pe(t)),s=Math.floor(r/60),a=r%60;return s?a?`${s}h${Ut(a)}`:`${s}h`:`${a} min`}function $y(t,e,r){if(t.annule||wt(e)!==wt(r))return!1;const s=r.getHours()*60+r.getMinutes();return Pe(t.debut)<=s&&s<Pe(t.fin)}function zy(t,e,r=new Date,s=wt(t)===wt(Kr(r))){if(s)return"Cette semaine";const a=Vn(t,e-1),n=i=>i.toLocaleDateString("fr-FR",{month:"short"});return t.getMonth()===a.getMonth()?`${t.getDate()}–${a.getDate()} ${n(a)}`:`${t.getDate()} ${n(t)}–${a.getDate()} ${n(a)}`}function Uy(t,e,r,s=[]){for(let a=0;a<22;a++){const n=Vn(r,a);if(pp(n,s))continue;const i=dp(t,e,n);if(i.length){if(a===0){const o=Math.max(...i.map(l=>Pe(l.fin)));if(r.getHours()*60+r.getMinutes()>=o)continue}return{jour:n,creneaux:i}}}return null}function Vy(t,e){const r=[],s=Ne(t.entree),a=Ne(t.sortie);for(const n of t.jours){const i={member_id:e,jour:n,salle:null,semaine:"toutes"},o=t.sportJour===n;r.push({...i,debut:s,fin:"11:30",titre:"Classe du matin",preparatifs:[]}),!(n===3&&t.mercrediCourt!==!1)&&(t.cantine&&r.push({...i,debut:"11:30",fin:"13:30",titre:"Cantine",preparatifs:[]}),r.push({...i,debut:"13:30",fin:a,titre:o?"Classe et sport":"Classe de l’après-midi",preparatifs:o?["Baskets","Gourde"]:[]}),t.garderie&&r.push({...i,debut:a,fin:"18:00",titre:"Garderie",preparatifs:[]}))}return r.filter(n=>Pe(n.fin)>Pe(n.debut))}const Hy=(t,e)=>t.map(r=>({member_id:e,jour:r.jour,debut:Ne(r.debut),fin:Ne(r.fin),titre:r.titre,salle:r.salle||null,semaine:r.semaine,preparatifs:Hl(r.titre)}));function Gy(t,e){return t.jour!==e.jour||t.semaine!=="toutes"&&e.semaine!=="toutes"&&t.semaine!==e.semaine?!1:Pe(t.debut)<Pe(e.fin)&&Pe(e.debut)<Pe(t.fin)}const hp={"Au quotidien":{courses:"Courses",resto:"Restos",shopping:"Shopping",sante:"Santé",beaute:"Beauté",animaux:"Animaux"},"La maison":{logement:"Logement",energie:"Énergie",telephone:"Téléphone",deco:"Déco",travaux:"Travaux",jardin:"Jardin",menage:"Ménage"},"La famille":{enfants:"Enfants",bebe:"Bébé",ecole:"École",sport:"Sport",cadeaux:"Cadeaux",fetes:"Fêtes"},"Les trajets":{voiture:"Voiture",carburant:"Carburant",transports:"Transports",vacances:"Vacances"},"Les loisirs":{sorties:"Sorties",loisirs:"Loisirs",livres:"Livres",abonnements:"Abonnements",hightech:"High-tech"},"Les papiers":{assurances:"Assurances",banque:"Banque",impots:"Impôts",epargne:"Épargne",dons:"Dons",travail:"Travail",autres:"Autres"}},mp=Object.entries(hp).map(([t,e])=>({nom:t,postes:Object.entries(e).map(([r,s])=>({k:r,nom:s,art:`mochi/${r}`}))})),la=mp.flatMap(t=>t.postes),fp=la.find(t=>t.k==="autres"),gp=t=>la.find(e=>e.k===t)??fp,Di=["courses","shopping","resto","logement","sante","enfants","voiture","sorties","ecole","beaute","cadeaux"];function Qy(t,e,r=Di.length){const s=new Map,a=t.reduce((o,l)=>l.jour>o?l.jour:o,"").slice(0,7),n=a?vp(a,2):"";for(const o of t)o.poste!=="autres"&&o.jour>=n&&la.some(l=>l.k===o.poste)&&s.set(o.poste,(s.get(o.poste)??0)+1);const i=[...new Set([...[...s].sort((o,l)=>l[1]-o[1]).map(([o])=>o),...Di])].slice(0,r);return e&&!i.includes(e)?[...i.slice(0,-1),e]:i}const vp=(t,e)=>new Date(Date.UTC(Number(t.slice(0,4)),Number(t.slice(5,7))-1-e,1)).toISOString().slice(0,7),Wy=t=>t.reduce((e,r)=>e+(r.q??1),0),bp="Une partie",Hn=t=>t.filter(e=>e.n!==bp),Fi=(t,e=!1)=>Us(t,e),Ky=t=>El(t),Jy=t=>Ed(t),Yy=(t,e=!1)=>t<0?`+${Fi(-t,e)}`:Fi(t,e);function Gn(t){const e=new Map;for(const a of t.articles)a.k&&a.k!==t.poste&&a.p>0&&e.set(a.k,(e.get(a.k)??0)+a.p);let r=t.total;const s=[];for(const[a,n]of e){const i=Math.min(n,Math.max(0,r));i>0&&(s.push({k:a,total:i}),r-=i)}return r||!s.length?[{k:t.poste,total:r},...s]:s}const Qn=(t,e)=>{var r;return((r=Gn(t).find(s=>s.k===e))==null?void 0:r.total)??0},Gl=(t,e)=>t.filter(r=>r.jour.startsWith(e)),yp=t=>t.reduce((e,r)=>e+(r.prive?0:r.total),0);function Xy(t,e){const[r,s,a]=e.split("-").map(Number),n=new Date(r,s,0).getDate()-a+1,i=n>7?t/n*7:t/n;return n>1&&i>=100?{c:Math.floor(i),par:n>7?"semaine":"jour"}:null}const Zy=(t,e)=>yp(Gl(t,e));function ew(t,e){const r=Gl(t,e);return la.map(s=>({...s,total:r.reduce((a,n)=>a+(n.prive?0:Qn(n,s.k)),0)})).filter(s=>s.total!==0).sort((s,a)=>+(s.k==="autres")-+(a.k==="autres")||a.total-s.total)}const wp=(t,e)=>Math.abs(Date.parse(`${t}T12:00Z`)-Date.parse(`${e}T12:00Z`))/864e5,tw=(t,e)=>e.find(r=>r.id!==t.id&&r.total===t.total&&(wp(r.jour,t.jour)<=1||!!r.mensuel&&(r.enveloppe??null)===(t.enveloppe??null)&&r.jour.slice(0,7)===t.jour.slice(0,7)));function rw(t,e){var s;const r=He(t).trim();return r?((s=e.find(a=>He(a.ou).trim()===r))==null?void 0:s.poste)??null:null}const _p=/COUCHE|PAMPERS|LINGETTES? (?:BB|BEBE)|LAIT (?:[123](?:ER|E|EME)? AGE|CROISS|INFANT|SUITE)|PETITS? POTS?\b|BLEDI|\bBEBE\b|\bBB\b|BIBERON|TETINE|NAPP(?:Y|IES)|DIAPER|\bBABY|PACIFIER|WINDEL|SCHNULLER|SAUGLING|PANAL(?:ES)?\b|CHUPETE|FRALDA|CHUPETA|MAMADEIRA|PANNOLIN|CIUCCIO|OMOGENEIZZAT/,qp=/JOUET|CAHIER|CARTABLE|CLASSEUR|\bTOYS?\b|SPIELZEUG|JUGUETE|BRINQUEDO|GIOCATTOL/,jp=t=>_p.test(t)?"bebe":qp.test(t)?"enfants":null;function sw(t,e,r){const s=new Map;for(const a of[...r].sort((n,i)=>n.jour.localeCompare(i.jour)))if(a.poste===e)for(const n of Hn(a.articles))s.set(He(n.n),n.k??a.poste);return t.map(({k:a,...n})=>{const{n:i,p:o}=n,l=s.get(He(i))??(e==="courses"?jp(He(i).toUpperCase()):null)??e;return l===e||o<=0?n:{...n,k:l}})}function aw(t,e,r){const s=He(t).replace(/(\d)[\s\u202f](?=\d{3}(?!\d))/g,"$1").replace(/[€£$₺₹₪¥₫₽₴"«»]|\b(?:f cfa|dh|kr)\b/g," ").split(/\s+/).filter(Boolean).map(a=>a.replace(/^(\d+)[.,](\d{1,2})$/,"$1,$2"));return s.length?[...e].sort((a,n)=>n.jour.localeCompare(a.jour)).flatMap(a=>{const n=new Date(`${a.jour}T12:00`).toLocaleDateString("fr-FR",{month:"long",year:"numeric"}),i=Math.abs(a.total),o=He(a.ou),l=[o,...Gn(a).map(b=>He(gp(b.k).nom)),He(n),a.par?He(r(a.par)??""):"",a.total<0?"remboursement":"",a.mensuel?"chaque mois":""].join(" "),c=`${Math.trunc(i/100)},${String(i%100).padStart(2,"0")}`,p=b=>l.split(/[^\p{L}\p{M}\p{N}]+/u).some(w=>w.startsWith(b))||b.length>3&&l.includes(b)||/^\d+(,\d*)?$/.test(b)&&c.startsWith(b)&&(b.includes(",")||c.split(",")[0]===b),f=s.filter(b=>!p(b));if(!f.length)return[{d:a}];const v=Hn(a.articles).find(b=>f.every(w=>He(b.n).split(/[^\p{L}\p{M}\p{N}]+/u).some(y=>y.length>1&&(y.startsWith(w)||y.length>2&&Ql(w).startsWith(y)))));return v?[{d:a,article:v}]:[]}):[]}const nw=({d:t,article:e},r)=>e?e.p:r?Qn(t,r):t.total,iw=(t,e)=>t.map(({d:r,article:s})=>s?{...r,ou:[`${Pp(s.n)}${s.q?` ×${s.q}`:""}`,r.ou].filter(Boolean).join(", "),total:s.p,poste:s.k??r.poste,articles:[]}:e&&Gn(r).length>1?{...r,poste:e,total:Qn(r,e),articles:Hn(r.articles).filter(a=>(a.k??r.poste)===e).map(({k:a,...n})=>n)}:r),Pp=t=>t===t.toUpperCase()?t.charAt(0)+t.slice(1).toLowerCase():t,ow=(t,e)=>!!t&&(t.par===e||t.acces.visibilite==="famille"||t.acces.visibilite==="selection"&&t.acces.visible_par.includes(e)),lw=(t,e,r)=>t.par===r||e&&!t.prive,He=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/œ/g,"oe").replace(/æ/g,"ae"),Sp=new Set("de du des la le les au aux et en a d l un une pour avec sans sur kg gr cl ml lot sachet paquet boite bouteille pack barquette pot".split(" ")),Cp=new Set("bio frais fraiche plein air demi ecreme entier entiere nature rouge vert verte blanc blanche jaune noir noire petit petite gros grosse grand grande tranche rape moulu doux douce surgele maison liquide bebe complet epaisse nouveau nouvelle leger allege".split(" ")),Ep={pomme:["terre","compote","jus"],lait:["coco","corp","demaquillant","chocolat","amande","soja","avoine"],pain:["epice","mie","burger","chocolat"],beurre:["cacahuete","cacah"],haricot:[],orange:["jus"],citron:["jus"],tomate:["sauce","concentre","ketchup","soupe"],poulet:["bouillon","nugget"],creme:["solaire","main","dessert","marron"],riz:["lait"],eau:["javel","toilette"]},Ql=t=>t.length>3?t.replace(/(?:s|x)$/,""):t,Mi=t=>He(t).split(/[^\p{L}\p{M}]+/u).filter(e=>e.length>1&&!Sp.has(e)).map(Ql),ba=(t,e)=>t===e||e.length>=3&&t.startsWith(e)||t.length>=4&&e.startsWith(t)&&e.length-t.length<=2;function xp(t,e){var i;const r=Mi(xl(t).nom),s=r.filter(o=>!Cp.has(o)),a=s.length?s:r;if(!a.length)return-1;const n=((i=Ep[a[0]])==null?void 0:i.filter(o=>!r.some(l=>ba(o,l))))??[];return e.findIndex(o=>{const l=Mi(o.n);return a.every(c=>l.some(p=>ba(c,p)))&&!l.some(c=>n.some(p=>ba(p,c)&&!a.includes(c)))})}const kp=new Set(["paquet","sachet","pot","brique","bouteille","canette","pack","lot","barquette","filet","tube","flacon","tablette","plaquette","bidon","sac","boîte","bocal","carton","recharge"]),Ap=(t,e)=>{const r=xd(xl(t).qte);return r&&Number.isInteger(r.n)&&(kp.has(r.u)||!r.u&&e.q)?Math.max(1,r.n):1};function uw(t,e){const r=e.filter(a=>a.poste==="courses"&&a.articles.length).sort((a,n)=>n.jour.localeCompare(a.jour));if(!t.length||!r.length)return null;const s=t.flatMap(a=>{for(const n of r){const i=xp(a,n.articles);if(i>=0&&n.articles[i].p>0)return[Math.round(n.articles[i].p/(n.articles[i].q??1))*Ap(a,n.articles[i])]}return[]}).sort((a,n)=>a-n);return s.length<2||s.length*2<t.length?null:s.reduce((a,n)=>a+n,0)+s[Math.floor(s.length/2)]*(t.length-s.length)}const Vs=[{k:"avion",art:"vacances",nom:"Vacances",mots:/vacance|voyage|avion|\bvols?\b|holiday|vacation|\btrip\b|travel|vacacion|\bviaje|ferias|viagem|vacanz|viaggi|urlaub|\breise|\bflug/},{k:"plage",art:"plage",nom:"Plage",mots:/plage|\bmer\b|\bete\b|camping|beach|seaside|summer|playa|verano|praia|verao|spiaggia|\bmare\b|estate|strand|sommer/},{k:"montagne",art:"neige",nom:"Montagne",mots:/montagne|\bski\b|neige|rando|mountain|\bsnow|hik(?:e|ing)|montana|nieve|montanha|\bneve\b|montagna|\bberge?\b|wander/},{k:"valise",art:"valise",nom:"Valise",mots:/week[ -]?end|escapade|sejour|colonie|\bcolo\b|getaway|city break|escapada|fuga|gita|ausflug|kurztrip/},{k:"sapin",art:"noel",nom:"Noël",mots:/\bnoel\b|\bfetes de fin|reveillon|christmas|\bxmas\b|navidad|\bnatal\b|natale|weihnacht/},{k:"gateau",art:"anniversaire",nom:"Anniversaire",mots:/anniv|birthday|cumple|aniversario|compleanno|geburtstag/},{k:"fete",art:"fetes",nom:"Fêtes",mots:/\bfetes?\b|bapteme|communion|\bparty\b|baptism|\bfiesta|bautizo|\bfesta|batizado|battesimo|\bfeier|taufe/},{k:"cadeau",art:"cadeaux",nom:"Cadeaux",mots:/cadeau|\bgifts?\b|present|regalo|presente|regali|geschenk/},{k:"alliances",art:"mariage",nom:"Mariage",mots:/mariage|\bpacs\b|wedding|\bboda|casamento|matrimonio|nozze|hochzeit/},{k:"travaux",art:"travaux",nom:"Travaux",mots:/travaux|renov|bricol|peinture|cuisine|salle de bain|\bdiy\b|reforma|\bobras?\b|\blavori\b|ristruttur|umbau|renovier|handwerk/},{k:"fauteuil",art:"deco",nom:"Déco",mots:/meuble|\bdeco|chambre|canape|salon|furniture|mueble|movei|mobili|arredo|mobel|einricht/},{k:"carton",art:"demenagement",nom:"Déménagement",mots:/demenag|\bmoving\b|mudanza|mudanca|trasloco|umzug/},{k:"jardin",art:"jardin",nom:"Jardin",mots:/jardin|potager|garden|giardino|garten/},{k:"voiture",art:"voiture",nom:"Voiture",mots:/voiture|\bauto\b|essence|garage|permis|\bcars?\b|coche|carro|macchina|benzina|fuhrerschein/},{k:"velo",art:"velo",nom:"Vélo",mots:/\bvelos?\b|\bbikes?\b|bicycle|bicicleta|\bbici\b|fahrrad/},{k:"poussette",art:"bebe",nom:"Bébé",mots:/\bbebe\b|naissance|creche|\bnounou|\bbaby|newborn|childcare|guarderia|nacimiento|nascimento|neonato|nascita|\bnido\b|geburt\b|kita\b/},{k:"cartable",art:"ecole",nom:"École",mots:/rentree|\becole|fournitures|cantine|etudes|school|colegio|escuela|escola|scuola|schul/},{k:"basket",art:"enfants",nom:"Enfants",mots:/enfants?\b|activite|\bkids?\b|children|\bninos?\b|criancas|bambini|kinder/},{k:"ballon",art:"sport",nom:"Sport",mots:/\bsports?\b|\bfoot|licence|\bjudo|danse|soccer|deporte|\bfutbol|esporte|futebol|calcio|sportverein|fussball/},{k:"guitare",art:"musique",nom:"Musique",mots:/musique|guitare|piano|concert|music|musica|musik|konzert/},{k:"patte",art:"animaux",nom:"Animaux",mots:/\bchats?\b|\bchiens?\b|animal|animaux|veto|croquettes|\bpets?\b|\bcat\b|\bdog\b|mascota|\bperro|\bgato|cachorro|\bcane\b|gatto|haustier|\bhund|katze/},{k:"vetements",art:"shopping",nom:"Shopping",mots:/vetement|habits|shopping|soldes|clothes|clothing|\bropa\b|roupa|vestiti|abbigliamento|kleidung|klamotten/},{k:"assiette",art:"resto",nom:"Restos",mots:/resto|restaurant|repas|eating out|comida|refeicao|ristorant|\bcena\b|essen\b/},{k:"panier",art:"courses",nom:"Courses",mots:/courses|marche|grocer|\bcompra\b|mercado|\bspesa\b|einkauf|lebensmittel/},{k:"roue",art:"sorties",nom:"Sorties",mots:/sorties?|loisir|outings?|leisure|salidas|ocio|passeio|lazer|uscite|tempo libero|freizeit|ausfluge/},{k:"sante",art:"sante",nom:"Santé",mots:/sante|dentiste|lunettes|appareil|\bhealth|dentist|\bsalud|saude|salute|gesundheit|zahnarzt/},{k:"telephone",art:"telephone",nom:"Téléphone",mots:/telephone|internet|\bphone|telefono|telemovel|handy/},{k:"tirelire",art:"epargne",nom:"Épargne",mots:/poche|tirelire|imprevu|epargne|economies|savings|\bahorro|poupanca|risparmi|\bspar(?:en|buch|schwein)|pocket money|\bpaga\b|mesada|paghetta|taschengeld/},{k:"coeur",art:"dons",nom:"Solidarité"},{k:"etoile",art:"champion",nom:"Champion"},{k:"loisirs",art:"loisirs",nom:"Loisirs",mots:/\bjeux?\b|console|gaming|videojuego|videogioc|videospiel|\bhobb/},{k:"livres",art:"livres",nom:"Livres",mots:/\blivres?\b|lecture|\bbooks?\b|\blibros?\b|\blivros?\b|\blibri\b|\bbucher/},{k:"hightech",art:"hightech",nom:"High-tech",mots:/ordinateur|high.?tech|\btele\b|tablette|computer|laptop|ordenador|computador/},{k:"beaute",art:"beaute",nom:"Beauté",mots:/beaute|coiffeur|\bcils\b|ongles|beauty|belleza|beleza|bellezza|friseur|kosmetik/},{k:"bijoux",art:"bijoux",nom:"Bijoux",mots:/bijou|\bmontre\b|jewel|\bjoyas?\b|\bjoias?\b|gioiell|schmuck/},{k:"cuisine",art:"cuisine",nom:"Cuisine",mots:/ustensile|robot|thermomix/},{k:"art",art:"art",nom:"Art",mots:/\barts?\b|dessin|peintre|kunst/},{k:"photo",art:"photo",nom:"Photo",mots:/photo|\bfotos?\b/},{k:"repas",art:"repas",nom:"Repas en famille"},{k:"logement",art:"logement",nom:"Logement",mots:/loyer|logement|\bappart|\brent\b|alquiler|aluguel|affitto|\bmiete/},{k:"energie",art:"energie",nom:"Énergie",mots:/electricite|\bgaz\b|chauffage|energi|energy|\bluz\b|\bstrom\b/},{k:"menage",art:"menage",nom:"Ménage",mots:/menage|cleaning|limpieza|limpeza|pulizie|\bputz/},{k:"transports",art:"transports",nom:"Transports",mots:/transport|\btrain\b|metro|navigo|trasporti|\bbahn\b/},{k:"carburant",art:"carburant",nom:"Carburant",mots:/carburant|gasoil|diesel|\bfuel\b|gasolina|kraftstoff/},{k:"abonnements",art:"abonnements",nom:"Abonnements",mots:/abonnement|netflix|streaming|subscription|suscripci|assinatura|abbonament|\babos?\b/},{k:"assurances",art:"assurances",nom:"Assurances",mots:/assurance|mutuelle|insurance|\bseguros?\b|assicuraz|versicherung/},{k:"banque",art:"banque",nom:"Banque",mots:/banque|\bcredit|\bpret\b|\bloan|\bprestamo|emprestimo|prestito|kredit/},{k:"impots",art:"impots",nom:"Impôts",mots:/\bimpots?\b|\btax(?:es)?\b|impuesto|imposto|\btasse\b|steuer/},{k:"papiers",art:"papiers",nom:"Papiers",mots:/papiers|demarche|passeport|paperwork|papeleo/},{k:"travail",art:"travail",nom:"Travail",mots:/travail|boulot|freelance|\bwork\b|trabajo|trabalho|\blavoro\b|\barbeit/},{k:"quotidien",art:"quotidien",nom:"Quotidien"},{k:"autres",art:"autres",nom:"Autres"}],cw=Vs.map(({k:t,nom:e})=>({k:t,nom:e})),dw=t=>`mochi/${t?(Vs.find(e=>e.k===t)??Vs.find(e=>e.k==="tirelire")).art:"logement"}`,Tp=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss");function pw(t){const e=Tp(t),r=Vs.filter(s=>{var a;return(a=s.mots)==null?void 0:a.test(e)}).map(s=>s.k);return r.find(s=>s!=="avion")??r[0]??null}function hw(t){const e=Number(t.slice(5,7)),r=[["Vacances","avion"],["Noël","sapin"],["Travaux","travaux"],["Anniversaire","gateau"],["Rentrée","cartable"],["Bébé","poussette"],["Voiture","voiture"],["Mariage","alliances"],["Argent de poche","tirelire"]].map(([a,n])=>({nom:a,image:n})),s=e>=10&&e<=12?"sapin":e===8||e===9?"cartable":null;return s?[...r.filter(a=>a.image===s),...r.filter(a=>a.image!==s)]:r}const mw=30;function fw(t,e){var n;const r=t.depenses.filter(i=>(i.enveloppe??null)===e);if(!e)return{...t,depenses:r};const s=(n=t.autres)==null?void 0:n.find(i=>i.id===e),a=s?{repere:s.montant,par:s.par,regle:s.regle,acces:s.acces}:null;return{...t,ouvert:!!s,voient:(s==null?void 0:s.voient)??[],budget:a,depenses:r}}const gw=(t,e,r)=>t.reduce((s,a)=>s+(a.enveloppe===e.id&&!a.prive&&(!e.mensuel||a.jour.startsWith(r))?a.total:0),0),fs={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","audio/mp4":"m4a","audio/x-m4a":"m4a","audio/aac":"aac","audio/mpeg":"mp3","audio/webm":"webm","audio/ogg":"ogg","audio/wav":"wav","audio/x-wav":"wav","video/mp4":"mp4","video/quicktime":"mov","video/webm":"webm"};function Li(t,e){var n;let r=e.type.split(";")[0].toLowerCase();if(!r&&e instanceof File){const i=(n=e.name.split(".").pop())==null?void 0:n.toLowerCase();r=Object.keys(fs).find(o=>fs[o]===i)??"",t==="video"&&i==="webm"&&(r="video/webm")}const s=t==="audio"?"audio/":t==="video"?"video/":"image/";if(!fs[r]||!r.startsWith(s))throw new Error("FORMAT_SOUVENIR_INVALIDE");const a=t==="video"?25:t==="audio"?10:8;if(!e.size)throw new Error("FICHIER_VIDE");if(e.size>a*1024*1024)throw new Error(t==="video"?"VIDEO_TROP_LOURDE":t==="audio"?"VOCAL_TROP_LOURD":"IMAGE_TROP_LOURDE");return{mime:r,extension:fs[r]}}const vw=40,Wn={coucou:{t:"Coucou !",c:"#FF8FB1",d:"#D6407A"},jetaime:{t:"Je t’aime",c:"#FF6B81",d:"#C9184A"},bisous:{t:"Bisous",c:"#F78FD0",d:"#B5179E"},bravo:{t:"Bravo !",c:"#FFC53D",d:"#E07B00"},merci:{t:"Merci",c:"#7BD389",d:"#2F8F46"},tropbien:{t:"Trop bien",c:"#6FC3FF",d:"#1F6FC7"},miam:{t:"Miam !",c:"#FFA06B",d:"#D9480F"},bonnenuit:{t:"Bonne nuit",c:"#A58BFF",d:"#5B3CC4"},manques:{t:`Tu me
manques`,c:"#FF9EAD",d:"#C2255C"},anniv:{t:`Joyeux
anniversaire`,c:"#FFB547",d:"#D9480F"},calin:{t:"Câlin",c:"#C9A0FF",d:"#7B2FBF"},wouah:{t:"Wouah !",c:"#5ED3C9",d:"#0C8599"},courage:{t:"Courage !",c:"#8CE07F",d:"#2B8A3E"},fier:{t:`Trop fier
de toi`,c:"#7FB8FF",d:"#1C5FB8"},noel:{t:`Joyeux
Noël`,c:"#FF6B6B",d:"#B02A37"},fetes:{t:`Bonnes
fêtes`,c:"#7BD389",d:"#2F8F46"}},Wl=["emo-mdr","emo-amoureux","emo-bisou","emo-calin","emo-coucou","emo-merci","emo-bravo","emo-fete","emo-coquin","emo-timide","emo-supplie","emo-pleure","emo-surpris","emo-reflechit","emo-dodo","emo-cool","emo-ange","emo-costaud"],Kl=["panda-rire","panda-amour","panda-heureux","panda-bravo","panda-fete","panda-serein","panda-motive","panda-nostalgique","panda-fatigue","panda-triste","panda-stresse"],Jl={rdv:"Mochi en retard",anniversaire:"Mochi souffle ses bougies",repas:"Mochi à table",fetes:"Mochi fait la fête",cadeaux:"Mochi et ses cadeaux",vacances:"Mochi en vacances",valise:"Mochi et sa valise",plage:"Mochi dans le sable",neige:"Mochi à la neige",noel:"Mochi à Noël",mariage:"Mochi se marie",champion:"Mochi champion",photo:"Mochi photographe",art:"Mochi peintre",musique:"Mochi musicien",shopping:"Mochi fait du shopping",courses:"Mochi fait les courses",resto:"Mochi au resto",cuisine:"Mochi cuisine",menage:"Mochi fait le ménage",jardin:"Mochi jardine",travaux:"Mochi bricole",deco:"Mochi décore",demenagement:"Mochi déménage",quotidien:"Mochi se lève",sante:"Mochi est malade",beaute:"Mochi se fait beau",sport:"Mochi fait du sport",velo:"Mochi à vélo",voiture:"Mochi en voiture",transports:"Mochi dans le métro",ecole:"Mochi à l’école",enfants:"Mochi et les jouets",bebe:"Mochi et le bébé",animaux:"Mochi et ses animaux",livres:"Mochi lit",loisirs:"Mochi joue",sorties:"Mochi au cinéma",hightech:"Mochi et ses écrans",travail:"Mochi travaille",papiers:"Mochi et les papiers",telephone:"Mochi au téléphone",bijoux:"Mochi couronné",dons:"Mochi a du cœur",liste:"Mochi a tout coché",epargne:"Mochi économise"},Rp=Object.keys(Jl).map(t=>`mochi-${t}`),bw=[{key:"emojis",label:"Émojis",items:Wl},{key:"panda",label:"Mochi",items:[...Kl,...Rp]},{key:"amour",label:"Amour",items:["coeur","coeurs","bisou","lettre","maison","pouce"]},{key:"noel",label:"Noël",items:["sapin","boule","etoile-noel","cadeau-noel","chaussette","sucre-orge","pain-epice","bonhomme-neige","pomme-pin"]},{key:"fete",label:"Fête",items:["ballons","gateau","cadeau","chapeau","couronne","notes","cupcake"]},{key:"deguise",label:"Déguisements",items:["lunettes","moustache","oreilles","noeud","fleurs","couronne","chapeau"]},{key:"nature",label:"Nature",items:["soleil","arcenciel","nuage","fleur","lune","etoile","papillon","coccinelle","trefle","avion"]},{key:"animaux",label:"Animaux",items:["panda","chat","chien","patte","papillon","coccinelle"]},{key:"miam",label:"Miam",items:["glace","cafe","cookie","pizza","cupcake","gateau"]}],Op={"emo-mdr":"Mort de rire","emo-amoureux":"Amoureux","emo-bisou":"Bisou","emo-calin":"Câlin","emo-coucou":"Coucou","emo-merci":"Merci","emo-bravo":"Bravo","emo-fete":"Fête","emo-coquin":"Clin d’œil","emo-timide":"Timide","emo-supplie":"S’il te plaît","emo-pleure":"Triste","emo-surpris":"Surpris","emo-reflechit":"Je réfléchis","emo-dodo":"Dodo","emo-cool":"Trop cool","emo-ange":"Petit ange","emo-costaud":"Courage","panda-rire":"Panda mort de rire","panda-amour":"Panda amoureux","panda-heureux":"Panda heureux","panda-bravo":"Panda bravo","panda-fete":"Panda fête","panda-serein":"Panda zen","panda-motive":"Panda motivé","panda-nostalgique":"Panda nostalgique","panda-fatigue":"Panda fatigué","panda-triste":"Panda triste","panda-stresse":"Panda stressé",coeur:"Cœur",coeurs:"Deux cœurs",bisou:"Bisou",lettre:"Lettre d’amour",maison:"Maison",pouce:"Pouce levé",ballons:"Ballons",gateau:"Gâteau",cadeau:"Cadeau",chapeau:"Chapeau de fête",couronne:"Couronne",notes:"Notes de musique",cupcake:"Cupcake",lunettes:"Lunettes cœur",moustache:"Moustache",oreilles:"Oreilles de chat",noeud:"Nœud",fleurs:"Couronne de fleurs",soleil:"Soleil",arcenciel:"Arc-en-ciel",nuage:"Nuage",fleur:"Fleur",lune:"Lune",etoile:"Étoile",papillon:"Papillon",coccinelle:"Coccinelle",trefle:"Trèfle",avion:"Avion en papier",panda:"Panda roux",chat:"Chat",chien:"Chien",patte:"Patte",glace:"Glace",cafe:"Café",cookie:"Cookie",pizza:"Pizza",sapin:"Sapin",boule:"Boule de Noël","etoile-noel":"Étoile du sapin","cadeau-noel":"Cadeau de Noël",chaussette:"Chaussette de Noël","sucre-orge":"Sucre d’orge","pain-epice":"Bonhomme en pain d’épice","bonhomme-neige":"Bonhomme de neige","pomme-pin":"Pomme de pin"},Dp=t=>{var e;return t.startsWith("mot:")?((e=Wn[t.slice(4)])==null?void 0:e.t.replace(`
`," "))??"Petit mot":Op[t]??Jl[t.replace(/^mochi-/,"")]??"Sticker"},Kn="mot:perso",Fp=40,Bi=[["#FF8FB1","#D6407A"],["#FF6B6B","#C92A2A"],["#FFA06B","#D9480F"],["#FFC53D","#E07B00"],["#7BD389","#2F8F46"],["#6FC3FF","#1F6FC7"],["#A58BFF","#5B3CC4"],["#5ED3C9","#0C8599"]];function Yl(t){const e=[];for(const r of t.trim().split(`
`)){let s="";for(const a of r.split(/\s+/).filter(Boolean))s&&(s+" "+a).length>13?(e.push(s),s=a):s=s?`${s} ${a}`:a;s&&e.push(s)}return e.slice(0,3)}const Xl=t=>t.i===Kn?`perso:${t.c??0}:${(t.t??"").slice(0,Fp)}`:t.i,yw=t=>t.i===Kn?(t.t??"Petit mot").replace(/\n/g," "):Dp(t.i);function ww(t,e){if(t===Kn){const s=Yl(e??""),a=Math.max(0,...s.map(n=>n.length));return Math.round(Math.min(420,Math.max(200,a*30)))}if(!t.startsWith("mot:"))return 200;const r=Wn[t.slice(4)];return r&&r.t.includes(`
`)?330:300}const Hs=new Map,vr=new Map,Za='ui-rounded, "SF Pro Rounded", "Nunito Variable", "Arial Rounded MT Bold", system-ui, sans-serif';function Ni(t){let e=Wn[t]??{t,c:"#FF8FB1",d:"#D6407A"},r=e.t.split(`
`);if(t.startsWith("perso:")){const[,f,...v]=t.split(":"),[b,w]=Bi[Number(f)]??Bi[0];e={t:v.join(":"),c:b,d:w},r=Yl(e.t),r.length||(r=["…"])}const s=120,a=s*1.02,n=document.createElement("canvas"),i=n.getContext("2d");i.font=`900 ${s}px ${Za}`;const o=Math.max(...r.map(f=>i.measureText(f).width)),l=40;n.width=Math.ceil(o+l*2),n.height=Math.ceil(a*r.length+l*2-(a-s)+10),i.font=`900 ${s}px ${Za}`,i.textAlign="center",i.textBaseline="middle",i.lineJoin="round";const c=n.width/2,p=r.map((f,v)=>l+s/2+v*a+4);return i.strokeStyle="#FFFFFF",i.lineWidth=44,r.forEach((f,v)=>i.strokeText(f,c,p[v])),i.strokeStyle=e.d,i.lineWidth=12,r.forEach((f,v)=>i.strokeText(f,c,p[v])),r.forEach((f,v)=>{const b=i.createLinearGradient(0,p[v]-s/2,0,p[v]+s/2);b.addColorStop(0,"#FFFFFF"),b.addColorStop(.18,e.c),b.addColorStop(1,e.d),i.fillStyle=b,i.fillText(f,c,p[v])}),n}let ya=null;function Ii(){var t;return ya||(ya=Promise.race([((t=document.fonts)==null?void 0:t.load(`900 120px ${Za}`))??Promise.resolve(),new Promise(e=>setTimeout(e,800))]).catch(()=>{})),ya}const Zl=t=>t.startsWith("mochi-")?`./art/mochi/${t.slice(6)}.webp`:`./art/stickers/${t}.webp`;function Jn(t,e){const r=Hs.get(t);if(r)return r;let s=vr.get(t);if(!s){s=new Set,vr.set(t,s);const a=n=>{Hs.set(t,n);const i=vr.get(t);vr.delete(t),i==null||i.forEach(o=>o())};if(t.startsWith("mot:"))Ii().then(()=>a(Ni(t.slice(4))));else if(t.startsWith("perso:"))Ii().then(()=>a(Ni(t)));else{const n=new Image;n.decoding="async",n.onload=()=>a(n),n.onerror=()=>vr.delete(t),n.src=Zl(t)}}return e&&s.add(e),null}function Mp(t){const e=Hs.get(t);if(!e)return 1;const r=e instanceof HTMLImageElement?e.naturalWidth:e.width,s=e instanceof HTMLImageElement?e.naturalHeight:e.height;return r?s/r:1}const $i=new Map;function _w(t){if(!t.startsWith("mot:")&&!t.startsWith("perso:"))return Zl(t);const e=Hs.get(t);if(!e)return null;let r=$i.get(t);return r||(r=e.toDataURL("image/png"),$i.set(t,r)),r}const Lp=t=>1+(1.7+1)*(t-1)**3+1.7*(t-1)**2;function qw(t,e,r=1,s){let a=!0;const n=e.length;return e.forEach((i,o)=>{const l=Xl(i),c=Jn(l,s);if(!c){a=!1;return}let p=1;if(r<1){const y=n>1?o/n*.55:0,j=Math.max(0,Math.min(1,(r-y)/.45));if(j<=0)return;p=Lp(j)}const f=i.s*p,v=f*Mp(l);t.save();const b=t.getTransform(),w=Math.hypot(b.a,b.b);t.shadowColor="rgba(29,26,43,0.22)",t.shadowBlur=9*w,t.shadowOffsetY=3.5*w,t.translate(i.x,i.y),t.rotate(i.r*Math.PI/180),t.drawImage(c,-f/2,-v/2,f,v),t.restore()}),a}function jw(t,e){let r=0;for(const s of t??[])Jn(Xl(s),e)||r++;return r===0}function Pw(t=[...Wl,...Kl]){for(const e of t)Jn(e)}const it=7,Yn=6,Bp={puissance4:{name:"Puissance 4",hint:"Aligner 4 jetons",art:"jeu-puissance4"},morpion:{name:"Morpion",hint:"Aligner 3 signes",art:"jeu-morpion"}},Np=t=>t.kind in Bp;function Sw(t){return{g:Array(t==="puissance4"?it*Yn:9).fill(0)}}function Nr(t,e){for(let r=Yn-1;r>=0;r--)if(t[r*it+e]===0)return r*it+e;return-1}function en(t,e,r){const s=Math.floor(e/it),a=e%it;for(const[n,i]of[[0,1],[1,0],[1,1],[1,-1]]){const o=[e];for(const l of[1,-1]){let c=s+n*l,p=a+i*l;for(;c>=0&&c<Yn&&p>=0&&p<it&&t[c*it+p]===r;)o.push(c*it+p),c+=n*l,p+=i*l}if(o.length>=4)return o}return null}const Ip=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],eu=(t,e)=>Ip.find(r=>r.every(s=>t[s]===e))??null;function Cw(t,e,r,s){const a=[...e.g];let n;if(t==="puissance4"){if(!(s>=0&&s<it))throw new Error("COUP_INTERDIT");if(n=Nr(a,s),n<0)throw new Error("COLONNE_PLEINE")}else{if(!(s>=0&&s<9)||a[s]!==0)throw new Error("COUP_INTERDIT");n=s}a[n]=r;const i=t==="puissance4"?en(a,n,r):eu(a,r),o={g:a,last:n,line:i};return i?{state:o,next:"end",winner:r}:a.includes(0)?{state:o,next:"other",winner:null}:{state:o,next:"end",winner:0}}function Ew(t,e){const s=[...Array(it).keys()].filter(l=>Nr(t,l)>=0);for(const l of[e,1])for(const c of s){const p=[...t],f=Nr(p,c);if(p[f]=l,en(p,f,l))return c}const a=s.filter(l=>{const c=[...t];c[Nr(c,l)]=e;const p=Nr(c,l);return p<0?!0:(c[p]=1,!en(c,p,1))}),n=a.length?a:s,i=n.map(l=>4-Math.abs(l-3));let o=Math.random()*i.reduce((l,c)=>l+c,0);for(let l=0;l<n.length;l++)if(o-=i[l],o<0)return n[l];return n[n.length-1]}function xw(t,e){const s=[...Array(9).keys()].filter(n=>t[n]===0);for(const n of[e,1])for(const i of s){const o=[...t];if(o[i]=n,eu(o,n))return i}if(t[4]===0&&Math.random()<.8)return 4;const a=[0,2,6,8].filter(n=>t[n]===0);return a.length&&Math.random()<.7?a[Math.floor(Math.random()*a.length)]:s[Math.floor(Math.random()*s.length)]}const Hr=t=>`${t.kind}:${[...t.players].sort().join()}`;function $p(t){const e=new Map;for(const r of t){const s=e.get(Hr(r));(!s||r.created_at>s.created_at||r.created_at===s.created_at&&r.id>s.id)&&e.set(Hr(r),r)}return t.filter(r=>r.status!=="en_cours"||e.get(Hr(r))===r)}const kw=(t,e,r)=>{const s=Hr({kind:e,players:[...r]});return t.find(a=>a.status==="en_cours"&&Hr(a)===s)},zi=new Map,Ui=new Set;function wa(t){for(let e=t.length-1;e>0;e--){const r=Math.floor(Math.random()*(e+1));[t[e],t[r]]=[t[r],t[e]]}return t}const Vi=(t,e)=>Array.isArray(t)&&t.length<=e&&new Set(t).size===t.length&&t.every(r=>Number.isInteger(r)&&r>=0&&r<e);function tu(t,e,r){const s=`nidoo.jeux.v2.${t}.${e}`,a=Array.from({length:e},(l,c)=>c),n=Math.min(e,Math.max(0,r));if(!n)return[];let i=null;try{if(Ui.has(s))throw new Error("stockage périmé");const l=localStorage.getItem(s),c=l&&JSON.parse(l);if(Array.isArray(c)&&Vi(c,e))i={file:[...c,...wa(a.filter(p=>!c.includes(p)))],pos:c.length};else if(c&&typeof c=="object"){const{file:p,pos:f}=c;Vi(p,e)&&p.length===e&&Number.isInteger(f)&&f>=0&&f<=e&&(i={file:[...p],pos:f})}}catch{}if(!i){const l=zi.get(s);i=l&&l.file.length===e?{file:[...l.file],pos:l.pos}:{file:wa([...a]),pos:0}}const o=[];for(;o.length<n;){if(i.pos>=e){const c=i.file[e-1],p=new Set(o.length?o:[c]),f=wa([...a]);i={file:[...f.filter(v=>!p.has(v)),...f.filter(v=>p.has(v))],pos:0}}const l=Math.min(n-o.length,e-i.pos);o.push(...i.file.slice(i.pos,i.pos+l)),i.pos+=l}zi.set(s,{file:[...i.file],pos:i.pos});try{localStorage.setItem(s,JSON.stringify(i))}catch{Ui.add(s)}return o}const zp=1e3,Aw=750,Tw=["#2B2540","#E5484D","#2F7FE0","#2F9E5B","#F5A524","#8A5CF0","#FFD23F","#F27BB5","#8A5A3B","#9A96AE","paillettes","arcenciel"],Rw="00000000-0000-4000-8000-00000000da7a",Ow={bataille:{name:"Bataille navale",hint:"Couler la flotte",art:"jeu-bataille",min:2,max:2},dessin:{name:"Dessine et devine",hint:"Fais deviner ton dessin",art:"jeu-dessin",min:2,max:2},quidenous:{name:"Qui de nous ?",hint:"Votez en secret",art:"jeu-quidenous",min:2,max:8},annee:{name:"Devine l’année",hint:"Dater une photo",art:"jeu-annee",min:2,max:8},telephone:{name:"Téléphone",hint:"Phrase, dessin…",art:"jeu-telephone",min:3,max:8},tour:{name:"La tour",hint:"Ne tremble pas",art:"jeu-tour",min:2,max:2},moitie:{name:"Moitié-moitié",hint:"Chacun sa moitié",art:"jeu-moitie",min:2,max:2}},Up=["annee","telephone","quidenous"],Dw=t=>!Up.includes(t.kind),Fw=(t,e)=>(t+e)%2===0?0:1,Mw=25,Lw=zp/2,Bw=5,Vp=["mange le plus","ronfle le plus fort","est toujours en retard","pleure devant les films","chante sous la douche","est le plus gourmand","range le moins sa chambre","a le plus de fous rires","est le plus grognon le matin","passe le plus de temps sur son téléphone","ferait le meilleur chef cuisinier","oublie toujours ses clés","raconte les pires blagues","danse le mieux","est le plus mauvais perdant","se lève le plus tôt","s’endort devant la télé","a le plus de patience","fait les meilleurs câlins","survivrait le plus longtemps sur une île déserte","est le plus têtu","parle le plus","a la meilleure mémoire","est le plus frileux","mange le plus de chocolat","ferait le meilleur maître d’école","a le plus peur des araignées","chante le plus faux","est le plus organisé","deviendra célèbre","garde le mieux un secret","fait les meilleurs gâteaux","est le plus aventurier","se perd le plus souvent","a le plus d’imagination","rit le plus fort","est le plus curieux","fait le plus de bêtises","est le roi ou la reine du canapé","prend le plus de photos","est le plus sportif","pique les frites dans l’assiette des autres","met le plus de temps à se préparer","ferait le meilleur président","est le plus généreux","a le plus de chance","ronchonne quand il a faim","aime le plus les animaux","oublie les anniversaires","raconte les meilleures histoires","est le plus drôle","a la main verte","gagne toujours aux jeux de société","trouve toujours une excuse","dort le plus","mange le plus lentement","envoie le plus de messages","ferait le meilleur détective","a les meilleures idées de sorties","serait le premier à sauter en parachute"],Hp=8,ru=[{cle:"manies",label:"Manies",emoji:"🧦",debut:60,cartes:["met plusieurs réveils à quelques minutes d’écart","garde le meilleur morceau pour la fin","relit le menu après avoir commandé","chante les instruments entre deux couplets","a toujours un verre d’eau à moitié plein quelque part","se prépare le plus vite pour sortir","s’assoit toujours à la même place","plie soigneusement les emballages vides","raconte la fin de son histoire avant le début","change de voix au téléphone","ouvre les placards en cherchant une idée de goûter","dit « attends » avant même de savoir pourquoi","se promène en chaussettes même en plein hiver","se regarde dans les vitrines en passant","lit à haute voix les panneaux sur la route","fait des listes pour tout","remue les pieds au rythme de la musique","change les meubles de place sur un coup de tête","prend dix photos pour n’en choisir qu’une","s’endort le plus vite pendant un trajet","parle à voix haute en faisant la cuisine","se lève pour vérifier que la porte est fermée","boit son chocolat quand il est déjà froid","cherche des formes dans les nuages","compte les marches en montant un escalier","imite les gens en racontant une conversation","se balade avec une petite réserve de goûters","a toujours une chanson dans la tête","sourit en lisant ses propres messages","termine ses phrases par « tu vois »"]},{cle:"talents",label:"Talents",emoji:"🎯",debut:90,cartes:["devine qui arrive rien qu’au bruit des clés","repère un arc-en-ciel avant tout le monde","réussit à ouvrir les bocaux les plus récalcitrants","reconnaît une ville sur une photo de rue","retient les paroles après une seule écoute","dessine le mieux de mémoire","trouve les mots les plus longs dans les jeux de lettres","fait rentrer toutes les valises dans le coffre","repère les constellations dans le ciel","sait faire rire quelqu’un sans dire un mot","reconnaît les épices en fermant les yeux","est le plus rapide pour démêler des écouteurs","calcule la monnaie de tête","trouve les meilleures rimes sur le moment","sait où est rangé le plus petit objet de la maison","remporte les duels de regard","imite le mieux le bruit des animaux","emballe les cadeaux aux formes les plus bizarres","réussit à faire tenir une tour de cartes","comprend les règles d’un jeu dès la première explication","reconnaît une fleur à son parfum","devine le coupable au début d’une enquête","fait les meilleures photos quand personne ne pose","se souvient du chemin après un seul passage","a la main verte même avec les plantes oubliées","sait choisir le melon le plus sucré","invente des histoires qui tiennent tout le monde en haleine","retrouve un titre de film avec deux indices","fait les avions en papier qui volent le plus loin","reconnaît un proche sur une photo de bébé"]},{cle:"liens",label:"Complicité",emoji:"💛",debut:120,cartes:["remarque tout de suite quand quelqu’un a besoin de souffler","donne des nouvelles même quand il ne se passe rien","se souvient des petits détails qu’on lui raconte","pense à laisser une part pour les absents","trouve les surnoms qui restent","propose de raccompagner les autres","nous fait découvrir le plus de nouvelles chansons","lance les applaudissements pour encourager quelqu’un","choisit des cadeaux qui tombent juste","aide les nouveaux à se sentir à leur place","nous rappelle les anniversaires à temps","envoie le message qui fait rire toute la famille","prend le temps de réexpliquer une règle","organise les retrouvailles les plus spontanées","sait faire la paix après un désaccord","nous raconte le mieux les histoires des anciens","propose de faire équipe avec la personne qui débute","nous motive quand on n’a plus envie de continuer","garde les cartes et les petits mots reçus","vient voir en cuisine si on a besoin d’aide","partage ses découvertes sans attendre qu’on lui demande","a le rire le plus contagieux autour de la table","pense à inclure les personnes qui habitent loin","prépare les boissons exactement comme chacun les aime","nous fait essayer des choses qu’on n’oserait pas faire seuls","sait quand un câlin vaut mieux qu’un conseil","donne une seconde vie aux jouets des autres","propose la première photo de groupe","trouve toujours un point commun entre deux personnes","fait durer les au revoir sur le pas de la porte"]},{cle:"couple",label:"Couple",emoji:"💞",debut:150,cartes:["trouve le plus de prétextes pour prolonger un câlin","se souvient de la tenue de l’autre le jour de la rencontre","lance des « tu te rappelles quand… » juste avant de dormir","fait le premier pas pour se réconcilier","prépare le plus souvent une petite surprise sans occasion spéciale","cherche la main de l’autre en marchant","a inventé le plus de surnoms pour l’autre","se met à sourire avant même de décrocher un appel de l’autre","remarque tout de suite une nouvelle coupe de cheveux","dit « encore cinq minutes » au moment de se quitter","se laisse le plus facilement convaincre de danser dans la cuisine","envoie le plus de chansons pour dire « je pense à toi »","propose les rendez-vous les plus originaux","prend le plus de photos de nous deux","repère dans la rue les endroits où on aimerait habiter","sait quand l’autre a envie de parler sans chercher de solution","écrit les plus longs messages de bonne nuit","fait le plus souvent goûter la première bouchée de son plat à l’autre","préfère régler un petit désaccord avant de se coucher","fait rire l’autre avec un seul regard","sait transformer une soirée ordinaire en rendez-vous","raconte le mieux notre rencontre","pense à prendre une veste en plus pour l’autre","célèbre le plus de petites dates de notre histoire","met la tête sur l’épaule de l’autre dès le début du film","reconnaît la voix de l’autre même dans une foule","laisse le plus de petits mots à des endroits inattendus","a du mal à garder une surprise jusqu’au jour prévu","parle le plus souvent de ce qu’on fera dans dix ans","trouve les mots pour redonner confiance à l’autre"]}];function Gp(t){return typeof t=="number"?ru.find(e=>t>=e.debut&&t<e.debut+e.cartes.length):void 0}function Nw(t){if(typeof t=="string")return t;if(t===void 0)return"…";const e=Gp(t);return(e?e.cartes[t-e.debut]:Vp[t])??"…"}function Iw(t){return t===2?"Qui de nous deux":`Qui de nous ${["","","deux","trois","quatre","cinq","six","sept","huit"][t]??t}`}function $w(t=Hp,e=ru[0]){return tu(`quidenous.${e.cle}`,e.cartes.length,t).map(r=>e.debut+r)}const rt=8,Qp=[4,3,3,2];function zw(){for(;;){const t=new Set,e=[];let r=!0;for(const s of Qp){let a=!1;for(let n=0;n<300&&!a;n++){const i=Math.random()<.5,o=Math.floor(Math.random()*(i?rt:rt+1-s)),l=Math.floor(Math.random()*(i?rt+1-s:rt)),c=Array.from({length:s},(f,v)=>(o+(i?0:v))*rt+l+(i?v:0));c.some(f=>{for(let v=-1;v<=1;v++)for(let b=-1;b<=1;b++){const w=Math.floor(f/rt)+v,y=f%rt+b;if(w>=0&&w<rt&&y>=0&&y<rt&&t.has(w*rt+y))return!0}return!1})||(c.forEach(f=>t.add(f)),e.push(c),a=!0)}if(!a){r=!1;break}}if(r)return e}}function Uw(t,e){if(t.status!=="en_cours"||!t.players.includes(e))return!1;const r=t.players.indexOf(e),s=t.players.length;switch(t.kind){case"bataille":{const a=t.state;return a.phase==="placement"?!a.pret[r]:t.turn===e}case"quidenous":return!t.state.votes.includes(e);case"dessin":return t.turn===e;case"annee":return r>0&&!t.state.fait.includes(e);case"telephone":return t.state.avance.some((a,n)=>a<s&&t.players[(n+a)%s]===e);case"tour":return t.turn===e;case"moitie":{const a=t.state;return a.faits[r]<a.sujets.length}}}function Vw(t){const e=t.players.length;switch(t.kind){case"bataille":{const r=t.state;return r.phase==="placement"?t.players.filter((s,a)=>!r.pret[a]):t.turn?[t.turn]:[]}case"quidenous":return t.players.filter(r=>!t.state.votes.includes(r));case"dessin":return t.turn?[t.turn]:[];case"annee":return t.players.slice(1).filter(r=>!t.state.fait.includes(r));case"telephone":{const r=t.state;return[...new Set(r.avance.flatMap((s,a)=>s<e?[t.players[(a+s)%e]]:[]))]}case"tour":return t.turn?[t.turn]:[];case"moitie":{const r=t.state;return t.players.filter((s,a)=>r.faits[a]<r.sujets.length)}}}const Hi=t=>t.toLowerCase().replace(/œ/g,"oe").replace(/æ/g,"ae").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z]/g,"");function Hw(t,e){const r=Hi(t),s=Hi(e);return!!r&&(r===s||r===s+"s"||r===s+"x"||s===r+"s")}const lr=6;function su(t=new Date,e=gl()){const r=s=>new Intl.DateTimeFormat("en-CA",{timeZone:s,year:"numeric",month:"2-digit",day:"2-digit"}).format(t);try{return r(e)}catch{return r("Europe/Paris")}}const Gw=t=>lr-t,Qw=(t,e=su())=>t&&t.day===e?t:null,Wp=t=>!!t&&(t.trouve||t.mots.length>=lr),Ww=(t,e)=>(t!=null&&t.mots.length?t.langue:e==null?void 0:e.langue)??"fr",Kw={fr:["AZERTYUIOP","QSDFGHJKLM","WXCVBN"],en:["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"],es:["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"],pt:["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"],it:["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"],de:["QWERTZUIOP","ASDFGHJKL","YXCVBNM"]};function Jw(t,e,r,s=Date.now()){return Wp(t)?"fini":!(t!=null&&t.mots.length)||r<=1||t.auteurs[t.auteurs.length-1]!==e?"moi":t.reprise&&Date.parse(t.reprise)>s?"autres":"moi"}function Yw(t){if(t.seul)return t.n?"À toi de continuer":"À toi de deviner";if(!t.n)return"Qui va commencer ?";const e=t.premier==="moi"?"Tu as commencé":`${t.premier} a commencé`;return t.tour==="autres"?t.sonTour?`${e}, c’est son tour`:`${t.premier==="moi"?e:"Tu as joué"}, au tour ${t.tourDe??"des autres"}`:`${e}, ${t.jeViensDeJouer?"à toi de rejouer":"à ton tour"} !`}const Xw=(t,e=!1)=>t===lr-1&&!e?"Dernier essai":t?`${t} essai${t>1?"s":""} sur ${lr}`:`${lr} essais`;function Zw(t){const e=t[0];if(!e)return[];const r=[...t].reverse().find(s=>s!==e);return r?[e,r]:[e]}function e_(t,e,r,s){const a=[...new Set([...e].reverse())].filter(i=>t.includes(i)),n=[...new Set([t[0],...r&&t.includes(r)?[r]:[],...a,...t])];return t.length<=s?{devant:t,autres:[]}:{devant:n.slice(0,s-1),autres:n.slice(s-1)}}const t_=(t,e=!1)=>t<=1?"Du premier coup, incroyable !":t===2?"En 2 essais, quel flair !":t===3?"En 3 essais, bien joué !":t===4?"En 4 essais, bien vu !":t<lr?`En ${t} essais, bien cherché !`:`${e?"Tu as":"Vous avez"} trouvé le mot au dernier essai !`,r_=t=>t.some(e=>[...e].filter(r=>r==="2").length>=4)?"Si près : il ne manquait qu’une lettre !":"On se rattrape avec le prochain !";function s_(t=new Date){const[e,r,s]=new Intl.DateTimeFormat("en-GB",{timeZone:gl(),hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(t).split(":").map(Number);return 864e5-((e*60+r)*60+s)*1e3-t.getMilliseconds()}function a_(t){const e=Math.ceil(t/6e4);return e<=1?"dans une minute":e<60?`dans ${e} min`:`dans ${Math.floor(e/60)} h${e%60?` ${String(e%60).padStart(2,"0")}`:""}`}const br=(t,e,r,s=28)=>Array.from({length:s+1},(a,n)=>[Math.round(t+r*Math.cos(n/s*Math.PI*2)),Math.round(e+r*Math.sin(n/s*Math.PI*2))]).flat(),Ce=(t,e,...r)=>({c:t,w:e,p:r});[Ce(4,14,...br(500,375,120)),...Array.from({length:8},(t,e)=>{const r=e/8*Math.PI*2;return Ce(4,12,Math.round(500+160*Math.cos(r)),Math.round(375+160*Math.sin(r)),Math.round(500+240*Math.cos(r)),Math.round(375+240*Math.sin(r)))})],Ce(0,14,470,680,470,450),Ce(0,14,530,680,530,450),Ce(3,14,...br(500,330,160)),[Ce(3,12,500,680,500,420),...[0,1,2,3,4].map(t=>{const e=t/5*Math.PI*2;return Ce(5,12,...br(Math.round(500+85*Math.cos(e)),Math.round(330+85*Math.sin(e)),55,18))}),Ce(4,14,...br(500,330,40,16))],Ce(0,12,...br(500,420,180)),Ce(0,12,360,300,340,160,440,250),Ce(0,12,640,300,660,160,560,250),Ce(0,16,440,400,442,402),Ce(0,16,560,400,562,402),Ce(1,10,480,470,500,490,520,470),Ce(0,6,380,480,250,460),Ce(0,6,380,500,250,520),Ce(0,6,620,480,750,460),Ce(0,6,620,500,750,520);const n_=["Un chat qui fait du ski","Mamie mange une glace géante","Un poisson qui lit le journal","Le soleil qui fait la sieste","Une maison qui s’envole","Un arbre qui danse sous la pluie","Papa qui pêche une baleine","Une fleur qui chante"],Kp={largeur:230,epaisseur:30},_a=90,i_=145,Ir=(t,e)=>[[-t/2,-e/2],[t/2,-e/2],[t/2,e/2],[-t/2,e/2]],Gi=(t,e,r=-Math.PI/2)=>Array.from({length:t},(s,a)=>[e*Math.cos(r+a*2*Math.PI/t),e*Math.sin(r+a*2*Math.PI/t)]),Jp=(t,e=9)=>[...Array.from({length:e+1},(r,s)=>[t*Math.cos(Math.PI+s*Math.PI/e),t*Math.sin(Math.PI+s*Math.PI/e)])],Gs=[{nom:"un carré",pts:Ir(46,46),couleur:"#B9A6F2",fonce:"#8C74D9"},{nom:"une brique",pts:Ir(92,32),couleur:"#F9B490",fonce:"#E58A5E"},{nom:"une planche",pts:Ir(128,20),couleur:"#F7D27A",fonce:"#D9A93E"},{nom:"un triangle",pts:Gi(3,34),couleur:"#9FDCC0",fonce:"#5FB893"},{nom:"une maisonnette",pts:[[-25,26],[25,26],[25,-4],[0,-28],[-25,-4]],couleur:"#F5A3BD",fonce:"#DB6F92"},{nom:"un trapèze",pts:[[-40,17],[40,17],[22,-17],[-22,-17]],couleur:"#9CC8F2",fonce:"#5F9CD9"},{nom:"une demi-lune",pts:Jp(36),couleur:"#FFC98A",fonce:"#E99C45"},{nom:"un hexagone",pts:Gi(6,27,0),couleur:"#A8E0D0",fonce:"#62B9A0"},{nom:"un petit carré",pts:Ir(32,32),couleur:"#F2B8E0",fonce:"#D27BB5"}],qa=(t,e)=>t.x*e.x+t.y*e.y,Yp=(t,e)=>t.x*e.y-t.y*e.x;class tn{constructor(e,r,s,a,n,i=!1){this.loc=[],this.nloc=[],this.vx=0,this.vy=0,this.w=0,this.dort=!1,this.calme=0,this.rayon=0,this.monde=[],this.normales=[],this.k=e;let o=0,l=0,c=0;for(let b=0;b<r.length;b++){const[w,y]=r[b],[j,C]=r[(b+1)%r.length],A=w*C-j*y;o+=A/2,l+=(w+j)*A/6,c+=(y+C)*A/6}l/=o,c/=o;let p=r.map(([b,w])=>({x:b-l,y:w-c}));o<0&&(p=p.reverse()),o=Math.abs(o);let f=0;for(let b=0;b<p.length;b++){const w=p[b],y=p[(b+1)%p.length],j=Math.abs(Yp(w,y));f+=j*(qa(w,w)+qa(w,y)+qa(y,y))/12}this.loc=p,this.nloc=p.map((b,w)=>{const y=p[(w+1)%p.length],j=y.x-b.x,C=y.y-b.y,A=Math.hypot(j,C);return{x:C/A,y:-j/A}}),this.rayon=Math.max(...p.map(b=>Math.hypot(b.x,b.y))),this.x=s,this.y=a,this.a=n;const v=o*.01;this.im=i?0:1/v,this.iI=i?0:1/(f*.01),this.maj()}get fixe(){return this.im===0&&!this.dort}maj(){const e=Math.cos(this.a),r=Math.sin(this.a);this.monde=this.loc.map(s=>({x:this.x+e*s.x-r*s.y,y:this.y+r*s.x+e*s.y})),this.normales=this.nloc.map(s=>({x:e*s.x-r*s.y,y:r*s.x+e*s.y}))}}const gs=1,Xp=.6;function Qi(t,e){let r=-1/0,s=0;for(let a=0;a<t.monde.length;a++){const n=t.normales[a],i=t.monde[a];let o=1/0;for(const l of e.monde)o=Math.min(o,n.x*(l.x-i.x)+n.y*(l.y-i.y));o>r&&(r=o,s=a)}return{sep:r,arete:s}}function Wi(t,e,r,s,a){const n=e*t[0].x+r*t[0].y-s,i=e*t[1].x+r*t[1].y-s,o=[];if(n<=0&&o.push(t[0]),i<=0&&o.push(t[1]),n*i<0){const l=n/(n-i);o.push({x:t[0].x+l*(t[1].x-t[0].x),y:t[0].y+l*(t[1].y-t[0].y),id:a})}return o}function Zp(t,e){const r=e.x-t.x,s=e.y-t.y,a=t.rayon+e.rayon+gs;if(r*r+s*s>a*a)return null;const n=Qi(t,e);if(n.sep>gs)return null;const i=Qi(e,t);if(i.sep>gs)return null;let o=t,l=e,c=n.arete,p=!1;i.sep>n.sep+.05&&(o=e,l=t,c=i.arete,p=!0);const f=o.monde.length,v=o.monde[c],b=o.monde[(c+1)%f],w=Math.hypot(b.x-v.x,b.y-v.y),y=(b.x-v.x)/w,j=(b.y-v.y)/w,C=j,A=-y;let k=0,N=1/0;for(let de=0;de<l.normales.length;de++){const le=C*l.normales[de].x+A*l.normales[de].y;le<N&&(N=le,k=de)}const I=l.monde.length,U=l.monde[k],H=l.monde[(k+1)%I],te=(p?1e3:0)+c*100;let ee=[{x:U.x,y:U.y,id:te+k},{x:H.x,y:H.y,id:te+(k+1)%I}];if(ee=Wi(ee,-y,-j,-(y*v.x+j*v.y),te+50),ee.length<2||(ee=Wi(ee,y,j,y*b.x+j*b.y,te+60),ee.length<2))return null;const ne=C*v.x+A*v.y,we=[];for(const de of ee){const le=C*de.x+A*de.y-ne;le<=gs&&we.push({x:de.x,y:de.y,sep:le,id:de.id})}return we.length?p?{nx:-C,ny:-A,pts:we}:{nx:C,ny:A,pts:we}:null}class o_{constructor(e=[]){this.corps=[],this.gravite=900,this.sousPas=6,this.iterations=8,this.contacts=new Map,this.temps=0,this.calmeDepuis=0;const{largeur:r,epaisseur:s}=Kp;this.socle=new tn(-1,Ir(r,s),0,s/2,0,!0);for(const a of e){const n=this.creer(a);n.dort=!0}}creer(e){const r=Gs[e.k]??Gs[0],s=new tn(e.k,r.pts,e.x,e.y,e.a);return this.corps.push(s),s}ajouter(e){const r=this.creer(e);return this.calmeDepuis=0,r}pas(e=1/60){const r=e/this.sousPas;for(let a=0;a<this.sousPas;a++)this.sousPasDe(r);this.temps+=e;let s=!1;for(const a of this.corps)a.dort||a.y>_a||(Math.hypot(a.vx,a.vy)>3||Math.abs(a.w)>.06)&&(s=!0);this.calmeDepuis=s?0:this.calmeDepuis+e}sousPasDe(e){const r=this.corps.filter(l=>!l.dort&&l.y<3e3);for(const l of r)l.vy+=this.gravite*e;const s=new Set,a=[this.socle,...this.corps];for(let l=0;l<a.length;l++)for(let c=l+1;c<a.length;c++){const p=a[l],f=a[c],v=!p.dort&&p.im>0,b=!f.dort&&f.im>0;if(!v&&!b||p.y>3e3||f.y>3e3)continue;const w=Zp(p,f),y=`${l}:${c}`;if(!w)continue;p.dort&&(p.dort=!1),f.dort&&(f.dort=!1),s.add(y);const j=this.contacts.get(y),C=w.pts.map(A=>{const k=j==null?void 0:j.pts.find(N=>N.id===A.id);return{...A,pn:(k==null?void 0:k.pn)??0,pt:(k==null?void 0:k.pt)??0,mn:0,mt:0,biais:0,rax:0,ray:0,rbx:0,rby:0}});this.contacts.set(y,{a:p,b:f,nx:w.nx,ny:w.ny,pts:C,mu:.8})}for(const l of[...this.contacts.keys()])s.has(l)||this.contacts.delete(l);const n=[...this.contacts.values()],i=l=>l.dort?0:l.im,o=l=>l.dort?0:l.iI;for(const l of n){const{a:c,b:p,nx:f,ny:v}=l,b=v,w=-f;for(const y of l.pts){y.rax=y.x-c.x,y.ray=y.y-c.y,y.rbx=y.x-p.x,y.rby=y.y-p.y;const j=y.rax*v-y.ray*f,C=y.rbx*v-y.rby*f,A=i(c)+i(p)+o(c)*j*j+o(p)*C*C;y.mn=A>0?1/A:0;const k=y.rax*w-y.ray*b,N=y.rbx*w-y.rby*b,I=i(c)+i(p)+o(c)*k*k+o(p)*N*N;y.mt=I>0?1/I:0,y.biais=-.2/e*Math.min(0,y.sep+Xp);const U=y.pn*f+y.pt*b,H=y.pn*v+y.pt*w;c.dort||(c.vx-=c.im*U,c.vy-=c.im*H,c.w-=c.iI*(y.rax*H-y.ray*U)),p.dort||(p.vx+=p.im*U,p.vy+=p.im*H,p.w+=p.iI*(y.rbx*H-y.rby*U))}}for(let l=0;l<this.iterations;l++)for(const c of n){const{a:p,b:f,nx:v,ny:b,mu:w}=c,y=b,j=-v;for(const C of c.pts){const A=f.vx-f.w*C.rby-(p.vx-p.w*C.ray),k=f.vy+f.w*C.rbx-(p.vy+p.w*C.rax),N=A*v+k*b;let I=C.mn*(-N+C.biais);const U=C.pn;C.pn=Math.max(U+I,0),I=C.pn-U;let H=I*v,te=I*b;p.dort||(p.vx-=p.im*H,p.vy-=p.im*te,p.w-=p.iI*(C.rax*te-C.ray*H)),f.dort||(f.vx+=f.im*H,f.vy+=f.im*te,f.w+=f.iI*(C.rbx*te-C.rby*H));const ee=f.vx-f.w*C.rby-(p.vx-p.w*C.ray),ne=f.vy+f.w*C.rbx-(p.vy+p.w*C.rax),we=ee*y+ne*j;let de=C.mt*-we;const le=w*C.pn,he=C.pt;C.pt=Math.max(-le,Math.min(he+de,le)),de=C.pt-he,H=de*y,te=de*j,p.dort||(p.vx-=p.im*H,p.vy-=p.im*te,p.w-=p.iI*(C.rax*te-C.ray*H)),f.dort||(f.vx+=f.im*H,f.vy+=f.im*te,f.w+=f.iI*(C.rbx*te-C.rby*H))}}for(const l of r)l.im!==0&&(l.vx*=.9995,l.vy*=.9995,l.w*=.998,l.x+=l.vx*e,l.y+=l.vy*e,l.a+=l.w*e,l.maj())}calme(e=.45){return this.calmeDepuis>=e||this.temps>12}tombees(){return this.corps.flatMap((e,r)=>e.y>_a?[r]:[])}sommet(e){let r=0;return this.corps.forEach((s,a)=>{if(!(a===e||s.y>_a))for(const n of s.monde)r=Math.min(r,n.y)}),r}etat(){return this.corps.map(e=>({k:e.k,x:Math.round(e.x*100)/100,y:Math.round(e.y*100)/100,a:Math.round(e.a*1e4)/1e4}))}contours(){return this.corps.map(e=>({k:e.k,pts:e.monde,dort:e.dort}))}}function l_(t){return new tn(t.k,(Gs[t.k]??Gs[0]).pts,t.x,t.y,t.a).monde}const u_=t=>t-150,eh={"Pizza quatre fromages":"pizza","Glace à l’italienne":"glace","Cookie XXL":"cookie","Cupcake vanille":"cupcake","Gâteau aux trois chocolats":"gateau","Pain d’épice":"pain-epice","Marché de Noël":"sapin"};function T(t,e,r){return[t,e,r].map((s,a)=>{const n=s.indexOf(" "),i=s.slice(n+1);return{nom:i,emoji:s.slice(0,n),art:eh[i],fond:["#FDE68A","#BFDBFE","#FBCFE8"][a]}})}const Xn=[{cle:"festin",label:"Festin",emoji:"🥐",cartes:[T("🥐 Croissant aux amandes","🍞 Pain perdu","🥯 Bagel grillé"),T("🍓 Fraises à la crème","🍍 Ananas rôti","🍑 Pêches au sirop"),T("🍕 Pizza quatre fromages","🥙 Kebab garni","🍔 Burger maison"),T("🍪 Cookie XXL","🍫 Brownie fondant","🧁 Cupcake vanille"),T("🍣 Sushis","🥟 Raviolis vapeur","🍜 Ramen"),T("🍉 Jus de pastèque","🥭 Smoothie mangue","🍋 Citronnade glacée"),T("🥞 Pancakes au sirop","🍳 Œufs brouillés","🥣 Granola aux fruits"),T("🥔 Gratin dauphinois","🍟 Frites au paprika","🥔 Pommes de terre farcies"),T("🍰 Fraisier","🎂 Gâteau aux trois chocolats","🥧 Tarte au citron"),T("🧀 Raclette","🫕 Fondue savoyarde","🥓 Tartiflette"),T("🥕 Carottes à croquer","🥒 Concombre au yaourt","🍅 Tomates cerises"),T("🍿 Pop-corn au caramel","🥨 Bretzel salé","🥜 Cacahuètes grillées"),T("🍝 Spaghettis au pesto","🍝 Lasagnes","🧀 Macaronis gratinés"),T("🍦 Glace à l’italienne","🍧 Granité à la fraise","🍨 Coupe glacée"),T("🥖 Sandwich au poulet","🌯 Wrap aux falafels","🥪 Croque-monsieur"),T("🥘 Paëlla","🍚 Riz cantonais","🍄 Risotto aux champignons"),T("🍯 Miel de fleurs","🍓 Confiture de fraises","🌰 Crème de marrons"),T("🍗 Brochettes grillées","🌽 Maïs au barbecue","🫑 Poivrons marinés"),T("🍬 Caramels mous","🍭 Sucettes acidulées","🍡 Guimauves"),T("🍲 Soupe à l’oignon","🎃 Velouté de courge","🥣 Bouillon aux vermicelles"),T("🥥 Eau de coco","🧋 Thé aux perles","🥛 Lait à la banane"),T("🧇 Gaufre de Liège","🍩 Donut fourré","🥞 Crêpe au sucre"),T("🫒 Tapenade","🧆 Houmous","🥑 Guacamole"),T("🍏 Pomme acidulée","🍒 Cerises","🍇 Raisin noir"),T("🥮 Flan pâtissier","🍮 Crème brûlée","🍚 Riz au lait"),T("🐟 Saumon fumé","🍤 Crevettes grillées","🐠 Poisson pané"),T("🥗 Salade grecque","🥬 Salade César","🥕 Taboulé aux herbes"),T("☕ Chocolat viennois","🫖 Thé à la menthe","🍎 Jus de pomme chaud"),T("🥧 Quiche aux poireaux","🍅 Tarte à la tomate","🧀 Soufflé au fromage"),T("🍫 Truffes au chocolat","🍪 Sablés à la cannelle","🍯 Pain d’épice")]},{cle:"sorties",label:"Sorties",emoji:"🎡",cartes:[T("🎢 Grand huit","🎡 Grande roue","🚗 Auto-tamponneuses"),T("🎤 Concert en plein air","🎭 Spectacle d’humour","🎩 Spectacle de magie"),T("🛶 Balade en kayak","⛵ Sortie en voilier","🏄 Cours de surf"),T("🎳 Bowling","⛳ Minigolf","🎱 Billard"),T("🌳 Pique-nique au parc","🔥 Soirée feu de camp","🏖️ Goûter sur la plage"),T("🔭 Planétarium","🦕 Musée des dinosaures","🐠 Aquarium"),T("🚴 Voie verte à vélo","🥾 Sentier de montagne","🐴 Balade à cheval"),T("🧗 Mur d’escalade","🌲 Accrobranche","🪂 Tyrolienne géante"),T("🎬 Cinéma en plein air","🎟️ Avant-première","🍿 Marathon de films"),T("📚 Salon du livre","🎨 Marché des artistes","🏺 Brocante"),T("🍞 Atelier de boulangerie","🍫 Visite d’une chocolaterie","🧀 Dégustation de fromages"),T("🏰 Château médiéval","🗼 Tour panoramique","🗿 Ruines antiques"),T("🎮 Salle d’arcade","🧩 Jeu d’évasion","🔍 Enquête en ville"),T("🛼 Piste de rollers","⛸️ Patinoire","🛹 Skatepark"),T("🌻 Champ de tournesols","🦋 Serre à papillons","🌷 Jardin botanique"),T("🐐 Ferme pédagogique","🐝 Visite d’une ruche","🍎 Cueillette de pommes"),T("🎺 Festival de jazz","🪩 Bal de quartier","🎙️ Karaoké en cabine"),T("🚂 Train à vapeur","🚡 Téléphérique","🛺 Visite en tuk-tuk"),T("🛷 Descente en luge","⛷️ Piste de ski","❄️ Balade en raquettes"),T("🐚 Chasse aux coquillages","🏰 Concours de châteaux de sable","🪁 Festival de cerfs-volants"),T("🎃 Labyrinthe hanté","🎄 Marché de Noël","🎊 Carnaval"),T("🪵 Cabane dans les arbres","⛺ Camping au lac","🛖 Nuit en yourte"),T("🎨 Atelier peinture","🏺 Cours de poterie","📷 Safari photo"),T("🏀 Match de basket","⚽ Finale de foot","🎾 Tournoi de tennis"),T("🏊 Piscine à vagues","🛝 Parc aquatique","🛶 Pédalo sur le lac"),T("🚀 Cité de l’espace","🛩️ Musée de l’aviation","⛴️ Visite d’un paquebot"),T("🎆 Feu d’artifice","🏮 Défilé de lanternes","🌠 Nuit des étoiles"),T("🕵️ Chasse au trésor","🧭 Course d’orientation","🌽 Labyrinthe de maïs"),T("🏎️ Karting","🏹 Tir à l’arc","🤸 Parc de trampolines"),T("🍜 Marché de nuit","🥞 Brunch en terrasse","🧺 Dîner sur une péniche")]},{cle:"inventions",label:"Petits plaisirs",emoji:"😌",cartes:[T("🛏️ Draps propres","🧦 Chaussettes toutes douces","🧺 Serviette encore chaude"),T("☀️ Grasse matinée","💤 Sieste sur le canapé","🌙 Soirée à traîner au lit"),T("👖 Billet retrouvé dans une poche","📦 Colis en avance","🎁 Cadeau sans occasion"),T("🚦 Tous les feux au vert","🚗 Place juste devant chez toi","🚌 Bus qui t’attend"),T("🍞 Croûton de la baguette","🍫 Fond du pot de chocolat","🥣 Pâte à gâteau sur la cuillère"),T("💆 Massage du dos","🫠 Grattouilles dans les cheveux","🤗 Gros câlin"),T("📱 Téléphone à 100 %","🔌 Chargeur à portée de main","📶 Wi-Fi qui marche partout"),T("🧊 Oreiller côté frais","🛌 Lit déjà chaud","🌧️ Bruit de la pluie dehors"),T("🎵 Ta chanson à la radio","🎬 Ton film préféré à la télé","📺 Nouvel épisode ce soir"),T("🍟 Frite en plus au fond du sac","🍕 Dernière part de pizza","🍪 Biscuit en plus avec le café"),T("💬 Message qui fait sourire","📸 Vieille photo retrouvée","🎙️ Vocal plein de fous rires"),T("🚿 Douche bien chaude","🛁 Bain moussant","🧴 Crème qui sent bon"),T("👕 Pyjama dès le retour","🛋️ Plaid sur le canapé","🥿 Chaussons moelleux"),T("🥐 Odeur de la boulangerie","☕ Odeur du café frais","🍰 Odeur du gâteau au four"),T("🧽 Cuisine déjà nettoyée","🧹 Sol sans une miette","👚 Linge déjà plié"),T("🛒 Caisse sans attente","🏷️ Promo sur ton article préféré","🛍️ Dernier modèle à ta taille"),T("🏖️ Pieds dans le sable","🌊 Bruit des vagues","🌅 Coucher de soleil"),T("🎧 Musique à fond en solo","🎤 Karaoké en duo","💃 Danse dans la cuisine"),T("🥘 Dîner déjà prêt","🥞 Petit déjeuner au lit","🍱 Restes pour demain midi"),T("🐶 Chien qui fait la fête","🐈 Chat qui ronronne sur toi","🐦 Oiseaux au réveil"),T("📅 Week-end de trois jours","🗓️ Mercredi libre","🥳 Vendredi qui finit à midi"),T("🧣 Mains autour d’un chocolat chaud","🧤 Mains dans les poches","🔥 Pieds près du radiateur"),T("🚆 Siège côté fenêtre","🪑 Place libre à côté de toi","🧳 Bagage qui arrive en premier"),T("🎞️ Bêtisier du film","😂 Vidéo drôle d’un proche","📷 Photos ratées de famille"),T("🪴 Nouvelle feuille sur une plante","🌷 Bouquet surprise","☀️ Rayon de soleil sur le canapé"),T("📕 Chapitre de plus sous la couette","🧩 Dernière pièce du puzzle","🎮 Dernière partie gagnée"),T("🫧 Papier bulle à éclater","📦 Film plastique à décoller","🖊️ Stylo neuf qui glisse bien"),T("🕯️ Bougie parfumée","🧼 Odeur du linge propre","🍊 Odeur de la clémentine"),T("🍳 Dimanche en pyjama","🚶 Balade après le repas","🍿 Film tous ensemble"),T("📵 Soirée sans notification","🏡 Maison rien que pour toi","🕰️ Matin sans réveil")]},{cle:"couple",label:"Couple",emoji:"💞",cartes:[T("💌 Mot dans ta poche","💐 Fleurs sans occasion","🍫 Goûter préféré en rentrant"),T("🍽️ Resto du vendredi soir","🍿 Ciné du samedi","🥞 Brunch du dimanche"),T("📷 Premier selfie à deux","💬 Tout premier message","🎟️ Billet de votre premier ciné"),T("🥐 Croissants au lit","☕ Café prêt au réveil","🍳 Petit déjeuner préparé à deux"),T("🎶 Votre chanson","💕 Votre surnom secret","🤫 Votre regard complice en soirée"),T("🌊 Week-end à la mer","🏡 Week-end à la campagne","🌆 Week-end dans une grande ville"),T("💬 Texto du matin","🎙️ Vocal à la pause","📞 Appel avant de dormir"),T("🍕 Pizza en pyjama","🍝 Pâtes maison à deux","🍣 Sushis devant une série"),T("📱 Photo de vous en fond d’écran","🖼️ Photo sur la table de nuit","🧲 Photo sur le frigo"),T("🤗 Gros câlin en rentrant","💋 Bisou sur le front","🤝 Main dans la main dans la rue"),T("🎳 Bowling à deux","🕹️ Duel à la console","🃏 Partie de cartes au lit"),T("🚲 Balade à vélo","🚙 Virée sans destination","🚶 Tour du quartier à deux"),T("👕 Son sweat préféré","🛌 Son côté du lit","🔌 Son chargeur toujours disponible"),T("💃 Danse dans le salon","🎤 Karaoké en duo","🍳 Concours de cuisine à deux"),T("🛋️ Sieste sous le même plaid","☕ Discussion autour d’un café","🛍️ Après-midi boutiques"),T("🧺 Pique-nique improvisé","🎟️ Places de concert surprise","🛁 Bain préparé pour toi"),T("🎢 Fête foraine en amoureux","🧁 Tour des pâtisseries","🌅 Balade au coucher du soleil"),T("🎵 Playlist préparée pour toi","🎧 Écouteurs partagés","📻 Dédicace de votre chanson"),T("📆 Soirée à deux chaque semaine","🎲 Sortie surprise chaque mois","🧳 Grand voyage une fois par an"),T("🧦 Chaussettes assorties","💍 Bagues gravées","🧥 Pulls échangés"),T("🍓 Fraises au chocolat","🍪 Cookie géant à partager","🍨 Deux cuillères pour une glace"),T("💌 Premiers mots doux","📦 Boîte à souvenirs","🎥 Vidéos de vos fous rires"),T("📺 Série rien qu’à vous","🧩 Puzzle le dimanche","🎮 Jeu en équipe"),T("🏃 Footing à deux","🥾 Randonnée avec pique-nique","🏊 Longueurs à la piscine"),T("🎂 Gâteau fait maison","🎉 Anniversaire avec vos proches","🧳 Voyage d’anniversaire à deux"),T("🐾 Adopter un animal","🪴 Faire pousser des aromates","🏠 Refaire la déco du salon"),T("🧼 Vaisselle déjà faite","🧺 Lessive déjà pliée","🛒 Courses déjà rangées"),T("🚂 Trajet en train côte à côte","✈️ Vol direct avec siège fenêtre","🚗 Route avec vos chansons à fond"),T("😂 Imitations de l’autre","🙃 Blagues que vous seuls comprenez","🤳 Selfies ratés à deux"),T("💆 Massage des épaules","🫶 Caresses dans les cheveux","🤗 Câlin de cinq minutes de plus")]}];new Map(Xn.flatMap(t=>t.cartes.flat()).map(t=>[t.nom,t]));const au=[{cle:"magie",label:"Petites galères",emoji:"😬",cartes:[["Envoyer un cœur à la mauvaise personne","Répondre « je t’aime aussi » par réflexe au téléphone"],["Avoir les chaussettes mouillées toute la matinée","Garder un caillou dans ta chaussure tout le trajet"],["Faire tomber ton téléphone sur ton nez","Te cogner le petit orteil contre le canapé"],["Marcher sur un Lego pieds nus en pleine nuit","Poser le pied en chaussettes dans la gamelle du chat"],["Porter un pull qui gratte","Porter un pantalon qui tombe quand tu marches"],["Te tromper de prénom en disant bonjour","Faire deux fois la bise à la même personne"],["Rester dans la file qui n’avance pas","Changer de file et voir l’ancienne avancer"],["Te réveiller une heure avant le réveil sans te rendormir","Te réveiller dix minutes avant de partir"],["Avoir le hoquet dans une salle silencieuse","Avoir le ventre qui gargouille pendant un rendez-vous"],["Faire la vaisselle après une raclette","Nettoyer la cuisine après une soirée crêpes"],["Renverser du café sur ton haut blanc","T’asseoir sur un banc fraîchement repeint"],["Être au milieu sur la banquette arrière","Être à côté de la personne qui chante tout le trajet"],["Rater le bus de dix secondes","Monter dans le bon bus dans le mauvais sens"],["Parler une minute avec le micro coupé","Oublier de couper ta caméra en mangeant"],["Ne plus retrouver ta voiture dans le parking","Chercher la sortie du centre commercial les bras chargés"],["Le chat vomit sur le tapis juste avant l’arrivée des invités","Le chien rentre trempé et se secoue dans toute l’entrée"],["Dire « maman » à la maîtresse ou à ton chef","Appeler ton enfant par le prénom du chat"],["Attendre vingt minutes quelqu’un qui dit « j’arrive »","Arriver vingt minutes trop tôt sans ton téléphone"],["Recevoir ton plat froid","Recevoir ton plat quand les autres ont déjà fini"],["Devoir expliquer ta blague","Raconter une histoire et oublier la fin"],["Manger tes céréales sans lait","Manger tes frites sans sauce"],["Perdre le fil de la série pendant cinq minutes","Te faire raconter la fin par erreur"],["Entendre ton propre vocal en public","Voir un vieux selfie de toi sur la télé du salon"],["Découvrir qu’il n’y a plus de serviette en sortant de la douche","Manquer d’eau chaude en plein shampoing"],["Croiser une connaissance en sortant la poubelle en pyjama","Croiser la même personne dans chaque rayon"],["Oublier le pain un dimanche midi","Oublier le dessert le jour où mamie vient déjeuner"],["Le Wi-Fi coupe pendant le film du vendredi soir","La télécommande disparaît dans le canapé juste avant le film"],["Avoir trop chaud sous la couette","Avoir froid avec un pied dehors"],["Faire une tache sur ton seul haut propre","Sortir avec deux chaussettes différentes"],["Avoir un fou rire sur une photo officielle","Fermer les yeux sur toutes les photos de groupe"],["Être réveillé par le chat à 5 h un dimanche","Être réveillé par les voisins qui percent un mur à 8 h"],["Te faire piquer ta place de canapé par le chat","Te faire piquer ta part de gâteau par quelqu’un de la famille"],["Oublier le prénom de quelqu’un que tu viens de rencontrer","Appeler ton voisin par le prénom de son chien"],["La machine à laver avale ta chaussette préférée","Le sèche-linge rétrécit ton pull préféré"],["Ton téléphone tombe dans les toilettes","Ton téléphone tombe dans la soupe"]]},{cle:"escapades",label:"Vacances",emoji:"🏖️",cartes:[["Le voisin de tente ronfle toute la nuit","Le coq du camping chante à 5 h du matin"],["Partir demain sans savoir où","Choisir ta destination et attendre six mois"],["Oublier ton maillot de bain le premier jour","Oublier ta serviette de plage le premier jour"],["Voyager avec ta famille au complet","Partir avec tes meilleurs amis"],["La glace fond sur ton tee-shirt","Le sable rentre dans ton sandwich"],["Avoir une chambre avec une vue magnifique","Avoir un buffet à volonté au petit déjeuner"],["Voyager avec un seul sac à dos","Traîner une grosse valise qui contient toute ton armoire"],["Dormir dans le lit qui grince à chaque mouvement","Dormir sous la clim qui te souffle sur le visage"],["Faire un parc d’attractions sous la pluie","Aller à la plage un jour de grand vent"],["Choisir toutes les activités du voyage","Ne t’occuper de rien et suivre le groupe"],["Passer une semaine sans réseau","Passer une semaine sans clim en plein été"],["Quelqu’un te réveille à 6 h en vacances pour « profiter de la journée »","Quelqu’un te réveille à 6 h parce qu’il a faim"],["Garder du sable dans tes chaussures","Retrouver du sable dans ton lit"],["Arriver trois heures trop tôt à l’aéroport","Courir jusqu’à la porte d’embarquement"],["Prendre un seul gros repas au resto par jour","Goûter plein de petites choses dans la rue"],["Partager ta chambre avec quelqu’un qui se lève à 6 h","La partager avec quelqu’un qui se couche à 3 h"],["Repartir au même endroit chaque année","Découvrir un nouvel endroit à chaque fois"],["Tout réserver avant de partir","Décider du programme au petit déjeuner"],["Passer la journée dans l’eau","Rester sur ta serviette avec un bon livre"],["Partir en week-end tous les mois","Prendre un mois entier de vacances en été"],["Dormir pendant le trajet et rater la vue","Profiter du paysage et arriver à plat"],["Tout prendre en photo","Laisser ton téléphone à l’hôtel toute la journée"],["Passer les vacances chez tes proches","Accueillir tout le monde chez toi"],["Le GPS vous envoie dans un chemin de terre","La voiture tombe en panne d’essence à 2 km de la station"],["Visiter les monuments avec un guide","Te balader au hasard dans les petites rues"],["Partir une semaine dans un hôtel tout compris","Passer deux semaines en location avec une cuisine"],["Te lever tôt pour avoir la plage pour toi","Y rester jusqu’au coucher du soleil"],["Ramener un souvenir à chaque proche","Organiser un grand repas au retour"],["Partager la salle de bain avec toute la famille","Faire la queue pour les douches du camping"],["Rentrer un jour plus tôt pour te reposer","Profiter du dernier soir et rentrer à minuit"],["Avoir un coup de soleil en forme de tee-shirt","Avoir des marques de lunettes de soleil sur le nez"],["Faire une croisière au coucher du soleil","Dîner face au port en regardant les bateaux"],["Prendre un train de nuit et te réveiller ailleurs","Faire une longue route avec plein d’arrêts gourmands"],["Avoir une semaine de vacances sans programme","Avoir chaque journée organisée à l’avance"],["Le bébé du voisin pleure pendant tout le vol","Ton voisin d’avion s’endort sur ton épaule"]]},{cle:"quotidien",label:"Quotidien",emoji:"🏡",cartes:[["Mamie arrive avec un gâteau énorme","Mamie arrive avec les photos de toi petit à montrer à tout le monde"],["Faire la cuisine pour tout le monde","Faire la vaisselle sans jamais cuisiner"],["Choisir la musique de tous les trajets","Choisir les films de toutes les soirées"],["Recevoir un petit cadeau chaque semaine","Ouvrir un gros paquet une fois par an"],["Ne plus jamais avoir de lacets à refaire","Ne plus jamais perdre une chaussette"],["Vivre sans bruit de voisinage","Habiter juste à côté de tes amis"],["Manger le même petit déjeuner à vie","En changer tous les jours sans pouvoir choisir"],["Te lever sans réveil mais très tôt","Faire la grasse matinée avec trois alarmes"],["Avoir toujours une place assise dans les transports","Ne jamais attendre le prochain bus"],["Le chat dort sur ton clavier","Le chien réclame sa balade sous la pluie"],["Quelqu’un monopolise la salle de bain le matin","Quelqu’un monopolise la télécommande le soir"],["Vivre avec quelqu’un qui chante dès le réveil","Vivre avec quelqu’un qui parle pendant les films"],["Faire les devoirs avant le goûter","Faire les devoirs après le dîner"],["Ne plus devoir plier le linge","Ne plus jamais chercher tes affaires"],["Faire tes courses en cinq minutes","Recevoir chaque soir une idée de repas idéale"],["Garder le plaid du canapé rien que pour toi","Avoir toujours la dernière part de gâteau"],["Revoir ton film préféré comme la première fois","Découvrir chaque semaine une chanson que tu adores"],["Dîner chaque soir sur une terrasse en été","Pouvoir pique-niquer au salon tous les dimanches"],["Répondre aux messages uniquement par la voix","Communiquer uniquement avec des images pendant une journée"],["Organiser la fête et choisir le programme","Arriver en invité et découvrir la surprise"],["Te déplacer partout en rollers un samedi","Porter des palmes pour toutes les tâches du dimanche"],["Ton réveil, c’est le chat qui te marche dessus","Ton réveil, c’est les enfants qui sautent sur le lit"],["Jouer à un jeu que tu maîtrises avec des débutants","Découvrir un jeu face à des experts"],["Ne manger que des aliments croustillants aujourd’hui","Ne manger que des plats à la cuillère aujourd’hui"],["Avoir un dimanche sans écran en famille","Choisir une soirée de jeux vidéo tous ensemble"],["Écouter les enfants chanter à tue-tête dans la voiture","Écouter papy raconter la même histoire à chaque repas"],["Avoir un hamster qui court dans sa roue la nuit","Avoir un perroquet qui répète tout ce que tu dis"],["Fêter ton anniversaire un mois en avance","Le fêter un mois en retard avec tout le monde"],["Retrouver toutes tes anciennes photos","Réécouter les fous rires de ton enfance"],["Commencer une nouvelle activité chaque mois","Maîtriser à la perfection celle que tu aimes déjà"],["Pouvoir mettre la journée sur pause dix minutes","Remettre un réveil à plus tard sans conséquence"],["Avoir toujours une place pour te garer","Ne plus jamais faire la queue"],["Choisir le menu de tous les repas de famille","Choisir le dessert de tous les repas"],["Avoir un dimanche sans réveil chaque semaine","Avoir un mercredi libre chaque semaine"],["Le dimanche, crêpes en famille à midi","Le dimanche, balade en famille avant le déjeuner"]]},{cle:"couple",label:"Couple",emoji:"💞",cartes:[["Avoir chacun sa couette","Partager une grande couette et devoir la récupérer la nuit"],["Choisir le film et laisser l’autre choisir le repas","Choisir le repas et laisser l’autre choisir le film"],["Recevoir un long message en te réveillant","Recevoir un petit mot glissé dans ton sac"],["Sortir en tête-à-tête au resto","Commander et manger en pyjama sur le canapé"],["L’autre laisse ses chaussettes au milieu du salon","L’autre laisse la vaisselle dans l’évier « à tremper »"],["L’autre finit ton dessert « juste pour goûter »","L’autre boit dans ton verre « juste une gorgée »"],["Revoir vos tout premiers messages","Revivre votre premier rendez-vous"],["Que l’autre emprunte ton pull préféré","Que l’autre monopolise ton chargeur"],["Choisir les prochaines vacances","Te laisser surprendre jusqu’au départ"],["Partager tous les plats au resto","Garder ton assiette et ne piquer aucune frite"],["Cuisiner ensemble un plat jamais testé","Commander votre plat préféré sans toucher une casserole"],["Recevoir un cadeau que tu as choisi","Recevoir une surprise au risque de devoir l’échanger"],["Faire un long trajet avec la musique de l’autre","Faire le trajet en écoutant l’autre chanter"],["Gagner à un jeu contre ta moitié","Faire équipe et battre tous vos amis"],["L’autre te pique la meilleure frite","L’autre te pique le dernier bout de fromage"],["Regarder un film d’horreur blottis l’un contre l’autre","Regarder une comédie romantique en pleurant tous les deux"],["Qu’on te prépare le petit déjeuner","Qu’on t’attende le soir avec ton plat préféré"],["L’autre oublie de sortir les poubelles","L’autre oublie d’acheter le pain le dimanche"],["Dormir avec quelqu’un qui ronfle","Dormir avec quelqu’un qui prend toute la place"],["Fêter chaque mois passé ensemble","Organiser une belle surprise une fois par an"],["Se raconter sa journée au téléphone en rentrant","Tout garder pour le dîner"],["Avoir le dernier mot","Faire rire l’autre en premier après une dispute"],["Faire une activité que l’autre adore","Essayer ensemble un truc que personne ne maîtrise"],["Laisser l’autre choisir ta coupe de cheveux","Laisser l’autre t’habiller pendant une semaine"],["Oublier votre anniversaire de couple","Préparer une surprise un mois trop tôt"],["Faire un karaoké à deux devant vos amis","Montrer une vidéo de vous en train de danser à la maison"],["Passer le dimanche au lit à discuter","Partir sur un coup de tête pour la journée"],["Te faire appeler par un surnom gênant devant tes amis","Entendre ton prénom à la place de ton surnom pendant un mois"],["Partir une semaine en amoureux une fois par an","Partir un week-end à deux tous les deux mois"],["Finir la série sans l’autre et l’avouer","Revoir trois épisodes parce que l’autre dormait"],["Partager le même dessert à deux cuillères","Avoir chacun son dessert et goûter celui de l’autre"],["Danser dans la cuisine en faisant la vaisselle","Chanter en duo dans la voiture"],["Recevoir un petit mot doux chaque semaine","Recevoir des fleurs sans occasion de temps en temps"],["L’autre s’endort pendant ton film préféré","L’autre parle pendant tout le film"],["L’autre te réveille avec un café au lit","L’autre te laisse dormir et s’occupe de tout le matin"]]}],th=[{cle:"quotidien",label:"Vie quotidienne",emoji:"📱",cartes:["As-tu déjà regardé l’heure sur ton téléphone deux fois de suite parce que tu l’avais déjà oubliée ?","As-tu déjà rouvert le frigo cinq minutes plus tard, au cas où un dessert serait apparu ?","As-tu déjà baissé la musique pour mieux voir où tu allais ?","As-tu déjà fait semblant de comprendre une blague parce que tout le monde riait ?","As-tu déjà laissé ton téléphone sonner pour envoyer « Tu voulais quoi ? » juste après ?","As-tu déjà fait semblant de chercher quelque chose dans ton sac pour meubler un silence ?","As-tu déjà mis ton réveil plus tôt juste pour pouvoir dormir encore un peu ?","As-tu déjà regardé une vidéo sans le son parce que tu avais la flemme de chercher tes écouteurs ?","As-tu déjà répondu « toi aussi » au serveur qui te souhaitait bon appétit ?","As-tu déjà dit « oui oui » sans avoir écouté un mot ?","As-tu déjà cherché tes lunettes alors que tu les avais sur le nez ?","As-tu déjà fait semblant de téléphoner pour éviter de parler à quelqu’un dans la rue ?","As-tu déjà cherché tes clés partout alors qu’elles étaient dans ta poche ?","As-tu déjà lu un message dans les notifications pour ne pas le marquer comme lu ?","As-tu déjà fait trois pas en courant parce qu’une voiture te laissait traverser ?","As-tu déjà enregistré tellement de versions d’un vocal que tu aurais pu sortir un album ?","As-tu déjà appris tout le plan d’un magasin plutôt que de demander où se trouvait un article ?","As-tu déjà ri en pleine rue en repensant à une blague de la veille ?","As-tu déjà ouvert une appli juste après l’avoir fermée sans savoir pourquoi ?","As-tu déjà fait un détour juste pour laisser ta chanson préférée se terminer en beauté ?","As-tu déjà écrit un long message pour finalement tout effacer et répondre « ok » ?","As-tu déjà ri encore plus fort en essayant d’expliquer pourquoi tu riais ?","As-tu déjà branché ton téléphone pour la nuit… en oubliant de brancher le chargeur ?","As-tu déjà compris la question au moment même où tu demandais de la répéter ?","As-tu déjà regardé ton reflet dans une vitre avant de voir quelqu’un de l’autre côté ?","As-tu déjà soufflé sur une bouchée alors que tu mangeais froid ?","As-tu déjà attendu que quelqu’un parte pour prendre une deuxième part ?","As-tu déjà utilisé la calculatrice pour une addition que tu savais faire de tête ?","As-tu déjà remercié le GPS après son « Vous êtes à destination » ?","As-tu déjà transformé une séance de ménage en concert privé sans avoir rangé grand-chose ?","As-tu déjà relu un message que tu venais d’envoyer juste pour vérifier qu’il était drôle ?","As-tu déjà dit « encore un chapitre » et oublié de regarder l’heure jusqu’au cinquième ?","As-tu déjà changé de trottoir en apercevant quelqu’un que tu connaissais à peine ?"]},{cle:"famille",label:"En famille",emoji:"🏠",cartes:["As-tu déjà fait semblant de ne plus entendre ton prénom dès qu’il fallait donner un coup de main ?","As-tu déjà trouvé une cachette tellement efficace pour tes gâteaux que tu as fini par les oublier ?","As-tu déjà deviné qui rentrait rien qu’au bruit des pas dans le couloir ?","As-tu déjà annoncé que ta chambre était impeccable alors que le dessous du lit racontait une tout autre histoire ?","As-tu déjà écrit à quelqu’un dans la pièce d’à côté et entendu son téléphone vibrer ?","As-tu déjà fait signe à un proche de te sauver d’une conversation trop longue ?","As-tu déjà mangé la moitié des frites en attendant que les autres passent à table ?","As-tu déjà continué à regarder debout une émission que tu trouvais « nulle » ?","As-tu déjà dit « j’ai regardé partout » avant même d’ouvrir le premier tiroir ?","As-tu déjà perdu à un jeu et annoncé que c’était juste la partie d’entraînement ?","As-tu déjà juré que ce n’était pas ton tour de vaisselle en sachant très bien que si ?","As-tu déjà joué la surprise en ouvrant un cadeau dont tu avais toi-même choisi jusqu’à la couleur ?","As-tu déjà gardé un tout petit fond de jus pour ne pas jeter la bouteille ?","As-tu déjà pris les bonnes piles d’une télécommande pour les mettre dans une autre ?","As-tu déjà profité du départ de quelqu’un pour prendre sa place sur le canapé ?","As-tu déjà accusé quelqu’un d’avoir perdu un truc que tu avais toi-même rangé ?","As-tu déjà envoyé un proche en éclaireur pour savoir si on t’en voulait encore ?","As-tu déjà retenu un fou rire pendant qu’un autre se faisait gronder ?","As-tu déjà dit « c’est super bon » en espérant qu’on ne te resserve pas ?","As-tu déjà appelé quelqu’un pour qu’il t’apporte du papier toilette ?","As-tu déjà lavé uniquement l’assiette dont tu avais besoin ?","As-tu déjà caché un vêtement taché au fond du panier à linge ?","As-tu déjà fait semblant d’avoir oublié une corvée pour voir si quelqu’un la ferait ?","As-tu déjà imité la voix d’un proche dès qu’il a quitté la pièce ?","As-tu déjà fait semblant de ne pas savoir qui a fini le dessert ?","As-tu déjà trié les chocolats en laissant dans la boîte tous ceux que tu n’aimes pas ?","As-tu déjà répondu « moi aussi » sans savoir ce que les autres venaient de choisir ?","As-tu déjà ouvert le frigo en pleine nuit avec la discrétion d’un cambrioleur ?","As-tu déjà fait durer un câlin parce que tu avais quelque chose à demander ?","As-tu déjà annoncé « on arrive » alors que toute la famille cherchait encore ses chaussures ?","As-tu déjà goûté une sauce trois fois « pour le sel » alors qu’elle était parfaite dès le début ?","As-tu déjà essayé de deviner le repas du soir rien qu’à l’odeur ?","As-tu déjà emprunté des chaussettes propres dans le tiroir d’un proche ?","As-tu déjà proposé de préparer le goûter pour échapper à la corvée de vaisselle ?","As-tu déjà passé un repas de famille à dire « et toi, ça va ? » pour éviter de prononcer un prénom oublié ?"]},{cle:"enfance",label:"Souvenirs d’enfance",emoji:"🧸",cartes:["As-tu déjà fait semblant de dormir dans la voiture pour qu’on te porte jusqu’au lit ?","As-tu déjà battu ton record de vitesse entre l’interrupteur et ton lit ?","As-tu déjà évité les lignes du carrelage en marchant ?","As-tu déjà cru qu’un arbre allait pousser dans ton ventre après avoir avalé un pépin ?","As-tu déjà essayé de voir à quel moment la lumière du frigo s’éteignait ?","As-tu déjà tenté ta chance auprès d’un autre adulte après un premier « non » ?","As-tu déjà prétendu avoir mal au ventre pour ne pas aller à l’école ?","As-tu déjà fixé l’horloge du four en espérant raccourcir ta punition ?","As-tu déjà espéré qu’un mot de l’école se perde tout seul au fond de ton cartable ?","As-tu déjà dormi avec tous tes doudous pour ne pas faire de jaloux ?","As-tu déjà eu peur de laisser un pied dépasser de la couette ?","As-tu déjà appelé la maîtresse « maman » ou le maître « papa » ?","As-tu déjà triché à cache-cache en regardant entre tes doigts ?","As-tu déjà démonté tout le canapé pour construire la cabane de tes rêves ?","As-tu déjà cru que la lune te suivait en voiture ?","As-tu déjà attendu que tes parents s’endorment pour rallumer la lumière ?","As-tu déjà transformé la vitre embuée de la voiture en œuvre d’art avant qu’un adulte ne l’efface ?","As-tu déjà sauté sur le canapé parce que le sol était « de la lave » ?","As-tu déjà mouillé ta brosse à dents pour faire croire que tu t’étais lavé les dents ?","As-tu déjà imaginé que tu donnais un concert avec une brosse à cheveux comme micro ?","As-tu déjà mangé du gâteau en cachette puis traqué la moindre miette ?","As-tu déjà mis de la mousse partout sur ton visage pour te faire une barbe ?","As-tu déjà gardé un bonbon dans ta bouche jusqu’à ce qu’on t’en propose un deuxième ?","As-tu déjà écrit ton prénom à côté de celui de ton amoureux ou de ton amoureuse ?","As-tu déjà fait semblant de lire en récitant une histoire par cœur ?","As-tu déjà soulevé tes pieds pour que l’aspirateur passe sans quitter le canapé ?","As-tu déjà inventé une règle en plein jeu parce que tu étais en train de perdre ?","As-tu déjà cherché tes cadeaux dans les placards avant ton anniversaire ?","As-tu déjà joué au coiffeur sur ta propre tête et regretté le premier coup de ciseaux ?","As-tu déjà répété « c’est bientôt qu’on arrive ? » juste après le départ ?","As-tu déjà eu de la place dans ton cartable pour tous tes trésors, sauf pour ton cahier ?","As-tu déjà fait la course avec ton ombre sur le trottoir ?","As-tu déjà fait semblant de savoir nager en gardant un pied au fond de la piscine ?","As-tu déjà regardé sous ton lit avant de dormir, au cas où ?","As-tu déjà fait la pub de ton dessert juste pour l’échanger avec ton frère ou ta sœur ?"]},{cle:"couple",label:"Vie de couple",emoji:"💕",cartes:["As-tu déjà souri en lisant un message de l’autre au point qu’on te demande pourquoi ?","As-tu déjà attendu exprès avant de répondre pour cacher que tu guettais son message ?","As-tu déjà fait semblant de ne pas avoir froid pour laisser la veste à l’autre ?","As-tu déjà demandé l’avis de l’autre sur deux tenues et choisi la troisième ?","As-tu déjà passé dix minutes à rédiger un message de trois mots au début de votre histoire ?","As-tu déjà fait un détour juste pour passer un peu plus de temps ensemble ?","As-tu déjà utilisé un surnom mignon en public sans faire exprès ?","As-tu déjà regardé une photo de vous en zoomant uniquement sur ta tête ?","As-tu déjà dit « je boude » juste pour avoir un câlin ?","As-tu déjà baissé la luminosité de ton écran au minimum pour ne pas réveiller ta moitié ?","As-tu déjà tenté une blague en pleine dispute et compris au premier regard que c’était trop tôt ?","As-tu déjà gâché ta propre surprise à force de donner « un tout petit indice » ?","As-tu déjà annoncé « j’ai presque fini » alors que tu hésitais encore sur ta tenue ?","As-tu déjà gardé une photo que l’autre déteste parce que tu la trouves trop mignonne ?","As-tu déjà demandé un bisou à l’autre en pleine dispute ?","As-tu déjà dit « je t’écoute » sans lever les yeux de ton téléphone ?","As-tu déjà envoyé « tu fais quoi ? » alors que tu voulais surtout un peu d’attention ?","As-tu déjà fait semblant d’aimer le plat de l’autre au début de votre histoire ?","As-tu déjà adopté une expression de l’autre sans t’en rendre compte ?","As-tu déjà prétendu connaître un film ou un groupe pour impressionner l’autre ?","As-tu déjà consulté Internet pour prouver que tu avais raison, puis changé de sujet en découvrant le résultat ?","As-tu déjà attendu que l’autre se lève pour demander un verre d’eau ?","As-tu déjà mangé la dernière part en espérant que l’autre ne s’en apercevrait pas ?","As-tu déjà remonté tellement loin dans les photos de l’autre que tu aurais pu écrire sa biographie ?","As-tu déjà boudé au réveil pour une bêtise que ta moitié avait faite dans ton rêve ?","As-tu déjà volé la couette entière pendant la nuit et nié le lendemain matin ?","As-tu déjà fait semblant de dormir pour laisser l’autre se lever en premier ?","As-tu déjà répondu « moi aussi » à un « je t’aime » avec la bouche pleine ?","As-tu déjà laissé un petit mot sur le miroir de la salle de bains pour l’autre ?","As-tu déjà appris en secret le refrain de la chanson préférée de l’autre ?","As-tu déjà gardé ta place sur le canapé avec un coussin pendant que tu allais chercher à boire ?","As-tu déjà guidé ta moitié avec un grand « Fais-moi confiance » avant de vous perdre en chemin ?","As-tu déjà fait semblant de ronfler très fort juste pour faire rire l’autre ?"]}],rh=[{cle:"quotidien",label:"En ligne",emoji:"📲",cartes:["On te laisse en « vu » pendant trois jours, puis on te demande un service.","Un ami t’envoie « il faut qu’on parle », puis ne répond plus pendant deux heures.","Tu dis « J’en suis au premier épisode » et on te raconte la fin de la série.","Tes amis organisent une sortie dans un nouveau groupe. Tout le monde y est, sauf toi.","Tu envoies cinq photos à un ami. Il publie la seule où tu fais une grimace.","Tu envoies un selfie à un ami. Il zoome sur l’arrière-plan et commente ta pile de vaisselle.","Tu écris trois paragraphes. Tu reçois un pouce levé.","On lit tes messages par-dessus ton épaule dans le bus.","Un ami te répond « mdr » alors que tu viens de lui raconter ta journée horrible.","Quelqu’un utilise ton profil pour regarder sa série et chamboule tes recommandations.","Tu es à un point de gagner. Ton adversaire quitte la partie en ligne.","On réagit avec un cœur à ton message annonçant que tu as perdu tes clés.","Le groupe de famille commence à s’envoyer des « bonjour » à 6 h le dimanche.","Tu fais une faute dans un message. On te corrige devant tout le groupe.","Tu réponds « OK » à un long message. On te demande aussitôt « C’est tout ? »","Un proche lance un appel vidéo sans prévenir pendant le dîner.","Un ami te demande de refaire une photo dix fois et ne t’en envoie aucune.","Tu viens de finir ton histoire en visio. C’est là qu’on te dit que ton micro était coupé.","Une photo de toi prise au réveil devient un sticker dans le groupe de famille.","Un ami écoute tes vocaux en haut-parleur dans la file d’attente.","Tu votes pour une date dans le groupe. On réserve le seul jour où tu ne peux pas venir.","Tu envoies un vocal de trois minutes. On te répond « j’ai pas écouté, résume ».","On t’envoie sept vocaux de dix secondes à la suite.","Un ami modifie son message après ta réponse et tu passes pour un clown.","Tu envoies « on se voit demain ? ». On te répond par un cœur, sans dire ni oui ni non.","On te filme en découvrant ton cadeau alors que tu avais demandé d’arrêter.","Un proche met ta pire photo en fond d’écran pour rire.","Tu prêtes ton téléphone pour montrer une photo. La personne fait défiler toutes les suivantes.","Un ami t’envoie une capture d’écran sans un mot. À toi de deviner ce que tu es censé voir.","Tu écris un long message pour organiser le repas de dimanche. On te répond « on verra » le samedi soir.","Un proche crée un groupe pour te préparer une surprise… et t’ajoute dedans par erreur.","On change la photo du groupe avec ta tête zoomée au maximum.","Un ami partage ta playlist la plus honteuse en story.","Tu donnes ton code Wi-Fi à un proche. Il le transmet à tout l’immeuble.","Tu quittes un groupe devenu trop bruyant. On te rajoute cinq minutes plus tard avec un « tu nous manquais »."]},{cle:"famille",label:"À la maison",emoji:"🛋️",cartes:["Ton prénom est encore sur la boîte du dessert. Le dessert, lui, a disparu.","Un proche montre ta chambre aux invités sans te prévenir.","Quelqu’un emprunte ton chargeur et le rapporte avec le fil abîmé.","Tu rentres dans ta chambre après le ménage. Plus rien n’est à sa place.","Quelqu’un laisse la poêle « à tremper » jusqu’à ce que tu la laves.","On ouvre ton colis avant que tu rentres pour voir ce que tu as commandé.","Quelqu’un a pris son goûter sur ton lit. Tu le découvres en te couchant sur les miettes.","Tu sors le lait du frigo. Quelqu’un a jugé utile de garder la brique vide au frais.","Quelqu’un utilise ta serviette de bain et te la laisse toute mouillée.","On invite du monde le soir où tu devais avoir la maison au calme.","Un proche ouvre tes volets d’un coup un samedi matin, café à la main : « Il fait trop beau pour dormir. »","Tu viens de t’asseoir. On te demande de te relever pour passer la télécommande à quelqu’un qui l’a sous le coude.","On débranche ton téléphone à 4 % pour en charger un qui est à 65 %.","Quelqu’un passe l’aspirateur devant ta porte le seul matin où tu peux dormir.","Quelqu’un met le chauffage à fond, puis ouvre toutes les fenêtres parce qu’il a trop chaud.","On te sert la part brûlée sous prétexte que tu aimes le croustillant.","Un proche s’assoit à ta place habituelle à table et déclare que les places ne sont à personne.","Tu cries « À table ! » pour la quatrième fois. Le repas que tu as préparé refroidit.","Ton pull préféré ressort du sèche-linge avec deux tailles de moins.","Quelqu’un laisse la porte grande ouverte en quittant ta chambre.","On prête ton livre préféré à un voisin sans te demander.","Tu viens de laver le sol. Quelqu’un traverse la pièce en chaussures.","On lance une machine le soir en comptant sur toi pour étendre le linge.","Tu tends la main vers le papier toilette. Il ne reste que le tube en carton.","Tu t’installes pour manger. On t’envoie chercher le pain.","Quelqu’un change de chaîne alors que tu regardes la fin de ton émission.","Tu passes une heure à cuisiner et tout le monde ajoute du sel avant de goûter.","On prend tes écouteurs sans te demander et on te les rend déchargés.","Quelqu’un utilise ta brosse à dents « juste cette fois ».","Tu retrouves ton linge propre en boule sur ton lit pour libérer le panier.","Quelqu’un laisse ses chaussures exactement au milieu de l’entrée.","Un proche met la musique à fond pendant ta sieste du dimanche.","On prend la dernière part du plat en disant « je croyais que c’était abandonné ».","Tu laisses ton assiette deux minutes pour aller chercher de l’eau. Quelqu’un la met déjà dans l’évier.","On déplace tes clés « pour ranger » et personne ne sait plus où elles sont."]},{cle:"copains",label:"Entre amis",emoji:"🤝",cartes:["Un ami annule votre sortie et tu le croises au même endroit.","On arrive avec deux invités de plus à ton petit dîner.","Tu reviens avec le pop-corn. Tes amis ont déjà vu les dix premières minutes du film.","On te demande de trancher entre deux amis, puis les deux sont fâchés contre toi.","On partage l’addition à égalité alors que tu as juste pris un jus.","Un ami arrive avec une heure de retard. Ses premiers mots sont « On mange quoi ? »","À la fin de la soirée, tous ceux qui avaient promis d’aider à ranger ont déjà leur manteau sur le dos.","Un ami raconte systématiquement sa propre histoire avant la fin de la tienne.","On t’a dit « c’est à cinq minutes à pied ». Ça fait une demi-heure que tu marches.","Tes amis changent de lieu et oublient de t’envoyer l’adresse.","Quelqu’un fait passer un copain devant toi dans une longue file.","Tu commandes une pizza à partager. Un ami prend les deux plus grosses parts.","Un ami promet « on rentre tôt ». Vous rentrez quand le jour se lève.","Un ami propose de te rembourser. Tu dois lui rappeler trois fois.","Tes amis te gardent une place au cinéma, au premier rang tout à gauche.","Tu veux mettre ton pull préféré. Il faut d’abord convaincre l’ami à qui tu l’as prêté de te le rendre.","En week-end entre amis, on te laisse le canapé-lit qui grince parce que « tu dors partout ».","Tu racontes un truc important. Ton ami regarde son téléphone et dit « vas-y, j’écoute ».","Tu prêtes un jeu complet et il revient avec deux cartes en moins.","On te promet une soirée tranquille et tu arrives en pleine fête.","Un ami te fait goûter son plat « pas piquant du tout ». Tu bois un litre d’eau.","Un ami propose de passer cinq minutes et reste jusqu’au dîner.","Tu as pris toutes les photos de la soirée. D’après l’album, tu n’étais même pas là.","Ton équipe change les règles dès qu’elle commence à perdre.","Un ami te demande de le prendre en photo, puis critique toutes les photos.","Toute la table éclate de rire. Quand tu demandes pourquoi, on te répond « Fallait être là ».","On te dit « viens comme tu veux ». Tout le monde est sur son 31 sauf toi.","Un ami te demande ton avis sur sa tenue alors que vous êtes déjà en route, puis se vexe.","Un ami te demande de garder son sac « deux minutes » et disparaît pendant une heure.","La carte d’anniversaire a fait le tour de la table sans jamais passer par toi.","Un ami choisit le restaurant, puis annonce qu’il n’a pas faim.","Le groupe commande sans toi pendant que tu es aux toilettes.","Un ami emprunte ton livre et souligne ses passages préférés au stylo.","Un ami te demande de l’aider à déménager la veille au soir.","Un ami arrive chez toi sans prévenir, avec une valise pour tout le week-end."]},{cle:"couple",label:"Couple",emoji:"💞",cartes:["Tu réserves un dîner en amoureux et l’autre invite deux amis sans te demander.","Tu découvres que ta moitié connaît déjà la fin de votre série. Vous deviez regarder le dernier épisode ensemble.","Pour ton anniversaire, l’autre t’offre son parfum préféré alors que tu le détestes.","Après une longue discussion, vous tombez enfin d’accord sur un film. Ta moitié s’endort pendant le générique de début.","Tu demandes « on mange quoi ce soir ? ». L’autre répond « ce que tu veux », puis refuse toutes tes idées.","L’autre te demande de lui rappeler un rendez-vous, puis te reproche de ne pas l’avoir relancé une deuxième fois.","À chaque notification, ta moitié interrompt votre dîner en amoureux pour répondre.","L’autre garde ta veste « au cas où il ferait froid », puis la porte toute la soirée pendant que tu grelottes.","Ta moitié devait choisir le restaurant. À l’heure du dîner, tu reçois « Tu connais un endroit sympa ? »","L’autre t’appelle par ton petit surnom devant tes collègues pour la première fois.","L’autre se souvient du jour de votre rencontre mais se trompe d’année.","Vous vous promenez ensemble et l’autre marche dix mètres devant toi.","L’autre t’annonce en rentrant que ses proches arrivent pour dîner dans vingt minutes.","Le petit déjeuner au lit est parfait, mais la cuisine ressemble à un champ de bataille.","Après une dispute, tu reçois une image drôle en guise d’excuse.","Vous faites les courses ensemble. L’autre met dans le chariot tout ce que tu viens de reposer.","Tu laisses ta moitié goûter ton burger. Une bouchée plus tard, il n’en reste que la moitié.","Tu laisses ta place sur le canapé deux minutes. L’autre s’est étalé de tout son long.","Le réveil de l’autre sonne quatre fois. Il n’y a que toi qui te réveilles.","Ta moitié te demande de choisir ton propre cadeau, de le commander et de l’emballer.","Vous aviez promis une soirée sans écran. L’autre lance un match « juste pour le score ».","L’autre ne te dit pas que tu as quelque chose entre les dents avant la fin de la soirée.","Ta moitié te réveille au milieu de la nuit pour te raconter un rêve où tu avais tort.","Tu racontes ta journée. En guise de réponse, tu entends un léger ronflement.","Tu tends la main pour une balade en amoureux. L’autre te donne le sac de courses.","Tu dis « je t’aime » par message et tu reçois un pouce en réponse.","Votre seul week-end libre du mois est déjà rempli de visites que tu découvres la veille.","L’autre propose de partager un dessert puis mange toute la partie au chocolat.","Tu t’habilles pour sortir. L’autre te dit « tu mets ça ? », puis ajoute « non, c’est très bien ».","Tu demandes une photo de toi. L’autre en prend une seule, de travers, et te dit « parfait ».","L’autre te laisse conduire, puis commente chaque virage comme un copilote de rallye.","L’autre emprunte ton sweat préféré et te le rend avec une tache.","Vous partagez un parapluie. L’autre le tient bien au-dessus de sa tête, et ton épaule prend toute la pluie.","L’autre finit ton goûter préféré en disant qu’il pensait que tu n’en voulais plus."]}],sh=[{cle:"dossiers",label:"Petites hontes",emoji:"🫣",cartes:["Tu fais défiler tes photos devant des amis. Laquelle passes-tu à toute vitesse ?","Quel mot as-tu prononcé de travers pendant des années sans que personne ne te corrige ?","Tu dois présenter quelqu’un dont le prénom vient de t’échapper. Comment t’en sors-tu ?","Quel est le dernier truc que tu as cassé en disant « t’inquiète, je gère » ?","Quel dessin animé pourrait te faire retomber en enfance dès le générique ?","Tu fais un grand signe à quelqu’un qui ne te reconnaît pas. Comment sauves-tu la situation ?","Quelle chanson connais-tu par cœur alors que tu prétends ne jamais l’écouter ?","Quelle excuse as-tu tellement utilisée pour tes retards que plus personne n’y croit ?","Ta caméra s’allume par surprise en visio. Que découvre-t-on derrière toi ?","On sonne à la porte. Quelle tenue te ferait courir te changer avant d’ouvrir ?","Quelle ancienne tendance vestimentaire aimerais-tu effacer de tes albums photo ?","Quel est le dernier mot que tu as dû vérifier avant de l’écrire ?","Tu ouvres la mauvaise portière. Que dis-tu à la personne au volant ?","Quelle chose parfaitement inoffensive t’a déjà fait pousser un cri de terreur ?","Pour quelle tâche du quotidien mériterais-tu encore un mode d’emploi ?","On t’explique la même chose pour la troisième fois. Comment fais-tu si tu ne comprends toujours pas ?","Qui appellerais-tu à la rescousse pour écourter un rendez-vous gênant ?","Quel est le dernier truc que tu as renversé sur tes vêtements ?","Quel plat éviterais-tu à tout prix le jour où tu portes du blanc ?","Quel bruit te donne envie de rire quand tout le monde se tait ?","Quel surnom de famille ne doit surtout pas arriver aux oreilles de tes amis ?","Ton téléphone se connecte à l’enceinte du salon. Qu’est-ce qu’on entend ?","Quelle phrase tu regrettes toujours juste après l’avoir dite ?","Qu’est-ce qui pourrait te faire sortir du magasin sans rien acheter ?","Quel objet as-tu déjà rapporté chez toi par erreur ?","Quelqu’un entre en plein milieu de ton solo de danse. Comment réagis-tu ?","À quel jeu pourrais-tu participer avec beaucoup d’assurance sans vraiment connaître les règles ?","Quelle chanson tu chantes avec des paroles complètement fausses ?","Tu viens d’envoyer un cœur à la mauvaise personne. Quel message envoies-tu pour te rattraper ?","Tu trébuches en public. Tu regardes quoi en premier ?"]},{cle:"voyages",label:"En vacances",emoji:"🧳",cartes:["Sur la route des vacances, pour quel oubli ferais-tu demi-tour ?","Qu’est-ce que tu mets dans ta valise « au cas où » sans jamais t’en servir ?","On part en vacances, les valises sont prêtes ! Quelle question te brûle les lèvres ?","Quel goûter pourrait te réconcilier avec huit heures de route ?","Pour quelle place dans la voiture serais-tu capable de négocier avant le départ ?","À peine la clé tournée, que vas-tu inspecter dans ta location de vacances ?","À chaque arrêt sur une aire d’autoroute, quel achat te fait craquer ?","Si tes vacances avaient un parfum, lequel reconnaîtrais-tu les yeux fermés ?","Qui te demande si tu as bien pensé à tout avant le départ ?","Tu comptais dormir jusqu’à midi. Quel détail de ta location pourrait tout gâcher ?","Une seule paire de chaussures a le droit de partir en vacances avec toi. Laquelle choisis-tu ?","Au buffet du petit déjeuner, qu’est-ce qui atterrit dans ton assiette avant tout le reste ?","Pour quelle sortie de vacances dirais-tu « super idée » juste pour faire plaisir au groupe ?","Quel plaisir de vacances te fait oublier le budget prévu ?","Qu’est-ce que tu as toujours en double dans ta valise ?","Quelle phrase tu répètes le plus pendant un long trajet ?","Quelle chanson mériterait d’ouvrir la playlist de tes vacances ?","La pluie s’invite pour la journée. Quel plan de secours proposes-tu pour sauver les vacances ?","Ton train a une heure de retard. Dans quel coin de la gare a-t-on le plus de chances de te retrouver ?","Quel souvenir de voyage finit presque toujours dans ta valise ?","Combien de minutes tiens-tu en randonnée avant de demander si on arrive bientôt ?","Tu dois partager ta chambre. Qu’est-ce que tu interdis dès le premier soir ?","Quel plat local pourrais-tu commander sept soirs de suite sans t’en lasser ?","Si on parcourait ton album de vacances, qu’y verrait-on en cent exemplaires ?","Quel petit confort de chez toi te manque dès les premières nuits ailleurs ?","Quel parfum de glace te ferait oublier tous les autres devant le glacier ?","Tu te lèves avant les autres. Tu fais quoi en attendant ?","Quelle mauvaise surprise t’attend parfois au fond de ton sac de plage ?","Quelle activité gardes-tu toujours pour le tout dernier jour des vacances ?","De retour de vacances, combien de jours ta valise fait-elle partie du décor de l’entrée ?"]},{cle:"pepites",label:"Nos phrases",emoji:"💬",cartes:["Quelle phrase te trahit dès que tu décroches le téléphone ?","Quel compliment fais-tu au cuisinier quand le plat ne t’a pas du tout plu ?","Qu’est-ce que tu écris pour réveiller le groupe quand personne ne répond ?","Quelle phrase de ta famille as-tu fini par répéter alors que tu t’étais juré de ne jamais la dire ?","Le dessert d’à côté te fait de l’œil. Que dis-tu pour obtenir une cuillerée ?","Tu reçois « faut qu’on parle ». Tu réponds quoi ?","Ton voisin fait du bruit à 7 h. Qu’est-ce que tu marmonnes ?","Tu as raté le bus de deux secondes. Quel est ton premier mot ?","Quelle phrase annonce à toute la maison que ton téléphone a encore disparu ?","Quel mot tu répètes trois fois quand tu es en colère ?","Tu viens d’apprendre un potin incroyable. Quel message envoies-tu au groupe pour le faire patienter ?","Quel prétexte te permet de raccrocher quand les « bon, allez… » ne suffisent plus ?","Quelle phrase fait comprendre à tout le monde que tu as déjà un pied dehors ?","Tu te cognes le petit orteil. Qu’est-ce qui sort tout seul ?","Quelle phrase te donne immédiatement l’impression de te faire gronder ?","Tu déballes un cadeau que tu as déjà chez toi. Quelle phrase te sauve la mise ?","Qu’est-ce que tu cries quand quelqu’un prend ta place ?","Tu sors d’une cabine avec une tenue horrible. Tu dis quoi ?","Quelle phrase pleine de confiance prononces-tu juste avant de perdre à un jeu ?","Tu goûtes un plat beaucoup trop chaud. Qu’est-ce que tu arrives à dire ?","Par quelle phrase prépares-tu le terrain avant de demander un gros service ?","Quelle phrase pourrait devenir ton slogan officiel pour repousser le ménage ?","Tu retournes l’étiquette, tu vois le prix, tu reposes l’article. Quel commentaire t’échappe ?","Comment termines-tu un vocal de neuf minutes qui avait commencé par « Je te fais ça vite » ?","Quelle phrase tu répètes quand tu aides quelqu’un à se garer ?","Comment annonces-tu à la table que le resto n’a plus ton plat préféré ?","Une énorme araignée traverse le salon. Qu’entend-on depuis la pièce d’à côté ?","On te dit « calme-toi » alors que tu es calme. Ta première réaction ?","Quelle est ta façon de dire « je t’aime » sans ces trois mots ?","Quel mot te trahirait tout de suite dans une réponse anonyme ?"]},{cle:"couple",label:"Couple",emoji:"💞",cartes:["Quel objet passe si souvent de tes mains à celles de ta moitié que tu ne sais plus à qui il appartient ?","Quel message de ta moitié te fait sourire avant même d’avoir fini de le lire ?","Quel surnom tu réserves aux moments à deux ?","Quand vous avez tous les deux la flemme de cuisiner, qu’est-ce qui finit dans vos assiettes ?","Quelle phrase de ta moitié pourrais-tu imiter avec le ton et les gestes ?","Quelle est la dernière chose pour laquelle vous vous êtes chamaillés ?","Au resto, que pourrais-tu commander pour ta moitié sans même lui demander ?","Quelle bêtise vous fait encore rire rien qu’en y repensant ?","Vous devez partir à 19 h pile. Quelle heure annonces-tu à ta moitié ?","Quel petit détail de votre première rencontre t’a marqué sans que l’autre le sache ?","De quelle série connaissez-vous le premier épisode par cœur sans jamais avoir vu le dernier ?","L’autre t’écrit « je passe au magasin ». Tu demandes quoi ?","À quel signe reconnais-tu que ta moitié commence à avoir faim ?","Même quand tu fais la tête, quel geste de ta moitié finit par te faire sourire ?","Quelle est votre pire habitude devant la télé ?","Si les pensées de ta moitié s’étaient affichées en sous-titres ce matin, qu’aurais-tu lu ?","Quelle question poses-tu à l’autre dès que tu rentres ?","Quelle chanson transformerait votre voiture en salle de concert ?","Ta moitié a eu une journée difficile. Avec quoi rentres-tu pour lui remonter le moral ?","Quel vêtement de ta moitié reconnaîtrais-tu au milieu de cent autres ?","Qu’est-ce que tu adores aujourd’hui et que tu n’aurais jamais essayé sans ta moitié ?","Qu’est-ce que l’autre cherche tout le temps dans la maison ?","Qu’est-ce qui pourrait vous faire quitter la couette un dimanche matin ?","Quelle expression vous êtes les seuls à comprendre ?","Quelle surprise à tout petit prix ferait un grand effet sur ta moitié ?","Quelle décision toute simple pourrait vous occuper une soirée entière ?","Ta moitié t’écrit « Devine quoi ! » À quoi penses-tu tout de suite ?","Quelle est votre excuse préférée pour rester à la maison ?","Tu as enfin la télécommande pour toi. Que lances-tu avant que ta moitié ne change d’avis ?","Quel petit rituel du soir te manquerait si vous l’arrêtiez demain ?"]}],ah=[{cle:"insolite",label:"Petits aveux",emoji:"🙈",cartes:["Les choses que je fais quand personne ne me regarde","Les aliments que je mange directement dans le paquet","Les excuses que j’ai déjà inventées pour rester tranquillement chez moi","Tout ce que j’arrive à faire le matin sans mettre un pied par terre","Les applis que mes doigts trouvent tout seuls sur mon téléphone","Les objets qui semblent jouer à cache-cache avec moi","Les bruits qui m’énervent en deux secondes","Les petits mensonges que j’ai déjà racontés pour éviter une corvée","Ce que j’emporte toujours dans mon sac ou mes poches","Les chansons qui transforment mon salon en scène de concert","Les choses pour lesquelles demain est toujours le jour idéal","Les moments où il ne fallait surtout pas rire et où j’ai craqué","Ce que je fais dans la précipitation quand j’aurais déjà dû partir","Les objets que je garde depuis des années « au cas où »","Mes astuces les soirs où le sommeil se fait attendre","Les odeurs qui me ramènent instantanément en enfance","Mes plus grands moments de solitude en cuisine","Ce qui me met de mauvaise humeur dès le matin","Les achats que je voulais déjà rapporter au magasin en rentrant chez moi","Les films et séries dont je pourrais presque réciter les dialogues","Les choses qui me font faire demi-tour pour vérifier une dernière fois","Ce que je fais à l’autre bout du fil quand un appel s’éternise","Les trucs que je grignote en regardant un film","Les mots que j’écris toujours avec une faute","Mes petits bonheurs les jours où la pluie tape aux fenêtres","Les situations où j’ai déjà fait semblant de comprendre","Mes réflexes dès que quelqu’un sort un appareil photo","Les occupations passionnantes que je me découvre dès qu’il faut ranger","Ce que j’ai déjà oublié chez moi et remarqué beaucoup trop tard","Les expressions que j’ai piquées à mes proches"]},{cle:"famille",label:"Chez nous",emoji:"🏡",cartes:["Nos traditions du dimanche","Les recettes qui mériteraient leur place dans un livre de famille","Mes cachettes préférées à la maison","Les souvenirs que je pourrais raconter depuis ma place à table","Les objets qui passent de main en main chez nous","Nos expressions que personne d’autre ne comprend","Les préparatifs de nos départs en vacances","Les choses que je fais en premier en rentrant","Les corvées pour lesquelles je me porte volontaire et celles qui me font disparaître","Nos meilleurs souvenirs de soirées sans écran","Les souvenirs de famille qui mériteraient une adaptation au cinéma","Les histoires qu’on ressort à chaque repas de famille et dont on connaît déjà la fin","Mes idées si on me laissait refaire la déco de la maison","Les trouvailles les plus inattendues de notre tiroir à bazar","Les petits services qu’on se rend","Nos habitudes devant un film","Les chansons qui nous font tous reprendre le refrain en même temps","Les gâteaux d’anniversaire sur lesquels j’ai soufflé mes bougies","Les jeux qui transforment une petite partie en soirée entière","Nos habitudes quand on reçoit du monde","Ce que je sais faire aujourd’hui grâce à quelqu’un de ma famille","Nos fous rires à table dont personne ne se souvient vraiment du début","Ce que j’emporte pour un pique-nique en famille","Les petites attentions qui me font plaisir","Nos façons de fêter une bonne nouvelle","Les choses qui traînent près de mon lit","Les vêtements que je garde autant pour les souvenirs que pour les porter","Nos menus des soirs de flemme","Les moments en famille que j’aimerais rembobiner pour les revivre","Les petits détails qui prouvent que je suis bien de cette famille"]},{cle:"enfance",label:"Enfance",emoji:"🪁",cartes:["Les métiers que je rêvais d’exercer à l’âge adulte","Les jeux qui me faisaient trouver la récré beaucoup trop courte","Les goûters que j’espérais trouver en rentrant de l’école","Mes premières sorties sans les grands","Les histoires que je réclamais même quand je connaissais la fin par cœur","Mes grands exploits et mes petites gamelles à vélo ou à roulettes","Les mots de mon invention qu’il fallait traduire aux adultes","Les choses qui me faisaient peur une fois la lumière éteinte","Mes déguisements de fête","Mes excuses pour rester debout plus tard","Les trésors improbables que je rapportais de l’école","Mes premiers souvenirs de spectacle","Les règles que j’inventais quand la partie tournait mal pour moi","Les dessins animés dont le générique me ferait encore chanter","Mes manies à la cantine","Les bêtises que j’ai voulu cacher en effaçant toutes les preuves","Les objets de mon enfance qui mériteraient une place dans un musée","Les anecdotes que j’ai rapportées de mes voyages scolaires","Mes meilleurs souvenirs avec mes amis d’enfance","Les idées que je me faisais de la vie des grands","Les cabanes que je construisais","Ce que je filais faire dès que je posais mon cartable","Les défis lancés entre copains","Mes premiers essais en cuisine sans l’aide des grands","Les cadeaux qui revenaient chaque année sur ma liste de souhaits","Mes aventures à la piscine","Les aventures que je faisais vivre à mes jouets","Les règles des adultes qui me semblaient complètement farfelues","Mes arguments pour convaincre les grands d’adopter un animal","Les choses que je savais faire avant les grands"]},{cle:"couple",label:"Couple",emoji:"💞",cartes:["Mes impressions avant notre premier rendez-vous","Les petits détails de notre toute première conversation qui me sont restés","Les préparatifs que je cachais avant de te voir","Les détails qui m’ont fait craquer chez toi","Ce que j’ai raconté à mes proches après notre rencontre","Ce qu’on ne voit pas sur nos premières photos ensemble","Les chansons qui pourraient composer la bande originale de notre histoire","Les petits souvenirs de notre histoire que je garde précieusement","Mes idées de sorties que je n’ai jamais osé proposer","Les plats que j’ai découverts grâce à toi","Mes tentatives pour te faire une surprise","Les habitudes que j’ai prises à force de te voir faire","Les moments où je me suis dit qu’à deux, on pouvait tout affronter","Nos trajets qui mériteraient à eux seuls un album de vacances","Mes pensées quand on se retrouve après une absence","Les choses que je remarque quand tu ris","Les mots doux que je ne me lasse pas d’entendre","Les activités que j’aimerais apprendre avec toi","Nos grands débats pour des choses minuscules","Mes astuces pour te faire rire quand tu essaies de garder ton sérieux","Les endroits où je nous verrais bien poser nos valises pour de bon","Nos rendez-vous à petit budget dont je garde un grand souvenir","Les choses que tu fais mieux que moi","Nos petits rituels du dimanche à deux","Mes idées pour fêter une année de plus à deux","Les souvenirs de nous qui mériteraient un chapitre dans notre histoire","Les petites traditions que j’aimerais créer avec toi","Les moments où j’ai eu envie de te remercier","Ce que je te « prends pour cinq minutes » et qui finit dans mes affaires","Les promesses du quotidien que j’aimerais te faire et tenir"]}],nh=[{cle:"gouts",label:"À table",emoji:"🍜",cartes:["À la crêperie, quelle commande pourrais-tu passer à ma place sans te tromper ?","Au petit déjeuner, que vaut-il mieux avoir sur la table pour me garder de bonne humeur ?","Quelle odeur me ramène instantanément en enfance ?","Quelle garniture choisirais-je pour une pizza à mon nom ?","Quel plat pourrais-je manger trois jours de suite et réclamer encore le quatrième ?","Quel aliment est-ce que je laisse au bord de l’assiette ?","Devant trente parfums de glace, lequel finit presque toujours dans mon cornet ?","Quel fruit disparaît de la corbeille à une vitesse suspecte quand je suis là ?","Quel paquet ai-je déjà à moitié vidé quand le film commence ?","Avec quelle sauce est-ce que je préfère manger mes frites ?","Pour quel ingrédient est-ce que je transforme « une pincée » en « une bonne poignée » ?","Quelle pâtisserie en vitrine me ferait traverser la rue ?","Dix minutes avant de passer à table et rien de prêt. Quelle est ma recette de secours ?","Au marché, devant quel étal est-ce que je m’arrête toujours, même sans rien acheter ?","Quel bonbon me ramène tout droit à la sortie de l’école ?","Quel aliment est-ce que je mange directement dans le paquet, sans assiette ni cuillère ?","Qu’est-ce que j’étale sur une tartine encore chaude ?","Quel plat me donne l’impression d’être à la maison dès la première bouchée ?","Le buffet vient d’ouvrir. Vers quel plat me vois-tu filer ?","Quel fromage choisirais-je pour un sandwich ?","Dans un salon de thé, que pourrais-tu commander à ma place sans hésiter ?","Au resto, quelle phrase pourrais-tu prononcer en même temps que moi quand j’ouvre la carte ?","Pour quelle recette aimerais-je qu’on me dise un jour « Personne ne la fait comme toi » ?","Quel aliment ai-je du mal à partager ?","Sur quel dessert rêverais-je de souffler mes bougies cette année ?","Que mettrais-je dans ma boîte à goûter pour demain ?","Quelle cuisine du monde me fait le plus voyager ?","Brouillés, à la coque, au plat… comment me ferait-on plaisir avec deux œufs ?","Quel mélange dans mon assiette fait lever les sourcils à toute la table ?","Après une journée sous la pluie, quel plat fumant me redonnerait le sourire ?","Quel petit déjeuner me ferait bondir du lit avant le réveil ?","En pleine canicule, qu’aimerais-je trouver dans un grand verre rempli de glaçons ?","Il ne reste qu’une part du dessert qu’on adore tous. Que me vois-tu faire ?","Quel plat est-ce que je réclame quand je suis malade ?","Quel goûter aurait sa place à côté de moi pour dix heures de route ?"]},{cle:"habitudes",label:"Mes manies",emoji:"🧦",cartes:["Que fais-je avant même de sortir du lit ?","Si tu devais m’imiter en une seule phrase, laquelle choisirais-tu ?","En rentrant, où est-ce que je dépose mes affaires avant même de dire bonjour ?","Quel objet est-ce que je perds si souvent qu’il mériterait un traceur ?","On m’attend pour partir et je ne trouve plus mes chaussures. Où me vois-tu chercher en premier ?","Quelle chanson me ferait monter le volume dès les premières notes ?","Quand j’ai froid, quel vêtement est-ce que j’attrape en premier ?","À quoi m’occuperais-je pendant vingt minutes dans une file qui n’avance pas ?","Avant de partir, qu’est-ce que je vérifie parfois deux fois plutôt qu’une ?","À quel petit signe devines-tu que je suis de bonne humeur avant même que je parle ?","En voiture, qu’est-ce que je fais dès les cinq premières minutes du trajet ?","Quelle corvée ai-je déjà remise cent fois au lendemain ?","Qu’est-ce qui me fait perdre le fil d’un film, même en pleine scène d’action ?","Dans quel coin de la maison me trouverais-tu si j’avais besoin de souffler ?","Quel objet voyage dans mon sac depuis des mois sans presque jamais servir ?","Sur quel sujet pourrais-je animer une émission de deux heures sans aucune préparation ?","Si tu retrouvais mes gribouillis dans la marge d’un cahier, qu’y verrais-tu ?","Quel bruit pourrait me faire perdre patience en trois secondes ?","Qu’est-ce que je fais quand je suis en avance ?","Une araignée traverse le salon. Quelle est ma toute première réaction ?","Quelle tenue pourrait devenir mon uniforme officiel du dimanche ?","En balade, qu’est-ce qui me fait sortir mon téléphone pour prendre une photo à chaque fois ?","Quand je raconte une histoire, est-ce que je vais droit au but ou je précise même la météo ?","Qu’est-ce qui m’aide à m’endormir ?","Comment est-ce que je fête une petite victoire ?","Une fois mon cadeau déballé, quel sort est-ce que je réserve au papier ?","Quel signe me trahit quand je prétends ne pas avoir sommeil ?","La salle de cinéma est vide. Où me vois-tu m’installer ?","Face à deux choix, est-ce que je tranche en dix secondes ou je demande encore un peu de temps ?","Quel jeu pourrais-je proposer même après avoir perdu trois fois ?","Quelle chanson me ferait danser le balai à la main ?","À quoi ressemble ma minute de gloire après une victoire à un jeu ?","À table, qu’est-ce que je fais toujours avant que tout le monde soit servi ?","Devant le miroir le matin, qu’est-ce que je vérifie toujours en premier ?","Quel petit objet est-ce que je garde toujours près de mon lit ?"]},{cle:"secrets",label:"Mes envies",emoji:"🌟",cartes:["Si je pouvais glisser une heure de plus dans ma matinée, à quoi la consacrerais-je ?","Quel achat pourrait fêter son premier anniversaire dans mon panier en ligne ?","Quel concert me ferait traverser le monde ?","Quel vêtement je rachèterais dans toutes les couleurs ?","Quelle corvée ferais-je disparaître d’un coup de baguette magique ?","Pour quel pays ferais-je ma valise sans hésiter ?","Si le programme de notre dimanche en famille ne tenait qu’à moi, par quoi commencerait-on ?","Quelle série aimerais-je effacer de ma mémoire pour retrouver le plaisir du premier épisode ?","Demain, j’ose enfin changer de tête. Avec quelle coupe est-ce que je ressors de chez le coiffeur ?","Quel sport est-ce que je promets de commencer « dès lundi » depuis des années ?","Quel petit luxe j’aimerais m’offrir plus souvent ?","Quel petit cadeau me ferait sourire autant qu’un grand ?","Si je devenais guide le temps d’une journée, quel endroit aurais-je hâte de vous montrer ?","Si je pouvais refaire ma chambre en un claquement de doigts, qu’est-ce qui changerait en premier ?","Pour quel plat aimerais-je connaître le secret du chef de mon resto préféré ?","Quelle activité je proposerais si on était tous libres ce samedi ?","Pour quel spectacle aimerais-je échanger mon canapé contre une place au premier rang ?","Dans quel magasin pourrait-on me perdre tout un après-midi ?","Quelle sortie de mon enfance me ferait encore sauter de joie aujourd’hui ?","Je viens de gagner au loto. Quel serait mon tout premier achat ?","Si j’adoptais un animal demain, je choisirais lequel ?","Quel cadeau d’anniversaire me fait rêver sans que j’ose le demander ?","Quelle langue choisirais-je si je pouvais la parler couramment dès demain ?","Pour quel petit plaisir serais-je capable de sortir en pyjama ?","Quel film mériterait à mes yeux une nouvelle sortie au cinéma ?","Si on partait en vacances demain matin, qu’est-ce que je voudrais faire dès le premier jour ?","Dans quel rayon du supermarché me retrouverais-tu avant même d’avoir sorti la liste ?","Quel objet de la maison aimerais-je envoyer à la retraite ?","Si j’avais une journée entière sans la moindre obligation, qu’en ferais-je ?","Quel rêve réaliserais-je si rien ne pouvait m’arrêter ?","Quelle activité aimerais-je enfin essayer ce week-end au lieu de dire « un jour, peut-être » ?","Quel souvenir est-ce que je rêve de rapporter d’un voyage ?","Quel est pour moi l’ingrédient indispensable d’une soirée réussie à la maison ?","Quelle petite attention pourrait illuminer toute ma journée ?","Quel talent aimerais-je pouvoir dévoiler à mes proches d’ici un an ?"]},{cle:"couple",label:"Couple",emoji:"💞",cartes:["Quel détail ai-je remarqué en premier chez toi ?","Quelle chanson me ramène à nos débuts ?","Si je pouvais mettre notre dimanche à deux sur pause, quel moment choisirais-je ?","Quelle attention me fait le plus plaisir quand je rentre après une longue journée ?","Si je ne pouvais encadrer qu’une photo de nous, laquelle choisirais-je ?","Quelle saveur me ramène à notre tout premier repas ensemble ?","Quel compliment de ta part me touche le plus ?","Si on partait ce week-end sans rien réserver, qu’est-ce que je mettrais en premier dans le sac ?","Quand je boude un peu, qu’est-ce qui me fait sourire malgré moi ?","Si je pouvais revoir trente secondes de notre histoire en vidéo, lesquelles choisirais-je ?","Quel petit luxe choisirais-je pour notre prochain week-end ?","Pour quelle petite tâche est-ce que je te réserve mon plus beau « S’il te plaît » ?","Lequel de tes petits surnoms pour moi me fait le plus sourire ?","Quand tu rentres, qu’est-ce que je te demande toujours en premier ?","Quel endroit est-ce que je considère comme « notre coin » ?","En voiture, quelle chanson vais-je chanter jusqu’au bout malgré tes supplications ?","Quelle odeur me fait penser à toi même à l’autre bout du monde ?","Quel petit geste me rassure quand je doute ?","Pour un anniversaire à deux, de quoi ai-je surtout envie ?","Laquelle de nos habitudes aimerais-je garder dans dix ans ?","Sur quoi ai-je déjà les yeux rivés dans ton assiette quand je te dis que je n’ai plus faim ?","Qu’est-ce que je choisirais pour une soirée pluvieuse avec toi ?","Quel souvenir de nos premiers rendez-vous me fait encore rire quand j’y repense ?","Quelle surprise est-ce que je préfère organiser plutôt que recevoir ?","Dans quel petit duel entre nous est-ce que je refuse de te laisser gagner ?","Qu’est-ce que tu as réussi à me faire aimer alors que je disais « jamais de la vie » ?","Quand on est loin, quel moment de la journée ai-je le plus envie de partager avec toi ?","Avec 20 € pour nous deux ce soir, qu’est-ce que je propose ?","Qu’est-ce que je trouve le plus mignon quand tu ne sais pas que je te regarde ?","Lequel de nos projets à deux aimerais-je lancer dès demain ?","Quel petit rituel du matin à deux est-ce que je préfère ?","Si tu venais me chercher à l’improviste, où rêverais-je que tu m’emmènes ?","Quand on enfile tous les deux un tablier, quel rôle est-ce que je prends d’office ?","Le matin, quelle remarque pourrais-tu réciter à ma place dès que ton réveil sonne ?","Qu’est-ce qui me fait rire chez toi même quand je suis fatigué ?"]}],ih=[{cle:"classique",label:"Vie quotidienne",emoji:"😅",cartes:["dire « juste une vidéo » et se retrouver encore sur son téléphone une heure après ?","mettre cinq réveils et les éteindre tous sans se lever ?","faire réchauffer son café et l’oublier dans le micro-ondes ?","faire tomber son téléphone sur son visage au lit ?","partir faire les courses pour un seul truc et oublier de l’acheter ?","s’interrompre en pleine anecdote et compter sur les autres pour retrouver le fil ?","mettre un vêtement à l’envers et le remarquer en fin de journée ?","choisir la seule file du magasin qui n’avance pas ?","faire demi-tour pour vérifier que la porte est bien fermée ?","continuer à parler au téléphone alors que ça a coupé depuis une minute ?","arriver dans une pièce et ne plus savoir pourquoi ?","finir le paquet de biscuits en disant « allez, un dernier » ?","dire « pardon » à un meuble après s’être cogné dedans ?","retrouver son mot de passe juste après en avoir créé un nouveau ?","chanter le générique d’une pub sans même s’en rendre compte ?","ouvrir la caméra avant par erreur et sursauter devant son propre reflet ?","annoncer « Pas besoin de manteau » et passer la sortie à claquer des dents ?","garder un carton vide parce que « ça peut servir » ?","chercher ses clés alors qu’elles sont dans sa main ?","pousser une porte où il est écrit « tirez » ?","faire semblant de regarder une vitrine avant de repartir dans le bon sens ?","surveiller son colis à la fenêtre dès qu’il est « en livraison » ?","faire une sieste de vingt minutes qui dure deux heures ?","réécouter son propre vocal avant même que le destinataire ait eu le temps de l’ouvrir ?","repenser à une gaffe vieille de dix ans juste avant de dormir ?","sortir avec l’étiquette du prix encore accrochée à sa manche ?","changer de trottoir pour éviter de dire bonjour à quelqu’un ?","prendre un raccourci et arriver après tout le monde ?","avoir 1 % de batterie et refuser de lâcher son téléphone ?","répondre « toi aussi » quand on lui dit « bon appétit » au resto ?","donner des indications avec ses mains à quelqu’un au téléphone ?","lever les yeux de son téléphone pile au moment où les portes se referment à son arrêt ?","dire « aïe » avant même d’avoir mal ?","porter tous les sacs de courses d’un coup pour éviter un deuxième voyage ?","lire un message, répondre dans sa tête et croire que c’est fait ?","mettre son téléphone en silencieux, puis le chercher pendant une heure ?","garder la première page d’un beau carnet vierge pendant un an de peur de la gâcher ?","dire « je m’assieds juste deux minutes » et s’endormir sur le canapé tout habillé ?","transformer une course de cinq minutes en expédition d’une heure ?","ouvrir le frigo, oublier ce qu’on venait y chercher et repartir sans rien prendre ?","prendre un dessert « pour goûter » et finir celui des autres ?","arriver à une fête avec un plat fait maison… acheté en route ?","refermer la porte à clé et la rouvrir aussitôt pour vérifier qu’on n’a rien oublié ?","devenir l’ami officiel de tous les chiens du parc ?","se retrouver à négocier avec un enfant comme dans une réunion au sommet ?","relire trois fois un simple « Salut, ça va ? » avant de l’envoyer ?"]},{cle:"famille",label:"En famille",emoji:"🏠",cartes:["crier « j’arrive » sans bouger du canapé ?","demander où est le beurre sans avoir ouvert le frigo ?","laisser une seule feuille sur le rouleau de papier toilette ?","piquer une frite dans chaque assiette en servant le repas ?","s’endormir devant la télé et se réveiller dès qu’on change de chaîne ?","commencer une histoire par « Je vous l’ai déjà racontée ? » et continuer malgré tous les « oui » ?","accuser tout le monde d’avoir pris son chargeur avant de le retrouver dans sa chambre ?","finir le lait et remettre la bouteille vide au frigo ?","rire en pleine dispute et faire rire tout le monde ?","monopoliser la salle de bains au point qu’une file d’attente se forme dans le couloir ?","ouvrir le four toutes les deux minutes pour voir si le gâteau monte ?","appeler quelqu’un en passant par tous les prénoms de la famille ?","s’installer à table pile quand on a fini de tout préparer ?","demander « On mange quoi ce soir ? » avant même le dessert du midi ?","vider le lave-vaisselle juste assez pour récupérer une fourchette ?","éteindre les lumières derrière tout le monde en annonçant le prix de l’électricité ?","faire le ménage à toute vitesse dix minutes avant l’arrivée des invités ?","se cacher pour manger le dernier carré de chocolat ?","utiliser une chaise comme armoire pendant toute la semaine ?","lancer un grand débat pour savoir à qui c’est de sortir la poubelle ?","se faire gronder pour une bêtise et dénoncer tout le monde au passage ?","demander le silence pendant le film puis poser dix questions ?","envoyer douze photos presque identiques dans le groupe de famille en précisant « Je n’arrivais pas à choisir » ?","faire semblant de dormir quand il faut débarrasser ?","dire « on part dans cinq minutes » et être encore en pyjama ?","couper une part de gâteau qui commence toute fine et finit deux fois plus large que les autres ?","faire semblant de ranger sa chambre en poussant tout sous le lit ?","prendre la serviette de quelqu’un d’autre parce que la sienne est encore mouillée de la veille ?","réclamer le milieu du canapé et étaler ses jambes sur tout le monde ?","laisser traîner ses chaussures juste devant la porte ?","entendre un paquet de chips s’ouvrir à trois pièces de distance ?","relancer une lessive parce que le linge a passé deux jours dans la machine ?","ressortir devant les invités la bêtise que tu as faite à trois ans et que tu espérais oubliée ?","repartir d’un repas de famille avec assez de restes pour trois jours ?","imiter un membre de la famille au téléphone jusqu’à ce que toute la table reconnaisse la voix ?","cacher les légumes sous la purée pour ne pas les manger ?","dire « ce n’est pas moi » avant même qu’on ait posé la question ?","transformer le couloir en circuit de course ?","réclamer le goûter alors que les assiettes du déjeuner sont encore sur la table ?","mettre le meilleur coussin du canapé de côté avant que les autres n’arrivent ?","raconter un rêve pendant tout le petit-déjeuner ?","dire « je sais ! » puis demander comment on fait ?","construire une cabane… puis interdire aux adultes d’y entrer ?","enchaîner les « pourquoi ? » jusqu’à ce que même les adultes répondent « parce que » ?","danser dès qu’une musique commence, même au supermarché ?","rentrer d’une balade avec les poches pleines de cailloux « très spéciaux » ?","faire un câlin surprise au moment où on s’y attend le moins ?","dire « encore une histoire » trois histoires de suite ?","se disputer la place côté fenêtre en voiture, même pour un trajet de dix minutes ?","manger des céréales à même la boîte, debout devant le placard resté ouvert ?"]},{cle:"couples",label:"Entre amis",emoji:"🫶",cartes:["écrire « je suis en bas » alors qu’il reste dix minutes de trajet ?","envoyer une capture d’écran à la personne dont on parle ?","avoir un fou rire pile au moment où il faut se taire ?","dire « je ne sors pas ce soir » et finir sur la piste de danse ?","croiser les doigts pour que la sortie s’annule sans avoir à le proposer ?","rire tellement en racontant une blague qu’on n’entend jamais la fin ?","revenir de la boulangerie avec un nouvel ami et déjà trois anecdotes sur sa vie ?","répondre le lendemain quand on lui demande où se retrouver ?","dire « je vous raconte vite fait » et envoyer un vocal de huit minutes ?","réclamer une sixième photo de groupe pour que la lumière soit parfaite ?","passer la soirée à raconter une histoire en disant « bref » toutes les deux phrases ?","dire « il faut qu’on se voie » et ne jamais proposer de date ?","décider de rentrer et rester discuter une heure sur le trottoir ?","oublier un prénom entre « Bonjour » et « Enchanté » ?","saluer un inconnu qui faisait signe à quelqu’un derrière ?","raconter le début d’un potin puis dire « non, je peux pas vous dire » ?","choisir le restaurant et proposer celui d’en face dès l’ouverture du menu ?","lancer un karaoké et garder le micro toute la soirée ?","envoyer « Je suis devant l’entrée » sans se douter que le centre commercial en a six ?","sortir les vieilles photos dès qu’un ami présente quelqu’un ?","dire « on se fait un petit cadeau » et arriver avec trois sacs ?","gâcher une surprise en demandant à quelle heure il faut venir ?","envoyer le programme du week-end quand les autres hésitent encore sur la date ?","apporter un jeu de société et regretter son choix dès la première défaite ?","dire « je tiens les sacs » devant le grand huit ?","faire semblant de connaître les paroles dès que le refrain est fini ?","oublier ses affaires chez les autres après chaque soirée ?","pointer du doigt la personne qu’on lui a dit de regarder discrètement ?","proposer un voyage de groupe et disparaître au moment de réserver ?","dire tout haut ce que tout le groupe pense tout bas ?","sortir la calculatrice au resto pour retrouver qui doit trente centimes à qui ?","faire semblant de connaître un film culte et hocher la tête dès que les autres en parlent ?","se tromper de groupe de discussion et envoyer une blague privée à toute la famille ?","transformer un simple café en débrief de trois heures ?","passer chez un ami « juste cinq minutes » et y rester toute la soirée ?","comparer les cartes de quinze restaurants pour finir à la table habituelle ?","reconnaître un ami de dos à sa façon de marcher ?","arriver en avance au rendez-vous et envoyer « vous êtes où ? » toutes les deux minutes ?"]},{cle:"couple",label:"Vie de couple",emoji:"💕",cartes:["dire « j’ai pas faim » et manger la moitié des frites de l’autre ?","prendre toute la couette et jurer le lendemain que c’est l’autre ?","bouder parce que l’autre a oublié de dire bonne nuit ?","demander un avis sur une tenue et se changer avant la réponse ?","répondre « comme tu veux » et refuser toutes les idées de resto ?","s’endormir cinq minutes après avoir mis une heure à choisir le film ?","envoyer une vidéo à sa moitié assise juste à côté et guetter sa réaction ?","essayer de rester en colère et craquer dès que l’autre sourit ?","prendre vingt photos de l’autre et n’en recevoir qu’une, toute floue ?","se coller à l’autre avec les pieds glacés ?","lancer une grande discussion au moment où l’autre ferme les yeux ?","nier avoir ronflé même avec un enregistrement à l’appui ?","remonter jusqu’à votre premier « Salut » et sourire devant son écran ?","analyser un simple « ok » comme s’il cachait un message secret ?","porter plus souvent les pulls de l’autre que les siens ?","dire « rien » quand l’autre demande ce qui ne va pas ?","jouer la surprise à la perfection devant un épisode déjà vu en cachette ?","commander exactement la même chose après avoir critiqué le choix de l’autre ?","appeler l’autre par son prénom juste pour voir sa réaction ?","ouvrir les bras pour un câlin pile quand l’autre a les mains pleines ?","faire sentir un plat à l’autre après avoir dit « ça sent bizarre » ?","acheter le goûter préféré de l’autre après une mauvaise journée ?","piquer le chargeur de l’autre alors que son téléphone est déjà à 80 % ?","se souvenir mot pour mot de votre première conversation ?","chanter très faux juste pour faire rire l’autre ?","inviter sa moitié à danser dans la cuisine en attendant que les pâtes cuisent ?","réclamer un dernier câlin cinq fois de suite ?","envoyer « Tu me manques » alors que l’autre vient juste de tourner au coin de la rue ?","écrire « tu peux prendre du lait ? » alors que l’autre est déjà passé en caisse ?","proposer de « manger léger » puis cocher tous les accompagnements sur le menu ?","annoncer « on y va » puis retourner trois fois chercher quelque chose dans la maison ?","connaître exactement la tête que fait l’autre quand il a faim ?","dire « je t’écoute » en cherchant ses clés partout ?","désamorcer une petite dispute avec une imitation irrésistible ?","préparer un thé à l’autre sans qu’il ait demandé ?","laisser un petit mot caché dans le sac de l’autre ?","échanger un regard avec sa moitié et éclater de rire sans que personne ne comprenne pourquoi ?","transformer le petit déjeuner du dimanche en concours de la plus belle crêpe ?","connaître par cœur la commande de l’autre au café ?","faire semblant de ne pas avoir vu la vaisselle… puis la faire en secret ?","répondre « je ne dors pas » les yeux fermés quand l’autre pose une question ?"]}],Zn=[{cle:"genant",label:"Gaffes",emoji:"😳",titre:"Classe les gaffes",cartes:[["Cogner ses lunettes en faisant la bise","Rater un « tape là »","Tendre la main à quelqu’un qui ouvre les bras"],["Appeler son prof « papa »","Se tromper de prénom trois fois","Présenter deux personnes déjà mariées"],["Rire au milieu d’un discours","Applaudir pendant une pause","Bâiller sur la photo officielle"],["Répondre à un vocal en chantant","Envoyer un selfie au groupe du club","Dicter aussi la ponctuation au téléphone"],["Danser devant une vitre transparente","Parler à un mannequin de vitrine","Saluer son reflet"],["Avoir une feuille dans les cheveux","Garder l’étiquette de son pull","Sortir avec deux chaussures différentes"],["Faire sonner l’alarme du magasin","Entrer par la sortie automatique","Attendre derrière un portant de vestes"],["S’asseoir dans la mauvaise voiture","Courir après le mauvais bus","Faire signe à un taxi déjà occupé"],["Souhaiter bonne nuit à midi","Dire « bon voyage » au facteur","Remercier un distributeur"],["Lancer son micro en mangeant","Montrer son pyjama en visio","Montrer sa dernière recherche en partageant son écran"],["Faire tomber une pile de boîtes","Coincer son sac dans une porte","Renverser le seau du fleuriste"],["Vouloir pousser une porte marquée « tirer »","Se cogner à une vitre","Entrer dans un placard en cherchant la sortie"],["Raconter une blague sans la chute","Expliquer un jeu de mots qui tombe à plat","Rire avant de finir sa propre histoire"],["Glisser sur la piste de danse","Perdre sa chaussure en courant","Faire un tour de trop en saluant"],["Découvrir du persil entre ses dents","Avoir une moustache de chocolat","Garder une trace d’oreiller toute la matinée"],["Chanter seul après un arrêt de la musique","Se tromper de refrain au karaoké","Partir une octave trop haut"],["Offrir un cadeau avec le prix","Gâcher une fête surprise","Déballer le cadeau du voisin"],["Tenir la porte beaucoup trop tôt","Laisser passer quelqu’un qui attend le bus","Remercier quelqu’un qui parle à son casque"],["Faire un bruit de chaise suspect","Avoir le ventre qui gargouille au théâtre","Éternuer pendant une scène de suspense"],["Interrompre une visite guidée par erreur","Suivre un groupe scolaire inconnu","Poser sur la photo d’une autre famille"],["Revenir chercher son sac après des adieux émouvants","Repartir dans le même sens après un au revoir","Rater sa sortie théâtrale"],["Se tromper de langue en commandant","Commander le nom du chef","Prononcer le numéro au lieu du plat"],["Envoyer un cœur au livreur","Mettre un fou rire sous un message sérieux","Appeler quelqu’un avec sa poche"],["Oublier les bougies en chantant","Souffler à la place de la personne fêtée","Se tromper d’âge sur la banderole"],["Se prendre le pied dans le tapis sur scène","Commencer un discours sans le micro","Remercier la mauvaise équipe"],["Crier victoire un tour trop tôt","Encourager le camp adverse","Célébrer un point refusé"],["Faire tomber sa fourchette dans la sauce","Mordre dans un fruit décoratif","Boire dans un rince-doigts"],["Ne pas réussir à retirer un chapeau en boutique","Se coincer dans une manche","Sortir de la cabine avec un cintre au dos"],["Décrocher en faisant une voix drôle","Dire « bisous » à la mairie","Parler longtemps après la coupure"],["Faire coucou à un inconnu","Ne pas reconnaître son voisin","Confondre deux personnes sur la même photo"]]},{cle:"manies",label:"Manies",emoji:"🙃",titre:"Classe les manies",cartes:[["Mâcher très fort","Faire tinter sa cuillère","Aspirer le fond de son verre"],["Parler pendant le film","Demander la fin toutes les cinq minutes","Mettre sur pause à chaque réplique"],["Laisser un fond de jus","Remettre une boîte vide au placard","Entamer trois paquets identiques"],["Cliquer sur un stylo","Tapoter la table","Faire grincer sa chaise"],["Répondre par un pouce à tout","Envoyer un mot par message","Faire un vocal de huit minutes"],["Laisser les portes entrouvertes","Ne jamais refermer les tiroirs","Pousser les chaises à moitié"],["Changer la chanson avant le refrain","Écouter le même couplet en boucle","Chanter avec une seconde de décalage"],["Oublier le bouchon du dentifrice","Laisser le lavabo trempé","Poser sa serviette sur la tienne"],["Ranger tes affaires sans prévenir","Déplacer les meubles tous les mois","Cacher le bazar sous un plaid"],["Lire par-dessus ton épaule","Finir tes phrases","Corriger chaque mot de ton histoire"],["Poser cent questions avant une sortie","Changer d’avis devant la porte","Attendre le départ pour chercher ses clés"],["Piocher les pépites du granola","Choisir toutes les grosses frites","Manger le dessus du gâteau"],["Faire des miettes sur le canapé","Y oublier ses chaussettes","Prendre tous les coussins"],["Répéter le score après chaque tour","Relire les règles à chaque défaite","Donner des conseils à tes adversaires"],["Parler en haut-parleur dans le bus","Regarder des vidéos sans écouteurs","Laisser sonner six fois avant de répondre"],["Replier un coin de page","Laisser un livre ouvert à plat","Annoter un livre emprunté"],["Prendre le milieu du trottoir","S’arrêter au bout de l’escalator","Marcher en zigzag devant toi"],["Faire tinter ses clés en boucle","Jouer avec la fermeture de sa veste","Froisser un papier sans fin"],["Tout photographier avant de manger","Goûter dans ton assiette sans demander","Resaler sans avoir goûté"],["Demander « tu dors ? »","Allumer le plafonnier en pleine nuit","Repousser le réveil toutes les cinq minutes"],["Laisser un glaçon dans le bac","Oublier de remplir la carafe","Laisser le lait sur la table"],["Toujours vouloir le siège avant","Modifier la clim toutes les minutes","Commenter chaque virage"],["Raconter tout un rêve au réveil","Ne jamais arriver à la fin d’une anecdote","Repartir du début pour un retardataire"],["Garder les vieux tickets","Empiler les sacs dans un sac","Conserver tous les cartons de livraison"],["Emprunter ton chargeur","Utiliser ta tasse préférée","Partir avec ton stylo"],["Ne pas secouer le tapis après la plage","Poser ses chaussures sur le lit","Entrer en laissant des traces mouillées"],["Faire disparaître les élastiques","Mélanger toutes les piles","Rendre les feutres sans capuchon"],["Laisser tourner l’eau en se brossant les dents","Allumer toutes les pièces","Ouvrir en grand avec le chauffage"],["Monter le son pendant les pubs","Zapper au milieu d’une phrase","Cacher la télécommande sous sa cuisse"],["Choisir un film pendant une heure","S’endormir après le générique du début","Revoir seulement ses scènes préférées"]]},{cle:"galeres",label:"Galères",emoji:"🫠",titre:"Classe les galères",cartes:[["Rater le dernier métro","Crever à vélo sous la pluie","Oublier son sac dans le train"],["Perdre le réseau en pleine campagne","Tomber à 1 % de batterie","Oublier le code du cadenas à vélo"],["Découvrir une fuite dans la tente","Casser un arceau","Oublier les sardines au départ"],["Carboniser la seule pizza","Renverser la pâte à crêpes","Faire tomber le dessert au sol"],["Avoir la fermeture du sac bloquée","Casser une roue de valise","Perdre son oreiller de voyage"],["Manquer le début du concert","Se retrouver derrière un grand chapeau","Perdre sa voix au premier refrain"],["Lancer une lessive avec un mouchoir","Faire rétrécir son pull préféré","Teindre tout le blanc en rose"],["Coincer ses clés dans la serrure","Se retrouver dehors en chaussons","Oublier son badge au dernier étage"],["Faire une heure de queue au mauvais guichet","Arriver le jour de fermeture","Prendre un ticket pour le mauvais jour"],["Renverser de l’eau sur ses notes","Perdre la dernière page du devoir","Tomber en panne d’encre juste avant de partir"],["Casser un lacet avant la course","Oublier sa gourde","Mettre deux chaussettes qui glissent"],["Avoir du sable dans son sandwich","Perdre une tong dans les vagues","Trouver sa serviette trempée"],["Se retrouver sans farine","Rater la cuisson du riz","Faire déborder le lait sur la plaque"],["Oublier sa réplique sur scène","Perdre un accessoire de costume","Se retrouver sans musique pour danser"],["Perdre sa sauvegarde de jeu","Faire tomber un puzzle presque fini","Mélanger deux boîtes de construction"],["Rater la photo de groupe","Filmer tout le spectacle en mode accéléré","Manquer de place pour la dernière vidéo"],["Attendre un colis qui ne vient pas","Recevoir la mauvaise taille","Devoir remballer un meuble entier"],["Marcher dans une flaque profonde","Avoir un parapluie retourné","Se faire arroser par un bus"],["Faire sauter les plombs pendant le dîner","Tomber en panne de four","Manquer de chaises pour les invités"],["Trouver un caillou dans sa chaussure","Avoir une étiquette qui gratte","Casser la fermeture de son manteau"],["Découvrir le panier de pique-nique vide","Voir les fourmis envahir la nappe","Oublier les couverts pour la salade de riz"],["Ne plus retrouver le début du rouleau adhésif","Manquer de papier cadeau","Perdre les ciseaux en plein emballage"],["Voir le bus partir en arrivant","Descendre deux arrêts trop loin","Monter dans la bonne ligne à contresens"],["Avoir un voisin qui perce le dimanche","Entendre une alarme au loin toute la nuit","Avoir un robinet qui goutte"],["Monter une étagère à l’envers","Perdre la dernière vis","Découvrir que le meuble dépasse de deux centimètres"],["Casser les écouteurs avant un long trajet","Télécharger le mauvais épisode","Oublier son livre sur le quai"],["Se retrouver sans monnaie à la laverie","Oublier la lessive","Porter tout le linge mouillé jusqu’à chez soi"],["Oublier la crème du gâteau","Écrire le prénom de travers sur le glaçage","Casser la dernière bougie chiffre"],["Perdre la liste des courses","Coincer la roue du chariot","Voir le sac de courses craquer"],["Rater son réveil le jour du départ","Oublier le pique-nique au frigo","Découvrir le coffre trop petit"]]},{cle:"couple",label:"Couple",emoji:"💞",titre:"Couacs à deux",cartes:[["Confondre la date de votre rencontre","Oublier la réservation du dîner","Écorcher ton surnom sur le gâteau"],["Recevoir un bouquet en plastique","Recevoir une carte sans un mot","Recevoir le même cadeau deux ans de suite"],["Manger ta part de dessert","Finir ton café par erreur","Prendre la dernière bouchée sans proposer"],["Arriver en retard au rendez-vous","Venir en tenue de sport au restaurant chic","Passer le dîner à parler du travail"],["Publier une photo floue de vous","Dévoiler ton petit surnom en public","Raconter votre première gaffe à table"],["Oublier le plaid pour le ciné en plein air","Choisir un film qui fait peur à l’autre","S’endormir avant le premier baiser du film"],["Parler en dormant","Prendre toute la couette","Mettre les pieds froids contre toi"],["Annoncer le cadeau par erreur","Oublier où le cadeau est caché","Te demander de l’emballer sans le savoir"],["Rater le dernier métro après votre dîner","Perdre le ticket de parking","Attendre une heure le taxi de retour"],["Être interrompus par la sonnette","Recevoir un appel en pleine déclaration","Entendre le chat renverser un vase"],["Se tromper de quai pour le week-end","Réserver deux lits simples","Découvrir un chantier sous la fenêtre"],["Parler du budget pendant un slow","Faire une blague en plein compliment","Éternuer juste avant un bisou"],["Envoyer le cœur au mauvais groupe","Laisser une déclaration en « vu »","Répondre « pareil » à un long mot doux"],["Garder les yeux fermés sur chaque photo","Couper la tête de l’autre sur le selfie","Perdre la meilleure prise du photomaton"],["Confondre vos deux tasses préférées","Utiliser la dernière dosette de café","Laisser les miettes du petit déjeuner au lit"],["Choisir une playlist de sport pour le dîner","Chanter faux votre chanson","Passer la chanson de votre rencontre en accéléré"],["Offrir un pull à la mauvaise taille","Acheter un parfum que l’autre déteste","Offrir une place de concert pour soi"],["Révéler la fin de votre série","Reprendre trois épisodes trop loin","Regarder votre épisode sans toi"],["Refuser de demander le chemin","Marcher dix mètres devant l’autre","Oublier de faire la pause promise"],["Mettre une heure à choisir le menu","Commander ton plat après avoir critiqué ton choix","Vouloir échanger vos assiettes à chaque dîner"],["Rire en lisant une lettre romantique","Corriger les fautes du mot doux","Signer un poème écrit par son téléphone"],["Égarer le double des clés","Oublier le code de votre location","Se tromper d’immeuble avec les valises"],["Changer la déco sans en parler","Monopoliser toutes les étagères","Accrocher une photo de couple de travers"],["Oublier de te présenter à la soirée","Te laisser faire la conversation aux voisins","Partir avant votre chanson"],["Réserver deux sorties le même soir","Confondre vendredi et samedi","Oublier que vous aviez prévu de ne rien faire"],["Imiter ton rire au premier dîner de famille","Montrer tes photos de bébé","Ressortir ta toute première phrase de drague"],["Ajouter du sel à ton plat sans goûter","Oublier ton ingrédient préféré","Noter ton dîner romantique sur dix"],["Garder le chargeur toute la nuit","Mettre six réveils le dimanche","Faire une réunion vidéo dans le salon à sept heures"],["Perdre le pari et demander une revanche","Changer les règles du jeu de couple","Te laisser gagner en le disant bien fort"],["Raconter vos vacances dans le désordre","Oublier le nom de votre hôtel préféré","Attribuer ton idée de voyage à un collègue"]]}],nu=[{cle:"vacances",label:"Vacances",emoji:"🧳",cartes:[{q:"On part demain matin à 6 h.",roles:["A déjà mis sa valise dans l’entrée","Lance une machine à minuit","Demande à quelle heure on part"]},{q:"Le GPS propose un raccourci de trois minutes.",roles:["Veut tenter le coup","Dit de rester sur la grande route","Dort depuis le premier rond-point"]},{q:"Il faut faire rentrer les valises dans le coffre.",roles:["Refait tout le coffre","Jure que tout va rentrer","Finit avec un sac sur les genoux"]},{q:"Tout le monde veut la place près de la fenêtre.",roles:["Réserve sa place la veille","Propose de changer à mi-chemin","S’assoit et fait semblant de dormir"]},{q:"On s’arrête pour une pause de cinq minutes.",roles:["Revient avec un sandwich","Fait le plein de bonbons","Attend devant la voiture fermée"]},{q:"Tout le monde a faim sur la route.",roles:["A préparé un pique-nique","Cherche le fast-food le plus proche","A déjà mangé sa part en cachette"]},{q:"Il reste deux heures de trajet.",roles:["Lance un jeu de devinettes","Prend le contrôle de la musique","Demande si on est bientôt arrivés"]},{q:"On vient de partir en vacances et quelqu’un a oublié quelque chose à la maison.",roles:["Veut faire demi-tour tout de suite","Dit qu’on rachètera sur place","Avait pourtant fait une liste"]},{q:"On arrive dans le logement de vacances.",roles:["Court visiter toutes les pièces","Réserve le plus grand lit","Ouvre le frigo en premier"]},{q:"La valise dépasse le poids autorisé.",roles:["Enfile trois pulls","Glisse ses affaires dans un autre sac","Négocie au comptoir"]},{q:"On arrive enfin dans la location.",roles:["Court choisir son lit","Ouvre tous les placards","Demande le code du Wi-Fi"]},{q:"Il faut choisir qui partage la chambre.",roles:["Veut dormir près de la fenêtre","Fuit la personne qui ronfle","Prend le premier lit libre"]},{q:"On fait les courses pour la semaine.",roles:["Prévoit tous les repas","Remplit le chariot de snacks","Rappelle qu’on repart dans quatre jours"]},{q:"C’est le premier matin des vacances.",roles:["Va chercher le pain","Dort jusqu’à midi","A déjà prévu trois visites"]},{q:"On prépare le sac pour la plage.",roles:["Pense à la crème solaire","Prend de quoi nourrir tout le monde","Oublie sa serviette"]},{q:"L’eau est froide.",roles:["Plonge d’un coup","Met un quart d’heure à entrer","Reste au bord avec les affaires"]},{q:"Une mouette vise le pique-nique.",roles:["Monte la garde avec une serviette","Négocie avec un bout de pain","Filme l’attaque au lieu d’aider"]},{q:"On passe devant un glacier.",roles:["Goûte trois parfums","Reprend toujours le même","Préfère finir les cornets des autres"]},{q:"La balade devait durer vingt minutes.",roles:["Insiste pour aller jusqu’au bout","Cherche le chemin du retour","S’arrête à chaque banc"]},{q:"On ne retrouve plus la voiture.",roles:["Fait sonner les clés","A pris la place en photo","Jure qu’on était garés ici"]},{q:"C’est la première soirée au resto.",roles:["Lit les avis avant d’entrer","Demande une table en terrasse","Regarde les desserts en premier"]},{q:"Il pleut alors qu’on avait prévu la piscine.",roles:["Sort les cartes","Propose de se baigner quand même","Retourne se coucher"]},{q:"On essaie de prendre une belle photo de vacances.",roles:["Fait la même pose partout","Prend cinquante photos de suite","A les yeux fermés sur toutes"]},{q:"Tout le monde veut se doucher en rentrant.",roles:["Court à la salle de bains","Négocie son tour","S’endort sur le canapé en attendant"]},{q:"On s’arrête sur une aire d’autoroute pendant le trajet.",roles:["Court aux toilettes","Revient avec des snacks pour tout le monde","Klaxonne pour que tout le monde revienne"]},{q:"Il ne reste qu’une prise près du lit.",roles:["A pensé à la multiprise","Veut passer en premier","Débranche le téléphone des autres"]},{q:"On a une journée sans programme.",roles:["Se lève avec une liste d’idées","Propose qu’on ne fasse rien","Suit le groupe tant qu’on mange bien"]},{q:"C’est le dernier soir.",roles:["Veut prolonger d’une nuit","Commence déjà à ranger","Propose un dernier resto"]},{q:"On rend les clés dans dix minutes.",roles:["Vérifie sous tous les lits","Tente de fermer sa valise","Retrouve une serviette encore mouillée"]},{q:"On vient de rentrer de vacances.",roles:["Défait sa valise immédiatement","Regarde déjà les prochaines dates","Se jette sur son lit"]},{q:"Le bateau pour l’île part dans dix minutes.",roles:["Court avec les billets à la main","Achète encore un café","Demande si on peut prendre le prochain"]},{q:"Il n’y a pas de Wi-Fi dans la location.",roles:["Propose un tournoi de cartes","Cherche du réseau sur le balcon","Dit que c’est parfait pour déconnecter"]},{q:"Il pleut dès qu’on sort de la voiture en vacances.",roles:["Court se mettre à l’abri","Cherche le parapluie au fond du coffre","Attend sous l’auvent en regardant le ciel"]},{q:"La pluie tambourine sur la tente.",roles:["Vérifie que rien ne fuit","Raconte une histoire pour passer le temps","S’endort bercé par le bruit"]},{q:"C’est le moment d’acheter les souvenirs.",roles:["Prend la même chose pour tout le monde","Choisit un cadeau par personne","Repart avec un souvenir pour lui-même"]}]},{cle:"famille",label:"Chez nous",emoji:"🏠",cartes:[{q:"Quelqu’un sonne à la porte et tout le monde est en pyjama.",roles:["Va ouvrir comme ça","Regarde par la fenêtre","Fait semblant de ne pas être là"]},{q:"Il reste une seule crêpe.",roles:["Propose de la couper en trois","Dit « je la prends si personne n’en veut »","L’a déjà roulée dans son assiette"]},{q:"Un bruit vient de la cuisine en pleine nuit.",roles:["Va vérifier","Envoie quelqu’un d’autre","Se cache sous la couette"]},{q:"On retrouve de vieilles photos de famille.",roles:["Ressort les dossiers","Se moque des coupes de cheveux","Ne reconnaît personne"]},{q:"Le Wi-Fi ne marche plus.",roles:["Redémarre la box","Demande un partage de connexion","Propose un jeu de société"]},{q:"Il y a une araignée dans la salle de bains.",roles:["Va chercher un verre","Surveille pour ne pas la perdre","Crie depuis le couloir"]},{q:"On choisit un film pour ce soir.",roles:["A déjà vu tous les films proposés","Lit les résumés à voix haute","S’endort avant le début"]},{q:"On monte un meuble en kit.",roles:["Lit la notice jusqu’au bout","Commence sans attendre","Se demande d’où vient la vis en trop"]},{q:"Le dîner est prêt.",roles:["Goûte avant de s’asseoir","Appelle tout le monde trois fois","Arrive quand les plats sont froids"]},{q:"Il faut débarrasser la table.",roles:["Empile toutes les assiettes","Emporte seulement son verre","A soudain besoin d’aller aux toilettes"]},{q:"Quelqu’un a mangé le plat prévu pour ce soir.",roles:["Avoue tout de suite","Propose une omelette de secours","Accuse le chat"]},{q:"Un troisième colis arrive cette semaine.",roles:["Fonce ouvrir la porte","Demande encore qui a commandé","Jure que c’est le dernier"]},{q:"Il faut nettoyer avant l’arrivée des invités.",roles:["Passe l’aspirateur","Cache tout dans une chambre","Demande ce qu’il reste à faire"]},{q:"Impossible de retrouver la télécommande.",roles:["Retourne le canapé","Accuse la dernière personne devant la télé","Est assis dessus"]},{q:"Le gâteau sort du four.",roles:["Veut le couper encore chaud","Prend une photo avant qu’on le coupe","Racle le fond du moule"]},{q:"La poubelle est pleine.",roles:["Sort le sac","Tasse encore un peu","Pose son papier à côté"]},{q:"On reçoit un pavé dans le groupe de famille.",roles:["Lit tout et répond point par point","Envoie un pouce","Demande un résumé"]},{q:"Le frigo sonne depuis une minute.",roles:["Cherche le coupable","Vérifie si tout est frais","En profite pour grignoter"]},{q:"On se lance dans un grand rangement.",roles:["Fait des piles","Veut tout donner","Redécouvre des objets et joue avec"]},{q:"Quelqu’un demande où est son chargeur.",roles:["Prête le sien","Vérifie que le sien est encore là","Cache celui qu’on lui a prêté"]},{q:"Le repas est beaucoup trop épicé.",roles:["Rajoute du piment","Cherche du pain","Assure que ça va, les larmes aux yeux"]},{q:"On joue aux cartes en famille.",roles:["Mélange pendant des heures","Invente une règle au passage","Veut voir le jeu du voisin"]},{q:"On hésite entre cuisiner et commander.",roles:["Sort les casseroles","Compare les frais de livraison","A déjà mangé un bol de céréales"]},{q:"Un verre se renverse à table.",roles:["Sauve son téléphone","Court chercher une éponge","Regarde l’eau lui arriver dessus"]},{q:"Il faut sortir le matin.",roles:["Attend près de la porte","Ne retrouve qu’une chaussure","Remonte chercher un truc"]},{q:"Il ne reste presque plus d’eau chaude.",roles:["Se dépêche","Râle derrière la porte","Dit que la douche froide réveille"]},{q:"Quelqu’un a fini le papier toilette sans le remplacer.",roles:["Crie depuis les toilettes","Apporte un rouleau en héros","Augmente le son de la télé"]},{q:"La machine vient de finir.",roles:["Étend le linge","Repousse ça à plus tard","Demande à qui est cette chaussette"]},{q:"On prépare des crêpes pour le goûter.",roles:["Dose tout au hasard","Tente de les faire sauter","Mange les ratées"]},{q:"On se dit bonne nuit.",roles:["Va vraiment se coucher","Lance une dernière conversation","Revient cinq minutes après pour manger"]},{q:"Le chat s’installe au milieu de la table.",roles:["Le déplace avec des excuses","Lui fait une petite place","Prend une photo avant de le bouger"]},{q:"On doit déplier le canapé-lit pour la nuit.",roles:["Retrouve des miettes et des pièces","Le déplie d’un seul geste expert","S’y allonge pour tester et s’endort"]},{q:"La machine à laver fait un bruit bizarre.",roles:["Arrête tout immédiatement","Écoute derrière la porte","Dit que ça va passer tout seul"]},{q:"On cherche un câble dans le tiroir fourre-tout.",roles:["Vide tout le tiroir sur la table","Reconnaît chaque câble, sauf le bon","Propose de tout jeter et de racheter"]},{q:"Quelqu’un a laissé la porte du frigo entrouverte toute la nuit.",roles:["Vérifie ce qui peut encore se manger","Demande qui a pris un yaourt à minuit","Referme en disant que ça ne se reproduira plus"]}]},{cle:"fetes",label:"Fêtes",emoji:"🎈",cartes:[{q:"La soirée commence à 20 h.",roles:["Arrive à 19 h 45 pour aider","Arrive pile à l’heure","Demande encore l’adresse à 20 h"]},{q:"On cherche une idée de cadeau commun.",roles:["Trouve l’idée parfaite","Avance l’argent","Oublie de faire le virement"]},{q:"Il faut gonfler les ballons.",roles:["En gonfle quinze à la suite","S’occupe des nœuds","Se bouche les oreilles"]},{q:"La personne qu’on veut surprendre arrive en avance.",roles:["Éteint les lumières","Gagne du temps à la porte","Crie « surprise » trop tôt"]},{q:"Personne n’ose ouvrir le buffet.",roles:["Prend la première assiette","Attend que quelqu’un y aille","A déjà repéré chaque plat"]},{q:"À la fin du repas de fête, tout le monde veut aider à débarrasser en même temps.",roles:["Empile les assiettes comme une tour","Fait la navette avec les plats","Se retrouve coincé entre la table et l’évier"]},{q:"La piste de danse est vide.",roles:["Se lance sans hésiter","Attrape quelqu’un par le bras","Se propose pour garder les sacs"]},{q:"On commence à chanter « Joyeux anniversaire ».",roles:["Chante beaucoup trop fort","Filme sans avoir appuyé sur le bouton","Applaudit avant la fin"]},{q:"Il manque une bougie sur le gâteau.",roles:["Cherche dans tous les tiroirs","Dit qu’on enlève un an","Propose de faire sans"]},{q:"On doit couper le gâteau en parts égales.",roles:["Compte les invités","Fait des parts minuscules","Demande le morceau avec la déco"]},{q:"Il faut signer la carte d’anniversaire.",roles:["Écrit un roman","Relit les mots des autres pour s’inspirer","Dessine un cœur et signe"]},{q:"Une chanson des années 2000 démarre.",roles:["Connaît toute la choré","Cherche le titre sur son téléphone","Crie « c’est ma chanson ! »"]},{q:"On essaie de prendre une photo de groupe.",roles:["Place tout le monde","Se met sur la pointe des pieds","Demande à voir la photo avant de bouger"]},{q:"Tout le monde a apporté des chips.",roles:["Ouvre tous les paquets","Part acheter à boire","Se sert un bol pour la soirée"]},{q:"On ne sait plus à qui sont les verres.",roles:["Reconnaît le sien à une trace","Reprend un verre propre","Décide d’écrire les prénoms"]},{q:"Le voisin sonne à cause du bruit.",roles:["Va s’excuser","Coupe la musique","Invite le voisin à entrer"]},{q:"Un invité ne connaît personne.",roles:["Fait les présentations","Lance la conversation","Ne se rappelle déjà plus son prénom"]},{q:"Un enfant veut souffler les bougies à chaque anniversaire.",roles:["Protège le gâteau","Rallume les bougies pour lui","Filme la scène en rigolant"]},{q:"Il est minuit au réveillon.",roles:["Lance le compte à rebours","Fait le tour pour les bisous","Envoie le même texto à tout le monde"]},{q:"On lance un karaoké.",roles:["Choisit une chanson beaucoup trop haute","Fait les chœurs","Se cache quand le micro arrive"]},{q:"Le cadeau est emballé dans six couches de papier.",roles:["Déchire tout","Essaie de garder le papier intact","Devine en touchant le paquet"]},{q:"Il reste une dernière part de pizza.",roles:["Demande si quelqu’un en veut","La coupe en deux","La prend pendant que les autres discutent"]},{q:"Il faut trouver une date qui arrange tout le monde.",roles:["Lance un sondage","Coche toutes les dates","Répond une fois la date choisie"]},{q:"Les invités ont envahi la cuisine.",roles:["S’assoit sur le plan de travail","Aide à servir","Se demande pourquoi le salon est vide"]},{q:"Les chaussures font mal après deux heures de danse.",roles:["Passe en chaussettes","Sort une paire de secours","Reste sur la piste malgré tout"]},{q:"On se lance dans un jeu de mime.",roles:["Fait de grands gestes","Crie dix réponses à la seconde","Triche en articulant le mot"]},{q:"On ouvre les cadeaux devant tout le monde.",roles:["Lit chaque carte à voix haute","Récupère les rubans","Demande qui a offert quoi"]},{q:"Quelqu’un propose une dernière chanson.",roles:["En met dix dans la file","Remet son manteau","Retourne danser avec son sac"]},{q:"La soirée est finie.",roles:["Empile les verres","Distribue les restes","Relance une discussion sur le pas de la porte"]},{q:"Le lendemain, le groupe reçoit les photos.",roles:["En fait sa photo de profil","Demande qu’on en supprime une","Envoie les vidéos les plus drôles"]},{q:"Au buffet, un plat reste impossible à identifier.",roles:["Goûte en héros pour les autres","Demande la recette à tout le monde","Le pousse discrètement vers le voisin"]},{q:"Le photobooth est installé.",roles:["Essaie tous les accessoires","Prend la pose la plus sérieuse","Évite l’appareil photo"]},{q:"On arrive à la fête et le cadeau est resté à la maison.",roles:["Veut repartir le chercher","Propose d’offrir de l’argent à la place","Écrit un mot vite fait sur une serviette"]},{q:"On prépare le réveillon dès le matin.",roles:["Goûte tout en cuisinant","Dresse la table comme au restaurant","Fait une sieste pour tenir jusqu’à minuit"]},{q:"C’est le moment de dire au revoir à tout le monde.",roles:["Fait la tournée des bisous","A déjà son manteau sur le dos","Relance une conversation à la porte"]}]},{cle:"couple",label:"Couple",emoji:"💞",cartes:[{q:"Vous devez choisir un resto.",roles:["Envoie cinq adresses","Répond « tout me va »","Veut retourner au même endroit"]},{q:"Vous avez prévu de sortir dans dix minutes.",roles:["A déjà mis ses chaussures","Change encore de tenue","Demande où sont les clés"]},{q:"Vous cuisinez ensemble.",roles:["Suit la recette au gramme près","Ajoute les épices au hasard","Goûte à chaque étape"]},{q:"Il fait froid dans le lit.",roles:["Vole la couette","Colle ses pieds glacés à l’autre","Va chercher un deuxième plaid"]},{q:"Vous venez de vous disputer pour une bêtise.",roles:["Fait le premier pas","Essaie de ne pas rire","A oublié le sujet de la dispute"]},{q:"Il y a une offre pour un week-end à deux.",roles:["Vérifie les dates","Regarde s’il y a un jacuzzi","Veut réserver avant de voir le prix"]},{q:"Vous tombez sur une vieille photo de vous.",roles:["Se moque de sa coupe","Se souvient du jour exact","Veut refaire la même aujourd’hui"]},{q:"Vous regardez une série sous la couette.",roles:["Jure ne pas avoir dormi","Demande qui est ce personnage","Lance un autre épisode à minuit"]},{q:"Une grosse araignée apparaît derrière le lit.",roles:["Monte sur le lit","Va chercher de quoi l’attraper","Propose de dormir dans le salon"]},{q:"Vous n’avez qu’un dessert pour deux.",roles:["Coupe deux parts au millimètre","Vise le côté avec plus de chocolat","Dit « prends la dernière bouchée »"]},{q:"Vous chantez en voiture.",roles:["Choisit la chanson","Chante à fond les mauvaises paroles","Fait la batterie sur ses genoux"]},{q:"Le premier réveil sonne.",roles:["Se lève tout de suite","Demande encore cinq minutes","Réclame un câlin"]},{q:"Vous attendez une commande à emporter.",roles:["Guette le numéro de commande","Pique une frite dans le sac","Vérifie qu’il y a bien les sauces"]},{q:"C’est l’heure de faire le ménage à deux.",roles:["Met la musique","Attaque par la pièce la plus sale","S’arrête pour danser"]},{q:"Vous croisez quelqu’un dont le prénom vous échappe.",roles:["Tente un prénom au hasard","Fait les présentations pour aider","Chuchote « c’était qui ? » en partant"]},{q:"Vous partagez un seul parapluie sous la pluie.",roles:["Tient le parapluie beaucoup trop haut","Finit avec une épaule trempée","Court comme si ça protégeait de la pluie"]},{q:"Vous avez chacun préparé une surprise.",roles:["Donne un indice sans faire exprès","Essaie de deviner","Ne tient pas jusqu’au jour prévu"]},{q:"Vous êtes au lit et la lumière est encore allumée.",roles:["Garde les yeux fermés très fort","Négocie : « demain, c’est toi »","Se lève en râlant"]},{q:"Vous faites les courses le ventre vide.",roles:["Remplit le panier de gâteaux","Propose de manger sur place","Rappelle qu’on venait pour du pain"]},{q:"Vous passez devant un photomaton.",roles:["Veut une photo romantique","Fait une grimace à la dernière seconde","Garde la bande dans son portefeuille"]},{q:"Vous partez en balade sans itinéraire.",roles:["Regarde la carte en secret","Dit « je reconnais cette rue »","Cherche déjà où se poser"]},{q:"Vous vous racontez votre première rencontre.",roles:["Se souvient des vêtements","Imite l’autre","Conteste la moitié des détails"]},{q:"Vous devez raccrocher pour aller dormir.",roles:["Dit « à demain » en premier","A toujours une dernière chose à dire","Reste en ligne sans parler"]},{q:"On vous demande qui a fait le premier pas.",roles:["Montre l’autre du doigt","Raconte toute l’histoire","Cherche les premiers textos comme preuve"]},{q:"Une nouvelle coupe de cheveux fait son apparition à la maison.",roles:["La remarque en trois secondes","Complimente avec un temps de retard","Touche pour vérifier si c’est vrai"]},{q:"Vous changez les draps ensemble.",roles:["S’emmêle dans la housse","Tient les deux coins","Se jette sur le lit à peine fini"]},{q:"Vous avez un dimanche sans rien de prévu.",roles:["Propose un brunch","Veut rester en pyjama","Se lance dans un grand rangement"]},{q:"Vous êtes en retard à un dîner.",roles:["Prévient les autres","Rejette la faute sur l’autre","Dit qu’on est encore dans les temps"]},{q:"Vous cherchez vos places au cinéma dans le noir.",roles:["Allume la lampe du téléphone","S’assoit au mauvais rang","Renverse du pop-corn en passant"]},{q:"Vous vous retrouvez après plusieurs jours.",roles:["Court faire un câlin","A prévu un petit cadeau","A déjà mille choses à raconter"]},{q:"Vous choisissez une plante pour le salon.",roles:["Veut la plus grande","Demande si elle est facile à entretenir","Lui donne déjà un prénom"]},{q:"Vous triez vos photos de vacances.",roles:["Veut tout garder","Supprime toutes les photos floues","Choisit celle à encadrer"]},{q:"Vous apprenez une danse ensemble.",roles:["Compte les temps à voix haute","Marche sur les pieds de l’autre","Filme vos progrès"]},{q:"Vous trouvez un billet de vingt euros dans une poche de manteau.",roles:["Veut l’utiliser pour un resto","Veut le mettre de côté","Prétend que c’était son manteau"]},{q:"Vous vous réveillez et il ne reste qu’un seul oreiller entre vous deux.",roles:["A gardé l’oreiller toute la nuit","A dormi sur un coin du matelas","Propose d’en acheter un deuxième dès aujourd’hui"]}]}];function c_(t=""){return t.replace(/« /g,"« ").replace(/ ([?!»%€])/g," $1")}function d_(t){const e=t.reduce((i,o)=>i+o,0);if(!e)return t.map(()=>0);const r=t.map(i=>i/e*100),s=r.map(Math.floor);let a=100-s.reduce((i,o)=>i+o,0);const n=t.map((i,o)=>o).sort((i,o)=>r[o]-s[o]-(r[i]-s[i])||t[o]-t[i]||i-o);for(const i of n){if(!a)break;s[i]++,a--}return s}const p_=["ecrit","verites","connait"],iu={avoues:th,grave:rh,ecrit:sh,verites:ah,connait:nh,probable:ih,classe:Zn,roles:nu,trio:Xn,dilemme:au},Ki=["#FFFFFF","#DDD6FE","#FDA4AF","#FCE7F3"],Ji=Object.fromEntries(Object.entries(iu).map(([t,e])=>[t,e.map(({cle:r,label:s,emoji:a},n)=>({cle:r,label:s,emoji:a,fond:Ki[n%Ki.length]}))]));function yr(t,e){var r;return e==="tout"?t.filter(s=>s.cle!=="couple").flatMap(s=>s.cartes):((r=t.find(s=>s.cle===e))==null?void 0:r.cartes)??[]}function ei(t,e){return t==="trio"?yr(Xn,e).map((r,s)=>({items:r.map(a=>a.nom),amb:e,n:s})):t==="dilemme"?yr(au,e).map((r,s)=>({items:[...r],amb:e,n:s})):t==="classe"?yr(Zn,e).map((r,s)=>({titre:oh(e),items:[...r],amb:e,n:s})):t==="roles"?yr(nu,e).map(({q:r,roles:s},a)=>({q:r,roles:[...s],amb:e,n:a})):yr(iu[t],e).map((r,s)=>({q:r,amb:e,n:s}))}const h_={avoues:"questions",classe:"manches",roles:"scénarios",grave:"situations",ecrit:"questions",verites:"sujets",connait:"questions",probable:"questions",trio:"trios",dilemme:"dilemmes"};function m_(t,e,r){var o;const s=r??(e==null?void 0:e.amb),a=((o=Ji[t].find(l=>l.cle===s))==null?void 0:o.cle)??Ji[t][0].cle,n=ei(t,a),i=!r&&e&&typeof e.n=="number"&&e.amb===a?(e.n+1)%n.length:Math.floor(Math.random()*n.length);return n[i]}const f_=[10,15,20,30];function g_(t,e,r){const s=ei(t,e),a=tu(`${t}.${e}`,s.length,Math.max(1,r));return{...s[a[0]],total:a.length,tirage:a,k:0}}function v_(t,e){const{tirage:r,total:s,k:a=0,amb:n}=e;if(!r||!s||!n||a+1>=s)return null;const o=ei(t,n)[r[a+1]];return o?{...o,total:s,tirage:r,k:a+1}:null}const oh=t=>{var e;return((e=Zn.find(r=>r.cle===(t??"genant")))==null?void 0:e.titre)??"Ton classement"};function b_(t){return t<=2?{fond:"#6EE7B7",label:"Chill absolu 🧊"}:t<=4?{fond:"#A7F3D0",label:"Pas très grave 😎"}:t<=6?{fond:"#FDE047",label:"Moyen 😬"}:t<=8?{fond:"#FB923C",label:"Vraiment limite 🔥"}:{fond:"#FB7185",label:"Impardonnable 🚨"}}const lh=60,ou=t=>Array.from(t),lu=t=>ou(t).length,y_=t=>ou(t.replace(/\s+/g," ").replace(/^ /,"")).slice(0,lh).join("");function w_(t){const e=lu(t);return e<=18?{taille:18,lignes:2,large:142,court:!0}:e<=28?{taille:15,lignes:3,large:142,court:!0}:e<=44?{taille:13,lignes:3,large:150,court:!1}:{taille:10.8,lignes:4,large:150,court:!1}}const __=["Bonne journée !","Tu me manques","Je t’aime fort","Bien dormi ?","À ce soir !","Fier de toi"],uh={calin:3,bisou:2,coeur:3,courage:3,mot:3},ch=30,uu=(t,e)=>t==="mot"&&lu(e??"")>ch?1:uh[t],dh=t=>Math.max(0,t.scene??0)%uu(t.kind,t.message);function q_(t,e,r,s,a,n=Date.now()){const i=uu(s,a),o=t.filter(l=>l.from_member===e&&l.to_member===r&&l.kind===s).reduce((l,c)=>!l||c.created_at>l.created_at?c:l,null);return o?((o.scene??0)+1)%i:Math.floor(n/864e5)%i}const ph=()=>({photos:0,calins:0,missions:0,dessins:0,humeurs:0,questions:0}),hh=`

# Q01 | Pâtes bolognaise | quotidien | pers | 1-12 | 🍝 | bolognaise, bolo, spaghetti bolognaise, spaghettis bolognaise |  | italie
Spaghetti 100 g
Viande hachée 100 g
Tomates concassées 100 g
Oignons 0.25 pce
Carottes 0.25 pce
Ail 0.5 gousse
Parmesan 10 g
Huile d’olive 5 ml P
Herbes de Provence P
Sel P
Poivre P

# Q02 | Carbonara | quotidien | pers | 1-12 | 🍝 | pates carbonara, spaghetti carbonara, carbo |  | italie
Pâtes 100 g
Lardons 50 g
Œufs 1 pce B
Parmesan 20 g
Poivre P

# Q03 | Gratin de pâtes au jambon | quotidien | pers | 1-12 | 🧀 | gratin de pates, pates au jambon
Pâtes 90 g
Jambon 1 tranche
Crème fraîche 5 cl
Fromage râpé 40 g
Lait 5 cl B
Beurre 5 g B
Muscade P

# Q04 | Hachis parmentier | quotidien | pers | 1-12 | 🥔 | parmentier, hachis |  | france
Pommes de terre 250 g
Viande hachée 125 g
Oignons 0.25 pce
Fromage râpé 20 g
Lait 5 cl B
Beurre 10 g B
Muscade P
Sel P
Poivre P

# Q05 | Quiche lorraine | quotidien | plat:6 | 1-12 | 🥧 | quiche |  | france
Pâte brisée 1 rouleau
Lardons 200 g
Œufs 3 pce B
Crème fraîche 20 cl
Lait 10 cl B
Muscade P
Sel P
Poivre P

# Q06 | Croque-monsieur | quotidien | pers | 1-12 | 🥪 | croque monsieur, croques, croque |  | france
Pain de mie 4 tranche
Jambon 1 tranche
Fromage râpé 40 g
Salade 40 g
Beurre 10 g B

# Q07 | Omelette aux champignons | quotidien | pers | 1-12 | 🍳 | omelette
Œufs 2.5 pce B
Champignons de Paris 60 g
Ciboulette 0.1 botte
Salade 40 g
Beurre 5 g B
Sel P
Poivre P

# Q08 | Poulet rôti et pommes de terre | quotidien | pers | 1-12 | 🍗 | poulet roti, poulet du dimanche
Poulet entier 0.25 pce
Pommes de terre 250 g
Ail 1 gousse
Beurre 10 g B
Thym P
Huile P

# Q09 | Poulet au curry et riz | quotidien | pers | 1-12 | 🍛 | poulet curry, curry de poulet, poulet coco |  | inde
Blanc de poulet 130 g
Lait de coco 10 cl
Riz basmati 70 g
Oignons 0.25 pce
Curry 1 cac P
Huile P

# Q10 | Chili con carne | quotidien | pers | 1-12 | 🌶️ | chili |  | mexique
Viande hachée 125 g
Haricots rouges 75 g
Maïs 50 g
Tomates concassées 150 g
Oignons 0.25 pce
Poivrons 0.25 pce
Riz 70 g
Cumin P
Piment P
Huile P

# Q11 | Lasagnes bolognaise | quotidien | plat:6 | 1-12 | 🍝 | lasagne, lasagnes |  | italie
Lasagnes 250 g
Viande hachée 600 g
Tomates concassées 800 g
Oignons 1 pce
Carottes 1 pce
Fromage râpé 150 g
Lait 75 cl B
Beurre 50 g B
Farine 50 g P
Muscade P

# Q12 | Risotto aux champignons | quotidien | pers | 1-12 | 🍚 | risotto |  | italie
Riz arborio 80 g
Champignons de Paris 100 g
Échalotes 0.5 pce
Vin blanc 3 cl
Parmesan 20 g
Beurre 10 g B
Bouillon de volaille P

# Q13 | Riz cantonais | quotidien | pers | 1-12 | 🍚 | riz cantonnais |  | chine
Riz 75 g
Œufs 1 pce B
Jambon 0.5 tranche
Petits pois surgelés 40 g
Oignons 0.25 pce
Sauce soja P
Huile P

# Q14 | Saumon en papillote et riz | quotidien | pers | 1-12 | 🐟 | saumon papillote, papillote
Saumon 1 pce H
Courgettes 0.5 pce
Citrons 0.25 pce
Riz 70 g
Aneth P
Huile d’olive P

# Q15 | Poisson pané maison et purée | quotidien | pers | 1-12 | 🐟 | poisson pane, poisson puree
Colin 130 g
Pommes de terre 250 g
Citrons 0.25 pce
Œufs 0.5 pce B
Lait 5 cl B
Beurre 10 g B
Chapelure 20 g P
Farine P

# Q16 | Soupe de légumes | quotidien | pers | 10-4 | 🥣 | soupe, soupe maison, potage
Poireaux 0.5 pce
Carottes 1 pce
Pommes de terre 1 pce
Oignons 0.25 pce
Crème fraîche 2 cl
Bouillon de légumes P

# Q17 | Velouté de potiron | quotidien | pers | 10-12 | 🥣 | veloute, soupe de potiron, veloute potiron | halloween
Potiron 300 g
Pommes de terre 0.5 pce
Oignons 0.25 pce
Crème fraîche 3 cl
Bouillon de légumes P
Muscade P

# Q18 | Salade niçoise | quotidien | pers | 5-9 | 🥗 | nicoise
Salade 50 g
Tomates 1 pce
Thon 50 g
Haricots verts 50 g
Poivrons 0.25 pce
Olives 15 g
Œufs 1 pce B
Huile d’olive P
Vinaigre P

# Q19 | Taboulé | quotidien | pers | 5-9 | 🥗 | taboule
Semoule 60 g
Tomates 1 pce
Concombre 0.25 pce
Menthe 0.2 botte
Persil 0.2 botte
Citrons 0.5 pce
Oignon rouge 0.25 pce
Huile d’olive P

# Q20 | Tarte à la tomate | quotidien | plat:6 | 6-9 | 🍅 | tarte tomate, tarte a la tomate moutarde
Pâte brisée 1 rouleau
Tomates 5 pce
Fromage râpé 100 g
Moutarde P
Herbes de Provence P
Huile P

# Q21 | Wraps poulet-crudités | quotidien | pers | 4-9 | 🌯 | wrap, wraps
Tortillas 2 pce
Blanc de poulet 100 g
Salade 20 g
Tomates 0.5 pce
Fromage frais 30 g
Épices tex-mex P
Huile P

# Q22 | Tacos au bœuf | quotidien | pers | 1-12 | 🌮 | tacos, taco |  | mexique
Tortillas 3 pce
Viande hachée 100 g
Tomates 0.5 pce
Salade 20 g
Fromage râpé 30 g
Crème fraîche 2 cl
Épices tex-mex P
Huile P

# Q23 | Burgers maison et frites | quotidien | pers | 1-12 | 🍔 | burger, burgers, hamburger, burger maison | anniversaire | usa
Pains burger 1 pce H
Steak haché 1 pce H
Cheddar 1 tranche
Tomates 0.25 pce
Salade 10 g
Oignons 0.25 pce
Frites 200 g
Ketchup P

# Q24 | Pizza maison jambon-champignons | quotidien | pers | 1-12 | 🍕 | pizza maison, pizzas maison, soiree pizza, pizza reine | anniversaire | italie
Pâte à pizza 0.5 rouleau
Sauce tomate 50 g
Mozzarella 0.5 boule
Jambon 1 tranche
Champignons de Paris 40 g
Origan P
Huile d’olive P

# Q25 | Gratin dauphinois | quotidien | pers | 1-12 | 🥔 | gratin, dauphinois |  | france
Pommes de terre 250 g
Crème fraîche 5 cl
Ail 0.25 gousse
Lait 10 cl B
Beurre 5 g B
Muscade P

# Q26 | Endives au jambon | quotidien | pers | 10-4 | 🥬 | endives jambon, chicons au gratin |  | belgique
Endives 2 pce
Jambon 2 tranche
Fromage râpé 25 g
Lait 15 cl B
Beurre 10 g B
Farine 10 g P
Muscade P

# Q27 | Lentilles-saucisses | quotidien | pers | 10-4 | 🍲 | lentilles saucisse, petit sale
Lentilles 70 g
Saucisses de Toulouse 1 pce H
Lardons 25 g
Carottes 0.5 pce
Oignons 0.25 pce
Bouquet garni P
Bouillon de légumes P

# Q28 | Cake salé jambon-olives | quotidien | plat:8 | 1-12 | 🍞 | cake sale, cake jambon olives
Dés de jambon 150 g
Olives 75 g
Fromage râpé 100 g
Œufs 3 pce B
Lait 12 cl B
Farine 150 g P
Levure chimique P
Huile P

# Q29 | Galettes complètes | quotidien | pers | 1-12 | 🍳 | galette complete, galettes, galettes bretonnes, galette de sarrasin | chandeleur | france
Farine de sarrasin 50 g
Jambon 2 tranche
Fromage râpé 40 g
Œufs 2 pce B
Beurre 10 g B
Gros sel P

# W01 | Couscous poulet-merguez | weekend | pers | 1-12 | 🍲 | couscous |  | maroc,algerie,tunisie
Semoule 80 g
Cuisses de poulet 1 pce H
Merguez 2 pce
Carottes 1 pce
Courgettes 0.5 pce
Navets 0.5 pce
Pois chiches 50 g
Oignons 0.25 pce
Tomates concassées 50 g
Ras el hanout P
Bouillon de volaille P

# W02 | Tajine poulet, citron et olives | weekend | pers | 1-12 | 🍋 | tajine, tagine |  | maroc
Cuisses de poulet 1 pce H
Oignons 0.5 pce
Citron confit 0.25 pce
Olives 25 g
Semoule 70 g
Gingembre P
Curcuma P
Huile d’olive P

# W03 | Blanquette de veau | weekend | pers | 1-12 | 🍲 | blanquette |  | france
Veau blanquette 200 g
Carottes 0.5 pce
Champignons de Paris 40 g
Oignons 0.25 pce
Crème fraîche 3.5 cl
Citrons 0.1 pce
Riz 70 g
Beurre 7 g B
Œufs 0.2 pce B
Farine P
Bouquet garni P
Fond de veau P

# W04 | Bœuf bourguignon | weekend | pers | 10-3 | 🍲 | bourguignon, boeuf bourguignon |  | france
Bœuf bourguignon 200 g
Vin rouge 12.5 cl
Lardons 25 g
Champignons de Paris 40 g
Carottes 0.5 pce
Oignons 0.33 pce
Ail 0.5 gousse
Pommes de terre 200 g
Farine P
Bouquet garni P
Bouillon de bœuf P

# W05 | Pot-au-feu | weekend | pers | 10-3 | 🍲 | pot au feu |  | france
Plat de côtes 250 g
Os à moelle 0.5 pce
Carottes 1.5 pce
Poireaux 0.5 pce
Navets 0.5 pce
Pommes de terre 200 g
Oignons 0.25 pce
Bouquet garni P
Gros sel P
Moutarde P
Cornichons P

# W06 | Bœuf carottes | weekend | pers | 10-4 | 🥕 | boeuf carotte, boeuf aux carottes
Bœuf bourguignon 180 g
Carottes 250 g
Oignons 0.25 pce
Vin blanc 5 cl
Bouillon de bœuf P
Thym P
Laurier P

# W07 | Tartiflette | weekend | pers | 11-3 | 🧀 | tartiflette |  | france
Pommes de terre 250 g
Reblochon 0.25 pce
Lardons 50 g
Oignons 0.5 pce
Vin blanc 2.5 cl
Poivre P

# W08 | Raclette | weekend | pers | 11-3 | 🧀 | raclette, soiree raclette | nouvelan | france
Fromage à raclette 200 g
Pommes de terre 250 g
Jambon cru 2 tranche
Jambon 2 tranche
Rosette 50 g
Cornichons 30 g
Salade 40 g

# W09 | Fondue savoyarde | weekend | pers | 11-3 | 🫕 | fondue, fondue savoyarde | nouvelan | france
Fromage à fondue 220 g
Baguette 0.5 pce
Vin blanc 10 cl
Ail 0.25 gousse
Kirsch P
Fécule de maïs P

# W10 | Choucroute garnie | weekend | pers | 10-3 | 🥬 | choucroute |  | france,allemagne
Choucroute 300 g
Saucisses de Strasbourg 1 pce
Saucisses de Montbéliard 0.5 pce
Lard 80 g
Pommes de terre 250 g
Vin blanc 5 cl
Baies de genièvre P
Moutarde P

# W11 | Moules-frites | weekend | pers | 7-1 | 🦪 | moules frites, moules marinieres, moules |  | belgique
Moules 700 g
Frites 200 g
Échalotes 0.5 pce
Vin blanc 5 cl
Persil 0.1 botte
Beurre 10 g B

# W12 | Paella | weekend | pers | 5-9 | 🥘 | paella |  | espagne
Riz rond 100 g
Cuisses de poulet 100 g
Chorizo 25 g
Crevettes 60 g
Moules 100 g
Encornets 40 g
Poivrons 0.25 pce
Petits pois surgelés 25 g
Tomates 0.5 pce
Oignons 0.25 pce
Bouillon de volaille P
Safran P
Huile d’olive P

# W13 | Cassoulet | weekend | pers | 10-3 | 🫘 | cassoulet |  | france
Haricots blancs 80 g
Saucisses de Toulouse 1 pce H
Confit de canard 0.5 pce
Poitrine de porc 40 g
Tomates concassées 30 g
Oignons 0.25 pce
Ail 1 gousse
Bouquet garni P

# D01 | Crêpes | dessert | plat:5 | 1-12 | 🥞 | crepe, crepes, chandeleur, soiree crepes, pate a crepes | chandeleur,mardigras | france
Lait 60 cl
Beurre 50 g
Œufs 3 pce B
Farine 300 g P
Sucre P
Huile P
Sucre vanillé P
Fleur d’oranger P
Rhum P

# D02 | Gaufres | dessert | plat:5 | 1-12 | 🧇 | gaufre | mardigras,chandeleur | belgique
Lait 50 cl
Beurre 100 g
Œufs 3 pce B
Farine 250 g P
Sucre 50 g P
Levure chimique P
Sucre vanillé P
Extrait de vanille P

# D03 | Gâteau au chocolat | dessert | plat:8 | 1-12 | 🍫 | gateau chocolat, fondant au chocolat, moelleux au chocolat | anniversaire
Chocolat pâtissier 200 g
Beurre 125 g
Œufs 4 pce
Sucre 125 g P
Farine 50 g P
Sucre vanillé P

# D04 | Gâteau au yaourt | dessert | plat:8 | 1-12 | 🍰 | gateau yaourt | anniversaire
Yaourt nature 1 pot
Œufs 3 pce B
Sucre 200 g P
Farine 255 g P
Huile P
Levure chimique P
Sucre vanillé P
Extrait de vanille P

# D05 | Cookies | dessert | plat:10 | 1-12 | 🍪 | cookie | halloween | usa
Beurre 125 g
Pépites de chocolat 150 g
Œufs 1 pce B
Farine 250 g P
Cassonade 125 g P
Levure chimique P
Sel P
Extrait de vanille P

# D06 | Crumble aux pommes | dessert | plat:6 | 9-4 | 🍏 | crumble
Pommes 6 pce
Beurre 100 g
Farine 150 g P
Cassonade 100 g P
Cannelle P
Sucre vanillé P

# D07 | Tarte aux pommes | dessert | plat:8 | 9-4 | 🥧 | tarte pommes |  | france
Pâte brisée 1 rouleau
Pommes 5 pce
Beurre 20 g B
Sucre 40 g P
Sucre vanillé P
Cannelle P

# D08 | Tiramisu | dessert | plat:6 | 1-12 | 🍰 | tiramisu | saintvalentin,parents | italie
Mascarpone 250 g
Biscuits cuillère 24 pce
Œufs 3 pce B
Sucre 75 g P
Café P
Cacao P
Sucre vanillé P
Amaretto P

# D09 | Mousse au chocolat | dessert | plat:6 | 1-12 | 🍫 | mousse chocolat | saintvalentin | france
Chocolat pâtissier 200 g
Œufs 6 pce
Sucre P
Sel P

# D10 | Riz au lait | dessert | plat:6 | 1-12 | 🍚 | riz au lait
Riz rond 100 g
Lait 100 cl
Sucre 80 g P
Vanille 1 pce P
Cannelle P

# D11 | Pancakes | dessert | plat:4 | 1-12 | 🥞 | pancake | chandeleur,parents | usa
Lait 30 cl
Beurre 40 g
Sirop d’érable
Œufs 2 pce B
Farine 250 g P
Sucre 30 g P
Levure chimique P
Extrait de vanille P

# D12 | Galette des rois | dessert | plat:8 | 1 | 👑 | galette, galette frangipane, epiphanie | epiphanie | france
Pâte feuilletée 2 rouleau
Poudre d’amande 125 g
Beurre 75 g
Œufs 3 pce
Sucre 100 g P
Extrait d’amande amère P
Rhum P
Fève des rois P

# D13 | Clafoutis aux cerises | dessert | plat:6 | 6-7 | 🍒 | clafoutis |  | france
Cerises 500 g
Lait 40 cl
Œufs 3 pce B
Beurre 10 g B
Sucre 100 g P
Farine 80 g P
Sucre vanillé P
Kirsch P

# F01 | Chapon aux marrons | fete | pers | 12 | 🎄 | chapon, dinde aux marrons, repas de noel, noel | noel | france
Chapon 450 g
Marrons 80 g
Chair à saucisse 50 g
Échalotes 0.25 pce
Beurre 10 g B
Bouillon de volaille P

# F02 | Bûche au chocolat | fete | plat:8 | 12 | 🎄 | buche, buche de noel | noel | france
Chocolat pâtissier 200 g
Crème liquide 40 cl
Œufs 4 pce
Sucre 120 g P
Farine 100 g P
Cacao P
Extrait de vanille P

# F03 | Gigot d’agneau et flageolets | fete | pers | 3-4 | 🐣 | gigot, paques, repas de paques | paques
Gigot d’agneau 300 g
Flageolets 100 g
Ail 1 gousse
Beurre 10 g B
Romarin P
Thym P

# F04 | Brunch | fete | pers | 1-12 | 🥐 | brunch | paques,parents
Œufs 2 pce B
Bacon 2 tranche
Pain 2 tranche
Croissant 1 pce
Avocat 0.5 pce
Jus d’orange 20 cl
Fruits rouges 80 g
Beurre 10 g B
Citrons 0.25 pce

# F05 | Apéro dînatoire | fete | pers | 1-12 | 🥂 | apero, apero dinatoire, aperitif | nouvelan,anniversaire
Chips 30 g
Tomates cerises 60 g
Carottes 40 g
Concombre 0.2 pce
Houmous 40 g
Saucisson 30 g
Comté 50 g
Pâte feuilletée 0.25 rouleau
Baguette 0.25 pce

# F06 | Goûter d’anniversaire | fete | pers | 1-12 | 🎂 | anniversaire, gouter d anniversaire, anniv | anniversaire,halloween
Chocolat pâtissier 25 g
Beurre 16 g
Œufs 0.5 pce
Bonbons 40 g
Chips 20 g
Jus de fruits 20 cl
Raisin 60 g
Bougies d’anniversaire

# E01 | Foie gras et pain d’épices | entree | pers | 12-1 | 🍞 | foie gras | noel,nouvelan
Foie gras 50 g
Pain d’épices 30 g
Confit d’oignons 15 g
Fleur de sel P

# E02 | Huîtres | entree | pers | 9-4 | 🦪 | huitres, plateau d huitres | noel,nouvelan
Huîtres 6 pce
Citrons 0.25 pce
Échalotes 0.25 pce
Pain de seigle 1 tranche
Beurre 10 g B
Vinaigre P

# E03 | Saumon fumé et blinis | entree | pers | 1-12 | 🐟 | blinis saumon, saumon blinis | noel,nouvelan,paques
Saumon fumé 50 g
Blinis 3 pce
Crème fraîche 3 cl
Citrons 0.25 pce
Aneth P

# E04 | Verrines avocat-crevettes | entree | pers | 1-12 | 🥑 | verrines, verrine, avocat crevettes | nouvelan,anniversaire
Avocat 0.5 pce
Crevettes 60 g
Citron vert 0.25 pce
Tomates cerises 40 g
Crème fraîche 2 cl
Ciboulette P

# E05 | Toasts de fête | entree | pers | 12-1 | 🥂 | toasts, canapes, petits fours sales | noel,nouvelan
Pain de mie 2 tranche
Saumon fumé 20 g
Fromage frais 25 g
Tarama 20 g
Concombre 0.1 pce
Ciboulette P

# E06 | Gougères au comté | entree | plat:6 | 1-12 | 🧀 | gougere, gougeres | noel,nouvelan | france
Comté 75 g
Beurre 60 g
Œufs 2 pce B
Lait 12 cl B
Farine 75 g P
Muscade P

# E07 | Feuilletés aux saucisses | entree | plat:6 | 1-12 | 🥐 | feuilletes saucisse, mini friands, friands | anniversaire,nouvelan
Pâte feuilletée 1 rouleau
Saucisses de Strasbourg 4 pce
Œufs 1 pce B
Moutarde P

# E08 | Œufs mimosa | entree | pers | 3-9 | 🥚 | oeufs mimosa | paques,parents
Œufs 1.5 pce
Salade 20 g
Mayonnaise P
Persil P

# E09 | Velouté de châtaignes | entree | pers | 11-1 | 🌰 | veloute chataigne, soupe de chataignes, veloute de marrons | noel
Marrons 80 g
Crème liquide 3 cl
Oignons 0.25 pce
Beurre 10 g B
Bouillon de volaille P

# E10 | Salade de chèvre chaud | entree | pers | 1-12 | 🥗 | chevre chaud, salade chevre | parents
Chèvre 40 g
Baguette 0.25 pce
Salade 50 g
Noix 15 g
Miel P
Huile d’olive P
Vinaigre P

# E11 | Champignons farcis | entree | pers | 9-3 | 🍄 | champignons farcis, champignon farci, champignons farcis apero, farcis | noel,nouvelan | france
Champignons de Paris 100 g
Chair à saucisse 40 g
Échalotes 0.25 pce
Ail 0.5 gousse
Fromage râpé 10 g
Persil P
Chapelure P
Huile d’olive P

# Q30 | Gratin de courgettes | quotidien | pers | 6-9 | 🥒 | gratin courgette, gratin de courgette
Courgettes 1 pce
Crème fraîche 5 cl
Fromage râpé 30 g
Œufs 0.5 pce B
Ail 0.5 gousse

# Q31 | Gnocchis crème et lardons | quotidien | pers | 1-12 | 🥟 | gnocchis, gnocchi |  | italie
Gnocchis 125 g
Lardons 50 g
Crème fraîche 5 cl
Fromage râpé 20 g
Oignons 0.25 pce
Huile P

# Q32 | Dahl de lentilles corail | quotidien | pers | 1-12 | 🍛 | dahl, dal, lentilles corail
Lentilles corail 75 g
Lait de coco 10 cl
Tomates concassées 100 g
Oignons 0.25 pce
Ail 0.5 gousse
Riz 60 g
Curry P
Gingembre P
Huile P

# Q33 | Nuggets de poulet maison | quotidien | pers | 1-12 | 🍗 | nuggets, croquettes de poulet
Blanc de poulet 125 g
Pommes de terre 200 g
Chapelure 30 g
Œufs 0.5 pce B
Farine P
Huile de tournesol P

# Q34 | Pâtes au saumon | quotidien | pers | 1-12 | 🍝 | pates saumon, tagliatelles saumon, pates au saumon
Pâtes 100 g
Saumon 0.5 pce
Crème fraîche 5 cl
Citrons 0.25 pce
Aneth P

# Q35 | Ratatouille | quotidien | pers | 6-9 | 🍆 | ratatouille |  | france
Courgettes 0.5 pce
Aubergines 0.5 pce
Poivrons 0.5 pce
Tomates 1 pce
Oignons 0.5 pce
Ail 1 gousse
Herbes de Provence P
Huile d’olive P

# Q36 | Salade de pâtes | quotidien | pers | 5-9 | 🥗 | salade pates, pates froides, salade de pates
Pâtes 80 g
Tomates cerises 60 g
Mozzarella 30 g
Jambon 1 tranche
Maïs 40 g
Basilic P
Huile d’olive P
Vinaigre P

# Q37 | Pâtes au pesto | quotidien | pers | 1-12 | 🌿 | pesto, pates pesto, pates au pesto |  | italie
Pâtes 100 g
Pesto 30 g
Tomates cerises 40 g
Parmesan 10 g

# Q38 | Escalopes de dinde à la crème | quotidien | pers | 1-12 | 🍗 | escalope creme, dinde a la creme, escalopes a la creme
Escalope de dinde 1 pce H
Champignons 60 g
Crème fraîche 5 cl
Oignons 0.25 pce
Riz 70 g
Huile P

# Q39 | Gratin de chou-fleur | quotidien | pers | 10-3 | 🥦 | gratin chou fleur, chou fleur gratine
Chou-fleur 0.25 pce
Lait 15 cl
Fromage râpé 30 g
Beurre 10 g B
Farine P
Muscade P

# Q40 | Quiche aux poireaux | quotidien | plat:6 | 10-4 | 🥧 | quiche poireaux, flamiche
Pâte brisée 1 rouleau
Poireaux 3 pce
Œufs 3 pce B
Crème fraîche 20 cl
Fromage râpé 80 g
Beurre 10 g B

# Q41 | Hot-dogs momies | quotidien | pers | 10 | 🌭 | hot dogs momies, momies, saucisses momies | halloween
Saucisses de Strasbourg 2 pce
Pâte feuilletée 0.25 rouleau
Ketchup P
Moutarde P

# Q42 | Tomates farcies | quotidien | pers | 6-10 | 🍅 | tomates farcies, tomate farcie, farcis, farci, tomates farcies au riz, legumes farcis |  | france
Tomates 2 pce
Chair à saucisse 75 g
Viande hachée 50 g
Riz 50 g
Oignons 0.25 pce
Ail 0.5 gousse
Œufs 0.25 pce B
Chapelure P
Persil P
Herbes de Provence P
Huile d’olive P

# Q43 | Poivrons farcis au bœuf | quotidien | pers | 7-10 | 🫑 | poivrons farcis, poivron farci, poivrons farcis viande hachee, farcis
Poivrons 1 pce
Viande hachée 100 g
Riz 30 g
Oignons 0.25 pce
Ail 0.5 gousse
Coulis de tomate 80 g
Fromage râpé 15 g
Paprika P
Huile d’olive P

# Q44 | Courgettes farcies | quotidien | pers | 6-9 | 🥒 | courgettes farcies, courgette farcie, courgettes rondes farcies, farcis |  | france
Courgettes 1 pce
Chair à saucisse 100 g
Riz 50 g
Oignons 0.25 pce
Ail 0.5 gousse
Œufs 0.25 pce B
Fromage râpé 15 g
Chapelure P
Thym P
Huile d’olive P

# Q45 | Pommes de terre farcies | quotidien | pers | 10-3 | 🥔 | pommes de terre farcies, patates farcies, pomme de terre farcie, farcis |  | france
Pommes de terre 2 pce
Viande hachée 80 g
Oignons 0.25 pce
Crème fraîche 2 cl
Fromage râpé 20 g
Beurre 5 g B
Persil P
Huile P

# Q46 | Aubergines farcies | quotidien | pers | 7-9 | 🍆 | aubergines farcies, aubergine farcie, farcis
Aubergines 0.5 pce
Viande hachée 100 g
Tomates 0.5 pce
Riz 50 g
Oignons 0.25 pce
Ail 0.5 gousse
Fromage râpé 15 g
Cumin P
Huile d’olive P

# Q47 | Cannellonis au bœuf | quotidien | plat:6 | 1-12 | 🍝 | cannellonis, cannelloni, cannellonis bolognaise, cannellonis farcis |  | italie
Cannellonis 250 g
Viande hachée 500 g
Tomates concassées 800 g
Oignons 1 pce
Ail 1 gousse
Fromage râpé 100 g
Lait 50 cl B
Beurre 40 g B
Farine 40 g P
Muscade P

# W14 | Poulet basquaise | weekend | pers | 6-9 | 🫑 | basquaise, poulet basquais
Cuisses de poulet 1 pce H
Poivrons 0.75 pce
Tomates 1 pce
Oignons 0.5 pce
Chorizo 20 g
Ail 1 gousse
Riz 70 g
Piment P
Huile P

# W15 | Rougail saucisses | weekend | pers | 1-12 | 🌶️ | rougail, rougail saucisse
Saucisses fumées 1 pce H
Tomates 1.5 pce
Oignons 0.5 pce
Ail 1 gousse
Riz 70 g
Gingembre P
Piment P

# W16 | Poulet à la crème et aux champignons | weekend | pers | 1-12 | 🍄 | poulet creme, poulet a la creme, poulet aux champignons
Cuisses de poulet 1 pce H
Champignons 100 g
Crème fraîche 8 cl
Échalotes 0.5 pce
Vin blanc 5 cl
Pâtes 90 g
Huile P

# W17 | Parmentier de canard | weekend | pers | 10-3 | 🦆 | parmentier canard, hachis de canard
Confit de canard 0.75 pce
Pommes de terre 250 g
Échalotes 0.25 pce
Lait 5 cl B
Beurre 10 g B
Chapelure P

# W18 | Soupe à l’oignon gratinée | weekend | pers | 11-2 | 🧅 | soupe a l oignon, gratinee | nouvelan | france
Oignons 1.5 pce
Pain 2 tranche
Fromage râpé 30 g
Vin blanc 3 cl
Beurre 15 g B
Bouillon de bœuf P
Farine P

# W19 | Rôti de bœuf et pommes grenaille | weekend | pers | 1-12 | 🥩 | roti de boeuf, roti | parents,paques
Rôti de bœuf 150 g
Pommes de terre 250 g
Ail 1 gousse
Beurre 10 g B
Thym P

# W20 | Petits farcis niçois | weekend | pers | 6-9 | 🫑 | petits farcis, farcis nicois, farcis provencaux, petits farcis provencaux, legumes farcis, farcis |  | france
Tomates 1 pce
Courgettes 0.5 pce
Poivrons 0.5 pce
Oignons 0.5 pce
Chair à saucisse 80 g
Jambon 1 tranche
Parmesan 10 g
Œufs 0.5 pce B
Ail 1 gousse
Chapelure P
Persil P
Thym P
Huile d’olive P

# W21 | Chou farci | weekend | plat:6 | 10-3 | 🥬 | chou farci, chou farci auvergnat, chou farci au porc, farci |  | france
Chou vert 1 pce
Chair à saucisse 500 g
Viande hachée 250 g
Lardons 200 g
Carottes 2 pce
Oignons 1 pce
Ail 2 gousse
Œufs 1 pce B
Pain de mie 2 tranche
Lait 10 cl B
Persil P
Thym P
Laurier P
Bouillon de volaille P

# F07 | Dinde farcie aux marrons | fete | pers | 12 | 🦃 | dinde farcie, dinde, dinde de noel, dinde aux marrons, farce aux marrons, farce de noel | noel,nouvelan | france
Dinde 400 g
Chair à saucisse 50 g
Marrons 80 g
Pain de mie 0.5 tranche
Lait 2 cl B
Œufs 0.15 pce B
Échalotes 0.25 pce
Pommes de terre 150 g
Beurre 10 g B
Persil P
Thym P
Bouillon de volaille P

# F08 | Saumon en croûte | fete | pers | 12-1 | 🐟 | saumon croute, saumon en croute, koulibiac | noel,nouvelan
Saumon 1 pce H
Pâte feuilletée 0.3 rouleau
Épinards frais 60 g
Crème fraîche 3 cl
Citrons 0.25 pce
Œufs 0.25 pce B
Aneth P

# F09 | Filet mignon en croûte | fete | pers | 1-12 | 🥩 | filet mignon, filet mignon en croute | nouvelan,parents
Filet mignon de porc 150 g
Pâte feuilletée 0.25 rouleau
Champignons 60 g
Jambon cru 1 tranche
Œufs 0.25 pce B
Moutarde P

# F10 | Magrets de canard au miel | fete | pers | 1-12 | 🦆 | magret, magrets, magret de canard | nouvelan,saintvalentin,parents
Magret de canard 0.5 pce
Pommes de terre 200 g
Ail 1 gousse
Miel P
Persil P

# F11 | Coquilles Saint-Jacques | fete | pers | 11-4 | 🐚 | saint jacques, coquilles saint jacques | noel,nouvelan | france
Noix de Saint-Jacques 100 g
Poireaux 0.5 pce
Crème fraîche 5 cl
Échalotes 0.25 pce
Vin blanc 3 cl
Beurre 10 g B

# F12 | Épaule d’agneau confite | fete | pers | 3-5 | 🍖 | epaule d agneau, agneau de sept heures, agneau de paques | paques
Épaule d’agneau 300 g
Carottes 1 pce
Oignons 0.5 pce
Ail 2 gousse
Vin blanc 5 cl
Romarin P
Thym P

# F13 | Fondue bourguignonne | fete | pers | 11-3 | 🫕 | fondue bourguignonne, fondue de viande | nouvelan
Bœuf à fondue 200 g
Pommes de terre 200 g
Salade 40 g
Mayonnaise 20 g
Huile de tournesol 25 cl
Cornichons P

# F14 | Dinde farcie aux pommes | fete | pers | 11-1 | 🦃 | dinde farcie aux pommes, dinde aux pommes, dinde au cidre, dinde farcie | noel,nouvelan | france
Dinde 400 g
Chair à saucisse 50 g
Pommes 1 pce
Échalotes 0.25 pce
Pain de mie 0.5 tranche
Lait 2 cl B
Œufs 0.15 pce B
Cidre 8 cl
Beurre 10 g B
Persil P
Thym P

# D14 | Bûche aux marrons | dessert | plat:8 | 12 | 🌰 | buche marrons, buche sans cuisson, buche aux marrons | noel
Crème de marrons 400 g
Mascarpone 250 g
Biscuits cuillère 24 pce
Chocolat pâtissier 50 g
Lait 10 cl B

# D15 | Truffes au chocolat | dessert | plat:10 | 12 | 🍫 | truffes, truffes chocolat | noel
Chocolat pâtissier 200 g
Crème liquide 10 cl
Beurre 30 g B
Cacao P

# D16 | Pain d’épices maison | dessert | plat:8 | 11-1 | 🍯 | pain d epices maison | noel
Miel 250 g
Cassonade 50 g
Lait 15 cl B
Œufs 1 pce B
Farine 250 g P
Quatre-épices P
Cannelle P
Levure chimique P

# D17 | Sablés de Noël | dessert | plat:10 | 12 | ⭐ | sables, sables de noel, biscuits de noel, bredele | noel
Beurre 125 g
Œufs 1 pce B
Farine 250 g P
Sucre 100 g P
Cannelle P
Sucre vanillé P

# D18 | Chocolat chaud | boisson | pers | 11-2 | ☕ | chocolat chaud, chocolat viennois | noel,epiphanie
Lait 25 cl
Chocolat pâtissier 25 g
Crème chantilly 2 cl
Cannelle P

# D19 | Brioche des rois | dessert | plat:8 | 1 | 👑 | couronne des rois, gateau des rois, brioche des rois | epiphanie
Beurre 100 g
Œufs 3 pce
Fruits confits 100 g
Levure boulangère 1 pce
Lait 10 cl B
Farine 500 g P
Sucre 80 g P
Sucre perlé P
Fleur d’oranger P
Fève des rois P

# D20 | Galette poires-chocolat | dessert | plat:8 | 1 | 🍐 | galette poire chocolat, galette chocolat | epiphanie
Pâte feuilletée 2 rouleau
Poudre d’amande 100 g
Poires 2 pce
Chocolat pâtissier 80 g
Beurre 75 g
Œufs 2 pce B
Sucre 80 g P
Fève des rois P

# D28 | Galette pomme-frangipane | dessert | plat:8 | 1 | 🍏 | galette pomme, galette aux pommes | epiphanie
Pâte feuilletée 2 rouleau
Pommes 2 pce
Poudre d’amande 100 g
Beurre 75 g
Œufs 2 pce B
Sucre 80 g P
Cannelle P
Fève des rois P

# D21 | Salade de fruits exotiques | dessert | pers | 11-3 | 🥭 | salade de fruits, salade exotique | nouvelan
Ananas 0.15 pce
Mangue 0.2 pce
Kiwis 1 pce
Clémentines 1 pce
Fruit de la passion 0.25 pce
Sucre vanillé P

# D22 | Profiteroles | dessert | plat:6 | 1-12 | 🍨 | profiterole, choux | nouvelan,anniversaire
Glace à la vanille 50 cl
Chocolat pâtissier 100 g
Crème liquide 10 cl
Beurre 60 g
Œufs 3 pce B
Farine 75 g P
Sucre P

# D23 | Beignets de carnaval | dessert | plat:6 | 1-3 | 🎭 | bugnes, merveilles, oreillettes, beignets | mardigras
Huile de tournesol 1 l
Œufs 2 pce B
Beurre 50 g B
Farine 250 g P
Sucre 30 g P
Levure chimique P
Sucre glace P
Fleur d’oranger P

# D24 | Cœurs coulants au chocolat | dessert | plat:4 | 1-12 | 🍫 | coeur coulant, coeurs coulants, fondant coulant | saintvalentin
Chocolat pâtissier 100 g
Beurre 80 g
Œufs 2 pce B
Sucre 50 g P
Farine 30 g P

# D25 | Charlotte aux fraises | dessert | plat:8 | 5-6 | 🍓 | charlotte, charlotte fraises | parents
Fraises 500 g
Biscuits cuillère 24 pce
Mascarpone 250 g
Crème liquide 30 cl
Sucre 80 g P
Sucre vanillé P

# D26 | Nid de Pâques au chocolat | dessert | plat:8 | 3-4 | 🐣 | nid de paques, gateau de paques | paques
Chocolat pâtissier 200 g
Beurre 120 g
Œufs 4 pce
Œufs en chocolat 150 g
Sucre 150 g P
Farine 60 g P

# D27 | Muffins au chocolat | dessert | plat:12 | 1-12 | 🧁 | muffin, muffins | anniversaire,halloween
Beurre 100 g
Pépites de chocolat 100 g
Œufs 2 pce B
Lait 20 cl B
Farine 250 g P
Sucre 120 g P
Cacao P
Levure chimique P

# MA1 | Harira | quotidien | pers | 10-4 | 🥣 | harira, soupe harira | | maroc
Épaule d’agneau 60 g
Lentilles 30 g
Pois chiches 40 g
Tomates concassées 100 g
Oignons 0.25 pce
Céleri 0.25 pce
Vermicelles 15 g
Coriandre P
Persil P
Gingembre P
Curcuma P
Cannelle P
Farine P
Huile P
Citrons 0.25 pce

# MA2 | Pastilla au poulet | weekend | plat:6 | 1-12 | 🥧 | pastilla, bastilla | | maroc
Feuilles de brick 10 pce
Cuisses de poulet 4 pce
Oignons 2 pce
Amandes 100 g
Œufs 4 pce
Beurre 60 g
Persil P
Coriandre P
Cannelle P
Gingembre P
Safran P
Sucre glace P

# MA3 | Tajine de kefta aux œufs | quotidien | pers | 1-12 | 🍳 | kefta, tajine kefta, tajine de kefta | | maroc
Viande hachée 125 g
Tomates concassées 100 g
Œufs 1 pce
Oignons 0.25 pce
Baguette 0.25 pce
Coriandre P
Cumin P
Paprika P
Huile P

# DZ1 | Chorba frik | quotidien | pers | 10-4 | 🥣 | chorba, chorba frik, chorba algerienne | | algerie
Épaule d’agneau 70 g
Frik 25 g
Pois chiches 40 g
Tomates concassées 80 g
Oignons 0.25 pce
Coriandre P
Menthe P
Cannelle P
Paprika P
Huile P

# DZ2 | Loubia | quotidien | pers | 1-12 | 🫘 | loubia, haricots blancs a la tomate | | algerie
Haricots blancs 80 g
Tomates concassées 100 g
Oignons 0.25 pce
Ail 1 gousse
Baguette 0.25 pce
Cumin P
Paprika P
Huile d’olive P

# DZ3 | Bourek à la viande | entree | plat:6 | 1-12 | 🥟 | bourek, boureks, bourak | | algerie
Feuilles de brick 12 pce
Viande hachée 300 g
Oignons 1 pce
Fromage râpé 60 g
Œufs 2 pce B
Persil P
Huile de tournesol P

# DZ4 | Dolma de courgettes | quotidien | pers | 5-10 | 🥒 | dolma, dolma courgettes, courgettes farcies algeriennes, farcis |  | algerie
Courgettes 1 pce
Viande hachée 100 g
Riz 20 g
Pois chiches 40 g
Oignons 0.5 pce
Ail 0.5 gousse
Œufs 0.25 pce B
Persil P
Cannelle P
Huile d’olive P

# TN1 | Bricks à l’œuf et au thon | entree | pers | 1-12 | 🥟 | brick, bricks, brick a l oeuf, brick au thon | | tunisie
Feuilles de brick 1 pce
Œufs 1 pce
Thon 30 g
Citrons 0.25 pce
Câpres P
Persil P
Huile de tournesol P

# TN2 | Ojja aux merguez | quotidien | pers | 1-12 | 🍳 | ojja, ojja merguez | | tunisie
Merguez 1.5 pce
Œufs 1.5 pce
Tomates concassées 100 g
Poivrons 0.5 pce
Ail 1 gousse
Baguette 0.25 pce
Harissa P
Cumin P

# TN3 | Chakchouka | quotidien | pers | 5-9 | 🫑 | chakchouka, shakshuka, chakchouka aux oeufs | | tunisie
Poivrons 1 pce
Tomates 1.5 pce
Oignons 0.5 pce
Œufs 1.5 pce
Ail 1 gousse
Cumin P
Harissa P
Huile d’olive P

# FR1 | Coq au vin | weekend | pers | 10-3 | 🍲 | coq au vin | | france
Cuisses de poulet 1 pce H
Vin rouge 15 cl
Lardons 40 g
Champignons 60 g
Carottes 0.5 pce
Oignons 0.25 pce
Beurre 10 g B
Farine P
Bouquet garni P

# FR2 | Navarin d’agneau | weekend | pers | 3-6 | 🍲 | navarin, navarin printanier | paques | france
Épaule d’agneau 200 g
Carottes 1 pce
Navets 1 pce
Petits pois 60 g
Pommes de terre 150 g
Oignons 0.25 pce
Farine P
Bouquet garni P

# FR3 | Steak-frites | quotidien | pers | 1-12 | 🥩 | steak frites, steak frite | | france
Steak 1 pce H
Frites 200 g
Salade 30 g
Moutarde P

# BE1 | Carbonnade flamande | weekend | pers | 10-3 | 🍲 | carbonade, carbonnade, carbonade flamande, carbonnades | | belgique
Bœuf bourguignon 200 g
Bière 15 cl
Oignons 0.5 pce
Pain d’épices 20 g
Frites 200 g
Moutarde P
Cassonade P
Thym P
Laurier P

# BE2 | Waterzooi de poulet | weekend | pers | 10-3 | 🍲 | waterzooi | | belgique
Blanc de poulet 150 g
Poireaux 0.5 pce
Carottes 0.5 pce
Céleri 0.25 pce
Pommes de terre 150 g
Crème fraîche 5 cl
Œufs 0.5 pce B
Bouillon de volaille P
Beurre 5 g B

# BE3 | Boulets à la liégeoise | weekend | pers | 1-12 | 🍖 | boulets liegeois, boulets a la liegeoise, boulettes liegeoises | | belgique
Viande hachée 150 g
Sirop de Liège 30 g
Oignons 0.5 pce
Chapelure 15 g
Frites 200 g
Œufs 0.25 pce B
Vinaigre P
Cassonade P
Bouillon de bœuf P
Baies de genièvre P
Clous de girofle P

# DE1 | Currywurst | quotidien | pers | 1-12 | 🌭 | currywurst | | allemagne
Saucisses 1.5 pce
Ketchup 40 g
Frites 200 g
Curry P
Huile P

# DE2 | Escalope panée façon schnitzel | quotidien | pers | 1-12 | 🥩 | schnitzel, escalope viennoise, escalope panee | | allemagne
Escalope de dinde 1 pce H
Pommes de terre 200 g
Chapelure 30 g
Citrons 0.25 pce
Œufs 0.5 pce B
Oignons 0.25 pce
Farine P
Cornichons P
Moutarde P
Vinaigre P
Bouillon de légumes P
Huile P

# CI1 | Garba (attiéké et thon) | quotidien | pers | 1-12 | 🐟 | garba, attieke thon, attieke | | cotedivoire
Attiéké 150 g
Thon frais 120 g
Tomates 0.5 pce
Oignons 0.25 pce
Piment P
Huile de tournesol P

# CI2 | Kedjenou de poulet | weekend | pers | 1-12 | 🍗 | kedjenou, kedjenou poulet | | cotedivoire
Cuisses de poulet 1 pce H
Tomates 1 pce
Oignons 0.5 pce
Aubergines 0.25 pce
Ail 1 gousse
Attiéké 100 g
Gingembre P
Piment P
Laurier P

# CI3 | Alloco et poulet braisé | quotidien | pers | 1-12 | 🍌 | alloco, allocos, poulet braise | | cotedivoire
Bananes plantains 1 pce
Cuisses de poulet 1 pce H
Tomates 0.5 pce
Oignons 0.25 pce
Moutarde P
Piment P
Huile de tournesol P

# CD1 | Poulet à la moambé | weekend | pers | 1-12 | 🥜 | moambe, poulet moambe, poulet a la moambe | | congo
Cuisses de poulet 1 pce H
Pâte de noix de palme 80 g
Tomates concassées 60 g
Oignons 0.25 pce
Ail 1 gousse
Riz 70 g
Piment P

# CD2 | Pondu (saka-saka) | weekend | pers | 1-12 | 🥬 | pondu, saka saka, sakasaka | | congo
Feuilles de manioc 150 g
Poisson fumé 60 g
Aubergines 0.25 pce
Oignons 0.25 pce
Ail 1 gousse
Huile de palme 2 cl
Riz 70 g

# SN1 | Poulet yassa | quotidien | pers | 1-12 | 🍋 | yassa, poulet yassa | | senegal
Cuisses de poulet 1 pce H
Oignons 1.5 pce
Citrons 1 pce
Ail 1 gousse
Riz 70 g
Moutarde P
Piment P
Huile P

# SN2 | Thiéboudienne | weekend | pers | 1-12 | 🐟 | thieboudienne, tieboudienne, tchep, thiep, tieb, ceebu jen, riz au poisson | | senegal
Bar 0.5 pce H
Riz brisé 80 g
Concentré de tomate 20 g
Carottes 0.5 pce
Chou 0.1 pce
Aubergines 0.25 pce
Oignons 0.25 pce
Ail 1 gousse
Persil P
Piment P

# SN3 | Mafé | weekend | pers | 1-12 | 🥜 | mafe, maffe, sauce arachide | | senegal
Bœuf bourguignon 150 g
Pâte d’arachide 40 g
Concentré de tomate 20 g
Tomates concassées 80 g
Carottes 0.5 pce
Patate douce 100 g
Oignons 0.25 pce
Riz 70 g
Piment P
Ail 0.5 gousse

# US1 | Mac and cheese | quotidien | pers | 1-12 | 🧀 | mac and cheese, macaroni cheese, mac n cheese | | usa
Pâtes 90 g
Cheddar 50 g
Fromage râpé 30 g
Lait 15 cl B
Beurre 10 g B
Farine P

# US2 | Brownies | dessert | plat:9 | 1-12 | 🍫 | brownie, brownies | anniversaire | usa
Chocolat pâtissier 200 g
Beurre 150 g
Œufs 3 pce
Noix 60 g
Sucre 150 g P
Farine 80 g P

# US3 | Travers de porc barbecue | weekend | pers | 5-9 | 🍖 | ribs, travers de porc, spare ribs | parents | usa
Travers de porc 300 g
Sauce barbecue 40 g
Maïs 60 g
Pommes de terre 200 g

# UK1 | Fish and chips | quotidien | pers | 1-12 | 🐟 | fish and chips, fish chips, poisson frites | | uk
Cabillaud 1 pce H
Frites 200 g
Bière 10 cl
Petits pois surgelés 60 g
Citrons 0.25 pce
Farine P
Huile de tournesol P

# AR1 | Empanadas | entree | pers | 1-12 | 🥟 | empanada, empanadas | | argentine
Pâte brisée 0.5 rouleau
Viande hachée 80 g
Oignons 0.25 pce
Poivrons 0.25 pce
Œufs 0.5 pce B
Olives P
Cumin P
Paprika P

# BR1 | Feijoada | weekend | pers | 1-12 | 🫘 | feijoada | | bresil
Haricots noirs 80 g
Saucisses 1 pce
Lardons 40 g
Rôti de porc 100 g
Oignons 0.25 pce
Ail 1 gousse
Riz 70 g
Oranges 0.25 pce
Laurier P

# MX1 | Fajitas au poulet | quotidien | pers | 1-12 | 🌮 | fajitas, fajita | | mexique
Blanc de poulet 125 g
Tortillas 2 pce
Poivrons 0.5 pce
Oignons 0.25 pce
Avocat 0.25 pce
Crème fraîche 3 cl
Épices tex-mex P

# VN1 | Nems au porc | entree | pers | 1-12 | 🥢 | nems, nem, pate imperial | nouvelan | vietnam
Galettes de riz 3 pce
Chair à saucisse 60 g
Vermicelles de riz 10 g
Carottes 0.25 pce
Salade 30 g
Œufs 0.25 pce B
Menthe P
Nuoc-mâm P
Huile de tournesol P

# VN2 | Bo bun | quotidien | pers | 1-12 | 🍜 | bo bun, bobun | | vietnam
Steak 1 pce H
Vermicelles de riz 60 g
Salade 30 g
Carottes 0.5 pce
Concombre 0.25 pce
Cacahuètes 15 g
Citron vert 0.25 pce
Menthe P
Coriandre P
Nuoc-mâm P
Sucre P

# IN1 | Poulet tikka masala | quotidien | pers | 1-12 | 🍛 | tikka masala, poulet tikka | | inde
Blanc de poulet 150 g
Yaourts 0.5 pce
Tomates concassées 100 g
Crème liquide 5 cl
Oignons 0.25 pce
Ail 1 gousse
Riz 70 g
Gingembre P
Garam masala P

# TH1 | Pad thaï aux crevettes | quotidien | pers | 1-12 | 🍜 | pad thai, padthai | | thailande
Nouilles de riz 80 g
Crevettes 60 g
Pousses de soja 40 g
Cacahuètes 15 g
Citron vert 0.25 pce
Œufs 1 pce B
Pâte de tamarin 1 cac
Cassonade P
Nuoc-mâm P
Coriandre P

# ES1 | Tortilla espagnole | quotidien | pers | 1-12 | 🍳 | tortilla espagnole, tortilla de patatas | | espagne
Œufs 1.5 pce
Pommes de terre 150 g
Oignons 0.25 pce
Huile d’olive P

# L01 | Barbecue | liste | pers | 5-9 | 🔥 | barbecue, bbq, barbec, plancha | parents
Merguez 1 pce
Chipolatas 1 pce
Brochettes 1 pce
Baguette 0.25 pce
Chips 30 g
Tomates 1 pce
Salade 40 g
Charbon de bois
Allume-feu P
Moutarde P
Ketchup P

# L02 | Pique-nique | liste | pers | 5-9 | 🧺 | pique nique, picnic, piquenique
Pain de mie 3 tranche
Jambon 1 tranche
Tomates cerises 60 g
Concombre 0.25 pce
Chips 30 g
Comté 40 g
Pommes 1 pce
Eau 50 cl
Œufs 1 pce B

# L03 | Petit-déjeuner | liste | pers | 1-12 | 🥐 | petit dejeuner, petit dej
Baguette 0.25 pce
Croissant 1 pce
Céréales 40 g
Jus d’orange 15 cl
Yaourt nature 1 pot
Confiture
Lait 20 cl B
Beurre 10 g B
Café P
Thé P

# L04 | Goûter | liste | pers | 1-12 | 🍪 | gouter
Biscuits 30 g
Compote 1 pot
Bananes 1 pce
Clémentines 1 pce
Jus de pomme 20 cl

# L05 | Smoothies | liste | pers | 1-12 | 🥤 | smoothie
Bananes 1 pce
Fruits rouges 80 g
Yaourt nature 1 pot
Flocons d’avoine 20 g
Miel P

# L06 | Bébé | liste | pers | 1-12 | 🍼 | bebe, liste bebe, naissance
Couches
Lingettes
Liniment
Lait infantile
Petits pots
Compote bébé
Sérum physiologique
Cotons
`,mh=`
spaghetti|500 g|paquet de 500 g|sec
pâtes|500 g|paquet de 500 g|sec
lasagnes|500 g|paquet de 500 g|sec
cannellonis|250 g|boîte de 250 g|sec
riz|1000 g|paquet de 1 kg|sec
riz basmati|1000 g|paquet de 1 kg|sec
riz brisé|1000 g|paquet de 1 kg|sec
riz rond|500 g|paquet de 500 g|sec
riz arborio|500 g|paquet de 500 g|sec
semoule|500 g|paquet de 500 g|sec
lentilles|500 g|paquet de 500 g|sec
haricots blancs|500 g|paquet de 500 g|sec
farine|1000 g|paquet de 1 kg|sec
farine de sarrasin|1000 g|paquet de 1 kg|sec
sucre|1000 g|paquet de 1 kg|sec
cassonade|500 g|paquet de 500 g|sec
lait|100 cl|brique de 1 L|sec
crème fraîche|20 cl|pot de 20 cl|creme
crème liquide|20 cl|brique de 20 cl|sec
beurre|250 g|plaquette de 250 g|sec
tomates concassées|400 g|boîte de 400 g|frais
sauce tomate|400 g|pot de 400 g|frais
coulis de tomate|500 g|brique de 500 g|frais
lait de coco|40 cl|boîte de 40 cl|sec
mascarpone|250 g|pot de 250 g|sec
frites|1000 g|sachet de 1 kg|sec
tortillas|8 pce|paquet de 8|sec
pains burger|4 pce|sachet de 4|sec
pain de mie|16 tranche|paquet|sec
pain|10 tranche|pain|sec
cheddar|10 tranche|paquet de 10 tranches|sec
bacon|10 tranche|paquet|sec
chocolat pâtissier|200 g|tablette de 200 g|sec
chocolat|200 g|tablette de 200 g|sec
pépites de chocolat|100 g|sachet de 100 g|sec
poudre d’amande|125 g|sachet de 125 g|sec
biscuits cuillère|30 pce|paquet|sec
dés de jambon|150 g|barquette de 150 g|frais
olives|150 g|bocal|sec
cornichons|200 g|bocal|sec
thon|100 g|boîte|sec
haricots rouges|250 g|boîte de 400 g|sec
pois chiches|250 g|boîte de 400 g|sec
pois chiches secs|500 g|paquet de 500 g|sec
flageolets|250 g|boîte de 400 g|sec
maïs|285 g|boîte|sec
salade|300 g|salade|frais
échalote|10 pce|sachet|sec
ail|10 gousse|tête|sec
citron confit|6 pce|bocal|sec
chorizo|250 g|pièce|sec
encornets|400 g|sachet|sec
confit de canard|4 pce|boîte de 4 cuisses|sec
marrons|400 g|bocal de 400 g|sec
chapon|3200 g|pièce|sec
lard|250 g|morceau|frais
petits pois surgelés|1000 g|sachet de 1 kg|sec
vin blanc|75 cl|bouteille|sec
vin rouge|75 cl|bouteille|sec
cidre|75 cl|bouteille|sec
jus d’orange|100 cl|brique de 1 L|sec
jus de fruits|100 cl|brique de 1 L|sec
jus de pomme|100 cl|brique de 1 L|sec
eau|900 cl|pack de 6 × 1,5 L|sec
bonbons|200 g|sachet|sec
chips|150 g|paquet|sec
houmous|175 g|pot|sec
fromage|200 g|morceau|sec
fromage frais|150 g|boîte|sec
céréales|400 g|boîte|sec
biscuits|200 g|paquet|sec
compote|4 pce|pack de 4|sec
fruits rouges|500 g|sachet|sec
flocons d’avoine|500 g|paquet|sec
tomate cerise|250 g|barquette de 250 g|frais
saucisses de Toulouse|4 pce|barquette de 4|sec
merguez|6 pce|barquette de 6|sec
chipolatas|6 pce|barquette de 6|sec
brochettes|4 pce|barquette de 4|sec
saucisses de Strasbourg|6 pce|paquet de 6|sec
fruits|150 g|fruit|sec
colin|130 g|filet|sec
huîtres|12 pce|bourriche de 12|sec
saumon fumé|120 g|paquet de 4 tranches|frais
blinis|16 pce|paquet de 16|sec
gnocchis|500 g|paquet de 500 g|sec
crème de marrons|500 g|boîte de 500 g|sec
fraises|250 g|barquette de 250 g|frais
feuilles de brick|10 pce|paquet de 10|sec
galettes de riz|20 pce|paquet de 20|sec
vermicelles de riz|200 g|paquet de 200 g|sec
nouilles de riz|250 g|paquet de 250 g|sec
attiéké|500 g|sachet de 500 g|sec
haricots noirs|250 g|boîte de 400 g|sec
pâte d’arachide|350 g|pot de 350 g|sec
pâte de noix de palme|400 g|boîte de 400 g|sec
feuilles de manioc|500 g|sachet de 500 g|sec
frik|500 g|sachet de 500 g|sec
concentré de tomate|140 g|petite boîte|sec
`,fh=`
pomme de terre|150
carotte|125
oignon|100
tomate|120
courgette|250
endive|125
navet|150
pomme|150
poire|150
banane|120
potiron|1500
cuisses de poulet|200
filet mignon|500
clémentine|80
navet|150
bananes plantains|250
`,vs={adulte:1,ado:.9,enfant:.6,bebe:.3};function gh(t){const e=t%19,r=Math.floor(t/100),s=t%100,a=Math.floor(r/4),n=r%4,i=Math.floor((r+8)/25),o=Math.floor((r-i+1)/3),l=(19*e+r-a-o+15)%30,c=Math.floor(s/4),p=s%4,f=(32+2*n+2*c-l-p)%7,v=Math.floor((e+11*l+22*f)/451),b=Math.floor((l+f-7*v+114)/31),w=(l+f-7*v+114)%31+1;return new Date(t,b-1,w,12)}const xe=(t,e,r)=>new Date(t,e,r,12),Pt=(t,e)=>new Date(t.getFullYear(),t.getMonth(),t.getDate()+e,12);function wr(t,e,r){if(r<0){const a=xe(t,e+1,0);return Pt(a,-a.getDay())}const s=xe(t,e,1);return Pt(s,(7-s.getDay())%7+7*(r-1))}function rn(t){const e=gh(t),r=Pt(e,49),s=wr(t,4,-1),a=s.getTime()===r.getTime()?wr(t,5,1):s;return[{nom:"Jour de l’an",date:xe(t,0,1),ferie:!0},{nom:"Épiphanie",date:Pt(xe(t,0,1),7-xe(t,0,1).getDay()||7),titre:"Galette des rois"},{nom:"Chandeleur",date:xe(t,1,2),titre:"Soirée crêpes"},{nom:"Saint-Valentin",date:xe(t,1,14)},{nom:"Fête des grands-mères",date:wr(t,2,1)},{nom:"Mardi gras",date:Pt(e,-47)},{nom:"Pâques",date:e,titre:"Repas de Pâques"},{nom:"Lundi de Pâques",date:Pt(e,1),ferie:!0},{nom:"Fête du Travail",date:xe(t,4,1),ferie:!0},{nom:"8 Mai",date:xe(t,4,8),ferie:!0},{nom:"Ascension",date:Pt(e,39),ferie:!0},{nom:"Pentecôte",date:r},{nom:"Lundi de Pentecôte",date:Pt(e,50),ferie:!0},{nom:"Fête des mères",date:a},{nom:"Fête des pères",date:wr(t,5,3)},{nom:"Fête de la musique",date:xe(t,5,21)},{nom:"14 Juillet",date:xe(t,6,14),ferie:!0},{nom:"Assomption",date:xe(t,7,15),ferie:!0},{nom:"Fête des grands-pères",date:wr(t,9,1)},{nom:"Halloween",date:xe(t,9,31)},{nom:"Toussaint",date:xe(t,10,1),ferie:!0},{nom:"11 Novembre",date:xe(t,10,11),ferie:!0},{nom:"Réveillon de Noël",date:xe(t,11,24)},{nom:"Noël",date:xe(t,11,25),ferie:!0,titre:"Noël en famille"},{nom:"Saint-Sylvestre",date:xe(t,11,31),titre:"Réveillon du Nouvel An"}]}const sn=t=>String(t).padStart(2,"0"),cu=t=>`${t.getFullYear()}-${sn(t.getMonth()+1)}-${sn(t.getDate())}`,vh={"8 Mai":"Victoire 1945","14 Juillet":"Fête nationale","11 Novembre":"Armistice"},Yi=new Map;function du(t){let e=Yi.get(t);return e||(e=new Map(rn(t).filter(r=>r.ferie).map(r=>[cu(r.date),vh[r.nom]??r.nom])),Yi.set(t,e)),e}function j_(t,e=vl()){if(!e)return null;const r=typeof t=="string"?t.slice(0,10):cu(t);return du(Number(r.slice(0,4))).get(r)??null}function P_(t,e,r=vl()){if(!r)return[];const s=`${t}-${sn(e+1)}`;return[...du(t)].filter(([a])=>a.startsWith(s)).map(([a,n])=>({iso:a,nom:n})).sort((a,n)=>a.iso.localeCompare(n.iso))}const bh=`

# VG01 | Pâtes à la feta au four | quotidien | pers | 1-12 | 🍝 | feta pasta, baked feta pasta, pates feta tiktok, pates a la feta |  |  |
Pâtes 100 g
Feta 50 g
Tomates cerises 150 g
Ail 0.5 gousse
Basilic 0.1 botte
Huile d’olive P

# VG02 | Salade de concombre à l’asiatique | entree | pers | 4-9 | 🥒 | salade de concombre, cucumber salad, concombre tiktok, salade de concombre tiktok |  | chine | leger lowcarb keto
Concombre 0.5 pce
Tamari 1 cas
Vinaigre de riz 1 cas
Huile de sésame P
Graines de sésame P
Ail 0.5 gousse
Piment P

# VG03 | Buddha bowl pois chiches et patate douce | quotidien | pers | 1-12 | 🥗 | buddha bowl, bowl vegetarien, bowl vegan, bol healthy |  |  | reequilibrage fibres equilibre
Quinoa 60 g
Pois chiches 100 g
Patate douce 0.5 pce
Avocat 0.5 pce
Chou rouge 0.1 pce
Tahini 1 cas
Citrons 0.25 pce
Paprika P
Huile d’olive P

# VG04 | Curry de pois chiches aux épinards | quotidien | pers | 1-12 | 🍛 | chana masala, curry de pois chiches, curry vegan |  | inde | reequilibrage fibres equilibre
Pois chiches 120 g
Épinards frais 60 g
Tomates concassées 100 g
Lait de coco 5 cl
Oignons 0.25 pce
Ail 0.5 gousse
Riz basmati 70 g
Gingembre P
Garam masala P
Huile P

# VG05 | Falafels et houmous en pita | quotidien | pers | 1-12 | 🧆 | falafel, falafels, smash falafel, pita falafel |  | liban | fibres
Pois chiches secs 70 g
Farine de pois chiche 10 g
Oignons 0.25 pce
Persil 0.1 botte
Coriandre 0.1 botte
Pain pita 1 pce
Houmous 40 g
Tomates 0.5 pce
Concombre 0.25 pce
Cumin P
Huile de tournesol P

# VG06 | Tofu sauté au gingembre et brocoli | quotidien | pers | 1-12 | 🥦 | tofu saute, wok de tofu, tofu brocoli |  | chine | reequilibrage equilibre
Tofu 125 g
Brocoli 0.4 pce
Tamari 1.5 cas
Riz 70 g
Ail 0.5 gousse
Gingembre P
Huile de sésame P
Graines de sésame P

# VG07 | Lasagnes épinards-ricotta | quotidien | pers | 1-12 | 🥬 | lasagnes vegetariennes, lasagnes epinards ricotta, lasagnes aux legumes |  | italie |
Lasagnes 80 g
Ricotta 60 g
Épinards frais 100 g
Coulis de tomate 100 g
Mozzarella 40 g
Parmesan 10 g
Ail P
Muscade P

# VG08 | Chili sin carne | quotidien | pers | 1-12 | 🌶️ | chili vegetarien, chili vegan, chili sin carne, chili sans viande |  | mexique | reequilibrage fibres equilibre
Haricots rouges 120 g
Maïs 50 g
Tomates concassées 120 g
Poivrons 0.25 pce
Oignons 0.25 pce
Riz 70 g
Cumin P
Paprika P
Piment P
Huile P

# VG09 | Pâtes à la sauce cottage cheese | quotidien | pers | 1-12 | 🍅 | cottage cheese pasta, pates cottage cheese, sauce cottage cheese |  | usa | proteines
Pâtes 80 g
Cottage cheese 120 g
Poivrons 0.5 pce
Tomates cerises 100 g
Parmesan 10 g
Ail 0.5 gousse
Huile d’olive P

# VG10 | Mafé de légumes et pois chiches | quotidien | pers | 1-12 | 🥜 | mafe vegetarien, mafe vegan, sauce arachide legumes |  | senegal | fibres equilibre
Pâte d’arachide 30 g
Pois chiches 80 g
Patate douce 0.5 pce
Carottes 0.5 pce
Chou 0.1 pce
Tomates concassées 80 g
Oignons 0.25 pce
Riz 70 g
Piment P

# VG11 | Bibimbap aux légumes | quotidien | pers | 1-12 | 🍚 | bibimbap, bol coreen |  | coree | equilibre
Riz rond 80 g
Œufs 1 pce
Épinards frais 50 g
Carottes 0.5 pce
Courgettes 0.25 pce
Pousses de soja 40 g
Champignons 50 g
Gochujang 1 cac
Huile de sésame P
Graines de sésame P

# VG12 | Soupe miso au tofu | entree | pers | 1-12 | 🍜 | soupe miso, miso shiru |  | japon | leger lowcarb
Pâte miso 1 cas
Tofu 60 g
Champignons 30 g
Oignons nouveaux 0.25 pce
Algues nori P

# VG13 | Overnight oats aux fruits rouges | dessert | pers | 1-12 | 🥣 | overnight oats, porridge de la veille, porridge froid, flocons d avoine |  |  | reequilibrage fibres
Flocons d’avoine 40 g
Lait d’avoine 12 cl
Graines de chia 1 cas
Fruits rouges 60 g
Bananes 0.5 pce

# VG14 | Pancakes banane-avoine | dessert | pers | 1-12 | 🥞 | pancakes healthy, pancakes banane, pancakes 3 ingredients, pancakes avoine |  |  | reequilibrage fibres
Bananes 0.5 pce
Œufs 1 pce
Flocons d’avoine 30 g
Cannelle P
Huile P

# VG15 | Chia pudding mangue-coco | dessert | pers | 1-12 | 🥭 | chia pudding, pudding de chia |  |  | fibres lowcarb
Graines de chia 25 g
Lait de coco 10 cl
Mangue 0.25 pce

# VG16 | Boules d’énergie dattes-cacao | dessert | plat:20 | 1-12 | 🍫 | energy balls, bliss balls, boules energie |  |  | fibres
Dattes 200 g
Poudre d’amande 80 g
Cacao 15 g
Noix de coco râpée 20 g

# VG17 | Gâteau au chocolat vegan | dessert | plat:8 | 1-12 | 🍫 | gateau vegan, gateau sans oeufs, wacky cake, gateau sans lait |  | usa |
Farine 200 g P
Sucre 150 g P
Cacao 30 g
Huile 8 cl P
Vinaigre P
Levure chimique P
Sucre vanillé P
Eau P

# VG18 | Velouté de butternut au lait de coco | entree | pers | 9-3 | 🥣 | veloute butternut, soupe butternut, butternut coco |  |  | leger
Butternut 0.25 pce
Lait de coco 5 cl
Oignons 0.25 pce
Curry P
Huile d’olive P

# VG19 | Mujaddara (lentilles, riz et oignons) | quotidien | pers | 1-12 | 🧅 | mujaddara, moujadara, lentilles riz oignons |  | liban | fibres equilibre reequilibrage
Lentilles vertes 60 g
Riz basmati 40 g
Oignons 1 pce
Cumin P
Huile d’olive P

# VG20 | Socca niçoise | entree | pers | 1-12 | 🫓 | socca, galette de pois chiche, farinata |  | france | fibres
Farine de pois chiche 50 g
Huile d’olive P
Eau P

# VG21 | Salade grecque | entree | pers | 5-9 | 🥗 | horiatiki, salade a la grecque, salade feta |  | grece | leger lowcarb
Tomates 1 pce
Concombre 0.33 pce
Feta 50 g
Olives 20 g
Oignon rouge 0.15 pce
Poivrons 0.25 pce
Origan P
Huile d’olive P

# SG01 | Poke bowl au saumon | quotidien | pers | 1-12 | 🍣 | poke bowl, salmon bowl, bol de saumon, salmon rice bowl |  | japon | proteines equilibre reequilibrage
Saumon 120 g
Riz rond 70 g
Avocat 0.5 pce
Concombre 0.25 pce
Edamame 40 g
Tamari 1 cas
Vinaigre de riz P
Graines de sésame P

# SG02 | Ceviche de poisson | entree | pers | 1-12 | 🐟 | ceviche, poisson cru au citron |  | perou | leger proteines lowcarb
Cabillaud 120 g
Citron vert 1.5 pce
Oignon rouge 0.25 pce
Coriandre 0.1 botte
Piment P

# SG03 | Poulet sauté au basilic thaï | quotidien | pers | 1-12 | 🌿 | pad kra pao, poulet basilic, poulet au basilic thai |  | thailande | proteines equilibre
Blanc de poulet 130 g
Basilic 0.1 botte
Riz 70 g
Œufs 1 pce
Ail 1 gousse
Tamari 1 cas
Nuoc-mâm P
Piment P
Huile P

# SG04 | Curry vert de poulet au lait de coco | quotidien | pers | 1-12 | 🍛 | curry vert, curry thai, green curry |  | thailande | proteines equilibre
Blanc de poulet 120 g
Lait de coco 10 cl
Pâte de curry 1 cac
Courgettes 0.33 pce
Poivrons 0.25 pce
Riz 70 g
Basilic 0.1 botte
Nuoc-mâm P

# SG05 | Poulet DG | weekend | pers | 1-12 | 🍌 | poulet dg, poulet directeur general |  | cameroun | equilibre
Cuisses de poulet 1 pce H
Bananes plantains 1 pce
Carottes 0.5 pce
Haricots verts 50 g
Poivrons 0.25 pce
Tomates 0.5 pce
Oignons 0.25 pce
Ail 0.5 gousse
Gingembre P
Huile de tournesol P

# SG06 | Colombo de poulet | weekend | pers | 1-12 | 🍛 | colombo, colombo de poulet, curry antillais |  |  | proteines equilibre
Cuisses de poulet 1 pce H
Pommes de terre 1 pce
Courgettes 0.33 pce
Oignons 0.25 pce
Ail 0.5 gousse
Citron vert 0.25 pce
Riz 60 g
Colombo P
Huile P

# SG07 | Souvlaki de poulet et tzatziki | quotidien | pers | 4-9 | 🥙 | souvlaki, brochettes grecques, tzatziki |  | grece | proteines equilibre
Blanc de poulet 130 g
Yaourt grec 60 g
Concombre 0.25 pce
Pain pita 1 pce
Tomates 0.5 pce
Oignon rouge 0.1 pce
Ail 0.5 gousse
Citrons 0.25 pce
Origan P
Huile d’olive P

# SG08 | Soupe de lentilles corail à la turque | entree | pers | 9-4 | 🥣 | mercimek, mercimek corbasi, soupe de lentilles corail, soupe turque |  | turquie | leger fibres reequilibrage
Lentilles corail 50 g
Carottes 0.5 pce
Oignons 0.25 pce
Citrons 0.25 pce
Cumin P
Paprika P
Huile d’olive P

# KT01 | Riz de chou-fleur sauté aux crevettes | quotidien | pers | 1-12 | 🍤 | riz de chou fleur, cauliflower rice, fried rice de chou-fleur |  |  | keto proteines leger
Chou-fleur 0.3 pce
Crevettes 100 g
Œufs 1 pce
Oignons nouveaux 0.25 pce
Ail 0.5 gousse
Tamari 1 cas
Huile de sésame P

# KT02 | Saumon au four, brocoli et beurre citronné | quotidien | pers | 1-12 | 🐟 | saumon brocoli, saumon beurre citron |  |  | keto proteines
Saumon 1 pce H
Brocoli 0.4 pce
Beurre 10 g
Citrons 0.25 pce
Ail 0.5 gousse

# KT03 | Poulet crémeux à la toscane | quotidien | pers | 1-12 | 🍗 | marry me chicken, poulet toscan, poulet tomates sechees, poulet creme tomates sechees |  | italie | keto proteines
Blanc de poulet 150 g
Crème liquide 8 cl
Tomates séchées 20 g
Épinards frais 40 g
Parmesan 15 g
Ail 0.5 gousse
Huile d’olive P

# KT04 | Muffins aux œufs et légumes | quotidien | plat:12 | 1-12 | 🧁 | egg muffins, muffins aux oeufs, muffins sales |  |  | keto proteines
Œufs 8 pce
Épinards frais 80 g
Poivrons 1 pce
Fromage râpé 60 g
Ciboulette P
Huile P

# KT05 | Spaghetti de courgettes à la bolognaise | quotidien | pers | 5-10 | 🥒 | zoodles, courgettes spaghetti, spaghetti de courgette |  |  | lowcarb proteines leger
Courgettes 1 pce
Viande hachée 120 g
Tomates concassées 80 g
Oignons 0.2 pce
Ail 0.5 gousse
Parmesan 10 g
Herbes de Provence P
Huile d’olive P

# KT06 | Bœuf sauté aux poivrons | quotidien | pers | 1-12 | 🫑 | boeuf saute, boeuf aux poivrons, wok de boeuf |  | chine | keto proteines
Rumsteck 130 g
Poivrons 0.5 pce
Oignons 0.25 pce
Ail 0.5 gousse
Tamari 1 cas
Gingembre P
Huile de sésame P

# KT07 | Avocats farcis au thon | entree | pers | 1-12 | 🥑 | avocat thon, avocats au thon |  |  | keto proteines
Avocat 0.5 pce
Thon 50 g
Mayonnaise 1 cas
Citrons 0.25 pce
Ciboulette P

# KT08 | Salade burger sans pain | quotidien | pers | 1-12 | 🍔 | big mac salad, burger bowl, burger sans pain, salade burger |  | usa | keto proteines
Viande hachée 130 g
Salade 60 g
Tomates 0.5 pce
Cornichons 20 g
Cheddar 25 g
Oignons 0.15 pce
Mayonnaise 1 cas
Moutarde P

# EQ01 | Poulet grillé, quinoa et légumes rôtis | quotidien | pers | 1-12 | 🍗 | poulet quinoa, assiette equilibree, meal prep poulet |  |  | reequilibrage equilibre proteines leger
Blanc de poulet 120 g
Quinoa 45 g
Courgettes 0.5 pce
Poivrons 0.5 pce
Oignon rouge 0.25 pce
Herbes de Provence P
Huile d’olive P

# EQ02 | Papillote de cabillaud et riz complet | quotidien | pers | 1-12 | 🐟 | papillote de poisson, cabillaud papillote, poisson vapeur |  |  | reequilibrage equilibre proteines leger
Cabillaud 130 g
Riz complet 60 g
Carottes 0.5 pce
Courgettes 0.5 pce
Citrons 0.25 pce
Aneth P
Huile d’olive P

# EQ03 | Salade de lentilles vertes | entree | pers | 1-12 | 🥗 | salade de lentilles, lentilles vinaigrette |  | france | fibres reequilibrage
Lentilles vertes 50 g
Échalotes 0.25 pce
Carottes 0.25 pce
Persil 0.1 botte
Moutarde P
Vinaigre P
Huile de colza P

# EQ04 | Bowl de skyr aux fruits rouges | dessert | pers | 1-12 | 🫐 | skyr bowl, bol de skyr, yaourt proteine, protein bowl |  |  | proteines reequilibrage
Skyr 150 g
Fruits rouges 60 g
Graines de chia 1 cac
Amandes 10 g

# EQ05 | Wok de nouilles soba aux légumes | quotidien | pers | 1-12 | 🍜 | soba, nouilles soba, wok de legumes |  | japon | equilibre
Nouilles soba 80 g
Edamame 50 g
Carottes 0.5 pce
Pak choï 0.5 pce
Champignons 50 g
Tamari 1 cas
Gingembre P
Huile de sésame P

# EQ06 | Poisson à la chermoula | quotidien | pers | 1-12 | 🐟 | chermoula, poisson chermoula, tajine de poisson |  | maroc | proteines leger equilibre
Colin 140 g
Pommes de terre 1 pce
Poivrons 0.25 pce
Tomates 0.5 pce
Citrons 0.25 pce
Coriandre 0.1 botte
Persil 0.1 botte
Ail 0.5 gousse
Cumin P
Paprika P
Huile d’olive P

# EQ07 | Phở express au poulet | quotidien | pers | 10-4 | 🍜 | pho, pho ga, soupe pho |  | vietnam | leger proteines equilibre
Blanc de poulet 100 g
Nouilles de riz 60 g
Pousses de soja 30 g
Oignons 0.25 pce
Citron vert 0.25 pce
Coriandre 0.1 botte
Menthe P
Gingembre P
Anis étoilé P
Cannelle P
Nuoc-mâm P

# BB01 | Petites pâtes, saumon et petits pois | bebe | plat:4 | 1-12 | 🐟 | pates bebe, saumon bebe |  |  | bebe age:12 equilibre
Pâtes alphabet 120 g
Saumon 100 g
Petits pois surgelés 200 g
Huile de colza P

# BB02 | Hachis de patate douce au bœuf | bebe | plat:4 | 1-12 | 🍠 | hachis bebe, parmentier bebe |  |  | bebe age:12 equilibre
Patate douce 2 pce
Carottes 1 pce
Viande hachée 100 g
Lait 10 cl
Beurre 10 g

# BB03 | Riz au poulet et courgettes fondantes | bebe | plat:4 | 1-12 | 🍗 | riz poulet bebe |  |  | bebe age:12 equilibre
Riz 120 g
Blanc de poulet 100 g
Courgettes 2 pce
Carottes 1 pce
Huile de colza P

# BB04 | Galettes de légumes à croquer | bebe | plat:4 | 1-12 | 🥕 | galettes de legumes, finger food bebe, dme |  |  | bebe age:12
Courgettes 1 pce
Carottes 1 pce
Œufs 2 pce
Farine 40 g
Fromage râpé 30 g
Huile de colza P

# BB05 | Purée de lentilles corail et carottes | bebe | plat:4 | 1-12 | 🧡 | lentilles bebe, puree lentilles bebe |  |  | bebe age:12 fibres
Lentilles corail 80 g
Carottes 2 pce
Pommes de terre 1 pce
Huile de colza P

# BB06 | Poisson blanc et purée de brocoli | bebe | plat:4 | 1-12 | 🥦 | poisson bebe, puree brocoli bebe |  |  | bebe age:12 equilibre
Colin 120 g
Pommes de terre 3 pce
Brocoli 0.5 pce
Lait 10 cl
Beurre 10 g

# BB07 | Pancakes banane pour les petits | bebe | plat:4 | 1-12 | 🥞 | pancakes bebe, pancakes sans sucre bebe |  |  | bebe age:12
Bananes 1 pce
Œufs 2 pce
Flocons d’avoine 60 g
Huile de colza P

# DV01 | Purée de carottes | bebe | plat:4 | 1-12 | 🥕 | puree carotte bebe, premiere puree |  |  | diversification age:4
Carottes 4 pce
Huile de colza P

# DV02 | Purée de courgettes et pommes de terre | bebe | plat:4 | 5-10 | 🥒 | puree courgette bebe |  |  | diversification age:4
Courgettes 2 pce
Pommes de terre 1 pce
Huile de colza P

# DV03 | Purée de patate douce | bebe | plat:4 | 1-12 | 🍠 | puree patate douce bebe |  |  | diversification age:4
Patate douce 2 pce
Huile de colza P

# DV04 | Compote pomme-poire sans sucre | bebe | plat:4 | 1-12 | 🍐 | compote bebe, compote sans sucre bebe |  |  | diversification age:4
Pommes 2 pce
Poires 2 pce

# DV05 | Purée de brocoli et petits pois | bebe | plat:4 | 1-12 | 🥦 | puree brocoli bebe, puree petits pois bebe |  |  | diversification age:6
Brocoli 0.5 pce
Petits pois surgelés 150 g
Pommes de terre 1 pce
Huile de colza P

# DV06 | Purée de butternut au poulet | bebe | plat:4 | 9-3 | 🥣 | puree butternut bebe, puree poulet bebe |  |  | diversification age:6
Butternut 0.5 pce
Pommes de terre 1 pce
Blanc de poulet 40 g
Huile de colza P

# DV07 | Purée de carottes et cabillaud | bebe | plat:4 | 1-12 | 🐟 | puree poisson bebe, puree cabillaud bebe |  |  | diversification age:6
Carottes 3 pce
Pommes de terre 1 pce
Cabillaud 40 g
Huile de colza P

# DV08 | Purée de courgettes et œuf dur | bebe | plat:4 | 5-10 | 🥚 | puree oeuf bebe |  |  | diversification age:6
Courgettes 2 pce
Pommes de terre 1 pce
Œufs 1 pce
Huile de colza P

# DV09 | Purée de lentilles corail et patate douce | bebe | plat:4 | 1-12 | 🧡 | dahl bebe, lentilles corail bebe |  |  | diversification age:8 fibres
Lentilles corail 40 g
Patate douce 1 pce
Carottes 1 pce
Huile de colza P

# DV10 | Semoule, légumes fondants et poulet | bebe | plat:4 | 1-12 | 🍲 | semoule bebe, petits morceaux bebe |  |  | diversification age:9
Semoule 60 g
Carottes 2 pce
Courgettes 1 pce
Blanc de poulet 60 g
Huile de colza P

# DV11 | Compote banane-mangue | bebe | plat:4 | 1-12 | 🍌 | compote banane bebe, compote mangue bebe |  |  | diversification age:6
Bananes 2 pce
Mangue 1 pce

# DV12 | Porridge bébé avoine et pomme | bebe | plat:4 | 1-12 | 🥣 | porridge bebe, bouillie avoine bebe |  |  | diversification age:8 fibres
Flocons d’avoine 60 g
Lait infantile 60 cl
Pommes 1 pce
`,yh={Q07:"keto lowcarb proteines leger",Q09:"proteines equilibre",Q10:"proteines fibres equilibre",Q14:"proteines equilibre reequilibrage",Q15:"proteines",Q16:"leger fibres reequilibrage",Q17:"leger",Q18:"lowcarb proteines leger reequilibrage",Q19:"leger",Q21:"proteines equilibre",Q26:"lowcarb",Q30:"keto lowcarb",Q32:"fibres equilibre reequilibrage",Q35:"leger lowcarb fibres reequilibrage",Q38:"proteines",Q39:"lowcarb",Q42:"equilibre",Q43:"equilibre",Q46:"equilibre",W01:"fibres equilibre",W02:"proteines equilibre reequilibrage",W05:"proteines equilibre",W06:"proteines lowcarb",W11:"proteines",W14:"proteines equilibre",W16:"proteines",W19:"proteines",F03:"proteines fibres",F12:"proteines",F13:"proteines",E04:"keto lowcarb leger",E08:"keto lowcarb",E11:"lowcarb",MA1:"fibres proteines equilibre",MA3:"proteines",DZ1:"fibres",DZ2:"fibres",DZ4:"equilibre",TN3:"lowcarb leger",SN1:"proteines equilibre",SN2:"equilibre",CI1:"proteines",CI2:"proteines equilibre",CD1:"proteines",VN2:"proteines equilibre",IN1:"proteines",TH1:"proteines",MX1:"proteines equilibre",FR3:"proteines",BE2:"proteines",D21:"leger fibres"},wh=`

# TK01 | Tomates-mozza | entree | pers | 6-9 | 🍅 | tomate mozza, tomates mozzarella, tomate mozzarella, salade caprese, caprese |  | italie | leger lowcarb
Tomates 1.5 pce
Mozzarella 0.5 boule
Basilic 0.1 botte
Huile d’olive P
Vinaigre balsamique P

# TK02 | Gnocchis tomate-mozza au four | quotidien | pers | 1-12 | 🍅 | gnocchis caprese, gnocchis au four, gnocchi tomate mozzarella, gnocchis tomate mozza |  | italie |
Gnocchis 150 g
Tomates cerises 100 g
Coulis de tomate 10 cl
Mozzarella 0.5 boule
Ail 0.5 gousse
Basilic 0.1 botte
Origan P
Huile d’olive P

# TK03 | One pot pasta tomate-basilic | quotidien | pers | 1-12 | 🍝 | one pot pasta, pates tout en un, pates une casserole |  | italie |
Spaghetti 90 g
Tomates cerises 100 g
Oignons 0.25 pce
Ail 0.5 gousse
Basilic 0.1 botte
Parmesan 10 g
Bouillon de légumes P
Huile d’olive P

# TK04 | Pâtes au fromage ail et fines herbes | quotidien | pers | 1-12 | 🧄 | pates au boursin, pates boursin, boursin pasta, pates au boursin au four |  |  |
Pâtes 100 g
Fromage ail et fines herbes 40 g
Tomates cerises 120 g
Épinards frais 30 g
Huile d’olive P

# TK05 | Pâtes rosées tomate et crème | quotidien | pers | 1-12 | 🍝 | pates a la vodka, penne alla vodka, pates gigi hadid, pates rosees, spicy pasta |  | italie |
Pâtes 100 g
Concentré de tomate 25 g
Crème liquide 8 cl
Oignons 0.25 pce
Ail 0.5 gousse
Parmesan 15 g
Beurre 5 g
Piment P
Huile d’olive P

# TK06 | Tacos smash burger | quotidien | pers | 1-12 | 🌮 | smash burger tacos, smash tacos, tacos burger, smash burger |  | usa | proteines
Tortillas 2 pce
Viande hachée 120 g
Cheddar 40 g
Salade 20 g
Oignons 0.25 pce
Sauce burger 1 cas
Cornichons P

# TK07 | Bol riz-saumon | quotidien | pers | 1-12 | 🍚 | salmon rice bowl, bol riz saumon, riz saumon avocat, bol emily mariko |  | japon | proteines
Saumon 1 pce H
Riz 70 g
Avocat 0.5 pce
Mayonnaise 1 cas
Feuilles de nori 1 pce
Sauce soja P
Sriracha P

# TK08 | Wrap plié en quatre | quotidien | pers | 1-12 | 🌯 | wrap triangle, tortilla pliee, wrap plie, tortilla wrap hack, wrap jambon fromage |  |  |
Tortillas 1 pce
Jambon 1 tranche
Fromage frais 20 g
Fromage râpé 25 g
Tomates 0.5 pce
Salade 15 g

# TK09 | Pommes de terre écrasées au cheddar | quotidien | pers | 1-12 | 🥔 | smashed potatoes, pommes de terre croustillantes, pommes de terre ecrasees, pommes de terre cheddar lardons |  | usa |
Pommes de terre 250 g
Lardons 40 g
Cheddar 30 g
Crème fraîche 3 cl
Ciboulette P
Paprika P
Huile d’olive P

# TK10 | Œufs au pesto sur toast | quotidien | pers | 1-12 | 🍳 | pesto eggs, oeufs pesto, oeufs au pesto, toast aux oeufs |  |  | proteines
Œufs 2 pce
Pesto 1 cas
Pain de campagne 1 tranche
Tomates cerises 50 g

# TK11 | Sushi gratiné au four | quotidien | pers | 1-12 | 🍣 | sushi bake, sushi au four, gratin de sushi |  | japon |
Riz à sushi 70 g
Saumon 1 pce H
Fromage frais 20 g
Mayonnaise 1 cas
Vinaigre de riz 1 cas
Avocat 0.25 pce
Feuilles de nori 1 pce
Sauce soja P
Graines de sésame P

# TK12 | Gyozas au four, coco et curry | quotidien | pers | 1-12 | 🥟 | dumpling bake, raviolis asiatiques au four, gyozas coco curry, raviolis coco curry |  | thailande |
Gyozas 6 pce
Lait de coco 12 cl
Épinards frais 30 g
Pâte de curry rouge P
Sauce soja P
Gingembre P
Coriandre P

# TK13 | Quesadillas poulet-cheddar | quotidien | pers | 1-12 | 🧀 | quesadilla, quesadillas au poulet, quesadillas poulet fromage |  | mexique | proteines
Tortillas 2 pce
Blanc de poulet 100 g
Cheddar 40 g
Poivrons 0.25 pce
Oignons 0.25 pce
Maïs 30 g
Paprika P
Cumin P
Huile P

# TK14 | Œufs à la turque | quotidien | pers | 1-12 | 🍳 | cilbir, turkish eggs, oeufs turcs, oeufs poches au yaourt |  | turquie | proteines
Œufs 2 pce
Yaourt grec 80 g
Pain 2 tranche
Beurre 10 g
Ail 0.25 gousse
Aneth P
Paprika P
Vinaigre P

# TK15 | Butter chicken | quotidien | pers | 1-12 | 🍛 | poulet au beurre, murgh makhani, poulet indien |  | inde | proteines
Blanc de poulet 130 g
Riz basmati 70 g
Coulis de tomate 10 cl
Crème liquide 5 cl
Yaourt grec 30 g
Beurre 10 g
Oignons 0.25 pce
Ail 0.5 gousse
Garam masala P
Gingembre P

# TK16 | Salade César au poulet | quotidien | pers | 1-12 | 🥗 | salade cesar, caesar salad, cesar, wrap cesar |  | usa | proteines
Blanc de poulet 120 g
Salade 80 g
Yaourt grec 40 g
Croûtons 20 g
Parmesan 15 g
Citrons 0.25 pce
Ail 0.25 gousse
Moutarde P
Huile d’olive P

# TK17 | Cheesecake au yaourt sans cuisson | dessert | plat:4 | 1-12 | 🍰 | cheesecake japonais, cheesecake japonais au yaourt, japanese cheesecake, yaourt speculoos |  | japon |
Yaourt grec 500 g
Spéculoos 150 g
Fruits rouges 100 g

# TK18 | Banana bread | dessert | plat:8 | 1-12 | 🍌 | cake a la banane, pain a la banane, gateau a la banane |  | usa |
Bananes 3 pce
Farine 200 g
Cassonade 80 g
Beurre 80 g
Œufs 2 pce B
Pépites de chocolat 80 g
Levure chimique P
Cannelle P

# TK19 | Mug cake au chocolat | dessert | pers | 1-12 | 🍫 | mug cake, gateau dans une tasse, gateau au micro ondes |  |  |
Chocolat pâtissier 30 g
Beurre 20 g
Œufs 1 pce
Sucre 15 g
Farine 20 g
Levure chimique P

# TK20 | Croissants-cookies | dessert | plat:6 | 1-12 | 🥐 | crookie, crookies, cookie croissant, croissant cookie |  | france |
Croissants 6 pce
Farine 130 g
Pépites de chocolat 100 g
Beurre 80 g
Cassonade 70 g
Œufs 1 pce B
Levure chimique P

# TK21 | Pancakes céréales | dessert | plat:4 | 1-12 | 🥞 | mini pancakes, pancake cereal, cereal pancakes, pancakes en cereales |  | usa |
Farine 150 g
Lait 20 cl
Œufs 1 pce B
Sucre 20 g
Beurre 15 g
Fruits rouges 100 g
Sirop d’érable P
Levure chimique P

# TK22 | Tablette pistache façon Dubaï | dessert | plat:8 | 1-12 | 🍫 | chocolat dubai, dubai chocolate, chocolat pistache, tablette dubai |  |  |
Chocolat au lait 300 g
Crème de pistache 150 g
Cheveux d’ange 80 g
Beurre 20 g

# TK23 | Pâtes façon soupe à l’oignon | quotidien | pers | 10-3 | 🧅 | french onion pasta, pates a l’oignon, pates soupe a l’oignon |  | france |
Pâtes 90 g
Oignons 1 pce
Comté 30 g
Crème fraîche 3 cl
Beurre 10 g
Bouillon de bœuf P
Thym P
`,_h=`

# BO01 | Expresso | boisson | pers | 1-12 | ☕ | espresso, cafe expresso, cafe espresso, cafe serre, ristretto |  | italie |
Café moulu 7 g
Sucre P

# BO02 | Cappuccino | boisson | pers | 1-12 | ☕ | capuccino, cappucino, capucino, cappuccinos |  | italie |
Café moulu 7 g
Lait 12 cl
Cacao P

# BO03 | Café latte | boisson | pers | 1-12 | ☕ | caffe latte, cafe au lait, cafe creme |  | italie |
Café moulu 7 g
Lait 20 cl

# BO04 | Latte macchiato au caramel | boisson | pers | 1-12 | ☕ | latte macchiato, caramel macchiato, macchiato, latte caramel |  | italie |
Café moulu 7 g
Lait 20 cl
Caramel liquide 10 g

# BO05 | Moka | boisson | pers | 1-12 | ☕ | cafe moka, cafe mocha, mocaccino, cafe chocolat |  | usa |
Café moulu 7 g
Lait 15 cl
Chocolat pâtissier 15 g
Crème chantilly 2 cl

# BO06 | Café glacé | boisson | pers | 1-12 | 🧊 | iced coffee, iced latte, cafe frappe, latte glace, cafe froid |  |  |
Café moulu 10 g
Lait 12 cl
Glaçons 5 pce
Sucre 5 g P

# BO07 | Babyccino | boisson | pers | 1-12 | 🥛 | babycino, babychino, lait mousseux, cappuccino des enfants |  |  |
Lait 12 cl
Guimauves 2 pce
Cacao P

# BO08 | Thé à la menthe | boisson | pers | 1-12 | 🫖 | the menthe, the marocain, the vert a la menthe |  | maroc |
Thé vert 2 g
Menthe 0.2 botte
Sucre 10 g

# BO09 | Matcha latte | boisson | pers | 1-12 | 🍵 | latte matcha, the matcha latte |  | japon |
Thé matcha 2 g
Lait 20 cl
Miel 5 g

# BO10 | Chaï latte | boisson | pers | 1-12 | 🫖 | chai, chai tea, chai tea latte, the chai, latte chai |  | inde |
Thé noir 2 g
Lait 15 cl
Miel 5 g
Cannelle P
Gingembre en poudre P
Cardamome P

# BO11 | Citronnade maison | boisson | pers | 1-12 | 🍋 | citronnade, limonade maison |  |  |
Citrons 0.75 pce
Sucre 12 g
Glaçons 3 pce

# BO12 | Smoothie banane-fraise | boisson | pers | 1-12 | 🍓 | smoothie fraise banane, smoothie banane fraise, smoothie fraise |  |  |
Bananes 0.5 pce
Fraises 80 g
Lait 10 cl
Yaourt nature 0.5 pot
`,ti=[{key:"vegetarien",label:"Végétarien",emoji:"🥕"},{key:"vegan",label:"Vegan",emoji:"🌱"},{key:"pescetarien",label:"Pescétarien",emoji:"🐟"},{key:"sansporc",label:"Sans porc",emoji:"🚫"},{key:"bebe",label:"Bébé",emoji:"🧸"},{key:"reequilibrage",label:"Rééquilibrage",emoji:"⚖️"},{key:"diversification",label:"Diversification",emoji:"🥄"},{key:"sansgluten",label:"Sans gluten",emoji:"🌾"},{key:"lowcarb",label:"Low carb",emoji:"🥩"},{key:"sanslactose",label:"Sans lactose",emoji:"🥛"},{key:"keto",label:"Cétogène",emoji:"🥑"},{key:"grossesse",label:"Grossesse",emoji:"🤰"},{key:"brunch",label:"Brunch",emoji:"🥞"}],an=[{key:"leger",label:"Léger",emoji:"🪶"},{key:"proteines",label:"Riche en protéines",emoji:"💪"},{key:"fibres",label:"Riche en fibres",emoji:"🫘"},{key:"equilibre",label:"Équilibré",emoji:"🍽️"},{key:"sanssucre",label:"Sans sucres ajoutés",emoji:"🍎"},{key:"antiinflammatoire",label:"Anti-inflammatoire",emoji:"🫚"}],ie=t=>new RegExp(`(?:^| )(?:${t})(?: |$)`),Xi=ie("viande|boeuf|veau|porc|agneau|mouton|poulet|dinde|canard|lapin|jambon|lardon|bacon|lard|saucisse|saucisses de [a-z ]+|merguez|chorizo|saucisson|rosette|steak|rumsteck|roti|filet mignon|gigot|epaule d agneau|plat de cote|o a moelle|travers|escalope|cuisse|magret|foie gra|chapon|chair a saucisse|confit de canard|poitrine|chipolata|fond de veau|bouillon de volaille|bouillon de boeuf|gelatine|bourguignon|blanquette|kefta|haut de cuisse|blanc de poulet|blanc de dinde|gyoza"),qh=ie("poisson|saumon|thon|cabillaud|colin|lieu|merlu|sardine|maquereau|truite|crevette|moule|huitre|saint jacque|noix de saint jacque|encornet|calamar|poulpe|anchoi|surimi|crabe|homard|langoustine|haddock|dorade|daurade|bar|sole|tilapia|tarama|nuoc mam|sauce poisson|oeuf de lump"),jh=ie("porc|jambon|jambon cru|lardon|bacon|lard|saucisson|rosette|chorizo|chipolata|saucisse|chair a saucisse|travers|filet mignon|poitrine|rillette|knacki|gelatine|plat de cote de porc|roti de porc|cervela|boudin|andouille|gyoza"),Ph=ie("jambon de dinde|jambon de poulet|saucisse de volaille|merguez"),Sh=ie("lait|creme fraiche|creme liquide|creme chantilly|beurre|fromage|fromage frai|fromage rape|parmesan|mozzarella|comte|emmental|gruyere|chevre|feta|mascarpone|ricotta|reblochon|cheddar|raclette|fondue|yaourt|yaourt nature|yaourt grec|skyr|cottage cheese|petit suisse|ghee|glace a la vanille|pate feuilletee|pate brisee|brioche|croissant|pain de mie|blini|gnocchi|chocolat au lait|lait concentre|creme de marron|biscuit cuillere|lait infantile|lait de croissance"),Ch=ie("lait de coco|lait d amande|lait d avoine|lait de soja|lait de riz|lait sans lactose|creme de coco|creme de soja|creme d avoine|yaourt au soja|yaourt sans lactose|beurre de cacahuete"),Eh=ie("oeuf|mayonnaise"),xh=ie("miel"),kh=ie("saucisse|merguez|chipolata|chair a saucisse|pate|spaghetti|lasagne|cannelloni|coquillette|pate alphabet|vermicelle|farine|pain|baguette|chapelure|semoule|couscou|boulgour|frik|ble|seigle|orge|epeautre|avoine|flocon d avoine|biscuit|biscuit cuillere|brioche|croissant|blini|gnocchi|tortilla|pate a pizza|pate brisee|pate feuilletee|feuille de brick|sauce soja|sauce teriyaki|biere|bouillon|bouillon de legume|bouillon de volaille|bouillon de boeuf|fond de veau|gochujang|pate miso|nouille soba|nouille udon|pain d epice|cereale|cereale infantile|seitan|crouton|speculoo|speculoos|petit beurre|cheveu d ange|cheveux d ange|kadaif|gyoza"),Ah=ie("pate de curry|pate d arachide|pate de noix de palme|pate de datte|nouille de riz|vermicelle de riz|galette de riz|farine de sarrasin|farine de pois chiche|farine de riz|farine de mai|pate sans gluten|pain sans gluten|pate a tartiner"),pu=ie("sucre|sucre vanille|sucre glace|sucre perle|cassonade|miel|sirop|sirop d erable|sirop de liege|confiture|chocolat|chocolat patissier|pepite de chocolat|oeuf en chocolat|ketchup|sauce barbecue|biscuit|bonbon|creme de marron|lait concentre|glace a la vanille|pain d epice|fruit confit|datte|creme chantilly|cereale|pain de mie|pain burger|brioche|confit d oignon|sauce teriyaki|amaretto|rhum|kirsch|compote|speculoo|speculoos|petit beurre|creme de pistache"),hu=ie("compote sans sucre|compote bebe"),Th=[[ie("saumon|maquereau|sardine|hareng|truite|thon frai|anchoi"),2],[ie("lentille|lentille corail|lentille verte|poi chiche|haricot rouge|haricot blanc|haricot noir|flageolet|edamame|feve"),1],[ie("quinoa|riz complet|sarrasin|farine de sarrasin|flocon d avoine|boulgour|riz brun|frik"),1],[ie("epinard|epinard frai|brocoli|chou|chou vert|chou rouge|chou fleur|chou kale|pak choi|tomate|tomate cerise|tomate concassee|courgette|poivron|aubergine|patate douce|butternut|potiron|carotte|betterave|avocat|concombre|salade|poireau|fenouil|artichaut|champignon|haricot vert|petit poi|pousse de soja|oignon rouge|algue nori"),1],[ie("fruit rouge|myrtille|framboise|fraise|cerise|grenade|kiwi|orange|citron|citron vert|mangue|pomme|poire"),1],[ie("ail|persil|coriandre|menthe|basilic|origan|thym|romarin|aneth|ciboulette|herbe de provence"),1],[ie("yaourt|yaourt nature|yaourt grec|skyr|kefir|pate miso"),1],[ie("noix|amande|poudre d amande|noisette|graine de chia|graine de lin|graine de sesame|graine de courge|tahini"),1],[ie("huile d olive|huile de colza|huile de noix"),1],[ie("curcuma|gingembre|curry|garam masala"),1]],Rh=ie("lardon|bacon|lard|jambon|jambon cru|saucisse|saucisses de [a-z ]+|saucisson|rosette|chorizo|merguez|chair a saucisse|poitrine|chipolata|boeuf|veau|agneau|epaule d agneau|gigot|steak|steak hache|viande hachee|rumsteck|roti de boeuf|plat de cote|o a moelle|bourguignon|bœuf a fondue|foie gra|confit de canard|magret|frite|chip|pate feuilletee|pate brisee|pain de mie|pain burger|ketchup|mayonnaise|sauce barbecue|creme fraiche|creme liquide|creme chantilly|fromage rape|cheddar|raclette|reblochon|mascarpone|beurre|huile de tournesol|huile de palme|pate de noix de palme|cube de bouillon|biscuit|glace a la vanille"),Oh=t=>Me(t,Rh)||Me(t,pu,hu)?!1:Th.reduce((r,[s,a])=>r+(Me(t,s)?a:0),0)>=3,Me=(t,e,r)=>t.some(s=>e.test(s)&&!(r&&r.test(s)));function Dh(t){const e=t.map(i=>ce(i.nom)),r=[],s=!Me(e,Xi)&&!Me(e,qh),a=Me(e,Sh,Ch);s&&r.push("vegetarien"),s&&!a&&!Me(e,Eh)&&!Me(e,xh)&&r.push("vegan"),Me(e,Xi)||r.push("pescetarien"),Me(e,jh,Ph)||r.push("sansporc"),Me(e,kh,Ah)||r.push("sansgluten"),a||r.push("sanslactose");const n=Me(e,pu,hu)?[]:["sanssucre"];return Oh(e)&&n.push("antiinflammatoire"),{regimes:r,objectifs:n}}function Fh(t){const e=t.split(/[\s,]+/).filter(Boolean),r=e.find(s=>s.startsWith("age:"));return{regimes:e.filter(s=>ti.some(a=>a.key===s)),objectifs:e.filter(s=>an.some(a=>a.key===s)),age:r?Number(r.slice(4)):null}}function S_(t,e,r){return e.every(s=>t.regimes.includes(s))&&r.every(s=>t.objectifs.includes(s))}function C_(t){return t<=4?"4–6 mois":`${t} mois et +`}function Mh(t){const e=new Set(t.regimes),r=new Set(["bebe","diversification"]);return e.has("vegan")&&["vegetarien","pescetarien","sansporc","sanslactose"].forEach(s=>r.add(s)),e.has("vegetarien")&&["pescetarien","sansporc"].forEach(s=>r.add(s)),e.has("pescetarien")&&r.add("sansporc"),e.has("keto")&&r.add("lowcarb"),r.add("grossesse"),r.add("brunch"),ti.map(s=>s.key).filter(s=>e.has(s)&&!r.has(s))}function E_(t,e={regimes:[],objectifs:[]}){const r=ti.map(i=>i.key).filter(i=>e.regimes.includes(i)&&t.regimes.includes(i)),s=an.map(i=>i.key).filter(i=>e.objectifs.includes(i)&&t.objectifs.includes(i)),a=Mh(t).filter(i=>!r.includes(i)),n=an.map(i=>i.key).filter(i=>t.objectifs.includes(i)&&!s.includes(i)&&i!=="sanssucre"&&(i!=="equilibre"||t.cat!=="bebe"));return[...[...r,...s].map(i=>({key:i,choisi:!0})),...[...a,...n].map(i=>({key:i,choisi:!1}))]}const Lh=[{key:"4-6",label:"4–6 mois",max:6},{key:"6-8",label:"6–8 mois",max:8},{key:"9-11",label:"9–11 mois",max:11},{key:"12+",label:"12 mois et +",max:36}];function x_(t,e){if(!e)return!0;const r=Lh.find(s=>s.key===e);return!!r&&t.age!==null&&t.age<=r.max}const k_=["leger","lowcarb","keto","reequilibrage","antiinflammatoire","grossesse"],Bh=[[ie("reblochon|fromage a raclette|chevre|camembert|brie|roquefort|bleu|munster|maroille|morbier|mont d or|lait cru"),"fromage au lait cru ou à pâte molle"],[ie("jambon cru|rosette|saucisson|rillette|pate de campagne"),"charcuterie crue"],[ie("foie gra"),"foie gras"],[ie("saumon fume|truite fumee|tarama"),"poisson fumé ou cru"],[ie("huitre"),"huîtres crues"],[ie("pousse de soja"),"graines germées crues"]],Zi={Q02:"œufs à peine cuits",D08:"œufs crus",D09:"œufs crus",D24:"œufs peu cuits",SG01:"poisson cru",SG02:"poisson cru",E04:"crevettes cuites servies froides",F13:"viande peu cuite",W04:"vin",FR1:"vin",BE1:"bière",W09:"vin et kirsch"},st="fais bien cuire les œufs, jaune compris",_r="fais cuire la viande à cœur, sans la laisser rosée",eo={MA3:st,TN1:st,TN2:st,TN3:st,Q29:st,SG03:st,Q07:st,F04:st,FR3:_r,F03:_r,W19:_r,F10:_r,F09:"fais cuire le filet à cœur, sans le laisser rosé",TK01:"choisis une mozzarella au lait pasteurisé",TK06:_r,TK10:st,TK14:st,TK19:"laisse cuire 20 secondes de plus, pour que l’œuf soit cuit à cœur",...Object.fromEntries(["BO01","BO02","BO03","BO04","BO05","BO06","BO08","BO09","BO10"].map(t=>[t,"café et thé compris, pas plus de 200 mg de caféine par jour, soit environ deux expressos"])),Q22:"râpe toi-même un comté ou un emmental plutôt qu’un fromage râpé en sachet"},Nh=[[ie("vin blanc|vin rouge|vin"),"remplace le vin par du bouillon"],[ie("biere|biere brune"),"remplace la bière par de l’eau pétillante bien froide"],[ie("rhum"),"sans le rhum"],[ie("kirsch"),"sans le kirsch"],[ie("amaretto"),"sans l’amaretto"],[ie("cidre"),"remplace le cidre par du jus de pomme"]];function Ih(t){if(t.cat==="bebe"||t.cat==="liste")return{ok:!1,note:null};const e=t.ingredients.map(a=>ce(a.nom)),r=Bh.find(([a],n)=>Me(e,a)&&!(t.id==="F09"&&n===1));if(r)return{ok:!1,note:`Pas pendant la grossesse : ${r[1]}.`};if(Zi[t.id])return{ok:!1,note:`Pas pendant la grossesse : ${Zi[t.id]}.`};const s=[...Nh.filter(([a])=>Me(e,a)).map(([,a])=>a),...eo[t.id]?[eo[t.id]]:[]];return{ok:!0,note:s.length?`Enceinte : ${s.join(" ; ")}.`:null}}const $h=new Set(["F04","D01","D02","D04","D11","D18","D19","D21","D27","VG13","VG14","VG15","EQ04","BB07","TK10","TK14","TK18","TK20","TK21","BO02","BO03","BO04","BO09","BO12","Q05","Q40","Q06","Q07","Q28","Q29","Q20","E03","E08","ES1","TN3","KT04","KT07"]),zh=`

# Q01 | 45 | facile
Pèle et hache finement l'oignon, l'ail et les carottes.
Fais-les revenir 5 min dans l'huile d'olive, puis ajoute la viande hachée et laisse-la dorer en l'émiettant.
Verse les tomates concassées et les herbes de Provence, sale, poivre, et laisse mijoter 20 min à feu doux (1 h 30 si tu as le temps, c'est encore meilleur).
& Fais cuire les spaghetti dans une grande casserole d'eau bouillante salée, le temps indiqué sur le paquet.
Égoutte-les, nappe de sauce et sers avec le parmesan râpé.

# Q02 | 20 | facile
Fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
& Fais dorer les lardons à sec dans une poêle.
& Dans un bol, bats les jaunes d'œufs (et un œuf entier) avec la moitié du parmesan et beaucoup de poivre.
Égoutte les pâtes en gardant de l'eau de cuisson ; hors du feu, mélange-les avec les lardons et leur gras, puis avec les œufs, en ajoutant un peu d'eau de cuisson jusqu'à ce que la sauce soit crémeuse.
Sers aussitôt avec le reste de parmesan.

# Q03 | 40 | facile
Préchauffe le four à 200 °C et fais cuire les pâtes dans une casserole d'eau bouillante salée, 2 min de moins qu'indiqué.
& Coupe le jambon en dés.
Dans un saladier, mélange les pâtes égouttées avec le jambon, la crème fraîche, un peu de lait, la muscade, du sel et du poivre.
Verse dans un plat beurré, couvre de fromage râpé et fais gratiner 20 min.

# Q04 | 60 | facile
Fais cuire les pommes de terre épluchées 20 min dans une casserole d'eau salée.
& Dans une poêle, fais revenir l'oignon haché, ajoute la viande hachée et laisse cuire 10 min ; sale et poivre.
& Préchauffe le four à 200 °C.
Égoutte les pommes de terre et écrase-les au presse-purée avec le beurre, le lait chaud et une pointe de muscade.
Étale la viande dans un plat, couvre de purée, parsème de fromage râpé.
Fais gratiner 20 min.

# Q05 | 55 | facile
Préchauffe le four à 180 °C, étale la pâte dans un moule et pique-la à la fourchette.
Fais-la cuire à blanc 15 min.
Fais rissoler les lardons à sec dans une poêle et répartis-les sur la pâte.
Dans un saladier, fouette les œufs avec la crème, le lait, la muscade et un peu de poivre.
Verse sur les lardons et fais cuire 25 à 30 min à 180 °C, jusqu'à ce que la quiche soit prise et dorée.

# Q06 | 20 | facile
Préchauffe le four à 220 °C (ou le gril).
Beurre légèrement les tranches de pain de mie.
Pose une tranche de jambon et du fromage râpé entre deux tranches, puis un peu de fromage sur le dessus.
Pose-les sur une plaque et fais dorer 10 min au four ; sers avec la salade.

# Q07 | 15 | facile
Nettoie et émince les champignons, fais-les sauter 5 min au beurre dans une poêle ; sale et poivre.
Dans un bol, bats les œufs avec la ciboulette ciselée.
Verse-les dans la poêle chaude sur les champignons et laisse prendre à feu moyen en ramenant les bords vers le centre.
Plie l'omelette en deux quand le dessus est encore baveux et sers avec la salade.

# Q08 | 90 | facile
Préchauffe le four à 210 °C.
Frotte le poulet avec le beurre mou, le thym, du sel et du poivre, et glisse quelques gousses d'ail à l'intérieur.
Coupe les pommes de terre en quartiers, mélange-les à l'huile et aux gousses d'ail restantes, et dispose-les autour du poulet.
Fais rôtir environ 1 h 15 en arrosant le poulet de son jus toutes les 20 min.
Laisse reposer 10 min avant de découper.

# Q09 | 30 | facile
Coupe le poulet en morceaux et l'oignon en lamelles.
Dans une sauteuse, fais dorer l'oignon dans l'huile, ajoute le poulet et laisse-le colorer 5 min.
Saupoudre de curry, verse le lait de coco, sale et laisse mijoter 15 min.
& Fais cuire le riz dans une casserole d'eau salée.
Sers le poulet avec le riz.

# Q10 | 50 | facile
Dans une cocotte, fais revenir l'oignon et le poivron émincés dans un peu d'huile.
Ajoute la viande hachée, laisse-la dorer, puis le cumin et le piment.
Verse les tomates concassées, sale, et laisse mijoter 20 min.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Ajoute les haricots rouges et le maïs égouttés, et laisse chauffer 10 min à feu doux.
Sers avec le riz.

# Q11 | 90 | moyen
Dans une sauteuse, prépare une bolognaise : oignon et carottes hachés revenus, viande hachée dorée, tomates concassées, 20 min de mijotage.
Prépare la béchamel : dans une casserole, fais fondre le beurre, ajoute la farine, puis le lait petit à petit en fouettant jusqu'à ce qu'elle épaississe ; sale, poivre, ajoute la muscade.
Préchauffe le four à 180 °C.
Dans un plat, alterne béchamel, feuilles de lasagne et bolognaise, en finissant par la béchamel.
Couvre de fromage râpé et fais cuire 40 min.

# Q12 | 40 | moyen
Fais chauffer le bouillon dans une casserole et garde-le frémissant.
& Dans une poêle, fais sauter les champignons émincés dans un peu de beurre ; réserve.
Dans une sauteuse, fais revenir les échalotes hachées dans la moitié du beurre, ajoute le riz et remue jusqu'à ce qu'il devienne nacré.
Verse le vin blanc et laisse-le s'évaporer.
Ajoute le bouillon louche par louche, en remuant, en attendant qu'il soit absorbé avant la suivante (18 min environ).
Ajoute les champignons à la fin avec le reste du beurre et le parmesan.

# Q13 | 25 | facile
Fais cuire le riz la veille dans une casserole d'eau salée, ou laisse-le bien refroidir.
Dans un wok, fais une omelette fine avec les œufs battus et coupe-la en lanières.
Dans le même wok, fais revenir l'oignon haché dans l'huile, ajoute les petits pois et le jambon en dés.
Ajoute le riz, mélange à feu vif 5 min, puis la sauce soja et l'omelette.

# Q14 | 30 | facile
Préchauffe le four à 200 °C.
Coupe les courgettes en fines rondelles.
Pour chaque papillote, pose sur du papier cuisson des courgettes, un pavé de saumon, une rondelle de citron, de l'aneth, un filet d'huile, du sel et du poivre.
Ferme bien et fais cuire 15 min.
& Fais cuire le riz.
Sers avec le reste du citron.

# Q15 | 40 | facile
Fais cuire les pommes de terre 20 min dans une casserole d'eau salée.
& Coupe le poisson en bâtonnets, sale-les, et passe-les dans la farine, puis dans l'œuf battu, puis dans la chapelure.
Égoutte les pommes de terre et écrase-les au presse-purée avec le beurre et le lait chaud.
Dans une poêle, fais dorer le poisson 3 min de chaque côté dans un peu de beurre ou d'huile.
Sers avec la purée et des quartiers de citron.

# Q16 | 40 | facile
Lave et coupe en morceaux les poireaux, les carottes, les pommes de terre et l'oignon.
Mets-les dans une marmite, couvre d'eau, ajoute le bouillon.
Laisse cuire 25 min à petits bouillons.
Mixe au mixeur plongeant, ajoute la crème fraîche, sale et poivre.

# Q17 | 40 | facile
Épluche le potiron et les pommes de terre et coupe-les en cubes ; émince l'oignon.
Dans une marmite, fais revenir l'oignon, ajoute les légumes, couvre d'eau et ajoute le bouillon.
Laisse cuire 25 min.
Mixe au mixeur plongeant avec la crème, ajoute la muscade, sale et poivre.

# Q18 | 30 | facile
Fais cuire les œufs 10 min (durs) dans une casserole d'eau bouillante, et les haricots verts 8 min dans une autre, d'eau salée ; refroidis-les.
Coupe les tomates en quartiers et le poivron en lamelles.
Dans un grand plat, dispose la salade, les légumes, le thon émietté, les olives et les œufs en quartiers.
Arrose d'une vinaigrette (huile d'olive, vinaigre, sel, poivre).

# Q19 | 20 | facile | ~Au frais 1 h (conseillé)
Verse la semoule dans un saladier, arrose-la du jus de citron, d'huile d'olive et d'un peu d'eau, et laisse gonfler 10 min.
Coupe les tomates et le concombre en petits dés, hache l'oignon rouge, cisèle la menthe et le persil.
Égraine la semoule à la fourchette et mélange avec le reste.
Sale, poivre, et laisse reposer 1 h au frais : la semoule finit de gonfler dans le jus.

# Q20 | 45 | facile
Préchauffe le four à 200 °C et étale la pâte dans un moule.
Badigeonne le fond de moutarde et parsème de fromage râpé.
Couvre de rondelles de tomates bien serrées, sale, poivre, ajoute les herbes et un filet d'huile.
Fais cuire 30 min.

# Q21 | 20 | facile
Coupe le poulet en lanières et fais-le dorer avec les épices tex-mex.
Coupe les tomates en dés et émince la salade.
Réchauffe les tortillas quelques secondes à la poêle.
Tartine-les de fromage frais, garnis de poulet, de salade et de tomates, puis roule-les bien serré.

# Q22 | 25 | facile
Dans une poêle, fais dorer la viande hachée avec les épices tex-mex ; sale.
Coupe les tomates en dés et émince la salade.
Réchauffe les tortillas à la poêle.
Garnis-les de viande, de tomates, de salade, de fromage râpé et d'une cuillère de crème.

# Q23 | 35 | facile
Fais cuire les frites au four ou à la friteuse.
& Coupe les tomates et l'oignon en rondelles.
& Fais cuire les steaks à la poêle 2 à 3 min de chaque côté ; pose le cheddar dessus à la fin pour qu'il fonde.
Toaste les pains, garnis-les de ketchup, de salade, de tomate, d'oignon et du steak.
Sers avec les frites.

# Q24 | 30 | facile
Préchauffe le four à 240 °C.
Étale la pâte sur la plaque et couvre-la de sauce tomate.
Ajoute le jambon, les champignons émincés et la mozzarella en morceaux, l'origan et un filet d'huile d'olive.
Fais cuire 12 à 15 min, jusqu'à ce que le bord soit doré.

# Q25 | 115 | facile
Préchauffe le four à 150 °C ; frotte un plat avec une gousse d'ail coupée, puis beurre-le.
Coupe les pommes de terre en fines rondelles, sans les rincer.
Dans une casserole, mélange le lait et la crème avec l'ail écrasé, la muscade, du sel et du poivre.
Range les pommes de terre dans le plat et couvre-les du mélange, sans fromage.
Fais cuire 1 h 30, jusqu'à ce que les pommes de terre soient fondantes et le dessus doré.

# Q26 | 60 | facile
Fais cuire les endives 15 min au cuit-vapeur ou dans une casserole d'eau, puis presse-les pour enlever l'eau.
Prépare une béchamel dans une casserole : beurre fondu, farine, puis le lait petit à petit en fouettant ; ajoute la muscade, sale, poivre.
Préchauffe le four à 200 °C.
Roule chaque endive dans une tranche de jambon, range-les dans un plat, nappe de béchamel et parsème de fromage râpé.
Fais gratiner 25 min.

# Q27 | 60 | facile
Rince les lentilles sèches sous l'eau froide.
Dans une cocotte, fais revenir l'oignon haché et les lardons, ajoute les carottes en rondelles.
Ajoute les lentilles, le bouquet garni et le bouillon, couvre largement d'eau.
Pique les saucisses et ajoute-les ; laisse cuire 40 min à feu doux.

# Q28 | 60 | facile
Préchauffe le four à 180 °C et huile un moule à cake.
Dans un saladier, mélange la farine et la levure, puis ajoute les œufs, le lait et l'huile, et mélange juste assez pour que la pâte soit lisse.
Ajoute le jambon en dés, les olives et le fromage râpé ; poivre.
Verse dans le moule et fais cuire 45 min (une lame doit ressortir sèche).

# Q29 | 30 | moyen | Repos de la pâte 1 à 2 h
Dans un saladier, mélange la farine de sarrasin avec une pincée de gros sel, un œuf et de l'eau froide petit à petit, pour une pâte fluide.
Laisse reposer la pâte 1 à 2 h (ou une nuit au frais).
Fais chauffer une poêle beurrée et verse une louche de pâte en l'étalant bien.
Quand le dessous est cuit, ajoute du fromage râpé, une tranche de jambon et casse un œuf au centre.
Replie les bords quand le blanc est pris, et sers aussitôt.

# W01 | 120 | moyen
Fais dorer les morceaux de poulet dans un faitout avec l'oignon émincé et le ras el hanout.
Ajoute les tomates concassées, le bouillon et de l'eau, puis les carottes et les navets en tronçons ; laisse cuire 40 min.
Ajoute les courgettes et les pois chiches et poursuis 20 min.
& Fais griller les merguez.
& Prépare la semoule : verse dessus le même volume d'eau bouillante salée avec un filet d'huile, couvre 5 min, puis égraine.
Sers la semoule avec les légumes, le bouillon, le poulet et les merguez.

# W02 | 75 | facile
Dans un tajine ou une cocotte, fais dorer les morceaux de poulet dans un peu d'huile avec les oignons émincés.
Ajoute le gingembre et le curcuma, un verre d'eau, sale peu et poivre.
Couvre et laisse mijoter 40 min.
Ajoute le citron confit en lamelles et les olives, et poursuis 10 min.
& Prépare la semoule selon le paquet et égraine-la à la fourchette.
Sers avec la semoule.

# W03 | 180 | moyen
Mets la viande dans une cocotte, couvre d'eau froide, porte à ébullition 5 min et écume.
Ajoute les carottes, l'oignon, le bouquet garni et le fond de veau, et laisse mijoter 1 h 30 à 2 h à feu doux.
& Vers la fin, fais cuire les champignons avec un peu de beurre et mets le riz à cuire.
Prépare un roux : beurre fondu et farine, puis du bouillon filtré en fouettant, jusqu'à ce que la sauce nappe.
Hors du feu, lie avec la crème, le jaune d'œuf et un filet de citron, ajoute la viande et les légumes, et réchauffe sans faire bouillir.

# W04 | 210 | moyen | ~Marinade 10 h (facultatif)
Si tu as le temps, fais mariner la viande la veille dans un saladier avec le vin rouge, les carottes, l'oignon et le bouquet garni.
Dans une cocotte, fais dorer les lardons, puis la viande égouttée ; saupoudre de farine et remue 1 min.
Mouille avec le vin et le bouillon, ajoute l'ail, les carottes et le bouquet garni, et laisse réduire un peu.
Couvre et laisse mijoter 2 h 30 à feu très doux.
& Vers la fin, fais cuire les pommes de terre dans une casserole d'eau salée.
Ajoute les champignons et les oignons en fin de cuisson, et sers avec les pommes de terre.

# W05 | 240 | facile
Mets le plat de côtes dans une grande marmite, couvre d'eau froide, porte à ébullition et écume.
Ajoute l'oignon, le bouquet garni et le gros sel, et laisse frémir 2 h à 2 h 30.
Ajoute les carottes, les navets et les poireaux ficelés, et poursuis 30 min.
Ajoute les pommes de terre et les os à moelle (bouts salés) pour les 20 dernières minutes.
Sers la viande et les légumes avec un peu de bouillon, du gros sel, de la moutarde et des cornichons.

# W06 | 180 | facile
Fais dorer la viande en morceaux dans une cocotte, puis l'oignon émincé.
Verse le vin blanc et le bouillon, ajoute le thym et le laurier.
Couvre et laisse mijoter 1 h 30 à feu doux.
Ajoute les carottes en rondelles et poursuis 1 h à 1 h 30, jusqu'à ce que la viande soit fondante.

# W07 | 60 | facile
Fais cuire les pommes de terre environ 15 min au cuit-vapeur, épluche-les et coupe-les en rondelles.
& Préchauffe le four à 200 °C.
& Dans une poêle, fais revenir les oignons émincés et les lardons, puis déglace avec un peu de vin blanc.
Dans un plat, alterne pommes de terre et lardons-oignons.
Coupe le reblochon en deux dans l'épaisseur, pose-le croûte vers le haut, et fais cuire environ 20 min.

# W08 | 30 | facile
Fais cuire les pommes de terre en robe des champs 25 min dans une casserole d'eau salée, et garde-les au chaud.
Dispose la charcuterie, les cornichons et la salade sur la table.
Coupe le fromage en tranches et laisse chacun le faire fondre dans son poêlon de l'appareil à raclette.

# W09 | 30 | moyen
Coupe la baguette en cubes avec un peu de croûte sur chacun.
Frotte le caquelon avec l'ail, verse le vin blanc et fais-le chauffer sans bouillir.
Ajoute le fromage râpé petit à petit en remuant en huit, jusqu'à ce qu'il soit fondu et lisse.
Délaye la fécule dans le kirsch, ajoute-la et remue jusqu'à ce que la fondue soit crémeuse.
Pose le caquelon sur le réchaud et trempe le pain avec les piques.

# W10 | 120 | facile
Rince la choucroute et égoutte-la.
Mets-la dans une cocotte avec le lard, les baies de genièvre et le vin blanc ; couvre et laisse cuire 1 h à feu doux.
Ajoute les pommes de terre épluchées et les saucisses de Montbéliard ; poursuis 30 min.
Ajoute les saucisses de Strasbourg pour les 10 dernières minutes, et sers bien chaud avec de la moutarde.

# W11 | 30 | facile
Fais cuire les frites au four ou à la friteuse.
& Gratte et rince les moules, jette celles qui restent ouvertes.
Fais fondre le beurre dans une grande casserole avec les échalotes hachées.
Ajoute les moules et le vin blanc, couvre et fais cuire à feu vif 5 à 7 min en secouant, jusqu'à ce qu'elles s'ouvrent ; jette celles qui restent fermées.
Parsème de persil et sers avec les frites.

# W12 | 70 | moyen
Fais dorer le poulet dans une grande poêle à l'huile d'olive, puis le chorizo, l'oignon, le poivron et les encornets.
Ajoute les tomates râpées, le riz, et remue 2 min.
Verse le bouillon chaud avec le safran, et laisse cuire 15 min sans remuer.
Dispose les crevettes, les moules et les petits pois, couvre et poursuis 10 min.
Laisse reposer 5 min hors du feu avant de servir.

# W13 | 240 | moyen | Trempage 1 nuit
Fais tremper les haricots une nuit dans un grand saladier d'eau froide.
Fais-les précuire 1 h à 1 h 30 dans une marmite d'eau avec le bouquet garni, sans sel, et garde leur jus.
Dans une poêle, fais dorer la poitrine, les saucisses, le confit et l'oignon ; ajoute l'ail et les tomates.
Dans une cassole ou une cocotte, alterne haricots et viandes, et mouille avec le jus des haricots.
Fais cuire environ 2 h au four à 150 °C, en enfonçant plusieurs fois la croûte qui se forme.

# D01 | 30 | facile | ~Repos de la pâte 1 h (conseillé)
Dans un saladier, mélange la farine, le sucre et le sucre vanillé, puis ajoute les œufs.
Verse le lait petit à petit en fouettant pour éviter les grumeaux, puis le beurre fondu, la fleur d'oranger et le rhum.
Laisse reposer la pâte 1 h si tu peux.
Fais cuire les crêpes dans une poêle chaude huilée, 1 min de chaque côté.

# D02 | 30 | facile | ~Repos de la pâte 1 h (conseillé)
Dans un saladier, mélange la farine, la levure, le sucre et le sucre vanillé.
Ajoute les œufs, puis le lait petit à petit, le beurre fondu et la vanille ; laisse reposer 1 h si tu peux.
Fais chauffer le gaufrier et huile-le.
Verse une louche de pâte et fais cuire 3 à 4 min, jusqu'à ce que la gaufre soit dorée.

# D03 | 40 | facile
Préchauffe le four à 180 °C et beurre un moule.
Fais fondre le chocolat avec le beurre au bain-marie (ou au micro-ondes).
Dans un saladier, fouette les œufs avec le sucre et le sucre vanillé, ajoute le chocolat fondu, puis la farine.
Verse dans le moule et fais cuire 20 à 25 min : le cœur doit rester un peu fondant.
`,Uh=`

# D04 | 50 | facile
Préchauffe le four à 180 °C et huile un moule.
Verse le yaourt dans un saladier et garde le pot : il sert de mesure.
Ajoute les œufs, le sucre, le sucre vanillé et la vanille, puis la farine et la levure, et enfin l'huile.
Verse dans le moule et fais cuire 35 min.

# D05 | 30 | facile
Préchauffe le four à 180 °C.
Dans un saladier, mélange le beurre mou avec la cassonade, puis l'œuf et la vanille.
Ajoute la farine et la levure, puis les pépites de chocolat.
Forme des boules, espace-les bien sur une plaque et aplatis-les un peu.
Fais cuire 10 à 12 min : ils durcissent en refroidissant.

# D06 | 45 | facile
Préchauffe le four à 180 °C.
Épluche les pommes, coupe-les en dés et mets-les dans un plat avec la cannelle et le sucre vanillé.
Dans un saladier, sable la farine, la cassonade et le beurre froid du bout des doigts.
Répartis sur les pommes et fais cuire 30 min.

# D07 | 50 | facile
Préchauffe le four à 200 °C et étale la pâte dans un moule.
Épluche les pommes et coupe-les en fines lamelles.
Dispose-les en rosace sur la pâte, saupoudre de sucre, de sucre vanillé et de cannelle, et parsème de petits morceaux de beurre.
Fais cuire 35 min.

# D08 | 30 | facile | Au frais 4 h
Prépare un café fort, laisse-le refroidir et ajoute l'amaretto.
Sépare les blancs des jaunes ; dans un saladier, fouette les jaunes avec le sucre et le sucre vanillé jusqu'à ce qu'ils blanchissent, puis ajoute le mascarpone.
Dans un autre saladier, monte les blancs en neige au fouet électrique et incorpore-les délicatement.
Trempe rapidement les biscuits dans le café et alterne, dans un plat, couches de biscuits et de crème.
Mets au frais au moins 4 h et saupoudre de cacao au moment de servir.

# D09 | 20 | facile | Au frais 3 à 6 h
Fais fondre le chocolat au bain-marie et laisse-le tiédir.
Sépare les blancs des jaunes, et incorpore les jaunes au chocolat.
Dans un saladier, monte les blancs en neige au fouet électrique avec une pincée de sel, en ajoutant le sucre à la fin.
Incorpore les blancs au chocolat délicatement, en soulevant la masse.
Répartis dans des ramequins et mets au frais 3 à 6 h.

# D10 | 50 | facile
Fais blanchir le riz 2 min dans une casserole d'eau bouillante, sans le rincer ; égoutte.
Dans une casserole à fond épais, fais chauffer le lait avec la vanille fendue et la cannelle.
Ajoute le riz et laisse cuire 35 min à feu très doux en remuant souvent.
Ajoute le sucre à la fin, et sers tiède ou froid.

# D11 | 30 | facile
Dans un saladier, mélange la farine, la levure et le sucre.
Ajoute les œufs, puis le lait petit à petit, le beurre fondu et la vanille : la pâte doit être épaisse.
Fais cuire de petites louches de pâte dans une poêle chaude beurrée ; retourne quand des bulles apparaissent.
Sers en pile avec le sirop d'érable.

# D12 | 60 | moyen | ~Au frais 45 min (facultatif)
Dans un saladier, mélange le beurre mou avec le sucre, les œufs (garde-en un pour dorer), la poudre d'amande, l'extrait d'amande amère et le rhum.
Étale un disque de pâte feuilletée sur une plaque couverte de papier cuisson, garnis-le de crème en laissant 2 cm de bord, et cache la fève.
Couvre du second disque et soude bien les bords en appuyant.
Dore au jaune d'œuf, dessine des motifs à la pointe du couteau et fais une petite cheminée ; si tu peux, laisse 45 min au frais.
Fais cuire 30 à 35 min au four à 200 °C.

# D13 | 50 | facile
Préchauffe le four à 180 °C et beurre un plat ; dispose les cerises au fond.
Dans un saladier, fouette les œufs avec le sucre et le sucre vanillé, ajoute la farine, puis le lait et le kirsch.
Verse sur les cerises et fais cuire 35 min.
Sers tiède.

# F01 | 210 | moyen
Préchauffe le four à 180 °C.
Dans un saladier, mélange la chair à saucisse avec les échalotes hachées et quelques marrons écrasés ; farcis le chapon et ferme-le.
Frotte-le de beurre, sale, poivre, et mets-le au four avec un peu de bouillon au fond du plat.
Fais-le rôtir environ 3 h (selon son poids) en l'arrosant souvent.
Ajoute le reste des marrons dans le plat pour les 30 dernières minutes.

# F02 | 90 | moyen | Au frais 2 h
Préchauffe le four à 200 °C.
Biscuit : fouette les œufs avec le sucre jusqu'à ce qu'ils blanchissent, ajoute la farine et le cacao ; étale sur une plaque et fais cuire 8 min.
Roule le biscuit encore chaud dans un torchon humide et laisse refroidir.
Ganache : fais chauffer la moitié de la crème, verse-la sur le chocolat et la vanille, mélange ; monte le reste de crème en chantilly et incorpore.
Déroule le biscuit, étale de la ganache, roule-le, couvre du reste et strie à la fourchette. Au frais 2 h.

# F03 | 90 | moyen
Préchauffe le four à 200 °C.
Pique le gigot de gousses d'ail, frotte-le de beurre, de thym, de romarin, de sel et de poivre, et pose-le dans un plat à rôtir.
Fais-le rôtir environ 15 min par livre, en l'arrosant de son jus.
Dans une casserole, fais réchauffer les flageolets avec un peu de beurre et d'ail.
Laisse reposer le gigot 15 min sous un papier aluminium avant de le découper.

# F04 | 30 | facile
Presse les oranges ou verse le jus, et lave les fruits rouges.
Fais griller le pain et réchauffe les croissants 5 min au four.
Fais dorer le bacon à la poêle, puis cuis les œufs brouillés ou au plat.
Dans une assiette creuse, écrase l'avocat à la fourchette avec un peu de sel et de citron pour les tartines.
Dresse le tout sur la table avec le beurre.

# F05 | 40 | facile
Coupe les carottes et le concombre en bâtonnets et dispose-les avec les tomates cerises autour du houmous ; pour les moins de 5 ans, coupe les tomates cerises en quatre dans la longueur.
Coupe le saucisson et le comté en lamelles ou en dés.
Roule la pâte feuilletée avec un peu de comté, coupe-la en tranches et fais-les cuire 15 min à 200 °C.
Coupe la baguette et dispose les chips dans des bols.

# F06 | 60 | facile
Prépare un gâteau au chocolat : fais fondre le chocolat et le beurre, laisse tiédir, ajoute les œufs battus et fais cuire 25 min à 180 °C.
Laisse-le refroidir et plante les bougies.
Dispose les bonbons, les chips, le raisin et les jus de fruits dans des bols et des verres.
Pour les moins de 5 ans, coupe les grains de raisin en quatre dans la longueur et évite les bonbons durs et ronds.

# E01 | 10 | facile
Sors le foie gras du réfrigérateur 10 min avant.
Fais griller légèrement les tranches de pain d'épices.
Coupe le foie gras en tranches avec un couteau trempé dans l'eau chaude.
Sers avec le confit d'oignons et un peu de fleur de sel.

# E02 | 20 | moyen
Ouvre les huîtres avec un couteau à huîtres et un gant, en glissant la lame près de la charnière.
Jette la première eau, elles en referont.
Prépare un vinaigre à l'échalote : échalotes très finement hachées dans le vinaigre.
Sers sur de la glace pilée avec les citrons, le vinaigre et le pain de seigle beurré.

# E03 | 15 | facile
Fais tiédir les blinis quelques minutes au four.
Dans un bol, mélange la crème fraîche avec un peu de jus de citron et d'aneth ciselé.
Garnis chaque blini d'une cuillère de crème et d'un morceau de saumon fumé.
Décore d'aneth et sers.

# E04 | 20 | facile
Dans un bol, écrase l'avocat à la fourchette avec le jus du citron vert, du sel et du poivre.
Coupe les tomates cerises en quatre et décortique les crevettes.
Dans des verrines, mets l'avocat, puis les tomates, un peu de crème et les crevettes.
Parsème de ciboulette et garde au frais jusqu'au service.

# E05 | 25 | facile
Coupe le pain de mie en carrés ou en ronds et fais-les légèrement griller.
Tartine-en la moitié de fromage frais et ajoute du saumon fumé, des rondelles de concombre et de la ciboulette.
Tartine les autres de tarama.
Garde au frais jusqu'au service.

# E06 | 50 | moyen
Préchauffe le four à 200 °C.
Dans une casserole, fais chauffer le lait, un peu d'eau, le beurre et une pincée de sel ; ajoute la farine d'un coup et remue jusqu'à ce que la pâte se détache.
Hors du feu, ajoute les œufs un à un, puis le comté râpé (garde-en un peu pour le dessus) et la muscade.
Forme de petites boules sur une plaque, parsème de comté.
Fais cuire 25 min sans ouvrir le four.

# E07 | 30 | facile
Préchauffe le four à 200 °C.
Coupe la pâte en bandes, badigeonne-les d'un peu de moutarde.
Enroule chaque saucisse coupée en tronçons dans une bande de pâte.
Pose-les sur une plaque, dore au jaune d'œuf et fais cuire 15 à 20 min au four.

# E08 | 25 | facile
Fais cuire les œufs 10 min dans une casserole d'eau bouillante, refroidis-les et écale-les.
Coupe-les en deux, retire les jaunes.
Dans un bol, écrase la moitié des jaunes avec la mayonnaise, sale, poivre, et garnis les blancs.
Émiette le reste des jaunes par-dessus, parsème de persil et sers sur la salade.

# E09 | 35 | facile
Dans une casserole, fais revenir l'oignon émincé dans le beurre.
Ajoute les marrons et le bouillon, couvre d'eau et laisse cuire 20 min.
Mixe au mixeur plongeant avec la crème liquide, sale et poivre.

# E10 | 20 | facile
Préchauffe le four en position gril.
Coupe la baguette en tranches, pose une rondelle de chèvre sur chacune et un filet de miel.
Fais gratiner 5 min.
Sers sur la salade assaisonnée (huile d'olive, vinaigre) avec les noix.

# E11 | 40 | facile
Préchauffe le four à 200 °C.
Retire les pieds des champignons et hache-les avec l'échalote, l'ail et le persil.
Dans un saladier, mélange-les avec la chair à saucisse, sale et poivre.
Garnis les têtes de champignons, range-les dans un plat, parsème de chapelure et de fromage, arrose d'un filet d'huile.
Fais cuire 25 min au four.

# Q30 | 45 | facile
Préchauffe le four à 180 °C.
Coupe les courgettes en rondelles et fais-les revenir 10 min à la poêle avec l'ail ; égoutte-les bien.
Dans un saladier, fouette les œufs avec la crème, la moitié du fromage, du sel et du poivre.
Mets les courgettes dans un plat, verse le mélange et couvre du reste du fromage.
Fais cuire 25 min.

# Q31 | 20 | facile
Fais dorer les lardons et l'oignon émincé dans une poêle.
Ajoute les gnocchis et fais-les dorer 5 min.
Verse la crème, mélange et laisse chauffer 2 min.
Parsème de fromage râpé et sers.

# Q32 | 30 | facile
Dans une cocotte, fais revenir l'oignon, l'ail et le gingembre hachés avec le curry.
Ajoute les lentilles rincées, les tomates concassées, le lait de coco et un peu d'eau.
Laisse cuire 15 à 20 min en remuant, jusqu'à ce que les lentilles soient fondantes ; sale.
& Fais cuire le riz dans une casserole d'eau salée.
Sers avec le riz.

# Q33 | 40 | facile
Coupe les pommes de terre en frites et fais-les cuire au four (ou utilise des frites).
Coupe le poulet en morceaux, sale-les.
Passe-les dans la farine, puis l'œuf battu, puis la chapelure.
Fais-les dorer dans un fond d'huile 3 min de chaque côté, ou 15 min au four à 200 °C avec un filet d'huile.

# Q34 | 25 | facile
Fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
& Coupe le saumon en dés et fais-le cuire 3 min à la poêle.
& Ajoute la crème, le zeste et un peu de jus de citron, l'aneth, du sel et du poivre.
Mélange la sauce avec les pâtes égouttées, directement dans la poêle.

# Q35 | 70 | facile
Coupe les courgettes, les aubergines, les poivrons et les tomates en dés ; émince l'oignon et l'ail.
Dans une cocotte, fais revenir l'oignon dans l'huile d'olive, puis les poivrons et les aubergines 10 min.
Ajoute les courgettes, les tomates, l'ail et les herbes ; sale et poivre.
Couvre et laisse mijoter 40 min à feu doux.

# Q36 | 25 | facile
Fais cuire les pâtes dans une casserole d'eau bouillante salée, rince-les à l'eau froide et égoutte-les.
& Coupe les tomates cerises en deux, la mozzarella et le jambon en dés.
Dans un saladier, mélange le tout avec le maïs, le basilic, l'huile d'olive et le vinaigre ; sale et poivre.
Garde au frais jusqu'au repas.

# Q37 | 15 | facile
Fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
& Coupe les tomates cerises en deux.
Dans un saladier, mélange les pâtes égouttées avec le pesto et un peu d'eau de cuisson.
Ajoute les tomates et le parmesan.

# Q38 | 30 | facile
Fais cuire le riz dans une casserole d'eau salée.
& Dans une poêle, fais dorer les escalopes 3 min de chaque côté ; sale, poivre et réserve.
Dans la même poêle, fais revenir l'oignon et les champignons émincés.
Ajoute la crème, remets les escalopes et laisse mijoter 5 min.

# Q39 | 50 | facile
Fais cuire le chou-fleur en bouquets 10 min dans une casserole d'eau salée ; égoutte bien.
Prépare une béchamel dans une casserole : beurre fondu, farine, puis le lait en fouettant ; ajoute la muscade, sale, poivre.
Préchauffe le four à 200 °C.
Mets le chou-fleur dans un plat, nappe de béchamel, couvre de fromage râpé.
Fais gratiner 25 min.

# Q40 | 55 | facile
Préchauffe le four à 180 °C et étale la pâte dans un moule.
Émince les poireaux et fais-les fondre 15 min dans une poêle avec le beurre.
Dans un saladier, fouette les œufs avec la crème, le fromage, du sel et du poivre ; ajoute les poireaux.
Verse sur la pâte et fais cuire 35 min.

# Q41 | 25 | facile
Préchauffe le four à 200 °C.
Coupe la pâte en fines bandes et enroule-les autour des saucisses comme des bandelettes, en laissant un espace pour le visage.
Pose-les sur une plaque et fais cuire 15 min au four.
Dessine les yeux avec un peu de moutarde ou de ketchup.

# Q42 | 75 | facile
Préchauffe le four à 180 °C.
Coupe un chapeau à chaque tomate et vide-les ; sale l'intérieur et retourne-les pour qu'elles s'égouttent.
Dans un saladier, mélange la chair à saucisse, la viande hachée, l'oignon, l'ail, le persil, l'œuf et la chapelure ; ajoute les herbes.
Farcis les tomates, pose le chapeau, et mets le riz cru au fond d'un plat avec un peu d'eau et la pulpe des tomates.
Arrose d'huile d'olive et fais cuire 50 min.

# Q43 | 60 | facile
Préchauffe le four à 180 °C et fais cuire le riz 10 min dans une casserole d'eau salée.
& Dans une poêle, fais revenir l'oignon et l'ail, puis la viande hachée avec le paprika.
& Coupe le haut des poivrons et épépine-les.
Dans un saladier, mélange la viande avec le riz et la moitié du coulis, et farcis les poivrons.
Mets-les dans un plat avec le reste du coulis, parsème de fromage et fais cuire 35 min.

# Q44 | 60 | facile
Préchauffe le four à 180 °C et fais cuire le riz 10 min dans une casserole d'eau salée.
& Coupe les courgettes en deux et creuse-les ; hache la chair.
Dans un saladier, mélange la chair à saucisse, la chair des courgettes, l'oignon, l'ail, le riz, l'œuf et le thym.
Garnis les courgettes, range-les dans un plat, parsème de chapelure et de fromage, arrose d'huile.
Fais cuire 35 min au four.

# Q45 | 75 | facile
Fais cuire les pommes de terre 40 min au four à 200 °C (ou 20 min dans une casserole d'eau).
& Dans une poêle, fais revenir l'oignon et la viande hachée ; sale et poivre.
Coupe un chapeau à chaque pomme de terre et creuse-les ; dans un saladier, écrase la chair à la fourchette avec le beurre, la crème et la viande.
Remplis les pommes de terre, pose-les dans un plat, couvre de fromage et fais gratiner 15 min ; parsème de persil.

# Q46 | 70 | facile
Préchauffe le four à 200 °C.
Coupe les aubergines en deux, quadrille la chair, pose-les sur une plaque, arrose d'huile et fais-les cuire 25 min au four.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Dans une poêle, fais revenir l'oignon, l'ail, la viande et le cumin ; ajoute les tomates en dés et le riz cuit.
Creuse un peu les aubergines, mélange leur chair à la farce et garnis-les.
Parsème de fromage et fais gratiner 20 min.

# Q47 | 80 | moyen
Dans une sauteuse, fais revenir l'oignon et l'ail, ajoute la viande hachée puis les tomates ; laisse mijoter 15 min.
Prépare une béchamel dans une casserole : beurre fondu, farine, puis le lait en fouettant ; muscade, sel, poivre.
Préchauffe le four à 180 °C.
Garnis les cannellonis de farce et range-les dans un plat nappé d'un peu de béchamel.
Couvre du reste de béchamel et du fromage, et fais cuire 35 min.
`,Vh=`

# W14 | 70 | facile
Fais dorer les cuisses de poulet dans une cocotte avec un filet d'huile ; réserve.
Fais revenir les oignons, les poivrons en lanières, l'ail et le chorizo en rondelles.
Ajoute les tomates en morceaux et le piment, remets le poulet, sale et poivre.
Couvre et laisse mijoter 45 min.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# W15 | 60 | facile
Pique les saucisses et fais-les blanchir 10 min dans une casserole d'eau bouillante ; coupe-les en rondelles.
Fais-les dorer dans une cocotte, puis ajoute les oignons émincés, l'ail et le gingembre râpés.
Ajoute les tomates en dés et le piment, et laisse mijoter 30 min à couvert.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# W16 | 60 | facile
Fais dorer les cuisses de poulet dans une cocotte ; réserve.
Fais revenir les échalotes et les champignons émincés.
Déglace au vin blanc, remets le poulet, couvre et laisse cuire 35 min à feu doux.
& Vers la fin, fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
Ajoute la crème, sale, poivre et laisse épaissir 5 min.
Sers avec les pâtes.

# W17 | 60 | facile
Épluche les pommes de terre, coupe-les en morceaux et fais-les cuire 20 min dans une casserole d'eau salée.
& Préchauffe le four à 200 °C ; fais réchauffer le confit dans une poêle, retire la peau et les os, effiloche la viande.
& Dans la même poêle, fais revenir 3 à 5 min les échalotes hachées dans un peu de graisse de canard, et mélange-les à la viande.
Égoutte les pommes de terre et écrase-les au presse-purée avec le lait chaud et le beurre.
Mets le canard dans un plat, couvre de purée, parsème de chapelure et fais gratiner 20 min.

# W18 | 75 | facile
Émince finement les oignons et fais-les fondre 30 min dans une cocotte avec le beurre, à feu doux, jusqu'à ce qu'ils soient bien dorés.
Saupoudre de farine, mélange, puis verse le vin blanc et le bouillon.
Laisse cuire 20 min, sale et poivre.
Verse dans des bols allant au four, pose une tranche de pain grillé et couvre de fromage râpé.
Fais gratiner sous le gril 5 min.

# W19 | 60 | facile
Sors le rôti du réfrigérateur 30 min avant et préchauffe le four à 220 °C.
Lave les pommes de terre et mets-les dans le plat avec l'ail en chemise, le thym et un peu de beurre.
Pose le rôti au milieu, frotte-le de beurre, sale et poivre.
Fais cuire 30 à 40 min selon la cuisson voulue, en remuant les pommes de terre à mi-cuisson.
Laisse reposer le rôti 10 min sous un papier aluminium avant de le trancher.

# W20 | 80 | moyen
Préchauffe le four à 180 °C.
Évide les tomates, coupe les courgettes en deux et creuse-les, coupe les poivrons en deux ; garde la chair des légumes.
Hache la chair avec l'oignon et l'ail, et fais-la revenir 10 min dans une poêle.
Dans un saladier, mélange-la avec la chair à saucisse, le jambon haché, le parmesan, l'œuf, le persil et le thym.
Garnis les légumes, range-les dans un plat, parsème de chapelure, arrose d'huile d'olive et fais cuire 50 min au four.

# W21 | 120 | moyen
Fais blanchir les feuilles du chou 5 min dans une grande casserole d'eau bouillante salée et égoutte-les.
Dans un bol, trempe le pain de mie dans le lait et essore-le.
Dans un saladier, mélange la chair à saucisse, la viande hachée, le pain, l'œuf, l'oignon, l'ail et le persil ; sale et poivre.
Tapisse un grand bol de feuilles, alterne farce et feuilles, et referme avec de grandes feuilles ; ficelle.
Mets dans une cocotte avec les lardons, les carottes, le thym, le laurier et le bouillon, et laisse cuire 1 h 30 à couvert.

# F07 | 240 | moyen
Préchauffe le four à 180 °C.
Trempe le pain de mie dans le lait et essore-le ; mélange-le avec la chair à saucisse, les échalotes, l'œuf, le persil et quelques marrons écrasés.
Farcis la dinde et ferme-la, frotte-la de beurre, sale et poivre.
Mets-la au four avec un peu de bouillon et fais-la rôtir environ 3 h (selon son poids) en l'arrosant souvent.
Ajoute les pommes de terre et le reste des marrons autour pour la dernière heure.

# F08 | 60 | moyen
Préchauffe le four à 200 °C.
Fais tomber les épinards à la poêle, égoutte-les bien et mélange-les avec un peu de crème, l'aneth et le zeste de citron.
Étale une pâte feuilletée, pose le saumon, couvre d'épinards.
Recouvre de la seconde pâte, soude les bords, dore au jaune d'œuf et perce une petite cheminée.
Fais cuire 35 min et sers avec des quartiers de citron.

# F09 | 60 | moyen
Préchauffe le four à 200 °C.
Dans une poêle, fais dorer le filet mignon sur toutes les faces et laisse-le tiédir ; badigeonne-le de moutarde.
Hache les champignons et fais-les revenir dans la même poêle jusqu'à ce qu'ils n'aient plus d'eau.
Étale la pâte, couvre-la de jambon cru et de champignons, pose le filet, enroule et pose le tout sur une plaque.
Dore au jaune d'œuf et fais cuire 30 min au four ; laisse reposer 5 min avant de trancher.

# F10 | 40 | facile
Coupe les pommes de terre en dés et fais-les sauter 25 min avec l'ail et le persil.
Quadrille la peau des magrets sans couper la chair.
Fais-les cuire côté peau 8 min à feu moyen en retirant la graisse, puis 3 min côté chair.
Ajoute le miel, arrose les magrets 1 min, puis laisse-les reposer 5 min avant de les trancher.

# F11 | 30 | moyen
Émince les poireaux et les échalotes et fais-les fondre 15 min dans le beurre.
Déglace au vin blanc, ajoute la crème, sale et poivre.
Saisis les noix de Saint-Jacques 1 min de chaque côté dans une poêle très chaude beurrée.
Dispose la fondue de poireaux dans les coquilles, pose les noix dessus et nappe de sauce.

# F12 | 300 | facile
Préchauffe le four à 150 °C.
Frotte l'épaule d'agneau d'ail, de romarin, de thym, de sel et de poivre.
Mets-la dans une cocotte avec les carottes et les oignons coupés et le vin blanc.
Couvre et fais cuire 4 à 5 h en l'arrosant de temps en temps : la viande doit se détacher à la cuillère.

# F13 | 30 | facile
Coupe le bœuf en cubes et garde-le au frais jusqu'au repas.
Fais cuire les pommes de terre dans une casserole d'eau salée et prépare la salade.
Dispose la mayonnaise, les cornichons et des sauces dans des bols.
Fais chauffer l'huile dans le caquelon sur le feu, puis pose-le sur le réchaud, bien stable : chacun fait cuire sa viande à sa pique, et la mange avec une autre fourchette.

# F14 | 240 | moyen
Préchauffe le four à 180 °C.
Trempe le pain de mie dans le lait et essore-le ; mélange-le avec la chair à saucisse, les échalotes, l'œuf, le persil et le thym.
Ajoute une pomme en dés, farcis la dinde et ferme-la.
Frotte-la de beurre, sale, poivre et fais-la rôtir environ 3 h avec le cidre au fond du plat, en l'arrosant souvent.
Ajoute les pommes restantes en quartiers pour les 45 dernières minutes.

# D14 | 30 | facile | Au frais 4 h
Dans un saladier, fouette le mascarpone avec la crème de marrons.
Dans une petite casserole, fais fondre le chocolat avec un peu de lait.
Trempe rapidement les biscuits dans le lait versé dans une assiette creuse, et range-les en ligne dans un moule à cake tapissé de film.
Alterne crème et biscuits, termine par des biscuits et mets au frais au moins 4 h.
Démoule et nappe de chocolat fondu.

# D15 | 30 | facile | Au frais 2 h
Fais chauffer la crème dans une casserole et verse-la sur le chocolat en morceaux, dans un saladier ; mélange jusqu'à ce que ce soit lisse.
Ajoute le beurre et mets au frais 2 h.
Forme des petites boules entre tes mains.
Roule-les dans le cacao et garde-les au frais.

# D16 | 75 | facile | ~Repos 24 h (facultatif)
Préchauffe le four à 160 °C et beurre un moule à cake.
Dans une casserole, fais tiédir le lait avec le miel et la cassonade jusqu'à ce qu'ils fondent.
Dans un saladier, mélange la farine, la levure, le quatre-épices et la cannelle, puis ajoute le lait au miel et les œufs.
Verse dans le moule et fais cuire environ 1 h.
Il est encore meilleur le lendemain : emballe-le et attends 24 h si tu peux.

# D17 | 40 | facile
Dans un saladier, mélange le beurre mou avec le sucre, le sucre vanillé et la cannelle, puis l'œuf.
Ajoute la farine, forme une boule et mets-la au frais 30 min.
Préchauffe le four à 180 °C.
Étale la pâte au rouleau, découpe des formes à l'emporte-pièce et pose-les sur une plaque couverte de papier cuisson.
Fais cuire 10 à 12 min au four, jusqu'à ce que les bords soient dorés.

# D18 | 10 | facile
Dans une casserole, fais chauffer le lait avec la cannelle sans le faire bouillir.
Ajoute le chocolat en morceaux et fouette jusqu'à ce qu'il fonde.
Verse dans les tasses et ajoute la chantilly.

# D19 | 75 | moyen | Pousses 2 h 15
Dans un bol, délaye la levure dans le lait tiède.
Dans un grand saladier, mélange la farine, le sucre, les œufs (garde-en un pour dorer), la fleur d'oranger et la levure, puis pétris en ajoutant le beurre mou petit à petit.
Laisse lever 1 h 30, jusqu'à ce que la pâte double de volume.
Forme une couronne sur une plaque couverte de papier cuisson, cache la fève, et laisse encore lever 45 min.
Dore à l'œuf, parsème de sucre perlé et de fruits confits, et fais cuire 25 min au four à 180 °C.

# D20 | 60 | moyen
Dans un saladier, mélange le beurre mou avec le sucre, la poudre d'amande et un œuf.
Étale un disque de pâte sur une plaque couverte de papier cuisson, garnis-le de crème, de poires en lamelles et de chocolat en morceaux, et cache la fève.
Couvre du second disque et soude bien les bords.
Dore au jaune d'œuf, dessine des motifs à la pointe du couteau.
Fais cuire 35 min au four à 200 °C.

# D28 | 60 | moyen
Dans un saladier, mélange le beurre mou avec le sucre, la poudre d'amande, la cannelle et un œuf.
Étale un disque de pâte sur une plaque couverte de papier cuisson, garnis-le de crème et de pommes en fines lamelles, et cache la fève.
Couvre du second disque et soude bien les bords.
Dore au jaune d'œuf, dessine des motifs à la pointe du couteau.
Fais cuire 35 min au four à 200 °C.

# D21 | 20 | facile
Épluche l'ananas, la mangue et les kiwis et coupe-les en dés.
Épluche les clémentines et sépare les quartiers.
Dans un saladier, mélange les fruits avec la pulpe des fruits de la passion et le sucre vanillé.
Garde au frais jusqu'au service.

# D22 | 60 | moyen
Préchauffe le four à 200 °C.
Dans une casserole, fais bouillir de l'eau avec le beurre, le sucre et une pincée de sel ; ajoute la farine d'un coup et remue jusqu'à ce que la pâte se détache.
Hors du feu, ajoute les œufs un à un, jusqu'à ce que la pâte soit souple et garde sa forme, puis forme des petites boules sur une plaque.
Fais cuire 25 min sans ouvrir le four et laisse refroidir.
Dans une petite casserole, fais fondre le chocolat dans la crème chaude ; coupe les choux, garnis-les de glace et nappe de sauce.

# D23 | 50 | moyen | Repos de la pâte 1 h
Dans un saladier, mélange la farine, le sucre et la levure, puis les œufs, le beurre fondu et la fleur d'oranger.
Laisse reposer la pâte 1 h au frais.
Étale-la finement au rouleau et découpe des losanges, fends-les au centre.
Fais-les frire quelques secondes de chaque côté dans une grande casserole d'huile chaude et égoutte-les sur du papier absorbant.
Saupoudre de sucre glace.

# D24 | 25 | facile
Préchauffe le four à 200 °C et beurre des ramequins.
Fais fondre le chocolat avec le beurre au bain-marie (ou au micro-ondes).
Dans un saladier, fouette les œufs avec le sucre, ajoute le chocolat, puis la farine.
Verse dans les ramequins et fais cuire 8 à 10 min : le cœur doit rester coulant.
Démoule et sers tout de suite.

# D25 | 40 | facile | Au frais 6 h
Lave et équeute les fraises ; coupe-en la moitié en morceaux.
Dans un saladier, fouette le mascarpone avec la crème, le sucre et le sucre vanillé jusqu'à ce que ce soit ferme.
Trempe rapidement les biscuits dans un sirop refroidi (eau et sucre) versé dans une assiette creuse, et tapisse-en un moule à charlotte.
Alterne crème et fraises, termine par des biscuits.
Mets au frais au moins 6 h, démoule et décore avec les fraises entières.

# D26 | 45 | facile
Préchauffe le four à 180 °C et beurre un moule en couronne.
Fais fondre le chocolat avec le beurre au bain-marie (ou au micro-ondes).
Dans un saladier, fouette les œufs avec le sucre, ajoute le chocolat puis la farine.
Verse dans le moule et fais cuire 25 min.
Laisse refroidir et dépose les œufs en chocolat au centre, comme dans un nid.

# D27 | 35 | facile
Préchauffe le four à 180 °C.
Dans un saladier, mélange la farine, le sucre, le cacao et la levure.
Ajoute les œufs, le lait et le beurre fondu, puis les pépites de chocolat.
Remplis des caissettes aux deux tiers et fais cuire 20 min.

# MA1 | 120 | moyen | ~Trempage 1 nuit (pois chiches secs)
Dans une grande marmite, fais revenir l'agneau en petits morceaux avec l'oignon, le céleri, la coriandre, le persil, le gingembre, le curcuma et la cannelle.
Ajoute les tomates, les lentilles et environ 2 l d'eau, et laisse mijoter 1 h.
Ajoute les pois chiches (en fin de cuisson s'ils sont en conserve), puis les vermicelles 10 min.
Dans un bol, délaye la farine dans un peu d'eau froide (la tadouira) et verse-la en remuant pour épaissir la soupe.
Sers avec un filet de citron.

# MA2 | 120 | moyen
Dans une cocotte, fais mijoter les cuisses de poulet 30 à 45 min avec les oignons, le safran, le gingembre, la cannelle et un peu d'eau, puis effiloche la viande.
Fais réduire la sauce dans la cocotte, ajoute les œufs battus et remue jusqu'à ce qu'ils prennent ; ajoute le persil et la coriandre.
Fais griller les amandes à sec dans une poêle et mixe-les grossièrement au mixeur avec un peu de sucre glace et de cannelle.
Préchauffe le four à 180 °C ; superpose des feuilles de brick beurrées dans un moule, garnis de poulet, d'œufs et d'amandes, et referme.
Fais cuire 25 à 35 min, puis saupoudre de sucre glace et de cannelle.

# MA3 | 40 | facile
Dans un saladier, mélange la viande avec la moitié de l'oignon, la coriandre, le cumin et le paprika ; forme de petites boulettes.
Fais revenir le reste de l'oignon dans un tajine ou une poêle, ajoute les tomates et les épices.
Ajoute les boulettes et laisse mijoter 20 min à couvert.
Casse les œufs dessus et laisse cuire 5 min, jusqu'à ce que les blancs soient pris.
Sers avec la baguette.

# DZ1 | 80 | facile
Coupe l'agneau en petits morceaux et fais-le revenir avec l'oignon, le paprika et la cannelle.
Ajoute les tomates, les pois chiches et 1,5 l d'eau, et laisse cuire 45 min.
Ajoute le frik et laisse cuire 20 min en remuant de temps en temps.
Parsème de coriandre et de menthe ciselées.

# DZ2 | 40 | facile | ~Trempage 1 nuit (haricots secs)
Avec des haricots en conserve, égoutte-les ; avec des secs, fais-les tremper une nuit dans un saladier d'eau puis cuire 1 h à 1 h 30 avant.
Dans une cocotte, fais revenir l'oignon et l'ail dans l'huile d'olive avec le cumin et le paprika.
Ajoute les tomates et les haricots, avec un verre d'eau.
Laisse mijoter 25 min, sale et poivre.
Sers avec la baguette.

# DZ3 | 40 | facile
Dans une poêle, fais revenir l'oignon et la viande hachée ; sale, poivre et laisse tiédir.
Verse dans un saladier et ajoute le persil, le fromage et un œuf battu.
Roule un peu de farce dans chaque feuille de brick en cigare, en rabattant les côtés.
Fais-les dorer dans une poêle d'huile chaude et égoutte-les sur du papier absorbant.

# DZ4 | 70 | moyen
Fais cuire le riz 10 min dans une casserole d'eau salée.
& Coupe les courgettes en tronçons et creuse-les.
Dans un saladier, mélange la viande avec le riz, l'oignon, l'ail, le persil, la cannelle et un œuf ; farcis les courgettes.
Mets-les dans une cocotte avec les pois chiches, un filet d'huile d'olive et un peu d'eau.
Laisse mijoter 40 min à couvert.

# TN1 | 20 | facile
Dans un bol, émiette le thon et mélange-le avec les câpres et le persil.
Pose une feuille de brick, mets un peu de thon au centre et casse un œuf dessus.
Replie la feuille en deux et fais-la dorer 1 min de chaque côté dans une poêle d'huile chaude : le jaune reste coulant (fais-la cuire plus longtemps pour les petits et pendant la grossesse).
Égoutte et sers avec des quartiers de citron.

# TN2 | 30 | facile
Dans une grande poêle, fais dorer les merguez en rondelles et réserve.
Dans la même poêle, fais revenir les poivrons en lanières et l'ail, ajoute les tomates, l'harissa et le cumin, et laisse mijoter 10 min.
Remets les merguez, casse les œufs dessus.
Couvre et laisse cuire 5 min, jusqu'à ce que les blancs soient pris.
Sers avec la baguette.

# TN3 | 30 | facile
Dans une grande poêle, fais revenir l'oignon et les poivrons en lanières dans l'huile pendant 10 min.
Ajoute l'ail, les tomates en dés, le cumin et l'harissa ; laisse mijoter 15 min.
Creuse des petits puits et casse un œuf dans chacun.
Couvre et laisse cuire 5 min.

# FR1 | 150 | moyen | ~Marinade 12 h (facultatif)
Si tu as le temps, fais mariner le poulet la veille dans un saladier avec le vin rouge, les carottes, les oignons et le bouquet garni.
Dans une cocotte en fonte, fais dorer les lardons, puis le poulet égoutté dans le beurre ; saupoudre de farine.
Mouille avec le vin rouge, ajoute les légumes et le bouquet garni.
Couvre et fais cuire environ 1 h 30 au four à 160 °C.
Ajoute les champignons et poursuis 30 min.

# FR2 | 100 | facile
Coupe l'agneau en morceaux et fais-les dorer dans une cocotte ; saupoudre de farine.
Ajoute les oignons, couvre d'eau, ajoute le bouquet garni et laisse cuire 45 min.
Ajoute les carottes, les navets et les pommes de terre en morceaux, et laisse cuire 30 min.
Ajoute les petits pois 10 min avant la fin.

# FR3 | 25 | facile
Fais cuire les frites au four ou à la friteuse.
& Sors les steaks un peu avant, sale-les juste avant la cuisson.
Saisis-les dans une poêle très chaude 2 à 3 min de chaque côté selon la cuisson voulue.
Laisse-les reposer 2 min et sers avec les frites, la salade et la moutarde.

# BE1 | 210 | facile
Émince beaucoup d'oignons et fais-les suer doucement ; réserve.
Fais dorer le bœuf en morceaux dans la cocotte.
Remets les oignons, mouille avec la bière brune, ajoute la cassonade, le thym et le laurier.
Tartine le pain d'épices de moutarde et pose-le sur le dessus : il fond et épaissit la sauce.
Laisse mijoter au moins 3 h à feu très doux (ou au four à 150 °C), et sers avec les frites.
`,Hh=`

# BE2 | 60 | facile
Coupe les poireaux, les carottes et le céleri en fines lanières et les pommes de terre en dés.
Dans une cocotte, fais-les revenir quelques minutes, puis couvre de bouillon et laisse cuire 15 min.
Ajoute le poulet en morceaux et laisse pocher 15 min.
Dans un bol, fouette la crème avec un jaune d'œuf, verse-la hors du feu en remuant et réchauffe sans faire bouillir ; sale et poivre.

# BE3 | 60 | facile
Dans un saladier, mélange la viande avec l'œuf, la chapelure, sale et poivre ; forme de grosses boulettes.
Fais-les dorer dans une cocotte ; réserve.
Dans la même cocotte, fais fondre les oignons émincés, ajoute le sirop de Liège, la cassonade, un trait de vinaigre, le bouillon, les baies de genièvre et les clous de girofle.
Remets les boulets et laisse mijoter 30 min dans cette sauce « lapin ».
Sers avec les frites.

# DE1 | 25 | facile
Fais cuire les frites au four ou à la friteuse.
& Fais dorer les saucisses à la poêle et coupe-les en tronçons.
& Fais chauffer le ketchup avec le curry et un peu d'eau.
Nappe les saucisses de sauce et saupoudre d'un peu de curry.

# DE2 | 45 | facile
Fais cuire les pommes de terre 20 min dans une casserole d'eau salée.
& Aplatis les escalopes, sale-les et passe-les dans la farine, l'œuf battu puis la chapelure.
Épluche les pommes de terre, coupe-les en rondelles dans un saladier et arrose-les tièdes de bouillon chaud et de vinaigre ; ajoute l'oignon haché, un peu de moutarde, d'huile et les cornichons, sans mayonnaise.
Dans une grande poêle, fais dorer les escalopes dans un bon fond d'huile 3 min de chaque côté.
Sers avec des quartiers de citron et la salade de pommes de terre.

# CI1 | 30 | facile
Coupe le thon en tranches, sale et fais-le frire dans une poêle d'huile chaude ; égoutte.
Réchauffe l'attiéké au cuit-vapeur, ou au micro-ondes dans un bol couvert avec un peu d'eau.
Coupe les tomates, les oignons et le piment finement.
Sers l'attiéké arrosé d'un peu d'huile de friture, avec le thon et la garniture.

# CI2 | 75 | facile
Frotte les cuisses de poulet d'ail, de gingembre et de sel.
Mets-les à froid au fond d'une cocotte, avec par-dessus les tomates, les oignons, les aubergines, le piment et le laurier.
N'ajoute ni eau ni matière grasse, et ferme bien la cocotte.
Laisse cuire 45 min à 1 h 15 à feu très doux, en secouant la cocotte fermée de temps en temps au lieu de remuer.
Sers avec l'attiéké.

# CI3 | 60 | facile
Dans un saladier, mélange la moutarde avec l'oignon haché, le piment, du sel et un filet d'huile ; badigeonne le poulet et laisse mariner 30 min si tu as le temps.
Pose-le sur une plaque et fais-le griller au four à 220 °C 35 min, en le retournant à mi-cuisson.
Épluche les bananes plantains bien mûres, coupe-les en rondelles et fais-les frire dans une poêle d'huile chaude jusqu'à ce qu'elles soient dorées.
Sers avec une salade de tomates et d'oignons.

# CD1 | 75 | facile
Fais dorer les cuisses de poulet avec l'oignon dans une cocotte.
Ajoute l'ail, les tomates et le piment.
Délaye la pâte de noix de palme dans de l'eau et verse-la sur le poulet.
Laisse mijoter 40 à 45 min à couvert, en remuant de temps en temps.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# CD2 | 120 | moyen
Pile les feuilles de manioc et fais-les bouillir au moins 10 à 15 min dans un grand volume d'eau avant de poursuivre la cuisson.
Laisse-les cuire encore 45 min à 1 h, jusqu'à ce qu'elles soient tendres.
Ajoute l'oignon, l'ail et les aubergines en morceaux.
Ajoute l'huile de palme et le poisson fumé émietté, et laisse mijoter 30 min.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# SN1 | 90 | facile | Marinade 2 h à 1 nuit
Émince beaucoup d'oignons et, dans un saladier, mélange-les avec le jus des citrons, l'ail, la moutarde et le piment ; fais mariner le poulet au moins 2 h, idéalement une nuit.
Égoutte le poulet et fais-le dorer à la poêle, au gril ou au four.
Dans une cocotte, fais confire longuement les oignons de la marinade à feu doux.
Remets le poulet avec un peu d'eau et laisse mijoter 30 min, jusqu'à ce que la sauce soit fondante.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# SN2 | 120 | moyen
Pile le persil, l'ail, le piment et un peu d'oignon (le rof), et glisse-le dans des entailles du poisson.
Dans une grande marmite, fais dorer le poisson, puis fais revenir l'oignon et le concentré de tomate avec de l'eau pour faire la sauce.
Fais cuire les légumes dans ce bouillon, des plus fermes aux plus tendres, avec le poisson ; retire-les au fur et à mesure et garde-les au chaud.
Verse le riz brisé rincé dans le bouillon réduit et laisse-le cuire à couvert à feu doux, environ 25 min.
Sers le riz avec le poisson et les légumes par-dessus.

# SN3 | 135 | facile
Dans une cocotte, fais dorer la viande en morceaux.
Ajoute les oignons, l'ail, le concentré de tomate et les tomates, et laisse cuire 30 min.
Dans un bol, délaye la pâte d'arachide dans un peu d'eau chaude, ajoute-la avec le piment et laisse mijoter 40 min en remuant souvent : elle accroche.
Ajoute les carottes et la patate douce en morceaux pour les 30 dernières minutes.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
C'est prêt quand l'huile de l'arachide remonte en surface ; sers avec le riz.

# US1 | 30 | facile
Fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
& Dans une autre casserole, fais fondre le beurre, ajoute la farine, puis le lait en fouettant jusqu'à ce que ça épaississe.
& Ajoute le cheddar et le fromage râpé, et remue jusqu'à ce qu'ils fondent.
Mélange avec les pâtes ; si tu veux, verse dans un plat et fais gratiner 10 min au four.

# US2 | 40 | facile
Préchauffe le four à 180 °C et beurre un moule carré.
Fais fondre le chocolat avec le beurre au bain-marie (ou au micro-ondes).
Dans un saladier, fouette les œufs avec le sucre, ajoute le chocolat, puis la farine et les noix concassées.
Verse dans le moule et fais cuire 20 à 25 min : le centre doit rester fondant.
Laisse refroidir avant de couper en carrés.

# US3 | 150 | facile
Préchauffe le four à 150 °C.
Sale les travers, enveloppe-les dans du papier aluminium, pose-les sur une plaque et fais-les cuire 2 h.
& Vers la fin, fais cuire les épis de maïs et les pommes de terre dans une grande casserole d'eau salée.
Ouvre le papier, badigeonne de sauce barbecue et fais caraméliser 15 min à 220 °C.

# UK1 | 35 | moyen
Fais cuire les frites (au four ou à la friteuse) et les petits pois dans une casserole d'eau salée.
& Dans un saladier, mélange la farine avec la bière froide et une pincée de sel : la pâte doit être lisse et épaisse.
& Coupe le poisson en morceaux, sèche-les et passe-les dans un peu de farine, puis dans la pâte.
Fais-les frire 5 min dans une grande casserole d'huile bien chaude et égoutte-les.
Sers avec les citrons.

# AR1 | 60 | moyen
Dans une poêle, fais revenir l'oignon et le poivron, ajoute la viande, le cumin et le paprika ; laisse cuire 10 min.
Ajoute les olives hachées et un œuf dur en petits dés, et laisse refroidir.
Préchauffe le four à 200 °C ; découpe des disques de pâte à empanadas (ou de pâte brisée).
Garnis-les, replie en chausson et ferme les bords en torsade ; pose-les sur une plaque.
Dore au jaune d'œuf et fais cuire 20 min au four.

# BR1 | 180 | moyen | Trempage 1 nuit
Fais tremper les haricots une nuit dans un saladier d'eau (et dessale les viandes salées si tu en utilises).
Dans une grande cocotte, fais dorer les lardons et le porc en morceaux, puis l'oignon et l'ail.
Ajoute les haricots égouttés, le laurier et de l'eau à hauteur.
Laisse mijoter 2 h 30 à feu doux, et ajoute les saucisses en rondelles en fin de cuisson.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz et des quartiers d'orange.

# MX1 | 30 | facile
Coupe le poulet, les poivrons et les oignons en lanières.
Dans une grande poêle, fais sauter le poulet avec les épices tex-mex, puis ajoute les légumes et laisse cuire 8 min.
Dans un bol, écrase l'avocat à la fourchette avec un peu de sel.
Réchauffe les tortillas à la poêle et garnis-les de poulet, d'avocat et de crème.

# VN1 | 80 | moyen
Fais tremper les vermicelles 5 min dans un bol d'eau chaude et coupe-les.
Dans un saladier, mélange la chair à saucisse, les vermicelles, les carottes râpées, l'œuf et un peu de nuoc-mâm.
Trempe chaque galette dans une assiette d'eau tiède, garnis-la d'un peu de farce et roule en serrant, en rabattant les côtés.
Fais frire les nems 8 min dans une grande casserole d'huile chaude jusqu'à ce qu'ils soient dorés.
Sers avec la salade, la menthe et du nuoc-mâm.

# VN2 | 30 | facile | Marinade 30 min
Coupe le bœuf en fines lamelles et fais-le mariner 30 min dans un bol avec un peu de nuoc-mâm.
Fais cuire les vermicelles dans une casserole d'eau bouillante et rince-les à l'eau froide.
Prépare la sauce dans un bol : nuoc-mâm, jus de citron vert, un peu de sucre et d'eau.
Dans un wok ou une poêle, fais sauter le bœuf 2 min à feu vif.
Dans des bols, mets la salade, les vermicelles, les carottes et le concombre râpés, puis le bœuf ; parsème de cacahuètes concassées (pas pour les moins de 5 ans), de menthe et de coriandre, et arrose de sauce.

# IN1 | 45 | facile | Marinade 1 h à 1 nuit
Dans un saladier, fais mariner le poulet en morceaux avec le yaourt, la moitié du garam masala et l'ail, au moins 1 h (une nuit, c'est encore mieux).
Dans une cocotte, fais dorer le poulet ; réserve.
Dans la même cocotte, fais revenir l'oignon et le gingembre, ajoute le reste des épices et les tomates ; laisse cuire 10 min.
& Fais cuire le riz dans une casserole d'eau salée.
Ajoute la crème et le poulet, et laisse mijoter 10 min.
Sers avec le riz.

# TH1 | 30 | facile
Fais tremper les nouilles dans un saladier d'eau chaude 10 min et égoutte-les.
Dans un bol, mélange la pâte de tamarin, le nuoc-mâm et un peu de sucre (de palme, ou de la cassonade) pour la sauce.
Dans un wok, fais sauter les crevettes 2 min, pousse-les sur le côté et brouille les œufs.
Ajoute les nouilles et la sauce, et mélange 2 min.
Ajoute les pousses de soja, puis sers avec les cacahuètes concassées (pas pour les moins de 5 ans), la coriandre et le citron vert.

# ES1 | 45 | facile
Épluche les pommes de terre et coupe-les en fines lamelles ; émince l'oignon.
Fais-les cuire 20 min à feu doux dans une poêle avec beaucoup d'huile d'olive, sans les faire dorer ; égoutte.
Dans un saladier, bats les œufs, sale, ajoute les pommes de terre et laisse reposer 5 min.
Fais cuire dans une poêle huilée 5 min, retourne à l'aide d'une assiette et fais cuire encore 3 min.

# VG01 | 35 | facile
Préchauffe le four à 200 °C.
Mets la feta au centre d'un plat et les tomates cerises et l'ail autour ; arrose d'huile d'olive.
Fais cuire 25 min.
& Fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
Écrase la feta et les tomates dans le plat, mélange avec les pâtes et un peu d'eau de cuisson, et ajoute le basilic.

# VG02 | 10 | facile
Coupe le concombre en morceaux en l'écrasant un peu avec le plat d'un couteau.
Dans un bol, mélange le tamari, le vinaigre de riz, l'huile de sésame, l'ail râpé et le piment.
Mets le concombre dans un saladier, verse la sauce dessus et parsème de sésame.

# VG03 | 40 | facile
Préchauffe le four à 200 °C.
Coupe la patate douce en dés, mélange avec les pois chiches égouttés, le paprika et l'huile, étale sur une plaque et fais rôtir 25 min.
& Fais cuire le quinoa dans une casserole d'eau salée.
& Dans un bol, mélange le tahini avec le jus de citron et un peu d'eau.
Dans des bols, mets le quinoa, les légumes rôtis, le chou rouge émincé, l'avocat et la sauce.

# VG04 | 30 | facile
Dans une cocotte, fais revenir l'oignon, l'ail et le gingembre dans l'huile avec le garam masala.
Ajoute les pois chiches, les tomates et le lait de coco, et laisse mijoter 15 min.
& Fais cuire le riz dans une casserole d'eau salée.
Ajoute les épinards et laisse-les tomber 2 min ; sale.

# VG05 | 50 | moyen | Trempage 12 à 24 h
Fais tremper les pois chiches secs 12 à 24 h dans un grand saladier d'eau, puis égoutte-les bien, sans les cuire.
Mixe-les au robot avec l'oignon, le persil, la coriandre, le cumin et un peu de farine de pois chiche.
Forme de petites boulettes et aplatis-les un peu.
Fais-les dorer 3 à 4 min dans une poêle d'huile chaude et égoutte-les.
Garnis les pitas de houmous, de falafels, de tomates et de concombre.

# VG06 | 25 | facile
Fais cuire le riz dans une casserole d'eau salée.
& Coupe le tofu en dés et fais-le dorer dans un wok avec l'huile de sésame ; réserve.
Dans le même wok, fais sauter le brocoli en petits bouquets avec l'ail et le gingembre 5 min.
Remets le tofu, ajoute le tamari et mélange.
Parsème de sésame et sers avec le riz.

# VG07 | 70 | facile
Préchauffe le four à 180 °C.
Fais tomber les épinards avec l'ail, égoutte-les bien et mélange-les avec la ricotta et la muscade.
Dans un plat, alterne coulis, lasagnes et mélange épinards-ricotta.
Termine par du coulis, la mozzarella et le parmesan.
Fais cuire 40 min.

# VG08 | 40 | facile
Dans une cocotte, fais revenir l'oignon et les poivrons dans l'huile avec le cumin, le paprika et le piment.
Ajoute les tomates, les haricots et le maïs égouttés.
Laisse mijoter 20 min ; sale.
& Fais cuire le riz dans une casserole d'eau salée.
Sers avec le riz.

# VG09 | 25 | facile
Préchauffe le four à 200 °C et fais rôtir 15 min sur une plaque les poivrons et les tomates cerises, avec l'ail et l'huile d'olive.
& Fais cuire les pâtes dans une grande casserole d'eau bouillante salée.
Mixe au blender les légumes rôtis avec le cottage cheese et le parmesan jusqu'à obtenir une sauce lisse.
Remets les pâtes égouttées dans la casserole et mélange-les avec la sauce et un peu d'eau de cuisson.

# VG10 | 45 | facile
Dans une cocotte, fais revenir l'oignon, ajoute les tomates, le piment et la pâte d'arachide délayée dans un peu d'eau.
Ajoute la patate douce, les carottes et le chou en morceaux, et couvre d'eau.
Laisse mijoter 25 min, puis ajoute les pois chiches 5 min.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# VG11 | 40 | moyen
Fais cuire le riz dans une casserole d'eau salée.
& Dans une poêle, fais sauter séparément les carottes et les courgettes en bâtonnets, les champignons, et fais tomber les épinards.
& Fais blanchir les pousses de soja 1 min dans une casserole d'eau bouillante.
Fais cuire les œufs au plat dans la poêle.
Dans des bols, mets le riz, les légumes en petits tas et l'œuf ; sers avec le gochujang, l'huile et les graines de sésame.

# VG12 | 15 | facile
Dans une casserole, fais chauffer 1 l d'eau sans la faire bouillir.
Ajoute les champignons émincés et laisse cuire 3 min.
Délaye la pâte miso dans un peu de bouillon et verse-la dans la casserole.
Ajoute le tofu en dés, les oignons nouveaux et la nori en lanières.

# VG13 | 5 | facile | Au frais 1 nuit
Mélange les flocons d'avoine, les graines de chia et le lait d'avoine dans des bocaux.
Ajoute la banane écrasée et mélange.
Ferme et mets au frais toute la nuit.
Le matin, ajoute les fruits rouges.

# VG14 | 15 | facile
Dans un saladier, écrase les bananes à la fourchette, ajoute les œufs, les flocons d'avoine et la cannelle.
Fais chauffer un peu d'huile dans une poêle.
Fais cuire de petites louches de pâte 2 min de chaque côté.

# VG15 | 10 | facile | Au frais 2 h
Dans un bocal ou un bol, mélange les graines de chia avec le lait de coco.
Remue après 10 min pour éviter les grumeaux, puis mets au frais au moins 2 h.
Mixe la mangue au blender ou coupe-la en dés, et dispose-la sur le pudding.

# VG16 | 15 | facile
Dénoyaute les dattes.
Mixe-les au robot avec la poudre d'amande et le cacao jusqu'à obtenir une pâte.
Forme des petites boules et roule-les dans la noix de coco.
Garde-les au frais ; pour les moins de 5 ans, coupe-les en petits morceaux.

# VG17 | 45 | facile
Préchauffe le four à 180 °C et huile un moule.
Dans un saladier, mélange la farine, le sucre, le cacao, la levure et le sucre vanillé.
Ajoute l'eau et l'huile, puis le vinaigre en dernier ; mélange juste ce qu'il faut et enfourne aussitôt.
Verse dans le moule et fais cuire 30 min.

# VG18 | 40 | facile
Épluche la butternut et coupe-la en cubes.
Dans une marmite, fais revenir l'oignon dans l'huile d'olive avec le curry.
Ajoute la butternut, couvre d'eau et laisse cuire 25 min.
Mixe au mixeur plongeant avec le lait de coco ; sale et poivre.

# VG19 | 50 | facile
Fais cuire les lentilles 20 min dans une casserole d'eau.
Émince les oignons et fais-les dorer longuement dans une cocotte avec l'huile d'olive, jusqu'à ce qu'ils soient bien bruns.
Ajoute le riz rincé, le cumin, les lentilles égouttées et deux fois le volume du riz en eau.
Laisse cuire 15 min à couvert ; sers avec les oignons frits par-dessus.

# VG20 | 20 | facile | Repos de la pâte 1 à 2 h
Dans un saladier, fouette la farine de pois chiche avec l'eau, un peu d'huile d'olive et une pincée de sel, et laisse reposer 1 à 2 h.
Préchauffe le four le plus chaud possible, avec une plaque huilée dedans.
Verse une fine couche de pâte à la louche et fais cuire 5 à 8 min, jusqu'à ce que ce soit doré et grillé par endroits.
Coupe en morceaux et poivre généreusement.

# VG21 | 15 | facile
Coupe les tomates, le concombre et les poivrons en morceaux ; émince l'oignon rouge.
Ajoute les olives et la feta en gros morceaux.
Arrose d'huile d'olive et parsème d'origan.
`,Gh=`

# SG01 | 30 | facile
Prends un saumon vendu « à consommer cru », ou congèle-le d'abord 7 jours à −18 °C, puis décongèle-le au réfrigérateur.
Fais cuire le riz dans une casserole d'eau et assaisonne-le tiède avec un peu de vinaigre de riz.
& Coupe le saumon en dés et mélange-le dans un bol avec un peu de tamari ; coupe l'avocat et le concombre, et fais cuire les edamame 3 min dans une casserole d'eau bouillante.
Dans des bols, mets le riz, puis le saumon et les légumes en petits tas.
Arrose de tamari et parsème de sésame.

# SG02 | 20 | facile
Prends un poisson vendu « à consommer cru », ou congèle-le d'abord 7 jours à −18 °C, puis décongèle-le au réfrigérateur.
Coupe-le en petits dés.
Couvre-le de jus de citron vert et mets au frais 15 min : il devient blanc et nacré.
Ajoute l'oignon rouge émincé, le piment et la coriandre ; sale.
Sers tout de suite, bien frais.

# SG03 | 25 | facile
Fais cuire le riz dans une casserole d'eau salée.
& Hache le poulet au couteau ou coupe-le en petits morceaux.
Dans un wok, fais revenir l'ail et le piment dans l'huile, ajoute le poulet et fais sauter 5 min.
Ajoute le tamari et le nuoc-mâm, puis le basilic hors du feu.
Sers avec le riz et un œuf au plat bien croustillant.

# SG04 | 30 | facile
Fais cuire le riz dans une casserole d'eau salée.
& Dans une sauteuse, fais chauffer la pâte de curry avec un peu de lait de coco jusqu'à ce qu'elle sente bon.
Ajoute le poulet en lamelles et fais-le cuire 5 min.
Verse le reste du lait de coco, ajoute les courgettes et les poivrons, et laisse mijoter 10 min.
Ajoute le nuoc-mâm et le basilic, et sers avec le riz.

# SG05 | 75 | moyen
Frotte le poulet d'ail et de gingembre, sale et fais-le dorer dans une cocotte avec l'huile ; réserve.
Dans une poêle d'huile chaude, fais frire les bananes plantains en rondelles ; réserve.
Dans la cocotte, fais revenir l'oignon, ajoute les tomates, les carottes, les haricots verts et les poivrons.
Remets le poulet avec un peu d'eau et laisse mijoter 30 min.
Ajoute les plantains 5 min avant la fin.

# SG06 | 70 | facile
Dans un saladier, fais mariner le poulet avec le colombo, l'ail, le jus du citron vert et un peu d'huile, 30 min au réfrigérateur si tu as le temps.
Fais-le dorer dans une cocotte avec l'oignon.
Ajoute les pommes de terre en morceaux, couvre d'eau et laisse mijoter 30 min.
Ajoute les courgettes et laisse cuire 15 min de plus.
& Fais cuire le riz dans une casserole d'eau salée, le temps indiqué sur le paquet.
Sers avec le riz.

# SG07 | 40 | facile | Marinade 1 h
Coupe le poulet en cubes et fais-le mariner au moins 1 h dans un saladier avec l'huile d'olive, le jus de citron, l'ail et l'origan.
Tzatziki : râpe le concombre, presse-le, et mélange-le dans un bol avec le yaourt grec, un peu d'ail et du sel.
Enfile le poulet sur des brochettes et fais-les griller 10 min à la poêle-gril ou au barbecue, en les retournant.
Garnis les pitas de poulet, de tzatziki, de tomates et d'oignon rouge.

# SG08 | 35 | facile
Dans une marmite, fais revenir l'oignon et les carottes dans l'huile d'olive avec le cumin et le paprika.
Ajoute les lentilles rincées et 1 l d'eau.
Laisse cuire 20 min, jusqu'à ce que les lentilles se défassent.
Mixe au mixeur plongeant et sers avec un filet de citron.

# KT01 | 20 | facile
Râpe le chou-fleur ou mixe-le au robot en petits grains.
Dans un wok, fais sauter les crevettes avec l'ail dans l'huile de sésame ; réserve.
Dans le même wok, fais sauter le chou-fleur 5 min, pousse-le sur le côté et brouille les œufs.
Remets les crevettes, ajoute le tamari et les oignons nouveaux.

# KT02 | 25 | facile
Préchauffe le four à 200 °C.
Mets le saumon et le brocoli en bouquets sur une plaque, sale et poivre.
Fais cuire 15 min.
Fais fondre le beurre avec l'ail et le jus de citron, et verse-le sur le saumon.

# KT03 | 30 | facile
Dans une sauteuse, fais dorer le poulet dans l'huile d'olive 5 min de chaque côté ; réserve.
Dans la même sauteuse, fais revenir l'ail et les tomates séchées en morceaux.
Ajoute la crème et le parmesan, et laisse épaissir 3 min.
Ajoute les épinards, remets le poulet et laisse mijoter 5 min.

# KT04 | 30 | facile
Préchauffe le four à 180 °C et huile un moule à muffins.
Coupe les poivrons en petits dés et hache les épinards et la ciboulette.
Dans un saladier, bats les œufs, sale, poivre et ajoute les légumes et le fromage.
Remplis les moules et fais cuire 20 min.

# KT05 | 30 | facile
Dans une sauteuse, fais revenir l'oignon et l'ail dans l'huile d'olive, puis la viande.
Ajoute les tomates et les herbes, et laisse mijoter 15 min.
Taille les courgettes en spaghettis et fais-les sauter 2 min seulement dans une poêle.
Sers la sauce sur les courgettes avec le parmesan.

# KT06 | 20 | facile
Coupe le bœuf en fines lamelles, les poivrons et l'oignon en lanières.
Dans un wok, saisis le bœuf 2 min à feu vif dans l'huile de sésame ; réserve.
Dans le même wok, fais sauter les légumes avec l'ail et le gingembre 5 min.
Remets le bœuf, ajoute le tamari et mélange 1 min.

# KT07 | 10 | facile
Coupe les avocats en deux et retire le noyau.
Dans un bol, mélange le thon avec la mayonnaise, le jus de citron et la ciboulette.
Garnis les avocats.

# KT08 | 20 | facile
Dans une poêle, fais cuire la viande en steaks ou émiettée, avec un peu d'oignon.
Dans un bol, mélange la mayonnaise avec un peu de moutarde et d'eau pour la sauce.
Dans des bols, mets la salade, les tomates, les cornichons, l'oignon et le cheddar.
Ajoute la viande et nappe de sauce.

# EQ01 | 40 | facile
Préchauffe le four à 200 °C.
Coupe les courgettes, les poivrons et l'oignon en morceaux, mélange-les avec l'huile et les herbes sur une plaque, et fais rôtir 25 min.
& Fais cuire le quinoa dans une casserole d'eau salée.
& Dans une poêle-gril, fais griller le poulet 5 min de chaque côté et coupe-le en tranches.

# EQ02 | 40 | facile
Fais cuire le riz complet dans une casserole d'eau salée.
& Préchauffe le four à 200 °C et prépare les papillotes sur des feuilles de papier cuisson : les carottes et les courgettes en fines lanières, le poisson, une rondelle de citron, de l'aneth et un filet d'huile.
Ferme bien les papillotes, pose-les sur une plaque et fais cuire 15 min.

# EQ03 | 30 | facile
Fais cuire les lentilles 20 min dans une casserole d'eau avec les carottes en petits dés.
Dans un saladier, prépare la vinaigrette : moutarde, vinaigre, huile, sel et poivre.
Verse les lentilles tièdes égouttées dans le saladier et mélange avec les échalotes et le persil hachés.

# EQ04 | 5 | facile
Mets le skyr dans un bol.
Ajoute les fruits rouges, les graines de chia et les amandes concassées.

# EQ05 | 20 | facile
Fais cuire les nouilles soba dans une casserole d'eau bouillante et rince-les à l'eau froide.
& Dans un wok, fais sauter les champignons, les carottes en lanières et le gingembre dans l'huile de sésame.
Ajoute le pak choï et les edamame et fais sauter 3 min.
Ajoute les nouilles et le tamari et mélange.

# EQ06 | 50 | facile | Marinade 30 min
Chermoula : mixe au blender la coriandre, le persil, l'ail, le cumin, le paprika, le jus de citron et l'huile d'olive.
Pose le poisson dans une assiette et badigeonne-le avec la moitié de la chermoula et laisse mariner 30 min au frais.
Préchauffe le four à 200 °C ; mets les pommes de terre en rondelles, les poivrons et les tomates dans un plat avec le reste de chermoula.
Fais cuire 25 min, puis pose le poisson dessus et fais cuire encore 15 min, jusqu'à ce qu'il soit cuit à cœur.

# EQ07 | 50 | moyen
Version express : fais griller à sec l'oignon et le gingembre coupés en deux, jusqu'à ce qu'ils noircissent un peu.
Mets-les dans 1,5 l d'eau avec l'anis étoilé et la cannelle, et laisse frémir 30 min (plusieurs heures pour un bouillon traditionnel).
Ajoute le poulet et laisse-le pocher 12 min, jusqu'à ce qu'il soit bien cuit à cœur, puis coupe-le en lamelles ; ajoute le nuoc-mâm au bouillon.
Fais tremper les nouilles et répartis-les dans les bols avec le poulet.
Verse le bouillon bien chaud et ajoute les pousses de soja, la coriandre, la menthe et le citron vert.

# BB01 | 20 | facile
Fais cuire les pâtes alphabet bien tendres dans une casserole d'eau, sans sel.
& Fais cuire le saumon et les petits pois environ 10 min au cuit-vapeur : le saumon doit être opaque à cœur.
Émiette le saumon en retirant toutes les arêtes, et écrase les petits pois à la fourchette.
Dans un bol, mélange avec les pâtes, puis ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# BB02 | 40 | facile
Fais cuire la patate douce et les carottes en morceaux 20 min au cuit-vapeur ou dans une casserole d'eau, sans sel.
& Dans une poêle, fais cuire la viande en l'émiettant finement, sans sel, jusqu'à ce qu'il n'y ait plus de rose à cœur.
Écrase les légumes au presse-purée avec le lait (entier ou de croissance) et une noisette de beurre.
Mets la viande au fond d'un petit plat, couvre de purée et fais dorer 10 min au four.

# BB03 | 30 | facile
Fais cuire le riz bien tendre dans une casserole d'eau, sans sel.
& Fais cuire le poulet, les courgettes et les carottes en petits dés 15 min au cuit-vapeur : le poulet doit être bien cuit à cœur.
Effiloche finement le poulet et écrase un peu les légumes fondants.
Dans un bol, mélange le tout et ajoute une cuillère à café d'huile de colza crue par portion, hors du feu, au moment de servir.

# BB04 | 30 | facile
Râpe finement les courgettes et les carottes, et presse-les pour retirer l'eau.
Dans un saladier, mélange-les avec l'œuf, la farine et le fromage râpé (pasteurisé, pas au lait cru), sans sel.
Dans une poêle, fais cuire de petites galettes dans un peu d'huile, 4 min de chaque côté : l'œuf doit être bien cuit au centre.
Laisse tiédir et coupe-les en bâtonnets moelleux, faciles à attraper.

# BB05 | 30 | facile
Rince les lentilles ; épluche les carottes et la pomme de terre et coupe-les en dés.
Fais-les cuire ensemble environ 20 min dans une casserole d'eau, sans sel.
Mixe bien lisse au mixeur plongeant, ou écrase plus grossièrement à la fourchette selon l'âge de bébé.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# BB06 | 25 | facile
Fais cuire la pomme de terre et le brocoli 15 min au cuit-vapeur, sans sel.
& Fais cuire le poisson 8 à 10 min au cuit-vapeur, jusqu'à ce qu'il soit bien cuit à cœur, et retire toutes les arêtes.
Écrase les légumes au presse-purée avec le lait (entier ou de croissance) et une noisette de beurre.
Émiette le poisson à côté ou mélange-le à la purée.

# BB07 | 15 | facile
Dans un bol, écrase la banane bien mûre à la fourchette et mélange-la avec l'œuf et les flocons d'avoine mixés, sans sucre.
Dans une poêle, fais cuire de petits pancakes dans un peu d'huile, 2 min de chaque côté : l'intérieur ne doit plus être coulant.
Laisse tiédir et coupe-les en lanières.

# DV01 | 25 | facile
Épluche les carottes et coupe-les en rondelles.
Fais-les cuire environ 20 min au cuit-vapeur, sans sel, jusqu'à ce qu'elles soient bien tendres.
Mixe bien lisse au mixeur plongeant avec un peu d'eau de cuisson.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV02 | 25 | facile
Épluche la pomme de terre et les courgettes et coupe-les en dés.
Fais-les cuire 15 à 20 min au cuit-vapeur, sans sel.
Mixe bien lisse au mixeur plongeant avec un peu d'eau de cuisson.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV03 | 25 | facile
Épluche la patate douce et coupe-la en dés.
Fais-la cuire 15 à 20 min au cuit-vapeur, sans sel.
Mixe bien lisse au mixeur plongeant avec un peu d'eau de cuisson.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV04 | 20 | facile
Épluche les pommes et les poires, retire le cœur et les pépins, et coupe-les en morceaux.
Fais-les cuire 10 à 15 min dans une casserole couverte, avec 2 cuillères à soupe d'eau.
Mixe finement au mixeur plongeant, sans ajouter de sucre.

# DV05 | 25 | facile
Épluche la pomme de terre et coupe-la en dés.
Fais-la cuire 20 min au cuit-vapeur avec le brocoli en petits bouquets et les petits pois, sans sel.
Mixe très finement au mixeur plongeant, ou passe au moulin à légumes pour retirer les peaux des petits pois.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV06 | 30 | facile
Épluche la butternut et la pomme de terre et coupe-les en dés ; fais-les cuire 20 min au cuit-vapeur, sans sel.
& Fais cuire le poulet au cuit-vapeur, jusqu'à ce qu'il soit bien cuit à cœur.
Mixe le poulet à part au mixeur, puis mélange-le à la purée de légumes mixée bien lisse.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV07 | 30 | facile
Épluche les carottes et la pomme de terre et coupe-les en dés ; fais-les cuire 20 min au cuit-vapeur, sans sel.
Ajoute le poisson les 8 à 10 dernières minutes : il doit être bien cuit à cœur.
Retire toutes les arêtes, puis mixe le tout bien lisse au mixeur plongeant.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV08 | 25 | facile
Fais cuire l'œuf au moins 10 min dans une casserole d'eau bouillante : le jaune doit être bien pris.
& Fais cuire les courgettes et la pomme de terre en dés 15 à 20 min au cuit-vapeur, sans sel.
Mixe les légumes au mixeur plongeant, puis ajoute la part d'œuf dur adaptée à son âge, hachée ou écrasée.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV09 | 30 | facile
Rince les lentilles ; épluche la patate douce et les carottes et coupe-les en dés.
Fais-les cuire environ 20 min dans une casserole d'eau, sans sel.
Mixe bien lisse au mixeur plongeant.
Ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV10 | 30 | facile
Fais cuire les carottes et les courgettes en dés et le poulet 20 min au cuit-vapeur, sans sel : le poulet doit être bien cuit à cœur.
& Dans un bol, fais gonfler la semoule fine dans de l'eau chaude non salée.
Hache finement le poulet et écrase les légumes à la fourchette.
Mélange le tout dans le bol de semoule et ajoute une cuillère à café d'huile de colza crue par portion, hors du feu.

# DV11 | 5 | facile
Épluche la banane et la mangue bien mûres.
Dans un bol, écrase-les à la fourchette ou mixe-les, sans sucre.
Sers tout de suite pour que la banane ne noircisse pas.

# DV12 | 10 | facile
Épluche la pomme et râpe-la finement, ou coupe-la en petits dés et fais-la cuire 5 min dans une petite casserole avec un fond d'eau.
Dans une petite casserole, fais cuire les flocons d'avoine fins dans un peu d'eau environ 5 min en remuant, laisse tiédir, puis ajoute le lait infantile préparé selon son emballage.
Mélange avec la pomme et mixe au mixeur plongeant selon l'âge de bébé, sans sucre.

# L05 | 10 | facile
Épluche les bananes et coupe-les en morceaux.
Mixe-les avec les fruits rouges, les yaourts et les flocons d'avoine ; ajoute un peu d'eau si c'est trop épais.
Verse dans des verres et sers aussitôt, avec un peu de miel si tu veux (jamais avant 1 an).
`,Qh=`

# TK01 | 10 | facile
Sors la mozzarella du réfrigérateur 10 min avant, pour qu'elle ait plus de goût.
Coupe les tomates et la mozzarella en tranches.
Range-les dans un plat en les alternant, avec les feuilles de basilic.
Sale, poivre et arrose d'huile d'olive et d'un trait de vinaigre balsamique au dernier moment.

# TK02 | 35 | facile
Préchauffe le four à 200 °C.
Mets les gnocchis crus dans un plat avec les tomates cerises, l'ail écrasé, le coulis, l'origan et un filet d'huile d'olive ; sale, poivre et mélange.
Fais cuire 20 min au four.
Ajoute la mozzarella en morceaux et remets 5 min au four, le temps qu'elle fonde.
Parsème de basilic et sers aussitôt.

# TK03 | 20 | facile
Émince l'oignon et l'ail, et coupe les tomates cerises en deux.
Mets les spaghetti crus dans une grande sauteuse avec les tomates, l'oignon, l'ail et un filet d'huile d'olive.
Couvre de bouillon chaud (environ 25 cl par personne) et porte à ébullition.
Laisse cuire 10 min à feu moyen en remuant souvent, jusqu'à ce qu'il ne reste qu'un fond de sauce.
Hors du feu, ajoute le parmesan et le basilic, et mélange.

# TK04 | 35 | facile
Préchauffe le four à 200 °C.
Mets le fromage au centre d'un plat et les tomates cerises autour ; arrose d'huile d'olive, sale et poivre.
Fais cuire 25 min au four.
& Fais cuire les pâtes dans une grande casserole d'eau bouillante salée ; garde un verre d'eau de cuisson.
Écrase le fromage et les tomates dans le plat, ajoute les épinards et les pâtes bien chaudes, et mélange avec un peu d'eau de cuisson.

# TK05 | 25 | facile
Émince l'oignon et l'ail, et fais-les fondre 5 min dans une sauteuse avec l'huile d'olive.
Ajoute le concentré de tomate et laisse-le foncer 2 min en remuant.
& Fais cuire les pâtes dans une grande casserole d'eau bouillante salée ; garde un verre d'eau de cuisson.
Verse la crème dans la sauteuse, avec une pincée de piment pour ceux qui aiment, et laisse chauffer à feu doux.
Hors du feu, ajoute les pâtes, un peu de leur eau, le beurre et le parmesan, et mélange jusqu'à ce que la sauce brille.

# TK06 | 20 | facile
Émince la salade, l'oignon et les cornichons.
Étale la viande crue en couche fine sur toute une face de chaque tortilla ; sale et poivre.
Dans une grande poêle bien chaude, pose les tortillas côté viande, appuie et laisse cuire 4 min à feu vif, jusqu'à ce que la viande soit dorée et cuite.
Retourne, couvre de cheddar et laisse fondre 1 min.
Ajoute la salade, l'oignon, les cornichons et la sauce, puis plie en deux.

# TK07 | 30 | facile
Préchauffe le four à 200 °C.
Rince le riz et fais-le cuire dans une casserole d'eau, le temps indiqué sur le paquet.
& Fais cuire le saumon 12 min au four, jusqu'à ce qu'il s'effeuille.
Émiette-le à la fourchette sur le riz chaud, en retirant les arêtes et la peau.
Arrose de sauce soja et de mayonnaise, avec un peu de sriracha pour les grands, et ajoute l'avocat en lamelles.
Attrape chaque bouchée avec un morceau de feuille de nori.

# TK08 | 10 | facile
Coupe les tomates en rondelles.
Pose la tortilla à plat et fends-la du centre jusqu'au bord, d'un seul coup de couteau.
Garnis chaque quart à part : le jambon, le fromage frais avec la salade, la tomate, le fromage râpé.
Replie quart sur quart, jusqu'à obtenir un triangle épais.
Fais dorer 3 min de chaque côté dans une poêle, en appuyant un peu.

# TK09 | 60 | facile
Fais cuire les pommes de terre entières, avec leur peau, 20 min dans une casserole d'eau salée ; égoutte-les.
& Préchauffe le four à 220 °C.
Pose-les sur une plaque huilée et écrase-les avec le fond d'un verre ; arrose d'huile d'olive, sale et saupoudre de paprika.
Fais cuire 25 min au four, jusqu'à ce que les bords croustillent.
& Fais dorer les lardons dans une poêle.
Couvre de cheddar râpé et de lardons, et remets 5 min au four.
Sers avec la crème et la ciboulette ciselée.

# TK10 | 10 | facile
Étale le pesto dans une poêle antiadhésive et laisse-le chauffer 1 min à feu moyen.
Casse les œufs dessus, couvre et laisse cuire 4 min, jusqu'à ce que le blanc soit bien pris.
& Fais griller le pain.
Pose les œufs sur le pain, avec les tomates cerises coupées en deux.

# TK11 | 50 | facile
Rince le riz et fais-le cuire dans une casserole d'eau, le temps indiqué sur le paquet ; mélange-le encore chaud avec le vinaigre de riz.
& Préchauffe le four à 200 °C.
Coupe le saumon en petits dés, sans la peau ni les arêtes, et mélange-le dans un bol avec la mayonnaise, le fromage frais et un trait de sauce soja.
Tasse le riz dans un plat, étale le saumon dessus et parsème de sésame.
Fais cuire 15 min au four, jusqu'à ce que le dessus soit doré.
Sers à la cuillère dans des morceaux de nori, avec l'avocat en lamelles.

# TK12 | 35 | facile
Préchauffe le four à 200 °C.
Dans un plat, mélange le lait de coco, un peu de pâte de curry, un trait de sauce soja et le gingembre râpé.
Ajoute les épinards et les gyozas encore surgelés, et retourne-les dans la sauce.
Couvre et fais cuire 20 min au four, puis découvre et laisse dorer 5 min.
Parsème de coriandre et sers bien chaud.

# TK13 | 25 | facile
Coupe le poulet, le poivron et l'oignon en petits morceaux.
Fais-les revenir 10 min dans une poêle huilée avec le paprika et le cumin, jusqu'à ce que le poulet soit cuit à cœur ; ajoute le maïs égoutté.
Garnis la moitié de chaque tortilla de poulet et de cheddar râpé, puis replie.
Fais dorer 3 min de chaque côté dans une poêle, jusqu'à ce que le fromage fonde.
Coupe en triangles et sers.

# TK14 | 15 | moyen
Dans un bol, mélange le yaourt avec l'ail râpé et une pincée de sel, et étale-le dans les assiettes.
Fais frémir une casserole d'eau avec un trait de vinaigre, casse les œufs un par un et laisse-les pocher 3 min.
& Fais fondre le beurre à feu doux dans une petite casserole avec le paprika.
Pose les œufs égouttés sur le yaourt, arrose de beurre et ajoute l'aneth.
Sers avec le pain grillé.

# TK15 | 45 | facile
Coupe le poulet en morceaux et mélange-le dans un saladier avec le yaourt, la moitié du garam masala et une pincée de sel.
Fais fondre le beurre dans une sauteuse et fais revenir l'oignon émincé, l'ail et le gingembre 5 min.
Ajoute le poulet et fais-le dorer 5 min.
Verse le coulis de tomate et le reste du garam masala, et laisse mijoter 15 min à feu doux.
& Fais cuire le riz dans une casserole d'eau salée.
Ajoute la crème, laisse chauffer 2 min et sers avec le riz.

# TK16 | 25 | facile
Fais dorer le poulet 6 min de chaque côté dans une poêle huilée, jusqu'à ce qu'il soit cuit à cœur ; laisse-le tiédir et coupe-le en tranches.
& Dans un bol, mélange le yaourt, une cuillère de moutarde, le jus de citron, l'ail râpé, un filet d'huile d'olive et la moitié du parmesan.
Lave la salade, coupe-la dans un saladier, verse la sauce et mélange.
Ajoute le poulet, les croûtons et le reste du parmesan en copeaux.

# TK17 | 10 | facile | Au frais 8h à 1 nuit
Verse le yaourt dans un petit plat ou dans un grand bocal.
Plante les spéculoos debout dans le yaourt, bien serrés, jusqu'à ce qu'ils disparaissent presque.
Couvre et mets au frais 8h : les biscuits fondent et le yaourt devient ferme comme un cheesecake.
Sers à la cuillère avec les fruits rouges.

# TK18 | 65 | facile
Préchauffe le four à 180 °C et beurre un moule à cake.
Dans un saladier, écrase les bananes bien mûres à la fourchette.
Ajoute le beurre fondu, la cassonade et les œufs, et mélange.
Ajoute la farine, la levure, la cannelle et une pincée de sel, puis les pépites de chocolat, sans trop travailler la pâte.
Verse dans le moule et fais cuire 50 min au four : la lame d'un couteau doit ressortir sèche.

# TK19 | 10 | facile
Dans une grande tasse, fais fondre le chocolat et le beurre 40 secondes au micro-ondes, et mélange.
Ajoute le sucre et l'œuf, et mélange bien à la fourchette.
Ajoute la farine et une pincée de levure, et mélange jusqu'à ce que la pâte soit lisse.
Fais cuire 1 min au micro-ondes à 800 W : le dessus doit être pris.
Laisse tiédir 2 min avant de le donner : la tasse et le cœur sont brûlants.

# TK20 | 35 | facile
Préchauffe le four à 170 °C.
Dans un saladier, mélange le beurre mou et la cassonade, puis l'œuf.
Ajoute la farine, une pincée de levure et de sel, puis les pépites de chocolat.
Ouvre les croissants en deux, garnis-les d'une grosse cuillère de pâte, referme et poses-en un peu dessus.
Fais cuire 15 min au four, jusqu'à ce que la pâte à cookie soit dorée et prise.

# TK21 | 25 | facile
Dans un saladier, mélange la farine, le sucre et la levure, puis l'œuf et le lait, jusqu'à ce que la pâte soit lisse.
Verse-la dans un sac de congélation et coupe un tout petit coin.
Fais fondre un peu de beurre dans une poêle et dépose des gouttes de pâte de la taille d'une pièce de 2 euros.
Retourne-les dès que des bulles se forment, puis laisse dorer 1 min.
Sers dans un bol, avec les fruits rouges et le sirop d'érable.

# TK22 | 30 | moyen | Au frais 2h
Fais fondre la moitié du chocolat au bain-marie et étale-le dans un moule à cake tapissé de papier cuisson ; mets 15 min au frais.
Casse les cheveux d'ange et fais-les dorer 5 min dans une poêle avec le beurre, en remuant.
Dans un bol, mélange-les avec la crème de pistache, puis étale sur le chocolat durci.
Fais fondre le reste du chocolat et verse-le dessus.
Mets au frais 2h, puis casse en gros carrés.

# TK23 | 45 | facile
Émince les oignons et fais-les fondre 20 min à feu doux dans une sauteuse avec le beurre, jusqu'à ce qu'ils soient bien dorés.
Ajoute les pâtes crues et le thym, et couvre de bouillon chaud (environ 25 cl par personne).
Laisse cuire 12 min à feu moyen en remuant souvent.
Hors du feu, ajoute la crème et la moitié du comté râpé, et mélange.
Couvre du reste de comté et laisse fondre 2 min avec un couvercle.
`,Wh=`

# BO01 | 5 | facile
Réchauffe la tasse avec un peu d'eau chaude, puis vide-la.
Mets le café moulu dans le porte-filtre et tasse-le bien à plat.
Fais couler environ 3 cl de café : une mousse noisette se forme dessus.
Sers tout de suite. Sans machine, une cafetière italienne donne un café proche.

# BO02 | 5 | facile
Fais couler un expresso dans une grande tasse.
Fais chauffer le lait sans le faire bouillir, puis fouette-le ou passe-le au mousseur jusqu'à ce qu'il soit bien mousseux.
Verse le lait sur le café en retenant la mousse avec une cuillère, puis pose la mousse dessus.
Saupoudre de cacao.

# BO03 | 5 | facile
Fais couler un expresso dans une grande tasse.
Fais chauffer le lait sans le faire bouillir et fouette-le juste assez pour qu'il devienne onctueux.
Verse-le doucement au centre de la tasse : une fine couche de mousse remonte.

# BO04 | 10 | facile
Verse la moitié du caramel au fond d'un grand verre.
Fais chauffer le lait sans le faire bouillir, fouette-le pour qu'il mousse bien, puis verse-le dans le verre.
Fais couler un expresso et verse-le tout doucement au centre : les couches se forment toutes seules.
Termine avec le reste du caramel, en filet sur la mousse.

# BO05 | 10 | facile
Fais couler un expresso.
Dans une casserole, fais chauffer le lait avec le chocolat en morceaux, en fouettant jusqu'à ce qu'il soit fondu.
Verse l'expresso dans une tasse, puis le lait au chocolat.
Ajoute la chantilly et quelques copeaux de chocolat.

# BO06 | 5 | facile
Prépare un café bien serré et sucre-le pendant qu'il est chaud.
Remplis un grand verre de glaçons et verse le café dessus.
Ajoute le lait froid, mélange et sers avec une paille.

# BO07 | 5 | facile
Fais tiédir le lait sans le faire bouillir, puis fouette-le pour qu'il mousse bien.
Verse-le dans une petite tasse : c'est le cappuccino des enfants, sans café.
Saupoudre de cacao et pose les guimauves dessus.
Avant 4 ans, laisse les guimauves de côté : un tout-petit pourrait s'étouffer.

# BO08 | 10 | facile
Rince la menthe.
Verse un peu d'eau bouillante sur le thé dans la théière, attends un instant et jette cette eau : il sera moins amer.
Ajoute la menthe, le sucre et l'eau bouillante, puis laisse infuser 4 min.
Verse de haut dans les verres pour faire mousser, et goûte : tu peux rajouter du sucre.

# BO09 | 5 | facile
Tamise le matcha dans un bol.
Ajoute un fond d'eau chaude mais pas bouillante, et fouette jusqu'à ce qu'il n'y ait plus de grumeaux.
Fais chauffer le lait sans le faire bouillir et fouette-le pour qu'il mousse.
Verse-le sur le matcha et sucre avec le miel.

# BO10 | 10 | facile
Dans une casserole, fais frémir un petit verre d'eau par personne avec les épices.
Hors du feu, ajoute le thé et laisse infuser 4 min.
Ajoute le lait, réchauffe sans faire bouillir, puis filtre.
Sucre avec le miel et fouette pour faire mousser.

# BO11 | 10 | facile
Presse les citrons.
Mélange le sucre avec un peu d'eau tiède jusqu'à ce qu'il soit fondu.
Ajoute le jus de citron et un grand verre d'eau bien fraîche par personne, plate ou pétillante.
Goûte, ajuste le sucre et sers avec des glaçons.

# BO12 | 5 | facile
Épluche la banane et équeute les fraises.
Mets tout dans le blender, avec le lait et le yaourt.
Mixe jusqu'à ce que ce soit bien lisse, et sers tout de suite, bien frais.
`;function mu(t){const e=/\b(?:air[- ]?fry|boil|simmer|cook|bake|roast|sear|fry|grill|steam|chill|refrigerate|rest|prove|proof|let\s+(?:it\s+)?(?:rise|rest)|return\b[^.!?;]{0,40}\bto\s+(?:the\s+)?(?:pan|pot|sauce|oven))\b/i.exec(t);if(!e)return null;const r=t.slice(e.index),s=/\b(\d+)(?:\s*[-–—]\s*\d+|\s+to\s+\d+)?\s*(minutes?|mins?|hours?|hrs?)\b/i.exec(r);if(!s||s.index>100||/[.!?;]/.test(r.slice(0,s.index))||/^\s*(?:less|more)\s+than|^\s*per\s+(?:lb|pound|kg|kilo|100)/i.test(r.slice(s.index+s[0].length)))return null;const a=Number(s[1])*(/^h/i.test(s[2])?60:1);if(!a||a>1440)return null;const n=r.slice(0,s.index+s[0].length).toLowerCase(),i=/chill|refrigerate/.test(n)?"frais":/\brest\b/.test(n)?"repos":/\b(?:rise|proof|prove)\b/.test(n)?"leve":/air[- ]?fry|bake|roast|oven|°c/.test(n)?"four":/simmer/.test(n)?"mijote":"cuit",o=e.index+s.index,c=(t.slice(0,o).replace(/\s+(?:for\s+)?(?:about\s+|around\s+|another\s+|at least\s+)?$/i,"")+t.slice(o+s[0].length)).replace(/\s+([,.])/g,"$1");return{minutes:a,libelle:s[0],sans:c,genre:i}}function A_(t){const e=mu(t);if(e&&e.minutes<5)return e;const r=/\b(?:laisse(?: encore)? (?:cuire|mijoter|frémir|réduire)|fais(?:-le|-la|-les)? (?:cuire|revenir|dorer|griller|frire)|cuis|enfourne|poursuis la cuisson)\b[^0-9.;:!?]{0,80}?(\s+(?:pendant\s+)?(?:environ\s+|encore\s+|au moins\s+)?(([1-4])\s*min(?:utes?)?)\b)/i.exec(t);return!r||/^\s*(?:de (?:moins|plus)|par (?:livre|kilo|100)|[à–-]\s*\d)/i.test(t.slice(r.index+r[0].length))?null:{minutes:Number(r[3]),libelle:r[2],sans:t.replace(r[0],r[0].slice(0,-r[1].length)),genre:"cuit"}}const Kh=[["tres-doux",/feu très doux/g,!0],["doux",/feu doux|feu tout doux/g,!0],["moyen",/feu moyen/g,!0],["vif",/feu vif|feu fort|à vif\b/g,!0],["vif",/très chaude|saisis|ébullition|fais bouillir|gros bouillons|fais sauter/g,!1],["moyen",/fais(?:-[a-z]+)? (?:revenir|dorer|rissoler)|fais (?:fondre|suer) [^.;]*(?:poêle|cocotte)/g,!1],["doux",/mijot|frémi|petits bouillons|bain-marie|fais(?:-[a-z]+)? (?:fondre|suer|confire)|confire/g,!1]];function fu(t){const e=t.toLowerCase(),r=/four|°c|gril\b|sous le gril|plaque/.test(e),s=[];for(const[o,l,c]of Kh)if(!(r&&!c))for(const p of e.matchAll(l))s.push({feu:o,i:p.index??0,dit:c});const a=s.filter(o=>o.dit),i=s.filter(o=>o.dit||!a.some(l=>Math.abs(l.i-o.i)<60)).sort((o,l)=>o.i-l.i).map(o=>o.feu);return i.filter((o,l)=>o!==i[l-1]).slice(0,2)}const Jh=/(\d+(?:h(?:\d{2})?|\smin)\sà\s\d+h(?:\d{2})?|\d+(?:\sà\s\d+)?(?:h(?:\d{2})?|\smin)\b)/,Yh=/(laisse (?:encore )?(?:mijoter|cuire|frémir|lever|reposer|gonfler|réduire)|mets(?:-la|-le|-les)? au frais|au frais|poursuis|fais (?:cuire|gratiner|rôtir|précuire|mijoter)|fais-(?:le|la|les) (?:cuire|rôtir|précuire))/i,Xh=t=>{var r;const e=/^(\d+)(h(\d{2})?|\smin)?/.exec(t);return(r=e[2])!=null&&r.startsWith("h")?Number(e[1])*60+Number(e[3]??0):e[2]?Number(e[1]):/h(?:\d{2})?$/.test(t)?Number(e[1])*60:Number(e[1])};function gu(t,e=!1){const r=mu(t);if(r&&r.minutes>=5)return r;const s=Yh.exec(t);if(!s)return null;const a=t.slice(s.index),n=Jh.exec(a);if(!n||/par livre|louche/.test(a.slice(0,n.index+n[0].length+12)))return null;const i=Xh(n[1]);if(i<5)return null;const o=(a.slice(0,n.index+n[0].length)+a.slice(n.index+n[0].length).split(/[;:.,(]/)[0]).toLowerCase(),l=/au frais|réfrigérateur/.test(o)?"frais":/laisse (?:encore )?lever/.test(o)?"leve":/reposer|gonfler/.test(o)?"repos":/four|gratiner|rôtir|à blanc|°c/.test(o)||e&&/^fais(?:-[a-z]+)? cuire/.test(o)&&!/riz|pâtes|pommes de terre|œufs|eau|vapeur|poêle|cocotte|casserole|faitout|couvert|feu/.test(o)?"four":/mijot|frémir|réduire|couvert|feu (?:très )?doux|poursuis|cocotte/.test(o)?"mijote":"cuit",c=t.replace(new RegExp(`\\s(?:environ |au moins |encore )?${n[1].replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}`),"").replace(/\s+([,.])/g,"$1").replace(/\s+([;:])/g," $1");return{minutes:i,libelle:n[1],sans:c,genre:l}}const Qs=t=>t.replace(/ ([:;!?»])/g," $1").replace(/« /g,"« ").replace(/(\d) h (\d{2})\b/g,"$1h$2").replace(/(\d) h\b/g,"$1h").replace(/(\d) (min|°C|cl|l|g|ml)\b/g,"$1 $2"),Jr=new Map;for(const t of[zh,Uh,Vh,Hh,Gh,Qh,Wh].join(`
`).split(/^# /m).slice(1)){const[e,...r]=t.trim().split(`
`),[s,a,n,i=""]=e.split("|").map(l=>l.trim());Jr.set(s,{minutes:Number(a),difficulte:n==="moyen"?"moyen":"facile",repos:i?Qs(i.replace(/^~/,"")):null,reposFacultatif:i.startsWith("~"),etapes:r.map(l=>Qs(l.trim().replace(/^& /,""))).filter(Boolean),ensemble:r.map(l=>l.trim()).filter(Boolean).map(l=>l.startsWith("& ")),attentes:[],feux:[]});const o=Jr.get(s);o.attentes=o.etapes.map((l,c)=>gu(l,o.etapes.slice(0,c+1).some(p=>/four|°C/.test(p)))),o.feux=o.etapes.map((l,c)=>{var p,f;return((p=o.attentes[c])==null?void 0:p.genre)==="four"||((f=o.attentes[c])==null?void 0:f.genre)==="frais"?[]:fu(l)})}const vu=t=>Jr.get(t)??null;function T_(t,e){const r=e.etapes.map(a=>Qs(a.trim())).filter(Boolean),s=r.map((a,n)=>gu(a,r.slice(0,n+1).some(i=>/four|°C/.test(i))));Jr.set(t,{minutes:e.minutes,difficulte:e.difficulte,repos:null,reposFacultatif:!1,etapes:r,ensemble:r.map(()=>!1),attentes:s,feux:r.map((a,n)=>{var i,o;return((i=s[n])==null?void 0:i.genre)==="four"||((o=s[n])==null?void 0:o.genre)==="frais"?[]:fu(a)})})}const R_=t=>Jr.delete(t);function Zh(t){var n;let e=0;const r={};let s=0;t.etapes.forEach((i,o)=>{const l=t.attentes[o],c=l&&["mijote","four","cuit"].includes(l.genre)?l.minutes:0;l&&c&&(r[l.genre]=(r[l.genre]??0)+c),t.ensemble[o]?s=Math.max(s,c):(e+=s,s=c)}),e=Math.min(e+s,Math.max(0,t.minutes-5));const a=((n=Object.entries(r).sort((i,o)=>o[1]-i[1])[0])==null?void 0:n[0])??null;return{actif:Math.max(5,t.minutes-e),passif:e,genre:e?a:null}}const em=t=>{const e=/(\d+)\s°C/.exec(t.etapes.join(" "));return e?Number(e[1]):null},Ue="pas pour les tout-petits ni pendant la grossesse",Jt="Pour les tout-petits et pendant la grossesse : fais bien cuire les œufs, jaune compris.",Yt=t=>`${t} : pas entières ni en gros morceaux avant 5 ans, concasse-les finement pour les petits.`,Qe="Le vin ne s’évapore pas tout à fait à la cuisson : pour une version sans alcool, remplace-le par du bouillon.",tm={D08:`Œufs crus et amaretto : ${Ue}.`,D09:`Œufs crus : ${Ue}.`,SG01:`Poisson cru : ${Ue}.`,SG02:`Poisson cru : ${Ue}.`,E02:`Huîtres crues : ${Ue}.`,E01:`Foie gras : ${Ue}.`,D24:`Cœur coulant (œuf peu cuit) : ${Ue}.`,Q02:`Œufs à peine cuits : ${Ue}.`,Q07:Jt,Q29:Jt,MA3:Jt,TN1:Jt,TN2:Jt,TN3:Jt,Q23:"Pour les enfants, fais cuire les steaks hachés à cœur, sans les laisser rosés.",E03:`Saumon fumé : ${Ue}.`,E05:`Saumon fumé et tarama : ${Ue}.`,VN2:Yt("Cacahuètes"),TH1:Yt("Cacahuètes"),MA2:Yt("Amandes"),EQ04:Yt("Amandes"),E10:Yt("Noix"),US2:Yt("Noix"),F05:"Pour les petits, coupe les tomates cerises en quatre.",F06:"Pour les petits, coupe les grains de raisin en quatre et évite les bonbons durs.",D13:"Les cerises gardent leur noyau : préviens les enfants, ou dénoyaute-les pour les plus petits. Le kirsch est facultatif.",CD2:"Feuilles de manioc : jamais crues. Prends-les vendues pour la cuisine et respecte bien la cuisson.",F13:`Huile très chaude : les enfants restent loin du caquelon. Mayonnaise maison (œufs crus) : ${Ue}.`,W04:Qe,W06:Qe,W07:Qe,W10:Qe,W11:Qe,W16:Qe,W18:Qe,FR1:Qe,Q12:Qe,F11:Qe,F12:Qe,W09:"Le vin et le kirsch restent alcoolisés : pour les enfants, prépare la fondue avec du bouillon, sans kirsch.",BE1:"La bière ne s’évapore pas tout à fait à la cuisson : pour une version sans alcool, prends une bière sans alcool.",UK1:"Pour une pâte sans alcool, remplace la bière par de l’eau pétillante bien froide.",F14:"Le cidre ne s’évapore pas tout à fait à la cuisson : pour une version sans alcool, prends du jus de pomme.",D01:"Le rhum est facultatif : laisse-le de côté pour les enfants.",D12:"Le rhum est facultatif : laisse-le de côté pour les enfants. Pour les tout-petits, retire la fève de leur part."},rm=`Mayonnaise maison (œufs crus) : ${Ue} ; celle du commerce convient.`,O_=t=>Qs(tm[t.id]??(t.ingredients.some(e=>e.nom==="Mayonnaise")?rm:""))||null;function ja(t){if(t<60)return`${t} min`;const e=Math.floor(t/60),r=t%60;return r?`${e}h${String(r).padStart(2,"0")}`:`${e}h`}function D_(t){const e=t.libelle.replace(/\s/g," ").split(" à ")[1];if(!e)return`Ton minuteur de ${ja(t.minutes)} est terminé.`;const r=t.genre==="four"||t.genre==="cuit"||t.genre==="mijote"?"Vérifie la cuisson":"Regarde où ça en est";return`Ça fait ${ja(t.minutes)}. ${r} (durée prévue de ${ja(t.minutes)} à ${e.replace(" min"," min")}).`}function F_(t){const e=Math.ceil(t/1e3),r=Math.floor(e/3600),s=Math.floor(e%3600/60),a=String(e%60).padStart(2,"0");return r?`${r}:${String(s).padStart(2,"0")}:${a}`:`${s}:${a}`}const sm={four:["Cuisson au four","Four"],mijote:["Ça mijote","Mijote"],cuit:["Cuisson","Cuisson"],frais:["Au frais","Au frais"],leve:["La pâte lève","Pâte"],repos:["Repos","Repos"]},am=/\bcuire\s+(les|le|la|l['’])\s*([^\d,;:.()]+?)(?=\s+(?:épluchée?s?|environ|dans|à|au|aux|en|pendant|sur|avec|ensemble|jusqu|côté|et)\b|\s*\d|[,;:.(]|$)/i,nm={les:"des ",le:"du ",la:"de la "};function M_(t,e){const r=t.attentes[e];if(!r)return null;if(r.genre==="cuit"){const n=am.exec(t.etapes[e]);if(n){const i=n[2].trim(),o=n[1].toLowerCase();return{titre:`Cuisson ${nm[o]??"de l’"}${i}`,court:i.charAt(0).toUpperCase()+i.slice(1)}}}const[s,a]=sm[r.genre];return{titre:s,court:a}}const im=[[/cuit-vapeur/i,"Cuit-vapeur"],[/\bpoêle\b/i,"Poêle"],[/\bcasserole\b/i,"Casserole"],[/\bcocotte\b/i,"Cocotte"],[/\bmarmite\b|\bfaitout\b/i,"Marmite"],[/\bwok\b/i,"Wok"],[/\bsaladier\b/i,"Saladier"],[/\bplat\b/i,"Plat"],[/\b(?:un|le|du|au|ton) moule\b|\bmoule à\b|\bdémoule/i,"Moule"],[/\bramequins?\b/i,"Ramequins"],[/\bplaque\b/i,"Plaque du four"],[/papier cuisson/i,"Papier cuisson"],[/\bfouet\b|\bfouette/i,"Fouet"],[/\bbatteur\b|en neige/i,"Batteur"],[/\bmixe\b|\bmixeur\b|\bblender\b|\bmixe-/i,"Mixeur"],[/\brâpe\b|\brâpe-/i,"Râpe"],[/\bpassoire\b|(?:^|[\s,;'’])égoutte/i,"Passoire"],[/rouleau à pâtisserie|\babaisse\b/i,"Rouleau à pâtisserie"],[/\bthermomètre\b/i,"Thermomètre"],[/\bcaquelon\b/i,"Caquelon"],[/\bfriteuse\b/i,"Friteuse"],[/\bbarbecue\b|\bplancha\b/i,"Barbecue ou plancha"],[/\bcuit-?œufs?\b/i,"Cuit-œufs"],[/\bpoche à douille\b/i,"Poche à douille"],[/\bmoulin à légumes\b|presse-purée/i,"Presse-purée"]];function L_(t){const e=t.etapes.join(" "),r=[],s=em(t);(s||/\bfour\b|enfourne|gratine|fais rôtir/i.test(e))&&r.push(s?`Four ${s} °C`:"Four");for(const[a,n]of im)a.test(e)&&!r.includes(n)&&r.push(n);return r}const B_={quotidien:["#FFF3EA","#FFDCC8"],weekend:["#F5EFFD","#E2D6F8"],entree:["#EFF8F0","#D3EAD7"],dessert:["#FFF1F6","#F9D5E2"],fete:["#FFF8E5","#FBE2A9"],liste:["#F6F4FB","#E5E0F1"],bebe:["#EFF9F6","#CDE9E2"],boisson:["#FBF3EA","#EFD9C3"]},N_=[{key:"quotidien",label:"Plats du quotidien"},{key:"weekend",label:"Plats du week-end"},{key:"entree",label:"Entrées et apéros"},{key:"dessert",label:"Desserts et goûters"},{key:"fete",label:"Plats de fête"},{key:"boisson",label:"Cafés, thés et boissons"}],I_={maroc:{label:"Maroc",drapeau:"🇲🇦"},algerie:{label:"Algérie",drapeau:"🇩🇿"},tunisie:{label:"Tunisie",drapeau:"🇹🇳"},senegal:{label:"Sénégal",drapeau:"🇸🇳"},cotedivoire:{label:"Côte d’Ivoire",drapeau:"🇨🇮"},congo:{label:"Congo",drapeau:"🇨🇩"},france:{label:"France",drapeau:"🇫🇷"},belgique:{label:"Belgique",drapeau:"🇧🇪"},allemagne:{label:"Allemagne",drapeau:"🇩🇪"},italie:{label:"Italie",drapeau:"🇮🇹"},espagne:{label:"Espagne",drapeau:"🇪🇸"},uk:{label:"Royaume-Uni",drapeau:"🇬🇧"},usa:{label:"États-Unis",drapeau:"🇺🇸"},mexique:{label:"Mexique",drapeau:"🇲🇽"},argentine:{label:"Argentine",drapeau:"🇦🇷"},bresil:{label:"Brésil",drapeau:"🇧🇷"},vietnam:{label:"Vietnam",drapeau:"🇻🇳"},inde:{label:"Inde",drapeau:"🇮🇳"},thailande:{label:"Thaïlande",drapeau:"🇹🇭"},chine:{label:"Chine",drapeau:"🇨🇳"},cameroun:{label:"Cameroun",drapeau:"🇨🇲"},grece:{label:"Grèce",drapeau:"🇬🇷"},perou:{label:"Pérou",drapeau:"🇵🇪"},japon:{label:"Japon",drapeau:"🇯🇵"},coree:{label:"Corée",drapeau:"🇰🇷"},liban:{label:"Liban",drapeau:"🇱🇧"},turquie:{label:"Turquie",drapeau:"🇹🇷"}},om=[{key:"maghreb",label:"Maghreb",emoji:"🫖",pays:["maroc","algerie","tunisie"]},{key:"afrique",label:"Afrique",emoji:"🌍",pays:["senegal","cotedivoire","congo","cameroun"]},{key:"orient",label:"Moyen-Orient",emoji:"🫓",pays:["liban","turquie"]},{key:"europe",label:"Europe",emoji:"🏰",pays:["france","belgique","allemagne","italie","espagne","grece","uk"]},{key:"ameriques",label:"Amériques",emoji:"🌎",pays:["usa","mexique","perou","argentine","bresil"]},{key:"asie",label:"Asie",emoji:"🥢",pays:["vietnam","inde","thailande","chine","japon","coree"]}];function $_(t){const e=om.find(r=>r.key===t);return e?e.pays.map(r=>({pays:r,recettes:Re.filter(s=>s.pays[0]===r||s.pays.includes(r)&&!e.pays.includes(s.pays[0]))})).filter(r=>r.recettes.length):[]}const lm=[{key:"noel",label:"Noël",emoji:"🎄",jours:["Réveillon de Noël","Noël"]},{key:"nouvelan",label:"Nouvel An",emoji:"🥂",jours:["Saint-Sylvestre","Jour de l’an"]},{key:"epiphanie",label:"Épiphanie",emoji:"👑",jours:["Épiphanie"]},{key:"chandeleur",label:"Chandeleur",emoji:"🥞",jours:["Chandeleur"]},{key:"saintvalentin",label:"Saint-Valentin",emoji:"❤️",jours:["Saint-Valentin"]},{key:"mardigras",label:"Mardi gras",emoji:"🎭",jours:["Mardi gras"]},{key:"paques",label:"Pâques",emoji:"🐣",jours:["Pâques"]},{key:"parents",label:"Fête des mères",emoji:"💐",jours:["Fête des mères","Fête des pères"]},{key:"halloween",label:"Halloween",emoji:"🎃",jours:["Halloween"]},{key:"anniversaire",label:"Anniversaire",emoji:"🎂",jours:[]}],um=/^(.+?)(?:\s+(\d+(?:\.\d+)?)\s*(g|kg|cl|ml|l|pce|tranche|gousse|botte|rouleau|boule|pot|cas|cac))?((?:\s+[PBH])*)$/;function cm(t){const e=new Set;for(const r of t.split(",")){const[s,a]=r.trim().split("-").map(Number);if(!a)e.add(s);else for(let n=s;e.add(n),n!==a;n=n%12+1);}return[...e]}const dm=new Set(["W08","W09","F02","F04","F05","F06","E02"]);function pm(t){if(t.cat==="liste"||t.cat==="bebe"||t.cat==="boisson"||dm.has(t.id))return t;const e=a=>t.ingredients.some(n=>ce(n.nom)===ce(a)),r=t.ingredients.some(a=>/^(farine|pate)/.test(ce(a.nom))),s=[];return!e("Sel")&&(t.cat!=="dessert"||r)&&s.push({nom:"Sel",placard:!0,base:!1,parTete:!1}),!e("Poivre")&&t.cat!=="dessert"&&s.push({nom:"Poivre",placard:!0,base:!1,parTete:!1}),s.length?{...t,ingredients:[...t.ingredients,...s]}:t}const Re=`${hh.trim()}

${bh.trim()}

${wh.trim()}

${_h.trim()}`.split(/\n(?=# )/).map(t=>{const[e,...r]=t.trim().split(`
`),[s,a,n,i,o,l,c,p,f,v]=e.replace(/^#\s*/,"").split("|").map(b=>b.trim());return{id:s,nom:a,cat:n,parts:i.startsWith("plat:")?Number(i.slice(5)):null,mois:cm(o),emoji:l,mots:(c??"").split(",").map(b=>b.trim()).filter(Boolean),occasions:(p??"").split(",").map(b=>b.trim()).filter(Boolean),pays:(f??"").split(",").map(b=>b.trim()).filter(Boolean),ingredients:r.map(b=>b.trim()).filter(Boolean).map(b=>{const w=um.exec(b),y=w[4]??"";return{nom:w[1],qty:w[2]?Number(w[2]):void 0,unit:w[3],placard:y.includes("P"),base:y.includes("B"),parTete:y.includes("H")}}),regimes:[],objectifs:[],age:null,tags:v||yh[s]||""}}).map(({tags:t,...e})=>{const r=Dh(e.ingredients),s=Fh(t),a=["vegetarien","vegan","pescetarien","sansporc","sansgluten","sanslactose"],n=[...r.regimes,...s.regimes.filter(o=>!a.includes(o))];n.includes("keto")&&!n.includes("lowcarb")&&n.push("lowcarb"),Ih(e).ok&&n.push("grossesse"),$h.has(e.id)&&n.push("brunch");const i=[...r.objectifs.filter(o=>o!=="antiinflammatoire"||e.cat!=="bebe"),...s.objectifs.filter(o=>o!=="sanssucre"&&o!=="antiinflammatoire")];return e.cat==="liste"?{...e,regimes:[],objectifs:[],age:null}:{...e,regimes:n,objectifs:i,age:s.age}}).map(pm),to=new Map(mh.trim().split(`
`).map(t=>{const[e,r,s,a]=t.split("|"),[n,i]=r.split(" ");return[ce(e),{n:Number(n),dim:i,label:s,regle:a}]})),ro=new Map(fh.trim().split(`
`).map(t=>[ce(t.split("|")[0]),Number(t.split("|")[1])])),hm=(t,e)=>to.get(ce(t))??(e?to.get(ce(e.nom)):void 0),mm=(t,e)=>ro.get(ce(t))??(e?ro.get(ce(e.nom)):void 0),fm=t=>t===0?vs.adulte:t===1?vs.ado:t===2?vs.enfant:vs.bebe;function z_(t){return{personnes:Math.max(1,t.length),parts:Math.max(1,t.reduce((e,r)=>e+fm(r),0))}}const Bt=t=>String(Math.round(t*100)/100).replace(".",",");function gm(t){return Bt(t)}const so=(t,e,r=`${e}s`)=>`${Bt(t)} ${t>=2?r:e}`;function vm(t,e){switch(e){case"kg":return{n:t*1e3,dim:"g"};case"g":return{n:t,dim:"g"};case"l":return{n:t*100,dim:"cl"};case"ml":return{n:t/10,dim:"cl"};case"cas":return{n:t*1.5,dim:"cl"};case"cac":return{n:t*.5,dim:"cl"};case"cl":return{n:t,dim:"cl"};case"tranche":return{n:t,dim:"tranche"};case"gousse":return{n:t,dim:"gousse"};default:return{n:t,dim:"pce"}}}function bm(t,e,r=!1){const s=r?t:Math.max(.5,Math.round(t*2)/2);return`${Bt(s)} ${s>=2?"cuillères":"cuillère"} à ${e==="cas"?"soupe":"café"}`}const Gr=t=>Math.ceil(t-1e-4);function bs(t,e,r,s=!1){if(e==="g")return t>=1e3?`${Bt(t/1e3)} kg`:`${s?Bt(t):Math.round(t)} g`;if(e==="cl")return t>=100?`${Bt(t/100)} L`:`${Bt(s?t:Math.round(t*10)/10)} cl`;if(e==="tranche")return so(s?t:Gr(t),"tranche");if(e==="gousse")return so(s?t:Gr(t),"gousse");const a=r==="rouleau"?["rouleau","rouleaux"]:r==="boule"?["boule","boules"]:r==="pot"?["pot","pots"]:r==="botte"?["botte","bottes"]:r==="boite"?["boîte","boîtes"]:r==="sachet"?["sachet","sachets"]:r==="paquet"?["paquet","paquets"]:r==="barquette"?["barquette","barquettes"]:r==="bouteille"?["bouteille","bouteilles"]:r==="pincee"?["pincée","pincées"]:["pièce","pièces"];if(s)return`${String(Math.round(t*1e3)/1e3).replace(".",",")} ${t>=2?a[1]:a[0]}`;const n=Gr(t*2)/2;return`${gm(n)} ${n>=2?a[1]:a[0]}`}const ar=(t,e)=>Math.max(e,Gr(t/e)*e);function ym(t,e){let r=1/0;const s=t*.9,a=(n,i)=>{if(n>=s){n<r&&(r=n);return}if(!(i>=4))for(const o of e)a(n+o,i+1)};return a(0,0),r===1/0?ar(t,e[e.length-1]):r}function Pa(t,e,r,s=!1){const a=Fs(t.nom);if(t.qty===void 0||!t.unit)return{nom:t.nom,besoin:"",qte:"",achat:"",coche:!t.placard,placard:!!t.placard};const n=vm(t.qty*(t.parTete?r:e),t.unit),i=t.unit==="cas"||t.unit==="cac"?bm(t.qty*(t.parTete?r:e),t.unit,s):bs(n.n,n.dim,t.unit,s);if(t.placard)return{nom:t.nom,besoin:i,qte:"",achat:"",coche:!1,placard:!0};if(["boite","sachet","paquet","barquette","bouteille"].includes(t.unit)){const b=bs(Gr(n.n),"pce",t.unit,!0);return{nom:t.nom,besoin:i,qte:b,achat:b,coche:!0,placard:!1}}const o=t.base&&(n.dim==="g"&&n.n<=30||n.dim==="cl"&&n.n<=20||n.dim==="pce"&&n.n<=2),l=(a==null?void 0:a.u)??"",c=hm(t.nom,a),p=mm(t.nom,a);let f="",v=i;if(l==="kg"||l==="g"){const b=n.dim==="g"?n.n:n.dim==="cl"?n.n*10:n.n*(p??100);if(l==="kg"){const w=ar(b/1e3,a.p);f=ga({n:w,u:"kg"})}else{const w=ce(t.nom)===ce("viande hachée")||(a==null?void 0:a.nom)==="viande hachée"?ym(b,[350,500]):ar(b*.9,a.p);f=ga({n:w,u:"g"})}v=f}else if(l==="tranche"){const b=ar(n.n,a.p);f=ga({n:b,u:"tranche"}),v=f}else if(ce(t.nom)===ce("œufs")||(a==null?void 0:a.nom)==="œufs"){const b=ar(n.n,6);f=String(b),v=`${b} œufs`}else if(c&&(c.dim===n.dim||c.dim==="pce"&&n.dim==="g"&&p||c.dim==="g"&&n.dim==="pce"&&p)){const b=c.dim===n.dim?n.n:c.dim==="g"?n.n*p:n.n/p,w=c.regle==="frais"?.9:c.regle==="creme"?.8:1,y=Math.max(1,Math.ceil(b*w/c.n-1e-9));f=y===1?"":String(y),v=y===1?`1 ${c.label}`:`${y} × ${c.label}`}else{const b=n.dim==="g"&&p?n.n/p:n.dim==="g"||n.dim==="cl"?1:n.n,w=ar(b,a&&!a.u?a.p:1);f=w===1?"":String(w),v=n.dim==="g"||n.dim==="cl"?p?bs(w,"pce","pce"):`${w}`:bs(w,n.dim,t.unit)}return{nom:t.nom,besoin:i,qte:f,achat:v,coche:!o,placard:!!o}}const wm=new Set(["noix","pois","radis","ananas","anchois","maïs","cassis","jus","riz","brebis","os","merguez","pak"]),Sa={"Steak haché":["steak haché","steaks hachés"],"Patate douce":["patate douce","patates douces"],"Oignons nouveaux":["oignon nouveau","oignons nouveaux"],"Oignon rouge":["oignon rouge","oignons rouges"],"Poulet entier":["poulet entier","poulets entiers"],"Citron vert":["citron vert","citrons verts"],"Citron confit":["citron confit","citrons confits"],Chou:["chou","choux"],"Chou rouge":["chou rouge","choux rouges"],"Chou vert":["chou vert","choux verts"],"Chou-fleur":["chou-fleur","choux-fleurs"],"Saucisses fumées":["saucisse fumée","saucisses fumées"],"Bananes plantains":["banane plantain","bananes plantains"],"Pain pita":["pain pita","pains pita"],"Pains burger":["pain burger","pains burger"],"Biscuits cuillère":["biscuit cuillère","biscuits cuillère"],Saumon:["pavé de saumon","pavés de saumon"],Cabillaud:["dos de cabillaud","dos de cabillaud"],Vanille:["gousse de vanille","gousses de vanille"],"Levure boulangère":["sachet de levure boulangère","sachets de levure boulangère"],"Confit de canard":["cuisse de canard confite","cuisses de canard confites"],Céleri:null};function _m(t,e){if(t in Sa)return Sa[t]?Sa[t][0]:null;const r=t.charAt(0).toLowerCase()+t.slice(1),[s,...a]=r.split(" ");if(a.length&&!/^(de|d’|d'|à|au|aux|en)$/.test(a[0]))return null;const n=a.length?` ${a.join(" ")}`:"";return wm.has(s)?r:/eaux$/.test(s)||/oux$/.test(s)||/[^s]s$/.test(s)?s.slice(0,-1)+n:r}const U_=t=>_m(t.nom)?t.besoin.replace(/^(\d+(?:,\d+)?) pièces?$/,"$1"):t.besoin;function V_(t,e,r=1){if(t.cat==="bebe"){const a=e/(t.parts??4);return{lignes:t.ingredients.map(n=>Pa(n,a,a,!0)),plats:a}}if(t.parts){const a=Math.max(1,Math.ceil((e-1)/t.parts));return{lignes:t.ingredients.map(n=>Pa(n,a,a,t.id.startsWith("ajout-"))),plats:a}}const s=Math.max(1,Math.ceil(e*r*2-1e-9)/2);return{lignes:t.ingredients.map(a=>Pa(a,s,e,t.id.startsWith("ajout-"))),plats:null}}const Ca=t=>t.replace(/^(?:soiree|repas|diner|dejeuner|menu|recette|pack|idee|pour une|pour un|pour de|pour le|pour la|pour|des|de la|du|une|un|le|la|les)\s+/,""),qm=/^(?:(?:bon|bonne|petit|petite|grand|grande|gros|grosse) )?(?:(?:plat|assiette|casserole|cocotte|marmite|portion|part) (?:de la|de l|de|d|du) )?(?=.)/,jm=new Set(["a","au","aux","d","de","du","l","la","le","en","facon"]),Pm=new Set(["spaghetti","tagliatelle","penne","linguine","farfalle","coquillette","macaroni","fettuccine","rigatoni","fusilli","torsade"]),ao=t=>[...new Set(t.split(" ").filter(e=>e&&!jm.has(e)).map(e=>Pm.has(e)?"pate":e))].sort().join(" ");let qr=null;function Sm(t){if(!qr){qr=new Map;for(const r of Re)for(const s of[r.nom,...r.mots]){const a=ao(ce(s)),n=qr.get(a);qr.set(a,n===void 0||n===r?r:null)}}const e=ao(t);return e.includes(" ")?qr.get(e)??null:null}let Be=null;const H_=t=>{Be=t},no=t=>Be?[Be.dit(t.nom)??t.nom,t.nom]:[t.nom,...t.mots],io=t=>(Be==null?void 0:Be.dit(t))??t;function G_(t){var o;const e=(Be==null?void 0:Be.vers(t))??t,r=Ca(Ca(ce(e))),s=l=>Re.find(c=>ce(c.nom)===l||c.mots.some(p=>ce(p)===l)),a=s(ce(e));if(a)return a;const n=s(r)?r:Ca(r.replace(qm,""));if(n.length<3)return null;const i=s(n)??Sm(n);return i||(n.length<5?null:((o=kl(n,Re.flatMap(l=>[l.nom,...l.mots].map(c=>[l,ce(c)])),([,l])=>l,(l,c)=>l[0]===c[0]))==null?void 0:o[0])??null)}function Q_(t){const e=ce(t);if(!e)return Re;const r=Re.filter(n=>no(n).some(i=>ce(i).includes(e))||n.ingredients.some(i=>!i.placard&&ce(io(i.nom)).startsWith(e)));if(r.length||e.length<4)return r;const s=e.split(" ").filter(n=>n.length>=4),a=n=>{const i=ce(n).split(" ");return s.every(o=>i.some(l=>qi(o,l)!==null||l.length>o.length&&qi(o,l.slice(0,o.length))!==null))};return Re.filter(n=>no(n).some(a)||n.ingredients.some(i=>!i.placard&&a(io(i.nom))))}function W_(t=new Date,e=6,r=()=>!0){const s=t.getMonth()+1,a=c=>c.cat==="quotidien"||c.cat==="weekend"?0:1,n=Re.filter(c=>c.mois.length<12&&c.mois.includes(s)&&c.cat!=="liste"&&c.cat!=="bebe"&&r(c)).sort((c,p)=>a(c)-a(p)||c.mois.length-p.mois.length),i=["Q01","Q05","Q02","D01","Q04","Q23","Q24","D04","Q11","Q10"].map(c=>Re.find(p=>p.id===c)).filter(r),o=Math.floor(t.getTime()/864e5),l=[];for(const c of[...n.slice(0,Math.ceil(e/2)),...i.map((p,f)=>i[(f+o)%i.length])])!l.includes(c)&&l.length<e&&l.push(c);if(l.length<e)for(const c of[...n,...Re.filter(p=>a(p)===0&&p.mois.includes(s)&&r(p))])!l.includes(c)&&l.length<e&&l.push(c);return l}function K_(t,e=2,r=()=>!0){return t.length<2?[]:Re.filter(s=>s.cat!=="liste"&&s.cat!=="bebe"&&r(s)).map(s=>{const a=s.ingredients.filter(i=>!i.placard&&!i.base),n=a.filter(i=>t.some(o=>Cl(o,i.nom)||Fs(o)&&Fs(o)===Fs(i.nom))).length;return{recette:s,ont:n,manque:a.length-n,score:n/Math.max(1,a.length)}}).filter(s=>s.ont>=2&&s.manque>0).sort((s,a)=>a.score-s.score||a.ont-s.ont).slice(0,e).map(({recette:s,ont:a,manque:n})=>({recette:s,ont:a,manque:n}))}const Ea=t=>new Date(t.getFullYear(),t.getMonth(),t.getDate()).getTime();function Cm(t=new Date){const e=Ea(t),r=[...rn(t.getFullYear()),...rn(t.getFullYear()+1)].filter(s=>Ea(s.date)>=e);return lm.map(s=>{const a=r.filter(o=>s.jours.includes(o.nom)).sort((o,l)=>o.date.getTime()-l.date.getTime())[0],n=a?Math.round((Ea(a.date)-e)/864e5):null,i=s.key==="parents"&&a?a.nom:s.label;return{key:s.key,label:i,emoji:s.emoji,date:(a==null?void 0:a.date)??null,dans:n}}).sort((s,a)=>(s.dans??1e9)-(a.dans??1e9))}const oo={entree:0,fete:1,weekend:1,quotidien:1,dessert:2,liste:3,bebe:3,boisson:2.5};function J_(t){return Re.filter(e=>e.occasions.includes(t)).sort((e,r)=>oo[e.cat]-oo[r.cat])}const Y_=t=>t.cat==="entree"?"Entrées et apéros":t.cat==="dessert"?"Desserts":t.cat==="boisson"?"Boissons":t.cat==="liste"?"Listes":"Plats";function X_(t){return`Préparons ${{nouvelan:"le Nouvel An",epiphanie:"l’Épiphanie",chandeleur:"la Chandeleur",saintvalentin:"la Saint-Valentin",parents:`la ${t.label.toLowerCase()}`,anniversaire:"un anniversaire"}[t.key]??t.label}`}const Yr=new Map,Z_=t=>{Yr.clear();for(const e of t)Yr.set(e.recette.id,e)};function Em(t){var r;const e=ce(t);if(!Xt||Xt.plats!==Be){Xt={plats:Be,m:new Map};for(const s of Re)if(s.cat!=="liste")for(const a of[s.nom,Be==null?void 0:Be.dit(s.nom)])a&&!Xt.m.has(ce(a))&&Xt.m.set(ce(a),s)}return Xt.m.get(e)??((r=[...Yr.values()].find(s=>ce(s.recette.nom)===e))==null?void 0:r.recette)??null}let Xt=null;const bu=t=>t.id.startsWith("ajout-"),e1=t=>{var e;return((e=Yr.get(t))==null?void 0:e.recette)??Re.find(r=>r.id===t)},yu=t=>{var e;return bu(t)?((e=Yr.get(t.id))==null?void 0:e.image)??null:null},wu=t=>bu(t)?null:`./art/plats/${t.id}.webp`,xm=t=>{const e=vu(t.id);return!!e&&e.minutes<=30&&(!e.repos||e.reposFacultatif)};function t1(){const t={quotidien:0,weekend:0,fete:0,entree:1,dessert:2,liste:3,bebe:3,boisson:2.5};return Re.filter(e=>e.cat!=="bebe"&&e.cat!=="boisson"&&xm(e)).sort((e,r)=>t[e.cat]-t[r.cat])}function r1(t=new Date){const e=t.getMonth()+1,r=Math.floor((t.getTime()-t.getTimezoneOffset()*6e4)/864e5),s=t.getDay()===6,a=c=>p=>{let f=Math.imul(c|0,2654435761);for(const v of p.id)f=Math.imul(f^v.charCodeAt(0),16777619);return(f>>>0)/4294967296},n=Re.filter(c=>{if(c.cat!=="quotidien"&&!(s&&c.cat==="weekend")||!c.mois.includes(e))return!1;const p=vu(c.id);return p?s||Zh(p).actif<=30&&p.minutes<=75&&(!p.repos||p.reposFacultatif):!1}),i=n.filter(c=>c.mois.length<12),o=n.filter(c=>c.mois.length===12);if(i.length){const c=a(Math.floor(r/i.length));i.sort((f,v)=>c(f)-c(v));const p=r%i.length;i.push(...i.splice(0,p))}const l=a(r);return[...i,...o.sort((c,p)=>l(c)-l(p))]}const s1=(t,e=new Date)=>t.mois.length<12&&t.mois.includes(e.getMonth()+1);function a1(t=new Date,e=40){return Cm(t).find(r=>r.dans!==null&&r.dans<=e)??null}const _u=["Qui veut quoi ?","Who wants what?","¿Quién quiere qué?","Quem quer o quê?","Chi vuole cosa?","Wer möchte was?"],qu=[{icone:"🍽️",art:"repas",noms:["Repas","Meal","Comida","Refeição","Pasto","Essen"]},{icone:"🥤",art:"boissons",noms:["Boissons","Drinks","Bebidas","Bebidas","Bevande","Getränke"]},{icone:"🍪",art:"gouter",noms:["Goûter","Snack","Merienda","Lanche","Merenda","Snack"]},{icone:"🌅",art:"petit-dej",noms:["Petit-déjeuner","Breakfast","Desayuno","Café da manhã","Colazione","Frühstück"],courts:["Petit-déj","Breakfast","Desayuno","Café","Colazione","Frühstück"],anciens:["Pequeno-almoço"]}],km=[`
# Vite fait|Quick ideas|Algo rápido|Algo rápido|Qualcosa di veloce|Schnell gemacht
🍕|courses/pizza|Pizza|Pizza|Pizza|Pizza|Pizza|Pizza
🍝|courses/pates-bolognaise|Pâtes|Pasta|Pasta|Macarrão|Pasta|Nudeln
🍔|courses/burger|Burger|Burger|Hamburguesa|Hambúrguer|Hamburger|Burger
🥗|courses/salade-cesar|Salade|Salad|Ensalada|Salada|Insalata|Salat
🍜|courses/nouilles|Nouilles|Noodles|Fideos|Yakisoba|Noodles|Asianudeln
🍣|courses/sushi|Sushis|Sushi|Sushi|Sushi|Sushi|Sushi
-🍜|courses/nouilles|Nouilles|Noodles|Fideos|Massa|Noodles|Nudeln
`,`
# Chaud|Hot|Caliente|Quente|Calde|Heiß
☕|plats/BO02|Cappuccino|Cappuccino|Capuchino|Cappuccino|Cappuccino|Cappuccino
☕|plats/BO01|Expresso|Espresso|Expreso|Expresso|Espresso|Espresso
☕|plats/BO03|Café latte|Caffè latte|Café con leche|Café com leite|Caffellatte|Milchkaffee
☕|plats/BO04|Latte macchiato au caramel|Caramel latte macchiato|Latte macchiato con caramelo|Latte macchiato com caramelo|Latte macchiato al caramello|Latte macchiato mit Karamell
☕|plats/D18|Chocolat chaud|Hot chocolate|Chocolate caliente|Chocolate quente|Cioccolata calda|Heiße Schokolade
🍵|courses/the|Thé|Tea|Té|Chá|Tè|Tee
🫖|plats/BO08|Thé à la menthe|Mint tea|Té con menta|Chá de hortelã|Tè alla menta|Minztee
🫖|plats/BO10|Chaï latte|Chai latte|Chai latte|Chai latte|Chai latte|Chai Latte
🍵|plats/BO09|Matcha latte|Matcha latte|Matcha latte|Matcha latte|Matcha latte|Matcha Latte
🌼|courses/infusion|Tisane|Herbal tea|Infusión|Chá de ervas|Tisana|Kräutertee
# Frais|Cold|Frío|Gelado|Fresche|Kalt
🍋|plats/BO11|Citronnade maison|Homemade lemonade|Limonada casera|Limonada caseira|Limonata fatta in casa|Hausgemachte Limonade
🍓|plats/BO12|Smoothie banane-fraise|Strawberry banana smoothie|Batido de plátano y fresa|Smoothie de banana e morango|Frullato banana e fragola|Erdbeer-Bananen-Smoothie
🧊|plats/BO06|Café glacé|Iced coffee|Café con hielo|Café gelado|Caffè freddo|Eiskaffee
🧃|courses/jus-orange|Jus d’orange|Orange juice|Zumo de naranja|Suco de laranja|Succo d’arancia|Orangensaft
🧃|courses/jus-pomme|Jus de pomme|Apple juice|Zumo de manzana|Suco de maçã|Succo di mela|Apfelsaft
🧊|courses/the-glace|Thé glacé|Iced tea|Té helado|Chá gelado|Tè freddo|Eistee
🥤|courses/sirop-menthe|Sirop à l’eau|Cordial|Refresco de sirope|Xarope com água|Acqua e sciroppo|Sirup mit Wasser
💧|courses/eau|Eau|Water|Agua|Água|Acqua|Wasser
-☕|plats/BO01|Café|Coffee|Café|Café|Caffè|Kaffee
-🧃|courses/jus-multifruits|Jus|Juice|Zumo|Sumo|Succo|Saft
`,`
# Les biscuits|Cookies|Galletas|Biscoitos|Biscotti|Kekse
🍪|courses/cookies|Cookie|Cookie|Cookie|Cookie|Cookie|Cookie
🍪|courses/biscuits|Petit LU|Butter biscuit|Galleta de mantequilla|Biscoito de manteiga|Biscotto al burro|Butterkeks
🍪|courses/biscuits-fourres|Prince|Chocolate sandwich cookie|Galleta rellena de chocolate|Biscoito recheado|Biscotto farcito al cioccolato|Doppelkeks
🍪|courses/speculoos|Spéculoos|Speculoos|Speculoos|Speculoos|Speculoos|Spekulatius
🧁|courses/madeleines|Madeleine|Madeleine|Magdalena|Madeleine|Madeleine|Madeleine
🍫|courses/brownie|Brownie|Brownie|Brownie|Brownie|Brownie|Brownie
# Et aussi|And also|Y también|E também|E anche|Und auch
🥞|courses/crepes|Crêpe|Crêpe|Crepe|Crepe|Crêpe|Crêpe
🧇|courses/gaufre|Gaufre|Waffle|Gofre|Waffle|Waffle|Waffel
🍞|courses/pain-au-lait|Pain au lait|Milk roll|Pan de leche|Pão de leite|Panino al latte|Milchbrötchen
🍎|courses/pomme|Pomme|Apple|Manzana|Maçã|Mela|Apfel
🍌|courses/banane|Banane|Banana|Plátano|Banana|Banana|Banane
🍏|courses/compote|Compote|Applesauce|Compota|Purê de maçã|Purea di frutta|Apfelmus
🥛|courses/yaourt|Yaourt|Yogurt|Yogur|Iogurte|Yogurt|Joghurt
☕|plats/D18|Chocolat chaud|Hot chocolate|Chocolate caliente|Chocolate quente|Cioccolata calda|Heiße Schokolade
🥛|plats/BO07|Babyccino|Babyccino|Babyccino|Babyccino|Babyccino|Babyccino
-🍪|courses/cookies|Cookie|Cookie|Galleta|Bolacha|Biscotto|Keks
`,`
# À boire|To drink|Para beber|Para beber|Da bere|Zu trinken
☕|plats/BO02|Cappuccino|Cappuccino|Capuchino|Cappuccino|Cappuccino|Cappuccino
☕|plats/BO01|Expresso|Espresso|Expreso|Expresso|Espresso|Espresso
☕|plats/BO03|Café latte|Caffè latte|Café con leche|Café com leite|Caffellatte|Milchkaffee
☕|plats/D18|Chocolat chaud|Hot chocolate|Chocolate caliente|Chocolate quente|Cioccolata calda|Heiße Schokolade
🍵|courses/the|Thé|Tea|Té|Chá|Tè|Tee
🧃|courses/jus-orange|Jus d’orange|Orange juice|Zumo de naranja|Suco de laranja|Succo d’arancia|Orangensaft
# À manger|To eat|Para comer|Para comer|Da mangiare|Zu essen
🥐|courses/croissant|Croissant|Croissant|Cruasán|Croissant|Cornetto|Croissant
🍫|courses/pain-chocolat|Pain au chocolat|Chocolate croissant|Napolitana de chocolate|Pão de chocolate|Fagottino al cioccolato|Schokocroissant
🥖|courses/baguette|Tartines|Toast|Tostadas|Torradas|Pane e marmellata|Belegte Brote
🥣|courses/cereales|Céréales|Cereal|Cereales|Cereal|Cereali|Cornflakes
🍳|courses/oeufs|Œufs|Eggs|Huevos|Ovos|Uova|Eier
🥞|courses/pancakes|Pancakes|Pancakes|Tortitas|Panquecas|Pancake|Pancakes
🍞|courses/brioche|Brioche|Brioche|Brioche|Brioche|Brioche|Brioche
🥣|courses/muesli|Muesli|Granola|Muesli|Granola|Muesli|Müsli
🍓|courses/panier-fruits|Fruits|Fruit|Fruta|Frutas|Frutta|Obst
-🥣|courses/cereales|Céréales|Cereal|Cereales|Cereais|Cereali|Müsli
`],n1=t=>[t.image_url,...t.photo_urls??[]].filter(e=>!!e),Am=t=>t.choix??[t.option_index],ju=["fr","en","es","pt","it","de"],Pu=km.map(t=>{const e=[];for(const r of t.trim().split(`
`)){if(r.startsWith("# ")){e.push({titre:r.slice(2).split("|"),l:[]});continue}const s=!r.startsWith("-"),[a,n,...i]=(s?r:r.slice(1)).split("|");e[e.length-1].l.push({emoji:a,art:n,noms:i,proposee:s})}return e}),Tm=t=>t.replace(/^[^\p{L}\p{N}]+/u,"").trim(),Su=(t,e)=>`${t?`${t} `:""}${e}`.slice(0,80).trim(),Cu=(t,e)=>({emoji:t.emoji,nom:t.noms[e],image:`./art/${t.art}.webp`,dit:Su(t.emoji,t.noms[e])}),nn=new Map;for(const t of[!0,!1])for(const e of Pu.flat())for(const r of e.l)if(r.proposee===t)for(const s of r.noms){const a=ce(s);nn.has(a)||nn.set(a,r)}function Rm(t){const e=Math.max(0,ju.indexOf(t)),r=_u[e],s=qu.map(({icone:a,art:n,noms:i,courts:o},l)=>{const c=Pu[l].map(p=>({titre:p.titre[e],l:p.l.filter(f=>f.proposee).map(f=>Cu(f,e))}));return{icone:a,art:`./art/mochi/${n}.webp`,nom:i[e],court:(o==null?void 0:o[e])??i[e],question:`${a} ${i[e]} · ${r}`,groupes:c}});return{titre:r,types:s,i:e}}const i1=(t,e=()=>null)=>{const r=e(t.nom)??t.nom;return{emoji:t.emoji,nom:r,image:yu(t)??wu(t),dit:Su(t.emoji,r)}};function Eu(t,e){const r=Math.max(0,ju.indexOf(e)),s=Tm(t),a=nn.get(ce(s)),n=s?Em(s):null;return s&&a&&((n==null?void 0:n.nom)!==s||a.noms.includes(s))?{...Cu(a,r),dit:t}:{emoji:s&&s!==t.trim()?t.slice(0,t.indexOf(s)).trim():"",nom:(n==null?void 0:n.nom)??(s||t),image:n?yu(n)??wu(n):null,dit:t}}const Om=new Map(_u.flatMap(t=>qu.flatMap((e,r)=>[...e.noms,...e.anciens??[]].map(s=>[`${e.icone} ${s} · ${t}`,r]))));function o1(t,e){const r=Om.get(t??"");return r===void 0?null:{...Rm(e).types[r],k:r,lire:s=>Eu(s,e)}}function l1(t,e,r){return t.map((s,a)=>{const n=e.filter(i=>Am(i).includes(a));return{idee:Eu(s,r),n:n.length,qui:n.flatMap(i=>i.member_id??[])}}).filter(s=>s.n).sort((s,a)=>a.n-s.n)}function u1(t,e){const r=Math.max(0,t.findIndex(s=>s.id===e));return{index:r,actuelle:t[r]??null,recente:t[r-1]??null,ancienne:t[r+1]??null}}const Dm={noel:"noël",chateau:"château",chateaux:"châteaux",musee:"musée",musees:"musées",theatre:"théâtre",eglise:"église",foret:"forêt",creperie:"crêperie",patisserie:"pâtisserie",fete:"fête",fetes:"fêtes",elysees:"élysées",opera:"opéra",cafe:"café",cafes:"cafés",etoile:"étoile",chatelet:"châtelet",republique:"république",ile:"île",iles:"îles",lumiere:"lumière",lumieres:"lumières",hotel:"hôtel",ecole:"école",cinema:"cinéma",mediatheque:"médiathèque",bibliotheque:"bibliothèque",metro:"métro",jaures:"jaurès",ete:"été",marche:"marche",boulangerie:"boulangerie",brasserie:"brasserie",epicerie:"épicerie",fromagerie:"fromagerie",degustation:"dégustation",marches:"marchés",galettes:"galettes",creperies:"crêperies",pres:"prés",geant:"géant",geante:"géante",feerie:"féerie",feerique:"féerique"},Fm=new Set(["ete","pres","marche","marches"]),Mm=[[/\bmarch[eé]s? de no[eë]l\b/giu,"marché de noël"],[/\bvillage de no[eë]l\b/giu,"village de noël"],[/\bsaint[- ]germain[- ]des[- ]pres\b/giu,"saint-germain-des-prés"],[/\bchamps[- ][eé]lys[eé]es\b/giu,"champs-élysées"],[/\bcet ete\b/giu,"cet été"]];function lo(t,e){return t===t.toUpperCase()&&t!==t.toLowerCase()?e.toUpperCase():e.split(/(\s+|-)/).map((r,s)=>{const a=t.split(/(\s+|-)/)[s]??"";return a&&a[0]===a[0].toUpperCase()&&a[0]!==a[0].toLowerCase()?r.charAt(0).toUpperCase()+r.slice(1):r}).join("")}function ys(t){if(!t)return t;let e=t;for(const[r,s]of Mm)e=e.replace(r,a=>lo(a,s));return e.replace(new RegExp("\\p{L}+","gu"),r=>{const s=r.toLowerCase(),a=Dm[s];return!a||a===s||Fm.has(s)?r:lo(r,a)})}const Lm=Symbol.for("@supabase/supabase-js.traceContextExtractor");function Bm(){return globalThis[Lm]}function Nm(t,e,r,s){function a(n){return n instanceof r?n:new r(function(i){i(n)})}return new(r||(r=Promise))(function(n,i){function o(p){try{c(s.next(p))}catch(f){i(f)}}function l(p){try{c(s.throw(p))}catch(f){i(f)}}function c(p){p.done?n(p.value):a(p.value).then(o,l)}c((s=s.apply(t,e||[])).next())})}const Im=t=>t?(...e)=>t(...e):(...e)=>fetch(...e);class ri extends Error{constructor(e,r="FunctionsError",s){super(e),this.name=r,this.context=s}toJSON(){return{name:this.name,message:this.message,context:this.context}}}class $m extends ri{constructor(e){super("Failed to send a request to the Edge Function","FunctionsFetchError",e)}}class uo extends ri{constructor(e){super("Relay Error invoking the Edge Function","FunctionsRelayError",e)}}class co extends ri{constructor(e){super("Edge Function returned a non-2xx status code","FunctionsHttpError",e)}}var on;(function(t){t.Any="any",t.ApNortheast1="ap-northeast-1",t.ApNortheast2="ap-northeast-2",t.ApSouth1="ap-south-1",t.ApSoutheast1="ap-southeast-1",t.ApSoutheast2="ap-southeast-2",t.CaCentral1="ca-central-1",t.EuCentral1="eu-central-1",t.EuWest1="eu-west-1",t.EuWest2="eu-west-2",t.EuWest3="eu-west-3",t.SaEast1="sa-east-1",t.UsEast1="us-east-1",t.UsWest1="us-west-1",t.UsWest2="us-west-2"})(on||(on={}));class zm{constructor(e,{headers:r={},customFetch:s,region:a=on.Any}={}){this.url=e,this.headers=r,this.region=a,this.fetch=Im(s)}setAuth(e){this.headers.Authorization=`Bearer ${e}`}invoke(e){return Nm(this,arguments,void 0,function*(r,s={}){var a,n;let i,o,l;try{const{headers:c,method:p,body:f,signal:v,timeout:b}=s;let w={},{region:y}=s;y||(y=this.region);const j=new URL(`${this.url}/${r}`);y&&y!=="any"&&(w["x-region"]=y,j.searchParams.set("forceFunctionRegion",y));let C;const A=!!c&&Object.keys(c).some(te=>te.toLowerCase()==="content-type");f&&!A?typeof Blob<"u"&&f instanceof Blob||f instanceof ArrayBuffer?(w["Content-Type"]=f.type||"application/octet-stream",C=f):typeof f=="string"?(w["Content-Type"]="text/plain",C=f):typeof FormData<"u"&&f instanceof FormData?C=f:(w["Content-Type"]="application/json",C=JSON.stringify(f)):f&&typeof f!="string"&&!(typeof Blob<"u"&&f instanceof Blob)&&!(f instanceof ArrayBuffer)&&!(typeof FormData<"u"&&f instanceof FormData)?C=JSON.stringify(f):C=f;let k=v;b&&(o=new AbortController,i=setTimeout(()=>o.abort(),b),v?(k=o.signal,l=()=>o.abort(),v.addEventListener("abort",l)):k=o.signal);const N=yield this.fetch(j.toString(),{method:p||"POST",headers:Object.assign(Object.assign(Object.assign({},w),this.headers),c),body:C,signal:k}).catch(te=>{throw new $m(te)}),I=N.headers.get("x-relay-error");if(I&&I==="true")throw new uo(N);if(!N.ok)throw new co(N);let U=((a=N.headers.get("Content-Type"))!==null&&a!==void 0?a:"text/plain").split(";")[0].trim().toLowerCase(),H;return U==="application/json"?H=yield N.json():U==="application/octet-stream"||U==="application/pdf"?H=yield N.blob():U==="text/event-stream"?H=N:U==="multipart/form-data"?H=yield N.formData():H=yield N.text(),{data:H,error:null,response:N}}catch(c){return{data:null,error:c,response:c instanceof co||c instanceof uo?c.context:void 0}}finally{i&&clearTimeout(i),l&&((n=s.signal)===null||n===void 0||n.removeEventListener("abort",l))}})}}var ur=class extends Error{constructor(t){super(t.message),this.name="PostgrestError",this.details=t.details,this.hint=t.hint,this.code=t.code}toJSON(){return{name:this.name,message:this.message,details:this.details,hint:this.hint,code:this.code}}};const xu=3,po=t=>Math.min(1e3*2**t,3e4),Um=[520,503],ku=["GET","HEAD","OPTIONS"];function Xr(t){"@babel/helpers - typeof";return Xr=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(e){return typeof e}:function(e){return e&&typeof Symbol=="function"&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},Xr(t)}function Vm(t,e){if(Xr(t)!="object"||!t)return t;var r=t[Symbol.toPrimitive];if(r!==void 0){var s=r.call(t,e);if(Xr(s)!="object")return s;throw new TypeError("@@toPrimitive must return a primitive value.")}return(e==="string"?String:Number)(t)}function Hm(t){var e=Vm(t,"string");return Xr(e)=="symbol"?e:e+""}function Gm(t,e,r){return(e=Hm(e))in t?Object.defineProperty(t,e,{value:r,enumerable:!0,configurable:!0,writable:!0}):t[e]=r,t}function ho(t,e){var r=Object.keys(t);if(Object.getOwnPropertySymbols){var s=Object.getOwnPropertySymbols(t);e&&(s=s.filter(function(a){return Object.getOwnPropertyDescriptor(t,a).enumerable})),r.push.apply(r,s)}return r}function Nt(t){for(var e=1;e<arguments.length;e++){var r=arguments[e]!=null?arguments[e]:{};e%2?ho(Object(r),!0).forEach(function(s){Gm(t,s,r[s])}):Object.getOwnPropertyDescriptors?Object.defineProperties(t,Object.getOwnPropertyDescriptors(r)):ho(Object(r)).forEach(function(s){Object.defineProperty(t,s,Object.getOwnPropertyDescriptor(r,s))})}return t}function mo(t,e){return new Promise(r=>{if(e!=null&&e.aborted){r();return}const s=setTimeout(()=>{e==null||e.removeEventListener("abort",a),r()},t);function a(){clearTimeout(s),r()}e==null||e.addEventListener("abort",a)})}function Qm(t,e,r,s){return!(!s||r>=xu||!ku.includes(t)||!Um.includes(e))}async function Au(t,e,r,s){let a=0;for(;;){const l=Nt({},r.headers);a>0&&(l["X-Retry-Count"]=String(a));let c;try{c=await t(e,{method:r.method,headers:l,body:r.body,signal:r.signal})}catch(p){var n;if((p==null?void 0:p.name)==="AbortError"||(p==null?void 0:p.code)==="ABORT_ERR"||(p==null?void 0:p.name)==="TimeoutError"&&(!((n=r.signal)===null||n===void 0)&&n.aborted)||!ku.includes(r.method))throw p;if(s&&a<xu){const f=po(a);a++,await mo(f,r.signal);continue}throw p}if(Qm(r.method,c.status,a,s)){var i,o;const p=(i=(o=c.headers)===null||o===void 0?void 0:o.get("Retry-After"))!==null&&i!==void 0?i:null,f=p!==null?Math.max(0,parseInt(p,10)||0)*1e3:po(a);await c.text(),a++,await mo(f,r.signal);continue}return c}}var Wm=class{constructor(t){var e,r,s,a,n;this.shouldThrowOnError=!1,this.retryEnabled=!0,this.method=t.method,this.url=t.url,this.headers=new Headers(t.headers),this.schema=t.schema,this.body=t.body,this.shouldThrowOnError=(e=t.shouldThrowOnError)!==null&&e!==void 0?e:!1,this.signal=t.signal,this.isMaybeSingle=(r=t.isMaybeSingle)!==null&&r!==void 0?r:!1,this.shouldStripNulls=(s=t.shouldStripNulls)!==null&&s!==void 0?s:!1,this.urlLengthLimit=(a=t.urlLengthLimit)!==null&&a!==void 0?a:8e3,this.retryEnabled=(n=t.retry)!==null&&n!==void 0?n:!0,t.fetch?this.fetch=t.fetch:this.fetch=fetch}throwOnError(){return this.shouldThrowOnError=!0,this}stripNulls(){if(this.headers.get("Accept")==="text/csv")throw new Error("stripNulls() cannot be used with csv()");return this.shouldStripNulls=!0,this}setHeader(t,e){return this.headers=new Headers(this.headers),this.headers.set(t,e),this}retry(t){return this.retryEnabled=t,this}then(t,e){var r=this;if(this.schema===void 0||(["GET","HEAD"].includes(this.method)?this.headers.set("Accept-Profile",this.schema):this.headers.set("Content-Profile",this.schema)),this.method!=="GET"&&this.method!=="HEAD"&&this.headers.set("Content-Type","application/json"),this.shouldStripNulls){const i=this.headers.get("Accept");i==="application/vnd.pgrst.object+json"?this.headers.set("Accept","application/vnd.pgrst.object+json;nulls=stripped"):(!i||i==="application/json")&&this.headers.set("Accept","application/vnd.pgrst.array+json;nulls=stripped")}const s=this.fetch;let n=(async()=>{const i={};r.headers.forEach((l,c)=>{i[c]=l});const o=await Au(s,r.url.toString(),{method:r.method,headers:i,body:JSON.stringify(r.body,(l,c)=>typeof c=="bigint"?c.toString():c),signal:r.signal},r.retryEnabled);return await r.processResponse(o)})();return this.shouldThrowOnError||(n=n.catch(i=>{var o;let l="",c="",p="";const f=i==null?void 0:i.cause;if(f){var v,b,w,y;const A=(v=f==null?void 0:f.message)!==null&&v!==void 0?v:"",k=(b=f==null?void 0:f.code)!==null&&b!==void 0?b:"";l=`${(w=i==null?void 0:i.name)!==null&&w!==void 0?w:"FetchError"}: ${i==null?void 0:i.message}`,l+=`

Caused by: ${(y=f==null?void 0:f.name)!==null&&y!==void 0?y:"Error"}: ${A}`,k&&(l+=` (${k})`),f!=null&&f.stack&&(l+=`
${f.stack}`)}else{var j;l=(j=i==null?void 0:i.stack)!==null&&j!==void 0?j:""}const C=this.url.toString().length;return(i==null?void 0:i.name)==="AbortError"||(i==null?void 0:i.code)==="ABORT_ERR"?(p="",c="Request was aborted (timeout or manual cancellation)",C>this.urlLengthLimit&&(c+=`. Note: Your request URL is ${C} characters, which may exceed server limits. If selecting many fields, consider using views. If filtering with large arrays (e.g., .in('id', [many IDs])), consider using an RPC function to pass values server-side.`)):((f==null?void 0:f.name)==="HeadersOverflowError"||(f==null?void 0:f.code)==="UND_ERR_HEADERS_OVERFLOW")&&(p="",c="HTTP headers exceeded server limits (typically 16KB)",C>this.urlLengthLimit&&(c+=`. Your request URL is ${C} characters. If selecting many fields, consider using views. If filtering with large arrays (e.g., .in('id', [200+ IDs])), consider using an RPC function instead.`)),{success:!1,error:{message:`${(o=i==null?void 0:i.name)!==null&&o!==void 0?o:"FetchError"}: ${i==null?void 0:i.message}`,details:l,hint:c,code:p},data:null,count:null,status:0,statusText:""}})),n.then(t,e)}async processResponse(t){var e=this;let r=null,s=null,a=null,n=t.status,i=t.statusText;if(t.ok){var o,l;if(e.method!=="HEAD"){var c;const b=await t.text();if(b!=="")if(e.headers.get("Accept")==="text/csv")s=b;else if(e.headers.get("Accept")&&(!((c=e.headers.get("Accept"))===null||c===void 0)&&c.includes("application/vnd.pgrst.plan+text")))s=b;else try{s=JSON.parse(b)}catch{if(r={message:b},s=null,e.shouldThrowOnError)throw new ur({message:b,details:"",hint:"",code:""})}}const f=(o=e.headers.get("Prefer"))===null||o===void 0?void 0:o.match(/count=(exact|planned|estimated)/),v=(l=t.headers.get("content-range"))===null||l===void 0?void 0:l.split("/");if(f&&v&&v.length>1&&(a=parseInt(v[1])),e.isMaybeSingle&&Array.isArray(s))if(s.length>1){if(r={code:"PGRST116",details:`Results contain ${s.length} rows, application/vnd.pgrst.object+json requires 1 row`,hint:null,message:"JSON object requested, multiple (or no) rows returned"},s=null,a=null,n=406,i="Not Acceptable",e.shouldThrowOnError){var p;throw new ur(Nt(Nt({},r),{},{hint:(p=r.hint)!==null&&p!==void 0?p:""}))}}else s.length===1?s=s[0]:s=null}else{const f=await t.text();try{r=JSON.parse(f),Array.isArray(r)&&t.status===404&&(s=[],r=null,n=200,i="OK")}catch{t.status===404&&f===""?(n=204,i="No Content"):r={message:f}}if(r&&e.shouldThrowOnError)throw new ur(r)}return{success:r===null,error:r,data:s,count:a,status:n,statusText:i}}returns(){return this}overrideTypes(){return this}},Km=class extends Wm{throwOnError(){return super.throwOnError()}select(t){let e=!1;const r=(t??"*").split("").map(s=>/\s/.test(s)&&!e?"":(s==='"'&&(e=!e),s)).join("");return this.url.searchParams.set("select",r),this.headers.append("Prefer","return=representation"),this}order(t,{ascending:e=!0,nullsFirst:r,foreignTable:s,referencedTable:a=s}={}){const n=a?`${a}.order`:"order",i=this.url.searchParams.get(n);return this.url.searchParams.set(n,`${i?`${i},`:""}${t}.${e?"asc":"desc"}${r===void 0?"":r?".nullsfirst":".nullslast"}`),this}limit(t,{foreignTable:e,referencedTable:r=e}={}){const s=typeof r>"u"?"limit":`${r}.limit`;return this.url.searchParams.set(s,`${t}`),this}range(t,e,{foreignTable:r,referencedTable:s=r}={}){const a=typeof s>"u"?"offset":`${s}.offset`,n=typeof s>"u"?"limit":`${s}.limit`;return this.url.searchParams.set(a,`${t}`),this.url.searchParams.set(n,`${e-t+1}`),this}abortSignal(t){return this.signal=t,this}single(){return this.headers.set("Accept","application/vnd.pgrst.object+json"),this}maybeSingle(){return this.isMaybeSingle=!0,this}csv(){return this.headers.set("Accept","text/csv"),this}geojson(){return this.headers.set("Accept","application/geo+json"),this}explain({analyze:t=!1,verbose:e=!1,settings:r=!1,buffers:s=!1,wal:a=!1,format:n="text"}={}){var i;const o=[t?"analyze":null,e?"verbose":null,r?"settings":null,s?"buffers":null,a?"wal":null].filter(Boolean).join("|"),l=(i=this.headers.get("Accept"))!==null&&i!==void 0?i:"application/json";return this.headers.set("Accept",`application/vnd.pgrst.plan+${n}; for="${l}"; options=${o};`),n==="json"?this:this}rollback(){return this.headers.append("Prefer","tx=rollback"),this}returns(){return this}maxAffected(t){return this.headers.append("Prefer","handling=strict"),this.headers.append("Prefer",`max-affected=${t}`),this}};const fo=new RegExp("[,()]");var nr=class extends Km{throwOnError(){return super.throwOnError()}eq(t,e){return this.url.searchParams.append(t,`eq.${e}`),this}neq(t,e){return this.url.searchParams.append(t,`neq.${e}`),this}gt(t,e){return this.url.searchParams.append(t,`gt.${e}`),this}gte(t,e){return this.url.searchParams.append(t,`gte.${e}`),this}lt(t,e){return this.url.searchParams.append(t,`lt.${e}`),this}lte(t,e){return this.url.searchParams.append(t,`lte.${e}`),this}like(t,e){return this.url.searchParams.append(t,`like.${e}`),this}likeAllOf(t,e){return this.url.searchParams.append(t,`like(all).{${e.join(",")}}`),this}likeAnyOf(t,e){return this.url.searchParams.append(t,`like(any).{${e.join(",")}}`),this}ilike(t,e){return this.url.searchParams.append(t,`ilike.${e}`),this}ilikeAllOf(t,e){return this.url.searchParams.append(t,`ilike(all).{${e.join(",")}}`),this}ilikeAnyOf(t,e){return this.url.searchParams.append(t,`ilike(any).{${e.join(",")}}`),this}regexMatch(t,e){return this.url.searchParams.append(t,`match.${e}`),this}regexIMatch(t,e){return this.url.searchParams.append(t,`imatch.${e}`),this}is(t,e){return this.url.searchParams.append(t,`is.${e}`),this}isDistinct(t,e){return this.url.searchParams.append(t,`isdistinct.${e}`),this}in(t,e){const r=Array.from(new Set(e)).map(s=>typeof s=="string"&&fo.test(s)?`"${s}"`:`${s}`).join(",");return this.url.searchParams.append(t,`in.(${r})`),this}notIn(t,e){const r=Array.from(new Set(e)).map(s=>typeof s=="string"&&fo.test(s)?`"${s}"`:`${s}`).join(",");return this.url.searchParams.append(t,`not.in.(${r})`),this}contains(t,e){return typeof e=="string"?this.url.searchParams.append(t,`cs.${e}`):Array.isArray(e)?this.url.searchParams.append(t,`cs.{${e.join(",")}}`):this.url.searchParams.append(t,`cs.${JSON.stringify(e)}`),this}containedBy(t,e){return typeof e=="string"?this.url.searchParams.append(t,`cd.${e}`):Array.isArray(e)?this.url.searchParams.append(t,`cd.{${e.join(",")}}`):this.url.searchParams.append(t,`cd.${JSON.stringify(e)}`),this}rangeGt(t,e){return this.url.searchParams.append(t,`sr.${e}`),this}rangeGte(t,e){return this.url.searchParams.append(t,`nxl.${e}`),this}rangeLt(t,e){return this.url.searchParams.append(t,`sl.${e}`),this}rangeLte(t,e){return this.url.searchParams.append(t,`nxr.${e}`),this}rangeAdjacent(t,e){return this.url.searchParams.append(t,`adj.${e}`),this}overlaps(t,e){return typeof e=="string"?this.url.searchParams.append(t,`ov.${e}`):this.url.searchParams.append(t,`ov.{${e.join(",")}}`),this}textSearch(t,e,{config:r,type:s}={}){let a="";s==="plain"?a="pl":s==="phrase"?a="ph":s==="websearch"&&(a="w");const n=r===void 0?"":`(${r})`;return this.url.searchParams.append(t,`${a}fts${n}.${e}`),this}match(t){return Object.entries(t).filter(([e,r])=>r!==void 0).forEach(([e,r])=>{this.url.searchParams.append(e,`eq.${r}`)}),this}not(t,e,r){return this.url.searchParams.append(t,`not.${e}.${r}`),this}or(t,{foreignTable:e,referencedTable:r=e}={}){const s=r?`${r}.or`:"or";return this.url.searchParams.append(s,`(${t})`),this}filter(t,e,r){return this.url.searchParams.append(t,`${e}.${r}`),this}},Jm=class{constructor(t,{headers:e={},schema:r,fetch:s,urlLengthLimit:a=8e3,retry:n}){this.url=t,this.headers=new Headers(e),this.schema=r,this.fetch=s,this.urlLengthLimit=a,this.retry=n}cloneRequestState(){return{url:new URL(this.url.toString()),headers:new Headers(this.headers)}}select(t,e){const{head:r=!1,count:s}=e??{},a=r?"HEAD":"GET";let n=!1;const i=(t??"*").split("").map(c=>/\s/.test(c)&&!n?"":(c==='"'&&(n=!n),c)).join(""),{url:o,headers:l}=this.cloneRequestState();return o.searchParams.set("select",i),s&&l.append("Prefer",`count=${s}`),new nr({method:a,url:o,headers:l,schema:this.schema,fetch:this.fetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}insert(t,{count:e,defaultToNull:r=!0}={}){var s;const a="POST",{url:n,headers:i}=this.cloneRequestState();if(e&&i.append("Prefer",`count=${e}`),r||i.append("Prefer","missing=default"),Array.isArray(t)){const o=t.reduce((l,c)=>l.concat(Object.keys(c)),[]);if(o.length>0){const l=[...new Set(o)].map(c=>`"${c}"`);n.searchParams.set("columns",l.join(","))}}return new nr({method:a,url:n,headers:i,schema:this.schema,body:t,fetch:(s=this.fetch)!==null&&s!==void 0?s:fetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}upsert(t,{onConflict:e,ignoreDuplicates:r=!1,count:s,defaultToNull:a=!0}={}){var n;const i="POST",{url:o,headers:l}=this.cloneRequestState();if(l.append("Prefer",`resolution=${r?"ignore":"merge"}-duplicates`),e!==void 0&&o.searchParams.set("on_conflict",e),s&&l.append("Prefer",`count=${s}`),a||l.append("Prefer","missing=default"),Array.isArray(t)){const c=t.reduce((p,f)=>p.concat(Object.keys(f)),[]);if(c.length>0){const p=[...new Set(c)].map(f=>`"${f}"`);o.searchParams.set("columns",p.join(","))}}return new nr({method:i,url:o,headers:l,schema:this.schema,body:t,fetch:(n=this.fetch)!==null&&n!==void 0?n:fetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}update(t,{count:e}={}){var r;const s="PATCH",{url:a,headers:n}=this.cloneRequestState();return e&&n.append("Prefer",`count=${e}`),new nr({method:s,url:a,headers:n,schema:this.schema,body:t,fetch:(r=this.fetch)!==null&&r!==void 0?r:fetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}delete({count:t}={}){var e;const r="DELETE",{url:s,headers:a}=this.cloneRequestState();return t&&a.append("Prefer",`count=${t}`),new nr({method:r,url:s,headers:a,schema:this.schema,fetch:(e=this.fetch)!==null&&e!==void 0?e:fetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}};function Ym(t,e){try{const i=JSON.parse(t);if(i&&typeof i=="object"&&!Array.isArray(i)){var r,s,a,n;return new ur({message:String((r=i.message)!==null&&r!==void 0?r:t),details:(s=i.details)!==null&&s!==void 0?s:"",hint:(a=i.hint)!==null&&a!==void 0?a:"",code:(n=i.code)!==null&&n!==void 0?n:""})}}catch{}return new ur({message:t||e,details:"",hint:"",code:""})}function go(t,e,r){var s;const a=t;return{success:!1,error:new ur({message:`${(s=a==null?void 0:a.name)!==null&&s!==void 0?s:"FetchError"}: ${a==null?void 0:a.message}`,details:"",hint:"",code:""}),data:null,count:null,status:e,statusText:r}}function Xm(t,e){return e===void 0||e<=0?t:(r,s)=>{const a=new AbortController,n=setTimeout(()=>a.abort(),e),i=s==null?void 0:s.signal;if(i){if(i.aborted)return clearTimeout(n),t(r,s);const o=()=>{clearTimeout(n),a.abort()};return i.addEventListener("abort",o,{once:!0}),t(r,Nt(Nt({},s),{},{signal:a.signal})).finally(()=>{clearTimeout(n),i.removeEventListener("abort",o)})}return t(r,Nt(Nt({},s),{},{signal:a.signal})).finally(()=>clearTimeout(n))}}var Zm=class Tu{constructor(e,{headers:r={},schema:s,fetch:a,timeout:n,urlLengthLimit:i=8e3,retry:o,wrapFetch:l}={}){this.url=e,this.headers=new Headers(r),this.schemaName=s,this.urlLengthLimit=i,this.timeout=n,this.wrapFetch=l,this.baseFetch=a??globalThis.fetch,this.fetch=this.baseFetch?this.decorateFetch(this.baseFetch):void 0,this.retry=o}decorateFetch(e){return Xm(this.wrapFetch?this.wrapFetch(e):e,this.timeout)}from(e,r){var s,a;if(!e||typeof e!="string"||e.trim()==="")throw new Error("Invalid relation name: relation must be a non-empty string.");return new Jm(new URL(`${this.url}/${e}`),{headers:new Headers(this.headers),schema:this.schemaName,fetch:r!=null&&r.fetch?this.decorateFetch(r.fetch):this.fetch,urlLengthLimit:(s=r==null?void 0:r.urlLengthLimit)!==null&&s!==void 0?s:this.urlLengthLimit,retry:(a=r==null?void 0:r.retry)!==null&&a!==void 0?a:this.retry})}schema(e){return new Tu(this.url,{headers:this.headers,schema:e,fetch:this.baseFetch,timeout:this.timeout,wrapFetch:this.wrapFetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}async getOpenApiSpec(){var e=this,r;const s=new Headers(e.headers);s.set("Accept","application/openapi+json"),e.schemaName&&s.set("Accept-Profile",e.schemaName);const a={};s.forEach((c,p)=>{a[p]=c});const n=(r=e.fetch)!==null&&r!==void 0?r:globalThis.fetch;let i;try{var o;i=await Au(n,`${e.url}/`,{method:"GET",headers:a},(o=e.retry)!==null&&o!==void 0?o:!0)}catch(c){return go(c,0,"")}let l;try{l=await i.text()}catch(c){return go(c,i.status,i.statusText)}if(i.ok)try{return{success:!0,error:null,data:JSON.parse(l),count:null,status:i.status,statusText:i.statusText}}catch{}return{success:!1,error:Ym(l,i.statusText),data:null,count:null,status:i.status,statusText:i.statusText}}rpc(e,r={},{head:s=!1,get:a=!1,count:n}={}){var i;let o;const l=new URL(`${this.url}/rpc/${e}`);let c;const p=b=>b!==null&&typeof b=="object"&&(!Array.isArray(b)||b.some(p)),f=s&&Object.values(r).some(p);f?(o="POST",c=r):s||a?(o=s?"HEAD":"GET",Object.entries(r).filter(([b,w])=>w!==void 0).map(([b,w])=>[b,Array.isArray(w)?`{${w.join(",")}}`:`${w}`]).forEach(([b,w])=>{l.searchParams.append(b,w)})):(o="POST",c=r);const v=new Headers(this.headers);return f?v.set("Prefer",n?`count=${n},return=minimal`:"return=minimal"):n&&v.set("Prefer",`count=${n}`),new nr({method:o,url:l,headers:v,schema:this.schemaName,body:c,fetch:(i=this.fetch)!==null&&i!==void 0?i:fetch,urlLengthLimit:this.urlLengthLimit,retry:this.retry})}};class ef{constructor(){}static detectEnvironment(){var e;if(typeof WebSocket<"u")return{type:"native",wsConstructor:WebSocket};const r=globalThis;if(typeof globalThis<"u"&&typeof r.WebSocket<"u")return{type:"native",wsConstructor:r.WebSocket};const s=typeof global<"u"?global:void 0;if(s&&typeof s.WebSocket<"u")return{type:"native",wsConstructor:s.WebSocket};if(typeof globalThis<"u"&&typeof r.WebSocketPair<"u"&&typeof globalThis.WebSocket>"u")return{type:"cloudflare",error:"Cloudflare Workers detected. WebSocket clients are not supported in Cloudflare Workers.",workaround:"Use Cloudflare Workers WebSocket API for server-side WebSocket handling, or deploy to a different runtime."};if(typeof globalThis<"u"&&r.EdgeRuntime||typeof navigator<"u"&&(!((e=navigator.userAgent)===null||e===void 0)&&e.includes("Vercel-Edge")))return{type:"unsupported",error:"Edge runtime detected (Vercel Edge/Netlify Edge). WebSockets are not supported in edge functions.",workaround:"Use serverless functions or a different deployment target for WebSocket functionality."};const a=globalThis.process;if(a){const n=a.versions;if(n&&n.node)return{type:"unsupported",error:"Node.js detected but native WebSocket not found.",workaround:"Ensure you are running Node.js 22+ or provide a WebSocket implementation via the transport option."}}return{type:"unsupported",error:"Unknown JavaScript runtime without WebSocket support.",workaround:"Ensure you're running in a supported environment (browser, Node.js, Deno) or provide a custom WebSocket implementation."}}static getWebSocketConstructor(){const e=this.detectEnvironment();if(e.wsConstructor)return e.wsConstructor;let r=e.error||"WebSocket not supported in this environment.";throw e.workaround&&(r+=`

Suggested solution: ${e.workaround}`),new Error(r)}static isWebSocketSupported(){try{return this.detectEnvironment().type==="native"}catch{return!1}}}const tf="2.119.0",rf=`realtime-js/${tf}`,Ru="1.0.0",Ou="2.0.0",sf=Ou,af=1e4,nf=15e3,of=1e4,lf=100,St={closed:"closed",errored:"errored",joined:"joined",joining:"joining",leaving:"leaving"},Du={close:"phx_close",error:"phx_error",join:"phx_join",leave:"phx_leave",access_token:"access_token"},ln={connecting:"connecting",closing:"closing",closed:"closed"};class Zr{constructor(e){this.HEADER_LENGTH=1,this.USER_BROADCAST_PUSH_META_LENGTH=6,this.KINDS={userBroadcastPush:3,userBroadcast:4},this.BINARY_ENCODING=0,this.JSON_ENCODING=1,this.BROADCAST_EVENT="broadcast",this.allowedMetadataKeys=Zr.DEFAULT_METADATA_KEYS,this.allowedMetadataKeys=e??Zr.DEFAULT_METADATA_KEYS}encode(e,r){if(e.event===this.BROADCAST_EVENT&&!(e.payload instanceof ArrayBuffer)&&typeof e.payload.event=="string")return r(this._binaryEncodeUserBroadcastPush(e));let s=[e.join_ref,e.ref,e.topic,e.event,e.payload];return r(JSON.stringify(s))}_binaryEncodeUserBroadcastPush(e){var r;return this._isArrayBuffer((r=e.payload)===null||r===void 0?void 0:r.payload)?this._encodeBinaryUserBroadcastPush(e):this._encodeJsonUserBroadcastPush(e)}_encodeBinaryUserBroadcastPush(e){var r,s;const a=(s=(r=e.payload)===null||r===void 0?void 0:r.payload)!==null&&s!==void 0?s:new ArrayBuffer(0);return this._encodeUserBroadcastPush(e,this.BINARY_ENCODING,a)}_encodeJsonUserBroadcastPush(e){var r,s;const a=(s=(r=e.payload)===null||r===void 0?void 0:r.payload)!==null&&s!==void 0?s:{},i=new TextEncoder().encode(JSON.stringify(a)).buffer;return this._encodeUserBroadcastPush(e,this.JSON_ENCODING,i)}_encodeUserBroadcastPush(e,r,s){var a,n;const i=new TextEncoder,o=i.encode(e.topic),l=i.encode((a=e.ref)!==null&&a!==void 0?a:""),c=i.encode((n=e.join_ref)!==null&&n!==void 0?n:""),p=i.encode(e.payload.event),f=this.allowedMetadataKeys?this._pick(e.payload,this.allowedMetadataKeys):{},v=i.encode(Object.keys(f).length===0?"":JSON.stringify(f));if(c.length>255)throw new Error(`joinRef length ${c.length} exceeds maximum of 255`);if(l.length>255)throw new Error(`ref length ${l.length} exceeds maximum of 255`);if(o.length>255)throw new Error(`topic length ${o.length} exceeds maximum of 255`);if(p.length>255)throw new Error(`userEvent length ${p.length} exceeds maximum of 255`);if(v.length>255)throw new Error(`metadata length ${v.length} exceeds maximum of 255`);const b=this.USER_BROADCAST_PUSH_META_LENGTH+c.length+l.length+o.length+p.length+v.length,w=new ArrayBuffer(this.HEADER_LENGTH+b),y=new DataView(w),j=new Uint8Array(w);let C=0;y.setUint8(C++,this.KINDS.userBroadcastPush),y.setUint8(C++,c.length),y.setUint8(C++,l.length),y.setUint8(C++,o.length),y.setUint8(C++,p.length),y.setUint8(C++,v.length),y.setUint8(C++,r),j.set(c,C),C+=c.length,j.set(l,C),C+=l.length,j.set(o,C),C+=o.length,j.set(p,C),C+=p.length,j.set(v,C),C+=v.length;var A=new Uint8Array(w.byteLength+s.byteLength);return A.set(new Uint8Array(w),0),A.set(new Uint8Array(s),w.byteLength),A.buffer}decode(e,r){if(this._isArrayBuffer(e)){let s=this._binaryDecode(e);return r(s)}if(typeof e=="string"){const s=JSON.parse(e),[a,n,i,o,l]=s;return r({join_ref:a,ref:n,topic:i,event:o,payload:l})}return r({})}_binaryDecode(e){const r=new DataView(e),s=r.getUint8(0),a=new TextDecoder;switch(s){case this.KINDS.userBroadcast:return this._decodeUserBroadcast(e,r,a)}}_decodeUserBroadcast(e,r,s){const a=r.getUint8(1),n=r.getUint8(2),i=r.getUint8(3),o=r.getUint8(4);let l=this.HEADER_LENGTH+4;const c=s.decode(e.slice(l,l+a));l=l+a;const p=s.decode(e.slice(l,l+n));l=l+n;const f=s.decode(e.slice(l,l+i));l=l+i;const v=e.slice(l,e.byteLength),b=o===this.JSON_ENCODING?JSON.parse(s.decode(v)):v,w={type:this.BROADCAST_EVENT,event:p,payload:b};return i>0&&(w.meta=JSON.parse(f)),{join_ref:null,ref:null,topic:c,event:this.BROADCAST_EVENT,payload:w}}_isArrayBuffer(e){var r;return e instanceof ArrayBuffer||((r=e==null?void 0:e.constructor)===null||r===void 0?void 0:r.name)==="ArrayBuffer"}_pick(e,r){return!e||typeof e!="object"?{}:Object.fromEntries(Object.entries(e).filter(([s])=>r.includes(s)))}}Zr.DEFAULT_METADATA_KEYS=["persist"];var ge;(function(t){t.abstime="abstime",t.bool="bool",t.date="date",t.daterange="daterange",t.float4="float4",t.float8="float8",t.int2="int2",t.int4="int4",t.int4range="int4range",t.int8="int8",t.int8range="int8range",t.json="json",t.jsonb="jsonb",t.money="money",t.numeric="numeric",t.oid="oid",t.reltime="reltime",t.text="text",t.time="time",t.timestamp="timestamp",t.timestamptz="timestamptz",t.timetz="timetz",t.tsrange="tsrange",t.tstzrange="tstzrange"})(ge||(ge={}));const vo=(t,e,r={})=>{var s;const a=(s=r.skipTypes)!==null&&s!==void 0?s:[];return e?Object.keys(e).reduce((n,i)=>(n[i]=uf(i,t,e,a),n),{}):{}},uf=(t,e,r,s)=>{const a=e.find(o=>o.name===t),n=a==null?void 0:a.type,i=r[t];return n&&!s.includes(n)?Fu(n,i):un(i)},Fu=(t,e)=>{if(t.charAt(0)==="_"){const r=t.slice(1,t.length);return hf(e,r)}switch(t){case ge.bool:return cf(e);case ge.float4:case ge.float8:case ge.int2:case ge.int4:case ge.int8:case ge.numeric:case ge.oid:return df(e);case ge.json:case ge.jsonb:return pf(e);case ge.timestamp:return mf(e);case ge.abstime:case ge.date:case ge.daterange:case ge.int4range:case ge.int8range:case ge.money:case ge.reltime:case ge.text:case ge.time:case ge.timestamptz:case ge.timetz:case ge.tsrange:case ge.tstzrange:return un(e);default:return un(e)}},un=t=>t,cf=t=>{switch(t){case"t":return!0;case"f":return!1;default:return t}},df=t=>{if(typeof t=="string"){const e=parseFloat(t);if(!Number.isNaN(e))return e}return t},pf=t=>{if(typeof t=="string")try{return JSON.parse(t)}catch{return t}return t},hf=(t,e)=>{if(typeof t!="string")return t;const r=t.length-1,s=t[r];if(t[0]==="{"&&s==="}"){let n;const i=t.slice(1,r);try{n=JSON.parse("["+i+"]")}catch{n=i?i.split(","):[]}return n.map(o=>Fu(e,o))}return t},mf=t=>typeof t=="string"?t.replace(" ","T"):t,Mu=t=>{const e=new URL(t);return e.protocol=e.protocol.replace(/^ws/i,"http"),e.pathname=e.pathname.replace(/\/+$/,"").replace(/\/socket\/websocket$/i,"").replace(/\/socket$/i,"").replace(/\/websocket$/i,""),e.pathname===""||e.pathname==="/"?e.pathname="/api/broadcast":e.pathname=e.pathname+"/api/broadcast",e.href};var cr=t=>typeof t=="function"?t:function(){return t},ff=typeof self<"u"?self:null,ir=typeof window<"u"?window:null,at=ff||ir||globalThis,gf="2.0.0",vf=1e4,bf=1e3,yf=100,nt={connecting:0,open:1,closing:2,closed:3},Fe={closed:"closed",errored:"errored",joined:"joined",joining:"joining",leaving:"leaving"},ht={close:"phx_close",error:"phx_error",join:"phx_join",reply:"phx_reply",leave:"phx_leave"},cn={longpoll:"longpoll",websocket:"websocket"},wf={complete:4},dn="base64url.bearer.phx.",ws=class{constructor(t,e,r,s){this.channel=t,this.event=e,this.payload=r||function(){return{}},this.receivedResp=null,this.timeout=s,this.timeoutTimer=null,this.recHooks=[],this.sent=!1,this.ref=void 0}resend(t){this.timeout=t,this.reset(),this.send()}send(){this.hasReceived("timeout")||(this.startTimeout(),this.sent=!0,this.channel.socket.push({topic:this.channel.topic,event:this.event,payload:this.payload(),ref:this.ref,join_ref:this.channel.joinRef()}))}receive(t,e){return this.hasReceived(t)&&e(this.receivedResp.response),this.recHooks.push({status:t,callback:e}),this}reset(){this.cancelRefEvent(),this.ref=null,this.refEvent=null,this.receivedResp=null,this.sent=!1}destroy(){this.cancelRefEvent(),this.cancelTimeout()}matchReceive({status:t,response:e,_ref:r}){this.recHooks.filter(s=>s.status===t).forEach(s=>s.callback(e))}cancelRefEvent(){this.refEvent&&this.channel.off(this.refEvent)}cancelTimeout(){clearTimeout(this.timeoutTimer),this.timeoutTimer=null}startTimeout(){this.timeoutTimer&&this.cancelTimeout(),this.ref=this.channel.socket.makeRef(),this.refEvent=this.channel.replyEventName(this.ref),this.channel.on(this.refEvent,t=>{this.cancelRefEvent(),this.cancelTimeout(),this.receivedResp=t,this.matchReceive(t)}),this.timeoutTimer=setTimeout(()=>{this.trigger("timeout",{})},this.timeout)}hasReceived(t){return this.receivedResp&&this.receivedResp.status===t}trigger(t,e){this.channel.trigger(this.refEvent,{status:t,response:e})}},Lu=class{constructor(t,e){this.callback=t,this.timerCalc=e,this.timer=void 0,this.tries=0}reset(){this.tries=0,clearTimeout(this.timer)}scheduleTimeout(){clearTimeout(this.timer),this.timer=setTimeout(()=>{this.tries=this.tries+1,this.callback()},this.timerCalc(this.tries+1))}},_f=class{constructor(t,e,r){this.state=Fe.closed,this.topic=t,this.params=cr(e||{}),this.socket=r,this.bindings=[],this.bindingRef=0,this.timeout=this.socket.timeout,this.joinedOnce=!1,this.joinPush=new ws(this,ht.join,this.params,this.timeout),this.pushBuffer=[],this.stateChangeRefs=[],this.rejoinTimer=new Lu(()=>{this.socket.isConnected()&&this.rejoin()},this.socket.rejoinAfterMs),this.stateChangeRefs.push(this.socket.onError(()=>this.rejoinTimer.reset())),this.stateChangeRefs.push(this.socket.onOpen(()=>{this.rejoinTimer.reset(),this.isErrored()&&this.rejoin()})),this.joinPush.receive("ok",()=>{this.state=Fe.joined,this.rejoinTimer.reset(),this.pushBuffer.forEach(s=>s.send()),this.pushBuffer=[]}),this.joinPush.receive("error",s=>{this.state=Fe.errored,this.socket.hasLogger()&&this.socket.log("channel",`error ${this.topic}`,s),this.socket.isConnected()&&this.rejoinTimer.scheduleTimeout()}),this.onClose(()=>{this.rejoinTimer.reset(),this.socket.hasLogger()&&this.socket.log("channel",`close ${this.topic}`),this.state=Fe.closed,this.socket.remove(this)}),this.onError(s=>{this.socket.hasLogger()&&this.socket.log("channel",`error ${this.topic}`,s),this.isJoining()&&this.joinPush.reset(),this.state=Fe.errored,this.socket.isConnected()&&this.rejoinTimer.scheduleTimeout()}),this.joinPush.receive("timeout",()=>{this.socket.hasLogger()&&this.socket.log("channel",`timeout ${this.topic}`,this.joinPush.timeout),new ws(this,ht.leave,cr({}),this.timeout).send(),this.state=Fe.errored,this.joinPush.reset(),this.socket.isConnected()&&this.rejoinTimer.scheduleTimeout()}),this.on(ht.reply,(s,a)=>{this.trigger(this.replyEventName(a),s)})}join(t=this.timeout){if(this.joinedOnce)throw new Error("tried to join multiple times. 'join' can only be called a single time per channel instance");return this.timeout=t,this.joinedOnce=!0,this.rejoin(),this.joinPush}teardown(){this.pushBuffer.forEach(t=>t.destroy()),this.pushBuffer=[],this.rejoinTimer.reset(),this.joinPush.destroy(),this.state=Fe.closed,this.bindings=[]}onClose(t){this.on(ht.close,t)}onError(t){return this.on(ht.error,e=>t(e))}on(t,e){let r=this.bindingRef++;return this.bindings.push({event:t,ref:r,callback:e}),r}off(t,e){this.bindings=this.bindings.filter(r=>!(r.event===t&&(typeof e>"u"||e===r.ref)))}canPush(){return this.socket.isConnected()&&this.isJoined()}push(t,e,r=this.timeout){if(e=e||{},!this.joinedOnce)throw new Error(`tried to push '${t}' to '${this.topic}' before joining. Use channel.join() before pushing events`);let s=new ws(this,t,function(){return e},r);return this.canPush()?s.send():(s.startTimeout(),this.pushBuffer.push(s)),s}leave(t=this.timeout){this.rejoinTimer.reset(),this.joinPush.cancelTimeout(),this.state=Fe.leaving;let e=()=>{this.socket.hasLogger()&&this.socket.log("channel",`leave ${this.topic}`),this.trigger(ht.close,"leave")},r=new ws(this,ht.leave,cr({}),t);return r.receive("ok",()=>e()).receive("timeout",()=>e()),r.send(),this.canPush()||r.trigger("ok",{}),r}onMessage(t,e,r){return e}filterBindings(t,e,r){return!0}isMember(t,e,r,s){return this.topic!==t?!1:s&&s!==this.joinRef()?(this.socket.hasLogger()&&this.socket.log("channel","dropping outdated message",{topic:t,event:e,payload:r,joinRef:s}),!1):!0}joinRef(){return this.joinPush.ref}rejoin(t=this.timeout){this.isLeaving()||(this.socket.leaveOpenTopic(this.topic),this.state=Fe.joining,this.joinPush.resend(t))}trigger(t,e,r,s){let a=this.onMessage(t,e,r,s);if(e&&!a)throw new Error("channel onMessage callbacks must return the payload, modified or unmodified");let n=this.bindings.filter(i=>i.event===t&&this.filterBindings(i,e,r));for(let i=0;i<n.length;i++)n[i].callback(a,r,s||this.joinRef())}replyEventName(t){return`chan_reply_${t}`}isClosed(){return this.state===Fe.closed}isErrored(){return this.state===Fe.errored}isJoined(){return this.state===Fe.joined}isJoining(){return this.state===Fe.joining}isLeaving(){return this.state===Fe.leaving}},Ws=class{static request(t,e,r,s,a,n,i){if(at.XDomainRequest){let o=new at.XDomainRequest;return this.xdomainRequest(o,t,e,s,a,n,i)}else if(at.XMLHttpRequest){let o=new at.XMLHttpRequest;return this.xhrRequest(o,t,e,r,s,a,n,i)}else{if(at.fetch&&at.AbortController)return this.fetchRequest(t,e,r,s,a,n,i);throw new Error("No suitable XMLHttpRequest implementation found")}}static fetchRequest(t,e,r,s,a,n,i){let o={method:t,headers:r,body:s},l=null;return a&&(l=new AbortController,setTimeout(()=>l.abort(),a),o.signal=l.signal),at.fetch(e,o).then(c=>c.text()).then(c=>this.parseJSON(c)).then(c=>i&&i(c)).catch(c=>{c.name==="AbortError"&&n?n():i&&i(null)}),l}static xdomainRequest(t,e,r,s,a,n,i){return t.timeout=a,t.open(e,r),t.onload=()=>{let o=this.parseJSON(t.responseText);i&&i(o)},n&&(t.ontimeout=n),t.onprogress=()=>{},t.send(s),t}static xhrRequest(t,e,r,s,a,n,i,o){t.open(e,r,!0),t.timeout=n;for(let[l,c]of Object.entries(s))t.setRequestHeader(l,c);return t.onerror=()=>o&&o(null),t.onreadystatechange=()=>{if(t.readyState===wf.complete&&o){let l=this.parseJSON(t.responseText);o(l)}},i&&(t.ontimeout=i),t.send(a),t}static parseJSON(t){if(!t||t==="")return null;try{return JSON.parse(t)}catch{return console&&console.log("failed to parse JSON response",t),null}}static serialize(t,e){let r=[];for(var s in t){if(!Object.prototype.hasOwnProperty.call(t,s))continue;let a=e?`${e}[${s}]`:s,n=t[s];typeof n=="object"?r.push(this.serialize(n,a)):r.push(encodeURIComponent(a)+"="+encodeURIComponent(n))}return r.join("&")}static appendParams(t,e){if(Object.keys(e).length===0)return t;let r=t.match(/\?/)?"&":"?";return`${t}${r}${this.serialize(e)}`}},qf=t=>{let e="",r=new Uint8Array(t),s=r.byteLength;for(let a=0;a<s;a++)e+=String.fromCharCode(r[a]);return btoa(e)},Zt=class{constructor(t,e){e&&e.length===2&&e[1].startsWith(dn)&&(this.authToken=atob(e[1].slice(dn.length))),this.endPoint=null,this.token=null,this.skipHeartbeat=!0,this.reqs=new Set,this.awaitingBatchAck=!1,this.currentBatch=null,this.currentBatchTimer=null,this.batchBuffer=[],this.onopen=function(){},this.onerror=function(){},this.onmessage=function(){},this.onclose=function(){},this.pollEndpoint=this.normalizeEndpoint(t),this.readyState=nt.connecting,setTimeout(()=>this.poll(),0)}normalizeEndpoint(t){return t.replace("ws://","http://").replace("wss://","https://").replace(new RegExp("(.*)/"+cn.websocket),"$1/"+cn.longpoll)}endpointURL(){return Ws.appendParams(this.pollEndpoint,{token:this.token})}closeAndRetry(t,e,r){this.close(t,e,r),this.readyState=nt.connecting}ontimeout(){this.onerror("timeout"),this.closeAndRetry(1005,"timeout",!1)}isActive(){return this.readyState===nt.open||this.readyState===nt.connecting}poll(){const t={Accept:"application/json"};this.authToken&&(t["X-Phoenix-AuthToken"]=this.authToken),this.ajax("GET",t,null,()=>this.ontimeout(),e=>{if(e){var{status:r,token:s,messages:a}=e;if(r===410&&this.token!==null){this.onerror(410),this.closeAndRetry(3410,"session_gone",!1);return}this.token=s}else r=0;switch(r){case 200:a.forEach(n=>{setTimeout(()=>this.onmessage({data:n}),0)}),this.poll();break;case 204:this.poll();break;case 410:this.readyState=nt.open,this.onopen({}),this.poll();break;case 403:this.onerror(403),this.close(1008,"forbidden",!1);break;case 0:case 500:this.onerror(500),this.closeAndRetry(1011,"internal server error",500);break;default:throw new Error(`unhandled poll status ${r}`)}})}send(t){typeof t!="string"&&(t=qf(t)),this.currentBatch?this.currentBatch.push(t):this.awaitingBatchAck?this.batchBuffer.push(t):(this.currentBatch=[t],this.currentBatchTimer=setTimeout(()=>{this.batchSend(this.currentBatch),this.currentBatch=null},0))}batchSend(t,e=0){this.awaitingBatchAck=!0;const r=e+yf,s=t.slice(e,r);this.ajax("POST",{"Content-Type":"application/x-ndjson"},s.join(`
`),()=>this.onerror("timeout"),a=>{!a||a.status!==200?(this.awaitingBatchAck=!1,this.onerror(a&&a.status),this.closeAndRetry(1011,"internal server error",!1)):r<t.length?this.batchSend(t,r):this.batchBuffer.length>0?(this.batchSend(this.batchBuffer),this.batchBuffer=[]):this.awaitingBatchAck=!1})}close(t,e,r){for(let a of this.reqs)a.abort();this.readyState=nt.closed;let s=Object.assign({code:1e3,reason:void 0,wasClean:!0},{code:t,reason:e,wasClean:r});this.batchBuffer=[],clearTimeout(this.currentBatchTimer),this.currentBatchTimer=null,typeof CloseEvent<"u"?this.onclose(new CloseEvent("close",s)):this.onclose(s)}ajax(t,e,r,s,a){let n,i=()=>{this.reqs.delete(n),s()};n=Ws.request(t,this.endpointURL(),e,r,this.timeout,i,o=>{this.reqs.delete(n),this.isActive()&&a(o)}),this.reqs.add(n)}},jf=class $r{constructor(e,r={}){let s=r.events||{state:"presence_state",diff:"presence_diff"};this.state=Object.create(null),this.pendingDiffs=[],this.channel=e,this.joinRef=null,this.caller={onJoin:function(){},onLeave:function(){},onSync:function(){}},this.channel.on(s.state,a=>{let{onJoin:n,onLeave:i,onSync:o}=this.caller;this.joinRef=this.channel.joinRef(),this.state=$r.syncState(this.state,a,n,i),this.pendingDiffs.forEach(l=>{this.state=$r.syncDiff(this.state,l,n,i)}),this.pendingDiffs=[],o()}),this.channel.on(s.diff,a=>{let{onJoin:n,onLeave:i,onSync:o}=this.caller;this.inPendingSyncState()?this.pendingDiffs.push(a):(this.state=$r.syncDiff(this.state,a,n,i),o())})}onJoin(e){this.caller.onJoin=e}onLeave(e){this.caller.onLeave=e}onSync(e){this.caller.onSync=e}list(e){return $r.list(this.state,e)}inPendingSyncState(){return!this.joinRef||this.joinRef!==this.channel.joinRef()}static syncState(e,r,s,a){let n=this.toNullProtoObj(this.clone(e));r=this.toNullProtoObj(r);let i=Object.create(null),o=Object.create(null);return this.map(n,(l,c)=>{r[l]||(o[l]=c)}),this.map(r,(l,c)=>{let p=n[l];if(p){let f=c.metas.map(y=>y.phx_ref),v=p.metas.map(y=>y.phx_ref),b=c.metas.filter(y=>v.indexOf(y.phx_ref)<0),w=p.metas.filter(y=>f.indexOf(y.phx_ref)<0);b.length>0&&(i[l]=c,i[l].metas=b),w.length>0&&(o[l]=this.clone(p),o[l].metas=w)}else i[l]=c}),this.syncDiff(n,{joins:i,leaves:o},s,a)}static syncDiff(e,r,s,a){e=this.toNullProtoObj(e);let{joins:n,leaves:i}=this.clone(r);return s||(s=function(){}),a||(a=function(){}),this.map(n,(o,l)=>{let c=e[o];if(e[o]=this.clone(l),c){let p=e[o].metas.map(v=>v.phx_ref),f=c.metas.filter(v=>p.indexOf(v.phx_ref)<0);e[o].metas.unshift(...f)}s(o,c,l)}),this.map(i,(o,l)=>{let c=e[o];if(!c)return;let p=l.metas.map(f=>f.phx_ref);c.metas=c.metas.filter(f=>p.indexOf(f.phx_ref)<0),a(o,c,l),c.metas.length===0&&delete e[o]}),e}static list(e,r){return r||(r=function(s,a){return a}),this.map(e,(s,a)=>r(s,a))}static map(e,r){return Object.getOwnPropertyNames(e).map(s=>r(s,e[s]))}static toNullProtoObj(e){if(Object.getPrototypeOf(e)===null)return e;let r=Object.create(null);return Object.getOwnPropertyNames(e).forEach(s=>{r[s]=e[s]}),r}static clone(e){return JSON.parse(JSON.stringify(e))}},_s={HEADER_LENGTH:1,META_LENGTH:4,KINDS:{push:0,reply:1,broadcast:2},encode(t,e){if(t.payload.constructor===ArrayBuffer)return e(this.binaryEncode(t));{let r=[t.join_ref,t.ref,t.topic,t.event,t.payload];return e(JSON.stringify(r))}},decode(t,e){if(t.constructor===ArrayBuffer)return e(this.binaryDecode(t));{let[r,s,a,n,i]=JSON.parse(t);return e({join_ref:r,ref:s,topic:a,event:n,payload:i})}},binaryEncode(t){let{join_ref:e,ref:r,event:s,topic:a,payload:n}=t,i=new TextEncoder,o=i.encode(e),l=i.encode(r),c=i.encode(a),p=i.encode(s);this.assertFieldSize(o.byteLength,"join_ref"),this.assertFieldSize(l.byteLength,"ref"),this.assertFieldSize(c.byteLength,"topic"),this.assertFieldSize(p.byteLength,"event");let f=this.META_LENGTH+o.byteLength+l.byteLength+c.byteLength+p.byteLength,v=new ArrayBuffer(this.HEADER_LENGTH+f),b=new Uint8Array(v),w=new DataView(v),y=0;w.setUint8(y++,this.KINDS.push),w.setUint8(y++,o.byteLength),w.setUint8(y++,l.byteLength),w.setUint8(y++,c.byteLength),w.setUint8(y++,p.byteLength),b.set(o,y),y+=o.byteLength,b.set(l,y),y+=l.byteLength,b.set(c,y),y+=c.byteLength,b.set(p,y),y+=p.byteLength;var j=new Uint8Array(v.byteLength+n.byteLength);return j.set(b,0),j.set(new Uint8Array(n),v.byteLength),j.buffer},assertFieldSize(t,e){if(t>255)throw new Error(`unable to convert ${e} to binary: must be less than or equal to 255 bytes, but is ${t} bytes`)},binaryDecode(t){let e=new DataView(t),r=e.getUint8(0),s=new TextDecoder;switch(r){case this.KINDS.push:return this.decodePush(t,e,s);case this.KINDS.reply:return this.decodeReply(t,e,s);case this.KINDS.broadcast:return this.decodeBroadcast(t,e,s)}},decodePush(t,e,r){let s=e.getUint8(1),a=e.getUint8(2),n=e.getUint8(3),i=this.HEADER_LENGTH+this.META_LENGTH-1,o=r.decode(t.slice(i,i+s));i=i+s;let l=r.decode(t.slice(i,i+a));i=i+a;let c=r.decode(t.slice(i,i+n));i=i+n;let p=t.slice(i,t.byteLength);return{join_ref:o,ref:null,topic:l,event:c,payload:p}},decodeReply(t,e,r){let s=e.getUint8(1),a=e.getUint8(2),n=e.getUint8(3),i=e.getUint8(4),o=this.HEADER_LENGTH+this.META_LENGTH,l=r.decode(t.slice(o,o+s));o=o+s;let c=r.decode(t.slice(o,o+a));o=o+a;let p=r.decode(t.slice(o,o+n));o=o+n;let f=r.decode(t.slice(o,o+i));o=o+i;let v=t.slice(o,t.byteLength),b={status:f,response:v};return{join_ref:l,ref:c,topic:p,event:ht.reply,payload:b}},decodeBroadcast(t,e,r){let s=e.getUint8(1),a=e.getUint8(2),n=this.HEADER_LENGTH+2,i=r.decode(t.slice(n,n+s));n=n+s;let o=r.decode(t.slice(n,n+a));n=n+a;let l=t.slice(n,t.byteLength);return{join_ref:null,ref:null,topic:i,event:o,payload:l}}},Pf=class{constructor(t,e={}){this.stateChangeCallbacks={open:[],close:[],error:[],message:[]},this.channels=[],this.sendBuffer=[],this.ref=0,this.fallbackRef=null,this.timeout=e.timeout||vf,this.transport=e.transport||at.WebSocket||Zt,this.conn=void 0,this.primaryPassedHealthCheck=!1,this.longPollFallbackMs=e.longPollFallbackMs,this.fallbackTimer=null;let r=null;try{r=at&&at.sessionStorage}catch{}this.sessionStore=e.sessionStorage||r,this.establishedConnections=0,this.defaultEncoder=_s.encode.bind(_s),this.defaultDecoder=_s.decode.bind(_s),this.closeWasClean=!0,this.disconnecting=!1,this.binaryType=e.binaryType||"arraybuffer",this.connectClock=1,this.pageHidden=!1,this.encode=void 0,this.decode=void 0,this.transport!==Zt?(this.encode=e.encode||this.defaultEncoder,this.decode=e.decode||this.defaultDecoder):(this.encode=this.defaultEncoder,this.decode=this.defaultDecoder);let s=null;ir&&ir.addEventListener&&(ir.addEventListener("pagehide",a=>{this.conn&&(this.disconnect(),s=this.connectClock)}),ir.addEventListener("pageshow",a=>{s===this.connectClock&&(s=null,this.connect())}),ir.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"?this.pageHidden=!0:(this.pageHidden=!1,!this.isConnected()&&!this.closeWasClean&&this.teardown(()=>this.connect()))})),this.heartbeatIntervalMs=e.heartbeatIntervalMs||3e4,this.autoSendHeartbeat=e.autoSendHeartbeat??!0,this.heartbeatCallback=e.heartbeatCallback??(()=>{}),this.rejoinAfterMs=a=>e.rejoinAfterMs?e.rejoinAfterMs(a):[1e3,2e3,5e3][a-1]||1e4,this.reconnectAfterMs=a=>e.reconnectAfterMs?e.reconnectAfterMs(a):[10,50,100,150,200,250,500,1e3,2e3][a-1]||5e3,this.logger=e.logger||null,!this.logger&&e.debug&&(this.logger=(a,n,i)=>{console.log(`${a}: ${n}`,i)}),this.longpollerTimeout=e.longpollerTimeout||2e4,this.params=cr(e.params||{}),this.endPoint=`${t}/${cn.websocket}`,this.vsn=e.vsn||gf,this.heartbeatTimeoutTimer=null,this.heartbeatTimer=null,this.heartbeatSentAt=null,this.pendingHeartbeatRef=null,this.reconnectTimer=new Lu(()=>{if(this.pageHidden){this.log("Not reconnecting as page is hidden!"),this.teardown();return}this.teardown(async()=>{e.beforeReconnect&&await e.beforeReconnect(),this.connect()})},this.reconnectAfterMs),this.authToken=e.authToken&&cr(e.authToken)}getLongPollTransport(){return Zt}replaceTransport(t){this.connectClock++,this.closeWasClean=!0,clearTimeout(this.fallbackTimer),this.reconnectTimer.reset(),this.conn&&(this.conn.close(),this.conn=null),this.transport=t}protocol(){return location.protocol.match(/^https/)?"wss":"ws"}endPointURL(){let t=Ws.appendParams(Ws.appendParams(this.endPoint,this.params()),{vsn:this.vsn});return t.charAt(0)!=="/"?t:t.charAt(1)==="/"?`${this.protocol()}:${t}`:`${this.protocol()}://${location.host}${t}`}disconnect(t,e,r){this.connectClock++,this.disconnecting=!0,this.closeWasClean=!0,clearTimeout(this.fallbackTimer),this.reconnectTimer.reset(),this.teardown(()=>{this.disconnecting=!1,t&&t()},e,r)}connect(t){t&&(console&&console.log("passing params to connect is deprecated. Instead pass :params to the Socket constructor"),this.params=cr(t)),!(this.conn&&!this.disconnecting)&&(this.longPollFallbackMs&&this.transport!==Zt?this.connectWithFallback(Zt,this.longPollFallbackMs):this.transportConnect())}log(t,e,r){this.logger&&this.logger(t,e,r)}hasLogger(){return this.logger!==null}onOpen(t){let e=this.makeRef();return this.stateChangeCallbacks.open.push([e,t]),e}onClose(t){let e=this.makeRef();return this.stateChangeCallbacks.close.push([e,t]),e}onError(t){let e=this.makeRef();return this.stateChangeCallbacks.error.push([e,t]),e}onMessage(t){let e=this.makeRef();return this.stateChangeCallbacks.message.push([e,t]),e}onHeartbeat(t){this.heartbeatCallback=t}ping(t){if(!this.isConnected())return!1;let e=this.makeRef(),r=Date.now();this.push({topic:"phoenix",event:"heartbeat",payload:{},ref:e});let s=this.onMessage(a=>{a.ref===e&&(this.off([s]),t(Date.now()-r))});return!0}transportName(t){switch(t){case Zt:return"LongPoll";default:return t.name}}transportConnect(){this.connectClock++,this.closeWasClean=!1;let t;this.authToken&&(t=["phoenix",`${dn}${btoa(this.authToken()).replace(/=/g,"")}`]),this.conn=new this.transport(this.endPointURL(),t),this.conn.binaryType=this.binaryType,this.conn.timeout=this.longpollerTimeout,this.conn.onopen=()=>this.onConnOpen(),this.conn.onerror=e=>this.onConnError(e),this.conn.onmessage=e=>this.onConnMessage(e),this.conn.onclose=e=>this.onConnClose(e)}getSession(t){return this.sessionStore&&this.sessionStore.getItem(t)}storeSession(t,e){this.sessionStore&&this.sessionStore.setItem(t,e)}connectWithFallback(t,e=2500){clearTimeout(this.fallbackTimer);let r=!1,s=!0,a,n,i=this.transportName(t),o=l=>{this.log("transport",`falling back to ${i}...`,l),this.off([a,n]),s=!1,this.replaceTransport(t),this.transportConnect()};if(this.getSession(`phx:fallback:${i}`))return o("memorized");this.fallbackTimer=setTimeout(o,e),n=this.onError(l=>{this.log("transport","error",l),s&&!r&&(clearTimeout(this.fallbackTimer),o(l))}),this.fallbackRef&&this.off([this.fallbackRef]),this.fallbackRef=this.onOpen(()=>{if(r=!0,!s){let l=this.transportName(t);return this.primaryPassedHealthCheck||this.storeSession(`phx:fallback:${l}`,"true"),this.log("transport",`established ${l} fallback`)}clearTimeout(this.fallbackTimer),this.fallbackTimer=setTimeout(o,e),this.ping(l=>{this.log("transport","connected to primary after",l),this.primaryPassedHealthCheck=!0,clearTimeout(this.fallbackTimer)})}),this.transportConnect()}clearHeartbeats(){clearTimeout(this.heartbeatTimer),clearTimeout(this.heartbeatTimeoutTimer)}onConnOpen(){this.hasLogger()&&this.log("transport",`connected to ${this.endPointURL()}`),this.closeWasClean=!1,this.disconnecting=!1,this.establishedConnections++,this.flushSendBuffer(),this.reconnectTimer.reset(),this.autoSendHeartbeat&&this.resetHeartbeat(),this.triggerStateCallbacks("open")}heartbeatTimeout(){if(this.pendingHeartbeatRef){this.pendingHeartbeatRef=null,this.heartbeatSentAt=null,this.hasLogger()&&this.log("transport","heartbeat timeout. Attempting to re-establish connection");try{this.heartbeatCallback("timeout")}catch(t){this.log("error","error in heartbeat callback",t)}this.triggerChanError(new Error("heartbeat timeout")),this.closeWasClean=!1,this.teardown(()=>this.reconnectTimer.scheduleTimeout(),bf,"heartbeat timeout")}}resetHeartbeat(){this.conn&&this.conn.skipHeartbeat||(this.pendingHeartbeatRef=null,this.clearHeartbeats(),this.heartbeatTimer=setTimeout(()=>this.sendHeartbeat(),this.heartbeatIntervalMs))}teardown(t,e,r){if(!this.conn)return t&&t();const s=this.conn;this.waitForBufferDone(s,()=>{e?s.close(e,r||""):s.close(),this.waitForSocketClosed(s,()=>{this.conn===s&&(this.conn.onopen=function(){},this.conn.onerror=function(){},this.conn.onmessage=function(){},this.conn.onclose=function(){},this.conn=null),t&&t()})})}waitForBufferDone(t,e,r=1){if(r===5||!t.bufferedAmount){e();return}setTimeout(()=>{this.waitForBufferDone(t,e,r+1)},150*r)}waitForSocketClosed(t,e,r=1){if(r===5||t.readyState===nt.closed){e();return}setTimeout(()=>{this.waitForSocketClosed(t,e,r+1)},150*r)}onConnClose(t){this.conn&&(this.conn.onclose=()=>{}),this.hasLogger()&&this.log("transport","close",t),this.triggerChanError(t),this.clearHeartbeats(),this.closeWasClean||this.reconnectTimer.scheduleTimeout(),this.triggerStateCallbacks("close",t)}onConnError(t){this.hasLogger()&&this.log("transport","error",t);let e=this.transport,r=this.establishedConnections;this.triggerStateCallbacks("error",t,e,r),(e===this.transport||r>0)&&this.triggerChanError(t)}triggerChanError(t){this.channels.forEach(e=>{e.isErrored()||e.isLeaving()||e.isClosed()||e.trigger(ht.error,t)})}connectionState(){switch(this.conn&&this.conn.readyState){case nt.connecting:return"connecting";case nt.open:return"open";case nt.closing:return"closing";default:return"closed"}}isConnected(){return this.connectionState()==="open"}remove(t){this.off(t.stateChangeRefs),this.channels=this.channels.filter(e=>e!==t)}off(t){for(let e in this.stateChangeCallbacks)this.stateChangeCallbacks[e]=this.stateChangeCallbacks[e].filter(([r])=>t.indexOf(r)===-1)}channel(t,e={}){let r=new _f(t,e,this);return this.channels.push(r),r}push(t){if(this.hasLogger()){let{topic:e,event:r,payload:s,ref:a,join_ref:n}=t;this.log("push",`${e} ${r} (${n}, ${a})`,s)}this.isConnected()?this.encode(t,e=>this.conn.send(e)):this.sendBuffer.push(()=>this.encode(t,e=>this.conn.send(e)))}makeRef(){let t=this.ref+1;return t===this.ref?this.ref=0:this.ref=t,this.ref.toString()}sendHeartbeat(){if(!this.isConnected()){try{this.heartbeatCallback("disconnected")}catch(t){this.log("error","error in heartbeat callback",t)}return}if(this.pendingHeartbeatRef){this.heartbeatTimeout();return}this.pendingHeartbeatRef=this.makeRef(),this.heartbeatSentAt=Date.now(),this.push({topic:"phoenix",event:"heartbeat",payload:{},ref:this.pendingHeartbeatRef});try{this.heartbeatCallback("sent")}catch(t){this.log("error","error in heartbeat callback",t)}this.heartbeatTimeoutTimer=setTimeout(()=>this.heartbeatTimeout(),this.heartbeatIntervalMs)}flushSendBuffer(){this.isConnected()&&this.sendBuffer.length>0&&(this.sendBuffer.forEach(t=>t()),this.sendBuffer=[])}onConnMessage(t){this.decode(t.data,e=>{let{topic:r,event:s,payload:a,ref:n,join_ref:i}=e;if(n&&n===this.pendingHeartbeatRef){const o=this.heartbeatSentAt?Date.now()-this.heartbeatSentAt:void 0;this.clearHeartbeats();try{this.heartbeatCallback(a.status==="ok"?"ok":"error",o)}catch(l){this.log("error","error in heartbeat callback",l)}this.pendingHeartbeatRef=null,this.heartbeatSentAt=null,this.autoSendHeartbeat&&(this.heartbeatTimer=setTimeout(()=>this.sendHeartbeat(),this.heartbeatIntervalMs))}this.hasLogger()&&this.log("receive",`${a.status||""} ${r} ${s} ${n&&"("+n+")"||""}`.trim(),a);for(let o=0;o<this.channels.length;o++){const l=this.channels[o];l.isMember(r,s,a,i)&&l.trigger(s,a,n,i)}this.triggerStateCallbacks("message",e)})}triggerStateCallbacks(t,...e){try{this.stateChangeCallbacks[t].forEach(([r,s])=>{try{s(...e)}catch(a){this.log("error",`error in ${t} callback`,a)}})}catch(r){this.log("error",`error triggering ${t} callbacks`,r)}}leaveOpenTopic(t){let e=this.channels.find(r=>r.topic===t&&(r.isJoined()||r.isJoining()));e&&(this.hasLogger()&&this.log("transport",`leaving duplicate topic "${t}"`),e.leave())}};class Qr{constructor(e,r){const s=Cf(r);this.presence=new jf(e.getChannel(),s),this.presence.onJoin((a,n,i)=>{const o=Qr.onJoinPayload(a,n,i);e.getChannel().trigger("presence",o)}),this.presence.onLeave((a,n,i)=>{const o=Qr.onLeavePayload(a,n,i);e.getChannel().trigger("presence",o)}),this.presence.onSync(()=>{e.getChannel().trigger("presence",{event:"sync"})})}get state(){return Qr.transformState(this.presence.state)}static transformState(e){return e=Sf(e),Object.getOwnPropertyNames(e).reduce((r,s)=>{const a=e[s];return r[s]=Ls(a),r},{})}static onJoinPayload(e,r,s){const a=bo(r),n=Ls(s);return{event:"join",key:e,currentPresences:a,newPresences:n}}static onLeavePayload(e,r,s){const a=bo(r),n=Ls(s);return{event:"leave",key:e,currentPresences:a,leftPresences:n}}}function Ls(t){return t.metas.map(e=>{const r=Object.getOwnPropertyDescriptors(e),s=Object.defineProperties({},r);return s.presence_ref=s.phx_ref,delete s.phx_ref,delete s.phx_ref_prev,s})}function Sf(t){return JSON.parse(JSON.stringify(t))}function Cf(t){return(t==null?void 0:t.events)&&{events:t.events}}function bo(t){return t!=null&&t.metas?Ls(t):[]}var yo;(function(t){t.SYNC="sync",t.JOIN="join",t.LEAVE="leave"})(yo||(yo={}));class Ef{get state(){return this.presenceAdapter.state}constructor(e,r){this.channel=e,this.presenceAdapter=new Qr(this.channel.channelAdapter,r)}}function xf(t){if(t instanceof Error)return t;if(typeof t=="string")return new Error(t);if(t&&typeof t=="object"){const e=t;if(typeof e.code=="number"){const r=typeof e.reason=="string"&&e.reason?` (${e.reason})`:"";return new Error(`socket closed: ${e.code}${r}`,{cause:t})}return new Error("channel error: transport failure",{cause:t})}return new Error("channel error: connection lost")}class kf{constructor(e,r,s){const a=Af(s);this.channel=e.getSocket().channel(r,a),this.socket=e}get state(){return this.channel.state}set state(e){this.channel.state=e}get joinedOnce(){return this.channel.joinedOnce}get joinPush(){return this.channel.joinPush}get rejoinTimer(){return this.channel.rejoinTimer}on(e,r){return this.channel.on(e,r)}off(e,r){this.channel.off(e,r)}subscribe(e){return this.channel.join(e)}unsubscribe(e){return this.channel.leave(e)}teardown(){this.channel.teardown()}onClose(e){this.channel.onClose(e)}onError(e){return this.channel.onError(e)}push(e,r,s){let a;try{a=this.channel.push(e,r,s)}catch{throw new Error(`tried to push '${e}' to '${this.channel.topic}' before joining. Use channel.subscribe() before pushing events`)}if(this.channel.pushBuffer.length>lf){const n=this.channel.pushBuffer.shift();n.cancelTimeout(),this.socket.log("channel",`discarded push due to buffer overflow: ${n.event}`,n.payload())}return a}updateJoinPayload(e){const r=this.channel.joinPush.payload();this.channel.joinPush.payload=()=>Object.assign(Object.assign({},r),e)}canPush(){return this.socket.isConnected()&&this.state===St.joined}isJoined(){return this.state===St.joined}isJoining(){return this.state===St.joining}isClosed(){return this.state===St.closed}isLeaving(){return this.state===St.leaving}updateFilterBindings(e){this.channel.filterBindings=e}updatePayloadTransform(e){this.channel.onMessage=e}getChannel(){return this.channel}}function Af(t){return{config:Object.assign({broadcast:{ack:!1,self:!1},presence:{key:"",enabled:!1},private:!1},t.config)}}const Tf=/[,()"\\]/,Rf=t=>Tf.test(t)||t!==t.trim(),Of=t=>`"${t.replace(/\\/g,"\\\\").replace(/"/g,'\\"')}"`,wo=t=>{const e=t===null?"null":String(t);return Rf(e)?Of(e):e},Df=t=>t===null?"null":String(t),Ff=(t,e)=>{if(t==="in"){const r=Array.isArray(e)?e:[e];if(r.length===0)throw new Error("Realtime `in` filter requires at least one value.");return`in.(${Array.from(new Set(r)).map(a=>wo(a)).join(",")})`}return t==="is"?`is.${Df(e)}`:`${t}.${wo(e)}`};class Mf{constructor(){this.filters=[]}add(e,r,s,a=!1){const n=a?"not.":"";return this.filters.push(`${e}=${n}${Ff(r,s)}`),this}eq(e,r){return this.add(e,"eq",r)}neq(e,r){return this.add(e,"neq",r)}gt(e,r){return this.add(e,"gt",r)}gte(e,r){return this.add(e,"gte",r)}lt(e,r){return this.add(e,"lt",r)}lte(e,r){return this.add(e,"lte",r)}in(e,r){return this.add(e,"in",r)}like(e,r){return this.add(e,"like",r)}ilike(e,r){return this.add(e,"ilike",r)}match(e,r){return this.add(e,"match",r)}imatch(e,r){return this.add(e,"imatch",r)}is(e,r){return this.add(e,"is",r)}isDistinct(e,r){return this.add(e,"isdistinct",r)}not(e,r,s){return this.add(e,r,s,!0)}build(){return this.filters.join(",")}toString(){return this.build()}}var _o;(function(t){t.ALL="*",t.INSERT="INSERT",t.UPDATE="UPDATE",t.DELETE="DELETE"})(_o||(_o={}));var Lt;(function(t){t.BROADCAST="broadcast",t.PRESENCE="presence",t.POSTGRES_CHANGES="postgres_changes",t.SYSTEM="system"})(Lt||(Lt={}));var mt;(function(t){t.SUBSCRIBED="SUBSCRIBED",t.TIMED_OUT="TIMED_OUT",t.CLOSED="CLOSED",t.CHANNEL_ERROR="CHANNEL_ERROR"})(mt||(mt={}));class ft{get state(){return this.channelAdapter.state}set state(e){this.channelAdapter.state=e}get joinedOnce(){return this.channelAdapter.joinedOnce}get timeout(){return this.socket.timeout}get joinPush(){return this.channelAdapter.joinPush}get rejoinTimer(){return this.channelAdapter.rejoinTimer}constructor(e,r={config:{}},s){var a,n;if(this.topic=e,this.params=r,this.socket=s,this.bindings={},this.subTopic=e.replace(/^realtime:/i,""),this.params.config=Object.assign({broadcast:{ack:!1,self:!1},presence:{key:"",enabled:!1},private:!1},r.config),this.channelAdapter=new kf(this.socket.socketAdapter,e,this.params),this.presence=new Ef(this),this._onClose(()=>{this.socket._remove(this)}),this._updateFilterTransform(),this.broadcastEndpointURL=Mu(this.socket.socketAdapter.endPointURL()),this.private=this.params.config.private||!1,!this.private&&(!((n=(a=this.params.config)===null||a===void 0?void 0:a.broadcast)===null||n===void 0)&&n.replay))throw new Error(`tried to use replay on public channel '${this.topic}'. It must be a private channel.`)}subscribe(e,r=this.timeout){var s,a,n,i;if(this.socket.isConnected()||this.socket.connect(),this.channelAdapter.isClosed()){const{config:{broadcast:o,presence:l,private:c,postgres_changes_options:p}}=this.params,f=(a=(s=this.bindings.postgres_changes)===null||s===void 0?void 0:s.map(j=>j.filter))!==null&&a!==void 0?a:[],v=!!this.bindings[Lt.PRESENCE]&&this.bindings[Lt.PRESENCE].length>0||((n=this.params.config.presence)===null||n===void 0?void 0:n.enabled)===!0,b={},w=Object.assign({broadcast:o,presence:Object.assign(Object.assign({},l),{enabled:v}),postgres_changes:f,private:c},p?{postgres_changes_options:p}:{});this.socket.accessTokenValue&&(b.access_token=this.socket.accessTokenValue),this._onError(j=>{e==null||e(mt.CHANNEL_ERROR,xf(j))}),this._onClose(()=>e==null?void 0:e(mt.CLOSED)),this.updateJoinPayload(Object.assign({config:w},b)),this._updateFilterMessage();const y=p!=null&&p.wait&&f.length>0?Math.max(r,((i=p.timeout)!==null&&i!==void 0?i:nf)+of):r;this.channelAdapter.subscribe(y).receive("ok",async({postgres_changes:j})=>{if(this.socket._isManualToken()||this.socket.setAuth(),j===void 0){e==null||e(mt.SUBSCRIBED);return}this._updatePostgresBindings(j,e)}).receive("error",j=>{this.state=St.errored;const C=Object.values(j).join(", ")||"error";e==null||e(mt.CHANNEL_ERROR,new Error(C,{cause:j}))}).receive("timeout",()=>{e==null||e(mt.TIMED_OUT)})}return this}_updatePostgresBindings(e,r){var s;const a=this.bindings.postgres_changes,n=(s=a==null?void 0:a.length)!==null&&s!==void 0?s:0,i=[];for(let o=0;o<n;o++){const l=a[o],{filter:{event:c,schema:p,table:f,filter:v}}=l,b=e&&e[o];if(b&&b.event===c&&ft.isFilterValueEqual(b.schema,p)&&ft.isFilterValueEqual(b.table,f)&&ft.isFilterValueEqual(b.filter,v))i.push(Object.assign(Object.assign({},l),{id:b.id}));else{this.unsubscribe(),this.state=St.errored,r==null||r(mt.CHANNEL_ERROR,new Error("mismatch between server and client bindings for postgres changes"));return}}this.bindings.postgres_changes=i,this.state!=St.errored&&r&&r(mt.SUBSCRIBED)}presenceState(){return this.presence.state}async track(e,r={}){return await this.send({type:"presence",event:"track",payload:e},r)}async untrack(e={}){return await this.send({type:"presence",event:"untrack"},e)}on(e,r,s){const a=this.channelAdapter.isJoined()||this.channelAdapter.isJoining(),n=e===Lt.PRESENCE||e===Lt.POSTGRES_CHANGES;if(a&&n)throw this.socket.log("channel",`cannot add \`${e}\` callbacks for ${this.topic} after \`subscribe()\`.`),new Error(`cannot add \`${e}\` callbacks for ${this.topic} after \`subscribe()\`.`);return this._on(e,r,s)}async httpSend(e,r,s={}){var a;if(r==null)return Promise.reject(new Error("Payload is required for httpSend()"));const n=r instanceof ArrayBuffer||ArrayBuffer.isView(r),i={apikey:this.socket.apiKey?this.socket.apiKey:"","Content-Type":n?"application/octet-stream":"application/json"};this.socket.accessTokenValue&&(i.Authorization=`Bearer ${this.socket.accessTokenValue}`);const o=new URL(this.broadcastEndpointURL);if(o.pathname+=`/${encodeURIComponent(this.subTopic)}/events/${encodeURIComponent(e)}`,this.private&&o.searchParams.set("private","true"),s.persist){if(!this.private)return Promise.reject(new Error("Realtime httpSend() cannot store a message on a public channel."));const f=typeof s.persist=="object"?s.persist.ttl:void 0;f===void 0?o.searchParams.set("persist","true"):o.searchParams.set("persist[ttl]",String(f))}const l={method:"POST",headers:i,body:n?r:JSON.stringify(r)},c=await this._fetchWithTimeout(o.toString(),l,(a=s.timeout)!==null&&a!==void 0?a:this.timeout);if(c.status===202)return{success:!0};if(c.status===404)return Promise.reject(new Error("httpSend() requires Realtime server v2.97.0 or newer; the endpoint returned 404. Update your Supabase CLI to a recent version, or upgrade the Realtime server in your self-hosted setup. See https://github.com/supabase/supabase-js/blob/master/packages/core/realtime-js/migrations/httpsend-server-version.md"));let p=c.statusText;try{const f=await c.json();p=f.error||f.message||p}catch{}return Promise.reject(new Error(p))}async send(e,r={}){var s,a;if(e.type==="broadcast"&&e.persist&&(!this.private||this.socket.vsn===Ru)){const n=this.private?"Realtime send() cannot store a message with protocol 1.0.0. Use httpSend() or connect with vsn 2.0.0.":"Realtime send() cannot store a message on a public channel.";return this.socket.hasLogger()?this.socket.log("channel",n):console.error(n),"error"}if(!this.channelAdapter.canPush()&&e.type==="broadcast"){const n="Realtime send() is automatically falling back to REST API. This behavior will be deprecated in the future. Please use httpSend() explicitly for REST delivery.";this.socket.hasLogger()?this.socket.log("channel",n):console.warn(n);const{event:i,payload:o}=e;if(e.persist){const p="Realtime send() fell back to REST and cannot store this message. The batch endpoint does not support persistence. Use httpSend() or send after the channel is connected and subscribed.";return this.socket.hasLogger()?this.socket.log("channel",p):console.error(p),"error"}const l={apikey:this.socket.apiKey?this.socket.apiKey:"","Content-Type":"application/json"};this.socket.accessTokenValue&&(l.Authorization=`Bearer ${this.socket.accessTokenValue}`);const c={method:"POST",headers:l,body:JSON.stringify({messages:[{topic:this.subTopic,event:i,payload:o,private:this.private}]})};try{const p=await this._fetchWithTimeout(this.broadcastEndpointURL,c,(s=r.timeout)!==null&&s!==void 0?s:this.timeout);return await((a=p.body)===null||a===void 0?void 0:a.cancel()),p.ok?"ok":"error"}catch(p){return p instanceof Error&&p.name==="AbortError"?"timed out":"error"}}else return new Promise(n=>{var i,o,l;const c=this.channelAdapter.push(e.type,e,r.timeout||this.timeout);e.type==="broadcast"&&!(!((l=(o=(i=this.params)===null||i===void 0?void 0:i.config)===null||o===void 0?void 0:o.broadcast)===null||l===void 0)&&l.ack)&&n("ok"),c.receive("ok",()=>n("ok")),c.receive("error",p=>n(e.persist&&typeof(p==null?void 0:p.error)=="string"?p.error:"error")),c.receive("timeout",()=>n("timed out"))})}updateJoinPayload(e){this.channelAdapter.updateJoinPayload(e)}async unsubscribe(e=this.timeout){return new Promise(r=>{this.channelAdapter.unsubscribe(e).receive("ok",()=>r("ok")).receive("timeout",()=>r("timed out")).receive("error",()=>r("error"))})}teardown(){this.channelAdapter.teardown()}async _fetchWithTimeout(e,r,s){const a=new AbortController,n=setTimeout(()=>a.abort(),s),i=await this.socket.fetch(e,Object.assign(Object.assign({},r),{signal:a.signal}));return clearTimeout(n),i}_on(e,r,s){var a;const n=e.toLocaleLowerCase(),i=r==null?void 0:r.filter;if((i instanceof Mf||typeof i=="object"&&i!==null&&typeof i.build=="function")&&(r=Object.assign(Object.assign({},r),{filter:i.build()})),n===Lt.POSTGRES_CHANGES&&((a=this.bindings[n])===null||a===void 0?void 0:a.find(p=>ft.isSamePostgresFilter(p.filter,r))))return this.socket.log("error",`duplicate \`postgres_changes\` binding for ${this.topic} ignored`,r),this;const o=this.channelAdapter.on(e,s),l={type:n,filter:r,callback:s,ref:o};return this.bindings[n]?this.bindings[n].push(l):this.bindings[n]=[l],this._updateFilterMessage(),this}_onClose(e){this.channelAdapter.onClose(e)}_onError(e){this.channelAdapter.onError(e)}_updateFilterMessage(){this.channelAdapter.updateFilterBindings((e,r,s)=>{var a,n,i,o,l,c,p;const f=e.event.toLocaleLowerCase();if(this._notThisChannelEvent(f,s))return!1;const v=(a=this.bindings[f])===null||a===void 0?void 0:a.find(b=>b.ref===e.ref);if(!v)return!0;if(["broadcast","presence","postgres_changes"].includes(f))if("id"in v){const b=v.id,w=(n=v.filter)===null||n===void 0?void 0:n.event;return b&&((i=r.ids)===null||i===void 0?void 0:i.includes(b))&&(w==="*"||(w==null?void 0:w.toLocaleLowerCase())===((o=r.data)===null||o===void 0?void 0:o.type.toLocaleLowerCase()))}else{const b=(c=(l=v==null?void 0:v.filter)===null||l===void 0?void 0:l.event)===null||c===void 0?void 0:c.toLocaleLowerCase();return b==="*"||b===((p=r==null?void 0:r.event)===null||p===void 0?void 0:p.toLocaleLowerCase())}else return v.type.toLocaleLowerCase()===f})}_notThisChannelEvent(e,r){const{close:s,error:a,leave:n,join:i}=Du;return r&&[s,a,n,i].includes(e)&&r!==this.joinPush.ref}_updateFilterTransform(){this.channelAdapter.updatePayloadTransform((e,r,s)=>{if(typeof r=="object"&&"ids"in r){const a=r.data,{schema:n,table:i,commit_timestamp:o,type:l,errors:c}=a;return Object.assign(Object.assign({},{schema:n,table:i,commit_timestamp:o,eventType:l,new:{},old:{},errors:c}),this._getPayloadRecords(a))}return r})}copyBindings(e){if(this.joinedOnce)throw new Error("cannot copy bindings into joined channel");for(const r in e.bindings)for(const s of e.bindings[r])this._on(s.type,s.filter,s.callback)}static isFilterValueEqual(e,r){return(e??void 0)===(r??void 0)}static isSamePostgresFilter(e,r){var s,a,n,i;const o=(a=(s=e==null?void 0:e.select)===null||s===void 0?void 0:s.join())!==null&&a!==void 0?a:void 0,l=(i=(n=r==null?void 0:r.select)===null||n===void 0?void 0:n.join())!==null&&i!==void 0?i:void 0;return(e==null?void 0:e.event)===(r==null?void 0:r.event)&&ft.isFilterValueEqual(e==null?void 0:e.schema,r==null?void 0:r.schema)&&ft.isFilterValueEqual(e==null?void 0:e.table,r==null?void 0:r.table)&&ft.isFilterValueEqual(e==null?void 0:e.filter,r==null?void 0:r.filter)&&o===l}_getPayloadRecords(e){const r={new:{},old:{}};return(e.type==="INSERT"||e.type==="UPDATE")&&(r.new=vo(e.columns,e.record)),(e.type==="UPDATE"||e.type==="DELETE")&&(r.old=vo(e.columns,e.old_record)),r}}class Lf{constructor(e,r){this.socket=new Pf(e,r)}get timeout(){return this.socket.timeout}get endPoint(){return this.socket.endPoint}get transport(){return this.socket.transport}get heartbeatIntervalMs(){return this.socket.heartbeatIntervalMs}get heartbeatCallback(){return this.socket.heartbeatCallback}set heartbeatCallback(e){this.socket.heartbeatCallback=e}get heartbeatTimer(){return this.socket.heartbeatTimer}get pendingHeartbeatRef(){return this.socket.pendingHeartbeatRef}get reconnectTimer(){return this.socket.reconnectTimer}get vsn(){return this.socket.vsn}get encode(){return this.socket.encode}get decode(){return this.socket.decode}get reconnectAfterMs(){return this.socket.reconnectAfterMs}get sendBuffer(){return this.socket.sendBuffer}get stateChangeCallbacks(){return this.socket.stateChangeCallbacks}connect(){this.socket.connect()}disconnect(e,r,s,a=1e4){return new Promise(n=>{setTimeout(()=>n("timeout"),a),this.socket.disconnect(()=>{e(),n("ok")},r,s)})}push(e){this.socket.push(e)}log(e,r,s){this.socket.log(e,r,s)}hasLogger(){return this.socket.hasLogger()}makeRef(){return this.socket.makeRef()}onOpen(e){this.socket.onOpen(e)}onClose(e){this.socket.onClose(e)}onError(e){this.socket.onError(e)}onMessage(e){this.socket.onMessage(e)}isConnected(){return this.socket.isConnected()}isConnecting(){return this.socket.connectionState()==ln.connecting}isDisconnecting(){return this.socket.connectionState()==ln.closing}connectionState(){return this.socket.connectionState()}endPointURL(){return this.socket.endPointURL()}sendHeartbeat(){this.socket.sendHeartbeat()}getSocket(){return this.socket}}const qo={HEARTBEAT_INTERVAL:25e3},Bf=[1e3,2e3,5e3,1e4],Nf=1e4;function If(){const t=new Map;return{get length(){return t.size},clear(){t.clear()},getItem(e){return t.has(e)?t.get(e):null},key(e){var r;return(r=Array.from(t.keys())[e])!==null&&r!==void 0?r:null},removeItem(e){t.delete(e)},setItem(e,r){t.set(e,String(r))}}}function $f(){try{if(typeof globalThis<"u"&&globalThis.sessionStorage)return globalThis.sessionStorage}catch{}return If()}const zf=`
  addEventListener("message", (e) => {
    if (e.data.event === "start") {
      setInterval(() => postMessage({ event: "keepAlive" }), e.data.interval);
    }
  });`;class Uf{get endPoint(){return this.socketAdapter.endPoint}get timeout(){return this.socketAdapter.timeout}get transport(){return this.socketAdapter.transport}get heartbeatCallback(){return this.socketAdapter.heartbeatCallback}get heartbeatIntervalMs(){return this.socketAdapter.heartbeatIntervalMs}get heartbeatTimer(){return this.worker?this._workerHeartbeatTimer:this.socketAdapter.heartbeatTimer}get pendingHeartbeatRef(){return this.worker?this._pendingWorkerHeartbeatRef:this.socketAdapter.pendingHeartbeatRef}get reconnectTimer(){return this.socketAdapter.reconnectTimer}get vsn(){return this.socketAdapter.vsn}get encode(){return this.socketAdapter.encode}get decode(){return this.socketAdapter.decode}get reconnectAfterMs(){return this.socketAdapter.reconnectAfterMs}get sendBuffer(){return this.socketAdapter.sendBuffer}get stateChangeCallbacks(){return this.socketAdapter.stateChangeCallbacks}constructor(e,r){var s;if(this.channels=new Array,this.accessTokenValue=null,this.accessToken=null,this.apiKey=null,this.httpEndpoint="",this.headers={},this.params={},this.ref=0,this.serializer=new Zr,this._manuallySetToken=!1,this._authPromise=null,this._authGeneration=0,this._workerHeartbeatTimer=void 0,this._pendingWorkerHeartbeatRef=null,this._pendingDisconnectTimer=null,this._disconnectOnEmptyChannelsAfterMs=0,this._resolveFetch=n=>n?(...i)=>n(...i):(...i)=>fetch(...i),!(!((s=r==null?void 0:r.params)===null||s===void 0)&&s.apikey))throw new Error("API key is required to connect to Realtime");this.apiKey=r.params.apikey;const a=this._initializeOptions(r);this.socketAdapter=new Lf(e,a),this.httpEndpoint=Mu(e),this.fetch=this._resolveFetch(r==null?void 0:r.fetch)}connect(){if(!(this.isConnecting()||this.isDisconnecting()||this.isConnected())){this.accessToken&&!this._authPromise&&this._setAuthSafely("connect"),this._setupConnectionHandlers();try{this.socketAdapter.connect()}catch(e){const r=e.message;throw new Error(`WebSocket not available: ${r}`)}this._handleNodeJsRaceCondition()}}endpointURL(){return this.socketAdapter.endPointURL()}async disconnect(e,r){return this._cancelPendingDisconnect(),this.isDisconnecting()?"ok":await this.socketAdapter.disconnect(()=>{clearInterval(this._workerHeartbeatTimer),this._terminateWorker()},e,r)}getChannels(){return this.channels}async removeChannel(e){const r=await e.unsubscribe();return r==="ok"&&e.teardown(),r}async removeAllChannels(){const e=this.channels.map(async s=>{const a=await s.unsubscribe();return s.teardown(),a}),r=await Promise.all(e);return await this.disconnect(),r}log(e,r,s){this.socketAdapter.log(e,r,s)}hasLogger(){return this.socketAdapter.hasLogger()}connectionState(){return this.socketAdapter.connectionState()||ln.closed}isConnected(){return this.socketAdapter.isConnected()}isConnecting(){return this.socketAdapter.isConnecting()}isDisconnecting(){return this.socketAdapter.isDisconnecting()}channel(e,r={config:{}}){const s=`realtime:${e}`,a=this.getChannels().find(n=>n.topic===s);if(a)return a;{const n=new ft(`realtime:${e}`,r,this);return this._cancelPendingDisconnect(),this.channels.push(n),n}}push(e){this.socketAdapter.push(e)}async setAuth(e=null){const r=++this._authGeneration,s=this._performAuth(e,r);r===this._authGeneration&&(this._authPromise=s);try{await s}finally{this._authPromise===s&&(this._authPromise=null)}}_isManualToken(){return this._manuallySetToken}async sendHeartbeat(){this.socketAdapter.sendHeartbeat()}onHeartbeat(e){this.socketAdapter.heartbeatCallback=this._wrapHeartbeatCallback(e)}_makeRef(){return this.socketAdapter.makeRef()}_remove(e){this.channels=this.channels.filter(r=>r.topic!==e.topic),this.channels.length===0&&(this.log("transport","no channels remaining, scheduling disconnect"),this._schedulePendingDisconnect())}_schedulePendingDisconnect(){if(this._cancelPendingDisconnect(),this._disconnectOnEmptyChannelsAfterMs===0){this.log("transport","disconnecting immediately - no channels"),this.disconnect();return}this._pendingDisconnectTimer=setTimeout(()=>{this._pendingDisconnectTimer=null,this.channels.length===0&&(this.log("transport","deferred disconnect fired - no channels, disconnecting"),this.disconnect())},this._disconnectOnEmptyChannelsAfterMs),this.log("transport",`deferred disconnect scheduled in ${this._disconnectOnEmptyChannelsAfterMs}ms`)}_cancelPendingDisconnect(){this._pendingDisconnectTimer!==null&&(this.log("transport","pending disconnect cancelled - channel activity detected"),clearTimeout(this._pendingDisconnectTimer),this._pendingDisconnectTimer=null)}async _performAuth(e,r){let s,a=!1;if(e)s=e,a=!0;else if(this.accessToken)try{s=await this.accessToken()}catch(n){this.log("error","Error fetching access token from callback",n),s=this.accessTokenValue}else s=this.accessTokenValue;r===this._authGeneration&&(this.accessToken?this._manuallySetToken=!1:a&&(this._manuallySetToken=!0),this.accessTokenValue!=s&&(this.accessTokenValue=s,this.channels.forEach(n=>{const i={access_token:s,version:rf};n.updateJoinPayload(i),n.joinedOnce&&n.channelAdapter.isJoined()&&n.channelAdapter.push(Du.access_token,{access_token:s})})))}async _waitForAuthIfNeeded(){this._authPromise&&await this._authPromise}_setAuthSafely(e="general"){this._isManualToken()||this.setAuth().catch(r=>{this.log("error",`Error setting auth in ${e}`,r)})}_setupConnectionHandlers(){this.socketAdapter.onOpen(()=>{(this._authPromise||(this.accessToken&&!this.accessTokenValue?this.setAuth():Promise.resolve())).catch(r=>{this.log("error","error waiting for auth on connect",r)}),this.worker&&!this.workerRef&&this._startWorkerHeartbeat()}),this.socketAdapter.onClose(()=>{this.worker&&this.workerRef&&this._terminateWorker()}),this.socketAdapter.onMessage(e=>{e.ref&&e.ref===this._pendingWorkerHeartbeatRef&&(this._pendingWorkerHeartbeatRef=null)})}_handleNodeJsRaceCondition(){this.socketAdapter.isConnected()&&this.socketAdapter.getSocket().onConnOpen()}_wrapHeartbeatCallback(e){return(r,s)=>{r!=="disconnected"&&(r=="sent"&&this._setAuthSafely(),e&&e(r,s))}}_startWorkerHeartbeat(){this.workerUrl?this.log("worker",`starting worker for from ${this.workerUrl}`):this.log("worker","starting default worker");const e=this._workerObjectUrl(this.workerUrl);this.workerRef=new Worker(e),this.workerRef.onerror=r=>{this.log("worker","worker error",r.message),this._terminateWorker(),this.disconnect()},this.workerRef.onmessage=r=>{r.data.event==="keepAlive"&&this.sendHeartbeat()},this.workerRef.postMessage({event:"start",interval:this.heartbeatIntervalMs})}_terminateWorker(){this.workerRef&&(this.log("worker","terminating worker"),this.workerRef.terminate(),this.workerRef=void 0)}_workerObjectUrl(e){let r;if(e)r=e;else{const s=new Blob([zf],{type:"application/javascript"});r=URL.createObjectURL(s)}return r}_initializeOptions(e){var r,s,a,n,i,o,l,c,p,f,v,b;this.worker=(r=e==null?void 0:e.worker)!==null&&r!==void 0?r:!1,this.accessToken=(s=e==null?void 0:e.accessToken)!==null&&s!==void 0?s:null;const w={};w.timeout=(a=e==null?void 0:e.timeout)!==null&&a!==void 0?a:af,w.heartbeatIntervalMs=(n=e==null?void 0:e.heartbeatIntervalMs)!==null&&n!==void 0?n:qo.HEARTBEAT_INTERVAL,this._disconnectOnEmptyChannelsAfterMs=(i=e==null?void 0:e.disconnectOnEmptyChannelsAfterMs)!==null&&i!==void 0?i:2*((o=e==null?void 0:e.heartbeatIntervalMs)!==null&&o!==void 0?o:qo.HEARTBEAT_INTERVAL),w.transport=(l=e==null?void 0:e.transport)!==null&&l!==void 0?l:ef.getWebSocketConstructor(),w.params=e==null?void 0:e.params,w.logger=e==null?void 0:e.logger,w.heartbeatCallback=this._wrapHeartbeatCallback(e==null?void 0:e.heartbeatCallback),w.sessionStorage=(c=e==null?void 0:e.sessionStorage)!==null&&c!==void 0?c:$f(),w.reconnectAfterMs=(p=e==null?void 0:e.reconnectAfterMs)!==null&&p!==void 0?p:A=>Bf[A-1]||Nf;let y,j;const C=(f=e==null?void 0:e.vsn)!==null&&f!==void 0?f:sf;switch(C){case Ru:y=(A,k)=>k(JSON.stringify(A)),j=(A,k)=>k(JSON.parse(A));break;case Ou:y=this.serializer.encode.bind(this.serializer),j=this.serializer.decode.bind(this.serializer);break;default:throw new Error(`Unsupported serializer version: ${C}`)}if(w.vsn=C,w.encode=(v=e==null?void 0:e.encode)!==null&&v!==void 0?v:y,w.decode=(b=e==null?void 0:e.decode)!==null&&b!==void 0?b:j,w.beforeReconnect=this._reconnectAuth.bind(this),(e!=null&&e.logLevel||e!=null&&e.log_level)&&(this.logLevel=e.logLevel||e.log_level,w.params=Object.assign(Object.assign({},w.params),{log_level:this.logLevel})),this.worker){if(typeof window<"u"&&!window.Worker)throw new Error("Web Worker is not supported");this.workerUrl=e==null?void 0:e.workerUrl,w.autoSendHeartbeat=!this.worker}return w}async _reconnectAuth(){await this._waitForAuthIfNeeded(),this.isConnected()||this.connect()}}var es=class extends Error{constructor(t,e){var r;super(t),this.name="IcebergError",this.status=e.status,this.icebergType=e.icebergType,this.icebergCode=e.icebergCode,this.details=e.details,this.isCommitStateUnknown=e.icebergType==="CommitStateUnknownException"||[500,502,504].includes(e.status)&&((r=e.icebergType)==null?void 0:r.includes("CommitState"))===!0}isNotFound(){return this.status===404}isConflict(){return this.status===409}isAuthenticationTimeout(){return this.status===419}};function Vf(t,e,r){const s=new URL(e,t);if(r)for(const[a,n]of Object.entries(r))n!==void 0&&s.searchParams.set(a,n);return s.toString()}async function Hf(t){return!t||t.type==="none"?{}:t.type==="bearer"?{Authorization:`Bearer ${t.token}`}:t.type==="header"?{[t.name]:t.value}:t.type==="custom"?await t.getHeaders():{}}function Gf(t){const e=t.fetchImpl??globalThis.fetch;return{async request({method:r,path:s,query:a,body:n,headers:i}){const o=Vf(t.baseUrl,s,a),l=await Hf(t.auth),c=await e(o,{method:r,headers:{...n?{"Content-Type":"application/json"}:{},...l,...i},body:n?JSON.stringify(n):void 0}),p=await c.text(),f=(c.headers.get("content-type")||"").includes("application/json"),v=f&&p?JSON.parse(p):p;if(!c.ok){const b=f?v:void 0,w=b==null?void 0:b.error;throw new es((w==null?void 0:w.message)??`Request failed with status ${c.status}`,{status:c.status,icebergType:w==null?void 0:w.type,icebergCode:w==null?void 0:w.code,details:b})}return{status:c.status,headers:c.headers,data:v}}}}function qs(t){return t.join("")}var Qf=class{constructor(t,e=""){this.client=t,this.prefix=e}async listNamespaces(t){const e=t?{parent:qs(t.namespace)}:void 0;return(await this.client.request({method:"GET",path:`${this.prefix}/namespaces`,query:e})).data.namespaces.map(s=>({namespace:s}))}async createNamespace(t,e){const r={namespace:t.namespace,properties:e==null?void 0:e.properties};return(await this.client.request({method:"POST",path:`${this.prefix}/namespaces`,body:r})).data}async dropNamespace(t){await this.client.request({method:"DELETE",path:`${this.prefix}/namespaces/${qs(t.namespace)}`})}async loadNamespaceMetadata(t){return{properties:(await this.client.request({method:"GET",path:`${this.prefix}/namespaces/${qs(t.namespace)}`})).data.properties}}async namespaceExists(t){try{return await this.client.request({method:"HEAD",path:`${this.prefix}/namespaces/${qs(t.namespace)}`}),!0}catch(e){if(e instanceof es&&e.status===404)return!1;throw e}}async createNamespaceIfNotExists(t,e){try{return await this.createNamespace(t,e)}catch(r){if(r instanceof es&&r.status===409)return;throw r}}};function er(t){return t.join("")}var Wf=class{constructor(t,e="",r){this.client=t,this.prefix=e,this.accessDelegation=r}async listTables(t){return(await this.client.request({method:"GET",path:`${this.prefix}/namespaces/${er(t.namespace)}/tables`})).data.identifiers}async createTable(t,e){const r={};return this.accessDelegation&&(r["X-Iceberg-Access-Delegation"]=this.accessDelegation),(await this.client.request({method:"POST",path:`${this.prefix}/namespaces/${er(t.namespace)}/tables`,body:e,headers:r})).data.metadata}async updateTable(t,e){const r=await this.client.request({method:"POST",path:`${this.prefix}/namespaces/${er(t.namespace)}/tables/${t.name}`,body:e});return{"metadata-location":r.data["metadata-location"],metadata:r.data.metadata}}async dropTable(t,e){await this.client.request({method:"DELETE",path:`${this.prefix}/namespaces/${er(t.namespace)}/tables/${t.name}`,query:{purgeRequested:String((e==null?void 0:e.purge)??!1)}})}async loadTable(t){const e={};return this.accessDelegation&&(e["X-Iceberg-Access-Delegation"]=this.accessDelegation),(await this.client.request({method:"GET",path:`${this.prefix}/namespaces/${er(t.namespace)}/tables/${t.name}`,headers:e})).data.metadata}async tableExists(t){const e={};this.accessDelegation&&(e["X-Iceberg-Access-Delegation"]=this.accessDelegation);try{return await this.client.request({method:"HEAD",path:`${this.prefix}/namespaces/${er(t.namespace)}/tables/${t.name}`,headers:e}),!0}catch(r){if(r instanceof es&&r.status===404)return!1;throw r}}async createTableIfNotExists(t,e){try{return await this.createTable(t,e)}catch(r){if(r instanceof es&&r.status===409)return await this.loadTable({namespace:t.namespace,name:e.name});throw r}}},Kf=class{constructor(t){var s;let e="v1";t.catalogName&&(e+=`/${t.catalogName}`);const r=t.baseUrl.endsWith("/")?t.baseUrl:`${t.baseUrl}/`;this.client=Gf({baseUrl:r,auth:t.auth,fetchImpl:t.fetch}),this.accessDelegation=(s=t.accessDelegation)==null?void 0:s.join(","),this.namespaceOps=new Qf(this.client,e),this.tableOps=new Wf(this.client,e,this.accessDelegation)}async listNamespaces(t){return this.namespaceOps.listNamespaces(t)}async createNamespace(t,e){return this.namespaceOps.createNamespace(t,e)}async dropNamespace(t){await this.namespaceOps.dropNamespace(t)}async loadNamespaceMetadata(t){return this.namespaceOps.loadNamespaceMetadata(t)}async listTables(t){return this.tableOps.listTables(t)}async createTable(t,e){return this.tableOps.createTable(t,e)}async updateTable(t,e){return this.tableOps.updateTable(t,e)}async dropTable(t,e){await this.tableOps.dropTable(t,e)}async loadTable(t){return this.tableOps.loadTable(t)}async namespaceExists(t){return this.namespaceOps.namespaceExists(t)}async tableExists(t){return this.tableOps.tableExists(t)}async createNamespaceIfNotExists(t,e){return this.namespaceOps.createNamespaceIfNotExists(t,e)}async createTableIfNotExists(t,e){return this.tableOps.createTableIfNotExists(t,e)}};function ts(t){"@babel/helpers - typeof";return ts=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(e){return typeof e}:function(e){return e&&typeof Symbol=="function"&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},ts(t)}function Jf(t,e){if(ts(t)!="object"||!t)return t;var r=t[Symbol.toPrimitive];if(r!==void 0){var s=r.call(t,e);if(ts(s)!="object")return s;throw new TypeError("@@toPrimitive must return a primitive value.")}return(e==="string"?String:Number)(t)}function Yf(t){var e=Jf(t,"string");return ts(e)=="symbol"?e:e+""}function Xf(t,e,r){return(e=Yf(e))in t?Object.defineProperty(t,e,{value:r,enumerable:!0,configurable:!0,writable:!0}):t[e]=r,t}function jo(t,e){var r=Object.keys(t);if(Object.getOwnPropertySymbols){var s=Object.getOwnPropertySymbols(t);e&&(s=s.filter(function(a){return Object.getOwnPropertyDescriptor(t,a).enumerable})),r.push.apply(r,s)}return r}function Y(t){for(var e=1;e<arguments.length;e++){var r=arguments[e]!=null?arguments[e]:{};e%2?jo(Object(r),!0).forEach(function(s){Xf(t,s,r[s])}):Object.getOwnPropertyDescriptors?Object.defineProperties(t,Object.getOwnPropertyDescriptors(r)):jo(Object(r)).forEach(function(s){Object.defineProperty(t,s,Object.getOwnPropertyDescriptor(r,s))})}return t}var ua=class extends Error{constructor(t,e="storage",r,s){super(t),this.__isStorageError=!0,this.namespace=e,this.name=e==="vectors"?"StorageVectorsError":"StorageError",this.status=r,this.statusCode=s}toJSON(){return{name:this.name,message:this.message,status:this.status,statusCode:this.statusCode}}};function si(t){return typeof t=="object"&&t!==null&&"__isStorageError"in t}var pn=class extends ua{constructor(t,e,r,s="storage",a){super(t,s,e,r),this.name=s==="vectors"?"StorageVectorsApiError":"StorageApiError",this.status=e,this.statusCode=r,this.code=a}toJSON(){return Y(Y({},super.toJSON()),{},{code:this.code})}},Zf=class extends ua{constructor(t,e,r="storage"){super(t,r),this.name=r==="vectors"?"StorageVectorsUnknownError":"StorageUnknownError",this.originalError=e}};function Ks(t,e,r){const s=Y({},t),a=e.toLowerCase();for(const n of Object.keys(s))n.toLowerCase()===a&&delete s[n];return s[a]=r,s}function eg(t){const e={};for(const[r,s]of Object.entries(t))e[r.toLowerCase()]=s;return e}const tg=t=>t?(...e)=>t(...e):(...e)=>fetch(...e),rg=t=>{if(typeof t!="object"||t===null)return!1;const e=Object.getPrototypeOf(t);return(e===null||e===Object.prototype||Object.getPrototypeOf(e)===null)&&!(Symbol.toStringTag in t)&&!(Symbol.iterator in t)},hn=t=>{if(Array.isArray(t))return t.map(r=>hn(r));if(typeof t=="function"||t!==Object(t))return t;const e={};return Object.entries(t).forEach(([r,s])=>{const a=r.replace(/([-_][a-z])/gi,n=>n.toUpperCase().replace(/[-_]/g,""));e[a]=hn(s)}),e},sg=t=>!t||typeof t!="string"||t.length===0||t.length>100||t.trim()!==t||t.includes("/")||t.includes("\\")?!1:/^[\w!.\*'() &$@=;:+,?-]+$/.test(t),mn=t=>t.split("/").map(encodeURIComponent).join("/"),Po=t=>{if(typeof t=="object"&&t!==null){const e=t;if(typeof e.msg=="string")return e.msg;if(typeof e.message=="string")return e.message;if(typeof e.error_description=="string")return e.error_description;if(typeof e.error=="string")return e.error;if(typeof e.error=="object"&&e.error!==null){const r=e.error;if(typeof r.message=="string")return r.message}}return JSON.stringify(t)},ag=async(t,e,r,s)=>{if(t!==null&&typeof t=="object"&&"json"in t&&typeof t.json=="function"){const a=t;let n=parseInt(String(a.status),10);Number.isFinite(n)||(n=500),a.json().then(i=>{const o=(i==null?void 0:i.statusCode)||(i==null?void 0:i.code)||n+"";e(new pn(Po(i),n,o,s,i==null?void 0:i.code))}).catch(()=>{const i=n+"";e(new pn(a.statusText||`HTTP ${n} error`,n,i,s))})}else e(new Zf(Po(t),t,s))},ng=(t,e,r,s)=>{const a={method:t,headers:(e==null?void 0:e.headers)||{}};if(t==="GET"||t==="HEAD"||!s)return Y(Y({},a),r);if(rg(s)){var n;const i=(e==null?void 0:e.headers)||{};let o;for(const[l,c]of Object.entries(i))l.toLowerCase()==="content-type"&&(o=c);a.headers=Ks(i,"Content-Type",(n=o)!==null&&n!==void 0?n:"application/json"),a.body=JSON.stringify(s)}else a.body=s;return e!=null&&e.duplex&&(a.duplex=e.duplex),Y(Y({},a),r)};async function jr(t,e,r,s,a,n,i){return new Promise((o,l)=>{t(r,ng(e,s,a,n)).then(c=>{if(!c.ok)throw c;if(s!=null&&s.noResolveJson)return c;if(i==="vectors"){const p=c.headers.get("content-type");if(c.headers.get("content-length")==="0"||c.status===204)return{};if(!p||!p.includes("application/json"))return{}}return c.json()}).then(c=>o(c)).catch(c=>ag(c,l,s,i))})}function Bu(t="storage"){return{get:async(e,r,s,a)=>jr(e,"GET",r,s,a,void 0,t),post:async(e,r,s,a,n)=>jr(e,"POST",r,a,n,s,t),put:async(e,r,s,a,n)=>jr(e,"PUT",r,a,n,s,t),head:async(e,r,s,a)=>jr(e,"HEAD",r,Y(Y({},s),{},{noResolveJson:!0}),a,void 0,t),remove:async(e,r,s,a,n)=>jr(e,"DELETE",r,a,n,s,t)}}const ig=Bu("storage"),{get:dr,post:Je,put:Js,remove:pr}=ig,$e=Bu("vectors");var gr=class{constructor(t,e={},r,s="storage"){this.shouldThrowOnError=!1,this.url=t,this.headers=eg(e),this.fetch=tg(r),this.namespace=s}throwOnError(){return this.shouldThrowOnError=!0,this}setHeader(t,e){return this.headers=Ks(this.headers,t,e),this}async handleOperation(t){var e=this;try{return{data:await t(),error:null}}catch(r){if(e.shouldThrowOnError)throw r;if(si(r))return{data:null,error:r};throw r}}};let Nu;Nu=Symbol.toStringTag;var og=class{constructor(t,e){this.downloadFn=t,this.shouldThrowOnError=e,this[Nu]="StreamDownloadBuilder",this.promise=null}then(t,e){return this.getPromise().then(t,e)}catch(t){return this.getPromise().catch(t)}finally(t){return this.getPromise().finally(t)}getPromise(){return this.promise||(this.promise=this.execute()),this.promise}async execute(){var t=this;try{return{data:(await t.downloadFn()).body,error:null}}catch(e){if(t.shouldThrowOnError)throw e;if(si(e))return{data:null,error:e};throw e}}};let Iu;Iu=Symbol.toStringTag;var lg=class{constructor(t,e){this.downloadFn=t,this.shouldThrowOnError=e,this[Iu]="BlobDownloadBuilder",this.promise=null}asStream(){return new og(this.downloadFn,this.shouldThrowOnError)}then(t,e){return this.getPromise().then(t,e)}catch(t){return this.getPromise().catch(t)}finally(t){return this.getPromise().finally(t)}getPromise(){return this.promise||(this.promise=this.execute()),this.promise}async execute(){var t=this;try{return{data:await(await t.downloadFn()).blob(),error:null}}catch(e){if(t.shouldThrowOnError)throw e;if(si(e))return{data:null,error:e};throw e}}};const xa={limit:100,offset:0,sortBy:{column:"name",order:"asc"}},ug={cacheControl:"3600",contentType:"text/plain;charset=UTF-8",upsert:!1};function So(t){const e=Object.fromEntries(Object.entries(t??{}).filter(([,r])=>r!==void 0));return Y(Y({},ug),e)}var cg=class extends gr{constructor(t,e={},r,s){super(t,e,s,"storage"),this.bucketId=r}async uploadOrUpdate(t,e,r,s){var a=this;return a.handleOperation(async()=>{let n;const i=So(s);let o=Y(Y({},a.headers),t==="POST"&&{"x-upsert":String(i.upsert)});const l=i.metadata;if(typeof Blob<"u"&&r instanceof Blob||typeof FormData<"u"&&r instanceof FormData?n=a.prepareUploadFormData(r,i):(n=r,o["cache-control"]=`max-age=${i.cacheControl}`,o["content-type"]=i.contentType,i.contentEncoding&&(o["content-encoding"]=i.contentEncoding),l&&(o["x-metadata"]=a.toBase64(a.encodeMetadata(l))),(typeof ReadableStream<"u"&&n instanceof ReadableStream||n&&typeof n=="object"&&"pipe"in n&&typeof n.pipe=="function")&&!i.duplex&&(i.duplex="half")),s!=null&&s.headers)for(const[v,b]of Object.entries(s.headers))o=Ks(o,v,b);const c=a._removeEmptyFolders(e),p=a._getFinalPath(c),f=await(t=="PUT"?Js:Je)(a.fetch,`${a.url}/object/${p}`,n,Y({headers:o},i!=null&&i.duplex?{duplex:i.duplex}:{}));return{path:c,id:f.Id,fullPath:f.Key}})}async upload(t,e,r){return this.uploadOrUpdate("POST",t,e,r)}async uploadToSignedUrl(t,e,r,s){var a=this;const n=a._removeEmptyFolders(t),i=a._getFinalPath(n),o=new URL(a.url+`/object/upload/sign/${i}`);return o.searchParams.set("token",e),a.handleOperation(async()=>{let l;const c=So(s);let p=Y(Y({},a.headers),{"x-upsert":String(c.upsert)});const f=c.metadata;if(typeof Blob<"u"&&r instanceof Blob||typeof FormData<"u"&&r instanceof FormData?l=a.prepareUploadFormData(r,c):(l=r,p["cache-control"]=`max-age=${c.cacheControl}`,p["content-type"]=c.contentType,c.contentEncoding&&(p["content-encoding"]=c.contentEncoding),f&&(p["x-metadata"]=a.toBase64(a.encodeMetadata(f))),(typeof ReadableStream<"u"&&l instanceof ReadableStream||l&&typeof l=="object"&&"pipe"in l&&typeof l.pipe=="function")&&!c.duplex&&(c.duplex="half")),s!=null&&s.headers)for(const[v,b]of Object.entries(s.headers))p=Ks(p,v,b);return{path:n,fullPath:(await Js(a.fetch,o.toString(),l,Y({headers:p},c!=null&&c.duplex?{duplex:c.duplex}:{}))).Key}})}async createSignedUploadUrl(t,e){var r=this;return r.handleOperation(async()=>{let s=r._getFinalPath(t);const a=Y({},r.headers);e!=null&&e.upsert&&(a["x-upsert"]="true");const n=await Je(r.fetch,`${r.url}/object/upload/sign/${s}`,{},{headers:a}),i=new URL(r.url+n.url),o=i.searchParams.get("token");if(!o)throw new ua("No token returned by API");return{signedUrl:i.toString(),path:t,token:o}})}async update(t,e,r){return this.uploadOrUpdate("PUT",t,e,r)}async move(t,e,r){var s=this;return s.handleOperation(async()=>await Je(s.fetch,`${s.url}/object/move`,{bucketId:s.bucketId,sourceKey:t,destinationKey:e,destinationBucket:r==null?void 0:r.destinationBucket,sourceVersionId:r==null?void 0:r.sourceVersionId},{headers:s.headers}))}async copy(t,e,r){var s=this;return s.handleOperation(async()=>{const a=r;return{path:(await Je(s.fetch,`${s.url}/object/copy`,{bucketId:s.bucketId,sourceKey:t,destinationKey:e,destinationBucket:r==null?void 0:r.destinationBucket,sourceVersionId:r==null?void 0:r.sourceVersionId,copyMetadata:typeof(a==null?void 0:a.copyMetadata)=="boolean"?a.copyMetadata:void 0,metadata:(a==null?void 0:a.copyMetadata)===!1?a.metadata:void 0},{headers:s.headers})).Key}})}async createSignedUrl(t,e,r){var s=this;return s.handleOperation(async()=>{let a=s._getFinalPath(t);const n=typeof(r==null?void 0:r.transform)=="object"&&r.transform!==null&&Object.keys(r.transform).length>0;let i=await Je(s.fetch,`${s.url}/object/sign/${a}`,Y(Y({expiresIn:e},n?{transform:r.transform}:{}),(r==null?void 0:r.versionId)!=null?{versionId:r.versionId}:{}),{headers:s.headers});const o=new URLSearchParams;r!=null&&r.download&&o.set("download",r.download===!0?"":r.download),(r==null?void 0:r.cacheNonce)!=null&&o.set("cacheNonce",String(r.cacheNonce));const l=o.toString();return{signedUrl:encodeURI(`${s.url}${i.signedURL}${l?`&${l}`:""}`)}})}async createSignedUrls(t,e,r){var s=this;return s.handleOperation(async()=>{const a=await Je(s.fetch,`${s.url}/object/sign/${s.bucketId}`,{expiresIn:e,paths:t},{headers:s.headers}),n=new URLSearchParams;r!=null&&r.download&&n.set("download",r.download===!0?"":r.download),(r==null?void 0:r.cacheNonce)!=null&&n.set("cacheNonce",String(r.cacheNonce));const i=n.toString();return a.map(o=>Y(Y({},o),{},{signedUrl:o.signedURL?encodeURI(`${s.url}${o.signedURL}${i?`&${i}`:""}`):null}))})}download(t,e,r){const s=typeof(e==null?void 0:e.transform)=="object"&&e.transform!==null&&Object.keys(e.transform).length>0?"render/image/authenticated":"object",a=new URLSearchParams;e!=null&&e.transform&&this.applyTransformOptsToQuery(a,e.transform),(e==null?void 0:e.cacheNonce)!=null&&a.set("cacheNonce",String(e.cacheNonce)),(e==null?void 0:e.versionId)!=null&&a.set("versionId",String(e.versionId));const n=a.toString(),i=this._getFinalPath(t),o=()=>dr(this.fetch,`${this.url}/${s}/${i}${n?`?${n}`:""}`,{headers:this.headers,noResolveJson:!0},r);return new lg(o,this.shouldThrowOnError)}async info(t,e){var r=this;const s=r._getFinalPath(t),a=new URLSearchParams;(e==null?void 0:e.versionId)!=null&&a.set("versionId",String(e.versionId));const n=a.toString();return r.handleOperation(async()=>hn(await dr(r.fetch,`${r.url}/object/info/${s}${n?`?${n}`:""}`,{headers:r.headers})))}async exists(t){const{error:e}=await this.info(t);if(!e)return{data:!0,error:null};if(e instanceof pn&&(e.code==="NoSuchKey"||e.status===404&&e.code===void 0))return{data:!1,error:e};throw e}getPublicUrl(t,e){const r=this._getFinalPath(t),s=new URLSearchParams;e!=null&&e.download&&s.set("download",e.download===!0?"":e.download),e!=null&&e.transform&&this.applyTransformOptsToQuery(s,e.transform),(e==null?void 0:e.cacheNonce)!=null&&s.set("cacheNonce",String(e.cacheNonce)),(e==null?void 0:e.versionId)!=null&&s.set("versionId",String(e.versionId));const a=s.toString(),n=typeof(e==null?void 0:e.transform)=="object"&&e.transform!==null&&Object.keys(e.transform).length>0?"render/image":"object";return{data:{publicUrl:encodeURI(`${this.url}/${n}/public/${r}`)+(a?`?${a}`:"")}}}async remove(t){var e=this;return e.handleOperation(async()=>await pr(e.fetch,`${e.url}/object/${e.bucketId}`,{prefixes:t},{headers:e.headers}))}async purgeCache(t,e,r){var s=this;return s.handleOperation(async()=>{const a=mn(s._getFinalPath(t)),n=new URLSearchParams;e!=null&&e.transformations&&n.set("transformations","true");const i=n.toString();return await pr(s.fetch,`${s.url}/cdn/${a}${i?`?${i}`:""}`,{},{headers:s.headers},r)})}async list(t,e,r){var s=this;return s.handleOperation(async()=>{const a=e!=null&&e.sortBy?Y(Y({},xa.sortBy),e.sortBy):xa.sortBy,n=Y(Y(Y({},xa),e),{},{sortBy:a,prefix:t||""});return await Je(s.fetch,`${s.url}/object/list/${s.bucketId}`,n,{headers:s.headers},r)})}async listV2(t,e){var r=this;return r.handleOperation(async()=>{const s=Y({},t);return await Je(r.fetch,`${r.url}/object/list-v2/${r.bucketId}`,s,{headers:r.headers},e)})}prepareUploadFormData(t,e){const r=new FormData,s=[];t instanceof FormData?t.forEach((a,n)=>{typeof a=="string"?r.append(n,a):s.push([n,a])}):s.push(["",t]),r.has("cacheControl")||r.append("cacheControl",e.cacheControl),e.metadata&&!r.has("metadata")&&r.append("metadata",this.encodeMetadata(e.metadata)),e.contentEncoding&&!r.has("contentEncoding")&&r.append("contentEncoding",e.contentEncoding);for(const[a,n]of s)r.append(a,n);return r}encodeMetadata(t){return JSON.stringify(t)}toBase64(t){return typeof Buffer<"u"?Buffer.from(t).toString("base64"):btoa(t)}_getFinalPath(t){return`${this.bucketId}/${t.replace(/^\/+/,"")}`}_removeEmptyFolders(t){return t.replace(/^\/|\/$/g,"").replace(/\/+/g,"/")}applyTransformOptsToQuery(t,e){return e.width&&t.set("width",e.width.toString()),e.height&&t.set("height",e.height.toString()),e.resize&&t.set("resize",e.resize),e.format&&t.set("format",e.format),e.quality&&t.set("quality",e.quality.toString()),t}};const dg="2.119.0",ds={"X-Client-Info":`storage-js/${dg}`};var pg=class extends gr{constructor(t,e={},r,s){const a=new URL(t);s!=null&&s.useNewHostname&&/supabase\.(co|in|red)$/.test(a.hostname)&&!a.hostname.includes("storage.supabase.")&&(a.hostname=a.hostname.replace("supabase.","storage.supabase."));const n=a.href.replace(/\/$/,""),i=Y(Y({},ds),e);super(n,i,r,"storage")}async listBuckets(t){var e=this;return e.handleOperation(async()=>{const r=e.listBucketOptionsToQueryString(t);return await dr(e.fetch,`${e.url}/bucket${r}`,{headers:e.headers})})}async getBucket(t){var e=this;return e.handleOperation(async()=>await dr(e.fetch,`${e.url}/bucket/${t}`,{headers:e.headers}))}async createBucket(t,e={public:!1}){var r=this;return r.handleOperation(async()=>await Je(r.fetch,`${r.url}/bucket`,{id:t,name:t,type:e.type,public:e.public,file_size_limit:e.fileSizeLimit,allowed_mime_types:e.allowedMimeTypes,versioning_status:e.versioningStatus},{headers:r.headers}))}async updateBucket(t,e){var r=this;return r.handleOperation(async()=>await Js(r.fetch,`${r.url}/bucket/${t}`,{id:t,name:t,public:e.public,file_size_limit:e.fileSizeLimit,allowed_mime_types:e.allowedMimeTypes,versioning_status:e.versioningStatus},{headers:r.headers}))}async emptyBucket(t){var e=this;return e.handleOperation(async()=>await Je(e.fetch,`${e.url}/bucket/${t}/empty`,{},{headers:e.headers}))}async deleteBucket(t){var e=this;return e.handleOperation(async()=>await pr(e.fetch,`${e.url}/bucket/${t}`,{},{headers:e.headers}))}async getBucketLifecycle(t){var e=this;return e.handleOperation(async()=>await dr(e.fetch,e.bucketLifecycleUrl(t),{headers:e.headers}))}async updateBucketLifecycle(t,e){var r=this;return r.handleOperation(async()=>await Js(r.fetch,r.bucketLifecycleUrl(t),e,{headers:r.headers}))}async deleteBucketLifecycle(t){var e=this;return e.handleOperation(async()=>await pr(e.fetch,e.bucketLifecycleUrl(t),{},{headers:e.headers}))}async purgeBucketCache(t,e,r){var s=this;return s.handleOperation(async()=>{const a=new URLSearchParams;e!=null&&e.transformations&&a.set("transformations","true");const n=a.toString();return await pr(s.fetch,`${s.url}/cdn/${mn(t)}${n?`?${n}`:""}`,{},{headers:s.headers},r)})}bucketLifecycleUrl(t){return`${this.url}/bucket/${mn(t)}/lifecycle`}listBucketOptionsToQueryString(t){const e={};return t&&("limit"in t&&(e.limit=String(t.limit)),"offset"in t&&(e.offset=String(t.offset)),t.search&&(e.search=t.search),t.sortColumn&&(e.sortColumn=t.sortColumn),t.sortOrder&&(e.sortOrder=t.sortOrder)),Object.keys(e).length>0?"?"+new URLSearchParams(e).toString():""}},hg=class extends gr{constructor(t,e={},r){const s=t.replace(/\/$/,""),a=Y(Y({},ds),e);super(s,a,r,"storage")}async createBucket(t){var e=this;return e.handleOperation(async()=>await Je(e.fetch,`${e.url}/bucket`,{name:t},{headers:e.headers}))}async listBuckets(t){var e=this;return e.handleOperation(async()=>{const r=new URLSearchParams;(t==null?void 0:t.limit)!==void 0&&r.set("limit",t.limit.toString()),(t==null?void 0:t.offset)!==void 0&&r.set("offset",t.offset.toString()),t!=null&&t.sortColumn&&r.set("sortColumn",t.sortColumn),t!=null&&t.sortOrder&&r.set("sortOrder",t.sortOrder),t!=null&&t.search&&r.set("search",t.search);const s=r.toString(),a=s?`${e.url}/bucket?${s}`:`${e.url}/bucket`;return await dr(e.fetch,a,{headers:e.headers})})}async deleteBucket(t){var e=this;return e.handleOperation(async()=>await pr(e.fetch,`${e.url}/bucket/${t}`,{},{headers:e.headers}))}from(t){var e=this;if(!sg(t))throw new ua("Invalid bucket name: File, folder, and bucket names must follow AWS object key naming guidelines and should avoid the use of any other characters.");const r=new Kf({baseUrl:this.url,catalogName:t,auth:{type:"custom",getHeaders:async()=>e.headers},fetch:this.fetch}),s=this.shouldThrowOnError;return new Proxy(r,{get(a,n){const i=a[n];return typeof i!="function"?i:async(...o)=>{try{return{data:await i.apply(a,o),error:null}}catch(l){if(s)throw l;return{data:null,error:l}}}}})}},mg=class extends gr{constructor(t,e={},r){const s=t.replace(/\/$/,""),a=Y(Y({},ds),{},{"Content-Type":"application/json"},e);super(s,a,r,"vectors")}async createIndex(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/CreateIndex`,t,{headers:e.headers})||{})}async getIndex(t,e){var r=this;return r.handleOperation(async()=>await $e.post(r.fetch,`${r.url}/GetIndex`,{vectorBucketName:t,indexName:e},{headers:r.headers}))}async listIndexes(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/ListIndexes`,t,{headers:e.headers}))}async deleteIndex(t,e){var r=this;return r.handleOperation(async()=>await $e.post(r.fetch,`${r.url}/DeleteIndex`,{vectorBucketName:t,indexName:e},{headers:r.headers})||{})}},fg=class extends gr{constructor(t,e={},r){const s=t.replace(/\/$/,""),a=Y(Y({},ds),{},{"Content-Type":"application/json"},e);super(s,a,r,"vectors")}async putVectors(t){var e=this;if(t.vectors.length<1||t.vectors.length>500)throw new Error("Vector batch size must be between 1 and 500 items");return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/PutVectors`,t,{headers:e.headers})||{})}async getVectors(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/GetVectors`,t,{headers:e.headers}))}async listVectors(t){var e=this;if(t.segmentCount!==void 0){if(t.segmentCount<1||t.segmentCount>16)throw new Error("segmentCount must be between 1 and 16");if(t.segmentIndex!==void 0&&(t.segmentIndex<0||t.segmentIndex>=t.segmentCount))throw new Error(`segmentIndex must be between 0 and ${t.segmentCount-1}`)}return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/ListVectors`,t,{headers:e.headers}))}async queryVectors(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/QueryVectors`,t,{headers:e.headers}))}async deleteVectors(t){var e=this;if(t.keys.length<1||t.keys.length>500)throw new Error("Keys batch size must be between 1 and 500 items");return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/DeleteVectors`,t,{headers:e.headers})||{})}},gg=class extends gr{constructor(t,e={},r){const s=t.replace(/\/$/,""),a=Y(Y({},ds),{},{"Content-Type":"application/json"},e);super(s,a,r,"vectors")}async createBucket(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/CreateVectorBucket`,{vectorBucketName:t},{headers:e.headers})||{})}async getBucket(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/GetVectorBucket`,{vectorBucketName:t},{headers:e.headers}))}async listBuckets(t={}){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/ListVectorBuckets`,t,{headers:e.headers}))}async deleteBucket(t){var e=this;return e.handleOperation(async()=>await $e.post(e.fetch,`${e.url}/DeleteVectorBucket`,{vectorBucketName:t},{headers:e.headers})||{})}},vg=class extends gg{constructor(t,e={}){super(t,e.headers||{},e.fetch)}from(t){return new bg(this.url,this.headers,t,this.fetch)}async createBucket(t){var e=()=>super.createBucket,r=this;return e().call(r,t)}async getBucket(t){var e=()=>super.getBucket,r=this;return e().call(r,t)}async listBuckets(t={}){var e=()=>super.listBuckets,r=this;return e().call(r,t)}async deleteBucket(t){var e=()=>super.deleteBucket,r=this;return e().call(r,t)}},bg=class extends mg{constructor(t,e,r,s){super(t,e,s),this.vectorBucketName=r}async createIndex(t){var e=()=>super.createIndex,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName}))}async listIndexes(t={}){var e=()=>super.listIndexes,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName}))}async getIndex(t){var e=()=>super.getIndex,r=this;return e().call(r,r.vectorBucketName,t)}async deleteIndex(t){var e=()=>super.deleteIndex,r=this;return e().call(r,r.vectorBucketName,t)}index(t){return new yg(this.url,this.headers,this.vectorBucketName,t,this.fetch)}},yg=class extends fg{constructor(t,e,r,s,a){super(t,e,a),this.vectorBucketName=r,this.indexName=s}async putVectors(t){var e=()=>super.putVectors,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName,indexName:r.indexName}))}async getVectors(t){var e=()=>super.getVectors,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName,indexName:r.indexName}))}async listVectors(t={}){var e=()=>super.listVectors,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName,indexName:r.indexName}))}async queryVectors(t){var e=()=>super.queryVectors,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName,indexName:r.indexName}))}async deleteVectors(t){var e=()=>super.deleteVectors,r=this;return e().call(r,Y(Y({},t),{},{vectorBucketName:r.vectorBucketName,indexName:r.indexName}))}},wg=class extends pg{constructor(t,e={},r,s){super(t,e,r,s)}from(t){return new cg(this.url,this.headers,t,this.fetch)}get vectors(){return new vg(this.url+"/vector",{headers:this.headers,fetch:this.fetch})}get analytics(){return new hg(this.url+"/iceberg",this.headers,this.fetch)}};function ca(t,e){var r={};for(var s in t)Object.prototype.hasOwnProperty.call(t,s)&&e.indexOf(s)<0&&(r[s]=t[s]);if(t!=null&&typeof Object.getOwnPropertySymbols=="function")for(var a=0,s=Object.getOwnPropertySymbols(t);a<s.length;a++)e.indexOf(s[a])<0&&Object.prototype.propertyIsEnumerable.call(t,s[a])&&(r[s[a]]=t[s[a]]);return r}const $u="2.119.0",gt=30*1e3,zr=3,ka=zr*gt,_g=2*gt,qg="http://localhost:9999",jg="supabase.auth.token",Pg={"X-Client-Info":`gotrue-js/${$u}`},fn="X-Supabase-Api-Version",zu={"2024-01-01":{timestamp:Date.parse("2024-01-01T00:00:00.0Z"),name:"2024-01-01"}},Sg=/^([a-z0-9_-]{4})*($|[a-z0-9_-]{3}$|[a-z0-9_-]{2}$)$/i,It="sb_flow_id",Cg=5,Eg=10*60*1e3;class rs extends Error{constructor(e,r,s){super(e),this.__isAuthError=!0,this.name="AuthError",this.status=r,this.code=s}toJSON(){return{name:this.name,message:this.message,status:this.status,code:this.code}}}function z(t){return typeof t=="object"&&t!==null&&"__isAuthError"in t}class xg extends rs{constructor(e,r,s){super(e,r,s),this.name="AuthApiError",this.status=r,this.code=s}}function Co(t){return z(t)&&t.name==="AuthApiError"}class Ye extends rs{constructor(e,r){super(e),this.name="AuthUnknownError",this.originalError=r}}class lt extends rs{constructor(e,r,s,a){super(e,s,a),this.name=r,this.status=s}}class Ee extends lt{constructor(){super("Auth session missing!","AuthSessionMissingError",400,void 0)}}function js(t){return z(t)&&t.name==="AuthSessionMissingError"}class tr extends lt{constructor(){super("Auth session or user missing","AuthInvalidTokenResponseError",500,void 0)}}class Ps extends lt{constructor(e){super(e,"AuthInvalidCredentialsError",400,void 0)}}class Ss extends lt{constructor(e,r=null){super(e,"AuthImplicitGrantRedirectError",500,void 0),this.details=null,this.details=r}toJSON(){return Object.assign(Object.assign({},super.toJSON()),{details:this.details})}}function kg(t){return z(t)&&t.name==="AuthImplicitGrantRedirectError"}class Eo extends lt{constructor(e,r=null){super(e,"AuthPKCEGrantCodeExchangeError",500,void 0),this.details=null,this.details=r}toJSON(){return Object.assign(Object.assign({},super.toJSON()),{details:this.details})}}class Ag extends lt{constructor(){super("PKCE code verifier not found in storage. This can happen if the auth flow was initiated in a different browser or device, or if the storage was cleared. For SSR frameworks (Next.js, SvelteKit, etc.), use @supabase/ssr on both the server and client to store the code verifier in cookies.","AuthPKCECodeVerifierMissingError",400,"pkce_code_verifier_not_found")}}class Bs extends lt{constructor(e,r){super(e,"AuthRetryableFetchError",r,void 0)}}function Pr(t){return z(t)&&t.name==="AuthRetryableFetchError"}class xo extends lt{constructor(e="Refresh result discarded: session state changed mid-flight (e.g., concurrent signOut)"){super(e,"AuthRefreshDiscardedError",409,void 0)}}function ko(t){return z(t)&&t.name==="AuthRefreshDiscardedError"}class Ao extends lt{constructor(e,r,s){super(e,"AuthWeakPasswordError",r,"weak_password"),this.reasons=s}toJSON(){return Object.assign(Object.assign({},super.toJSON()),{reasons:this.reasons})}}class Ys extends lt{constructor(e){super(e,"AuthInvalidJwtError",400,"invalid_jwt")}}const Xs="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".split(""),To=` 	
\r=`.split(""),Tg=(()=>{const t=new Array(128);for(let e=0;e<t.length;e+=1)t[e]=-1;for(let e=0;e<To.length;e+=1)t[To[e].charCodeAt(0)]=-2;for(let e=0;e<Xs.length;e+=1)t[Xs[e].charCodeAt(0)]=e;return t})();function Ro(t,e,r){if(t!==null)for(e.queue=e.queue<<8|t,e.queuedBits+=8;e.queuedBits>=6;){const s=e.queue>>e.queuedBits-6&63;r(Xs[s]),e.queuedBits-=6}else if(e.queuedBits>0)for(e.queue=e.queue<<6-e.queuedBits,e.queuedBits=6;e.queuedBits>=6;){const s=e.queue>>e.queuedBits-6&63;r(Xs[s]),e.queuedBits-=6}}function Uu(t,e,r){const s=Tg[t];if(s>-1)for(e.queue=e.queue<<6|s,e.queuedBits+=6;e.queuedBits>=8;)r(e.queue>>e.queuedBits-8&255),e.queuedBits-=8;else{if(s===-2)return;throw new Error(`Invalid Base64-URL character "${String.fromCharCode(t)}"`)}}function Oo(t){const e=[],r=i=>{e.push(String.fromCodePoint(i))},s={utf8seq:0,codepoint:0},a={queue:0,queuedBits:0},n=i=>{Dg(i,s,r)};for(let i=0;i<t.length;i+=1)Uu(t.charCodeAt(i),a,n);return e.join("")}function Rg(t,e){if(t<=127){e(t);return}else if(t<=2047){e(192|t>>6),e(128|t&63);return}else if(t<=65535){e(224|t>>12),e(128|t>>6&63),e(128|t&63);return}else if(t<=1114111){e(240|t>>18),e(128|t>>12&63),e(128|t>>6&63),e(128|t&63);return}throw new Error(`Unrecognized Unicode codepoint: ${t.toString(16)}`)}function Og(t,e){for(let r=0;r<t.length;r+=1){let s=t.charCodeAt(r);if(s>55295&&s<=56319){const a=(s-55296)*1024&65535;s=(t.charCodeAt(r+1)-56320&65535|a)+65536,r+=1}Rg(s,e)}}function Dg(t,e,r){if(e.utf8seq===0){if(t<=127){r(t);return}for(let s=1;s<6;s+=1)if(!(t>>7-s&1)){e.utf8seq=s;break}if(e.utf8seq===2)e.codepoint=t&31;else if(e.utf8seq===3)e.codepoint=t&15;else if(e.utf8seq===4)e.codepoint=t&7;else throw new Error("Invalid UTF-8 sequence");e.utf8seq-=1}else if(e.utf8seq>0){if(t<=127)throw new Error("Invalid UTF-8 sequence");e.codepoint=e.codepoint<<6|t&63,e.utf8seq-=1,e.utf8seq===0&&r(e.codepoint)}}function hr(t){const e=[],r={queue:0,queuedBits:0},s=a=>{e.push(a)};for(let a=0;a<t.length;a+=1)Uu(t.charCodeAt(a),r,s);return new Uint8Array(e)}function Fg(t){const e=[];return Og(t,r=>e.push(r)),new Uint8Array(e)}function $t(t){const e=[],r={queue:0,queuedBits:0},s=a=>{e.push(a)};return t.forEach(a=>Ro(a,r,s)),Ro(null,r,s),e.join("")}function Vu(t){return Math.round(Date.now()/1e3)+t}function Mg(){return Symbol("auth-callback")}const Ae=()=>typeof window<"u"&&typeof document<"u",Tt={tested:!1,writable:!1},Hu=()=>{if(!Ae())return!1;try{if(typeof globalThis.localStorage!="object")return!1}catch{return!1}if(Tt.tested)return Tt.writable;const t=`lswt-${Math.random()}${Math.random()}`;try{globalThis.localStorage.setItem(t,t),globalThis.localStorage.removeItem(t),Tt.tested=!0,Tt.writable=!0}catch{Tt.tested=!0,Tt.writable=!1}return Tt.writable};function Do(t){const e={},r=new URL(t);if(r.hash&&r.hash[0]==="#")try{new URLSearchParams(r.hash.substring(1)).forEach((a,n)=>{e[n]=a})}catch{}return r.searchParams.forEach((s,a)=>{e[a]=s}),e}const Gu=t=>t?(...e)=>t(...e):(...e)=>fetch(...e),Lg=t=>typeof t=="object"&&t!==null&&"status"in t&&"ok"in t&&"json"in t&&typeof t.json=="function",bt=async(t,e,r)=>{await t.setItem(e,JSON.stringify(r))},Te=async(t,e)=>{const r=await t.getItem(e);if(!r)return null;try{return JSON.parse(r)}catch{return null}},Le=async(t,e)=>{await t.removeItem(e)};class da{constructor(){this.promise=new da.promiseConstructor((e,r)=>{this.resolve=e,this.reject=r})}}da.promiseConstructor=Promise;function Cs(t){const e=t.split(".");if(e.length!==3)throw new Ys("Invalid JWT structure");for(let s=0;s<e.length;s++)if(!Sg.test(e[s]))throw new Ys("JWT not in base64url format");return{header:JSON.parse(Oo(e[0])),payload:JSON.parse(Oo(e[1])),signature:hr(e[2]),raw:{header:e[0],payload:e[1]}}}async function Bg(t){return await new Promise(e=>{setTimeout(()=>e(null),t)})}function Ng(t,e){return new Promise((s,a)=>{(async()=>{for(let n=0;n<1/0;n++)try{const i=await t(n);if(!e(n,null,i)){s(i);return}}catch(i){if(!e(n,i)){a(i);return}}})()})}function Qu(t){return("0"+t.toString(16)).substr(-2)}function Ig(){const e=new Uint32Array(56);if(typeof crypto>"u"){const r="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~",s=r.length;let a="";for(let n=0;n<56;n++)a+=r.charAt(Math.floor(Math.random()*s));return a}return crypto.getRandomValues(e),Array.from(e,Qu).join("")}async function $g(t){const r=new TextEncoder().encode(t),s=await crypto.subtle.digest("SHA-256",r),a=new Uint8Array(s);return Array.from(a).map(n=>String.fromCharCode(n)).join("")}async function zg(t){if(!(typeof crypto<"u"&&typeof crypto.subtle<"u"&&typeof TextEncoder<"u"))return console.warn("WebCrypto API is not supported. Code challenge method will default to use plain instead of sha256."),t;const r=await $g(t);return btoa(r).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}const Ug=/^[a-zA-Z0-9_-]{8,64}$/;function Ns(t){return typeof t=="string"&&Ug.test(t)?t:null}function Vg(){if(typeof crypto<"u"&&typeof crypto.getRandomValues=="function"){const e=new Uint8Array(16);return crypto.getRandomValues(e),Array.from(e,Qu).join("")}let t="";for(let e=0;e<32;e++)t+=Math.floor(Math.random()*16).toString(16);return t}const mr=(t,e)=>`${t}-flow-${e}-code-verifier`,ss=t=>`${t}-flows-code-verifier`;async function ai(t,e){const r=await Te(t,ss(e));return Array.isArray(r)?r.filter(s=>Ns(s)!==null):[]}async function Hg(t,e,r,s,a){await bt(t,mr(e,r),s);const n=(await ai(t,e)).filter(i=>i!==r);for(n.push(r);n.length>Cg;){const i=n.shift();await Le(t,mr(e,i)),a==null||a(i)}await bt(t,ss(e),n),await bt(t,`${e}-code-verifier`,s)}async function Gg(t,e,r){if(r){const a=await Te(t,mr(e,r));return{verifier:typeof a=="string"?a:null,flowId:r}}const s=await Te(t,`${e}-code-verifier`);return{verifier:typeof s=="string"?s:null,flowId:null}}async function We(t,e,r){const s=`${e}-code-verifier`;if(!r){await Le(t,s);return}const a=mr(e,r),n=await Te(t,a);await Le(t,a);const i=await ai(t,e),o=i.filter(l=>l!==r);o.length!==i.length&&(o.length>0?await bt(t,ss(e),o):await Le(t,ss(e))),n!=null&&n===await Te(t,s)&&await Le(t,s)}async function Qg(t,e){const r=await ai(t,e);for(const s of r)await Le(t,mr(e,s));await Le(t,ss(e)),await Le(t,`${e}-code-verifier`)}function Wg(t,e){const r=t.indexOf("#");let s=r===-1?t:t.slice(0,r);const a=r===-1?"":t.slice(r),n=s.indexOf("?");if(n!==-1){const o=s.slice(0,n),l=s.slice(n+1).split("&").filter(c=>c!==""&&c!==It&&!c.startsWith(`${It}=`));s=l.length>0?`${o}?${l.join("&")}`:o}const i=s.includes("?")?"&":"?";return`${s}${i}${It}=${encodeURIComponent(e)}${a}`}async function Kg(t,e,r=!1,s){const a=Ig();let n=a;r&&(n+="/recovery");const i=Vg();await Hg(t,e,i,n,s);const o=await zg(a);return[o,a===o?"plain":"s256",i]}const Jg=/^2[0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|1[0-9]|2[0-9]|3[0-1])$/i;function Yg(t){const e=t.headers.get(fn);if(!e||!e.match(Jg))return null;try{return new Date(`${e}T00:00:00.0Z`)}catch{return null}}function Xg(t){if(!t)throw new Error("Missing exp claim");const e=Math.floor(Date.now()/1e3);if(t<=e)throw new Error("JWT has expired")}function Zg(t){switch(t){case"RS256":return{name:"RSASSA-PKCS1-v1_5",hash:{name:"SHA-256"}};case"ES256":return{name:"ECDSA",namedCurve:"P-256",hash:{name:"SHA-256"}};default:throw new Error("Invalid alg claim")}}const ev=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;function pt(t){if(!ev.test(t))throw new Error("@supabase/auth-js: Expected parameter to be UUID but is not")}function Sr(t){if(!t.recoveryCodes)throw new Error("@supabase/auth-js: the MFA recovery codes API is experimental and disabled by default. Enable it by passing `auth: { experimental: { recoveryCodes: true } }` to createClient (or to the GoTrueClient constructor).")}function Aa(){const t={};return new Proxy(t,{get:(e,r)=>{if(r==="__isUserNotAvailableProxy")return!0;if(typeof r=="symbol"){const s=r.toString();if(s==="Symbol(Symbol.toPrimitive)"||s==="Symbol(Symbol.toStringTag)"||s==="Symbol(util.inspect.custom)")return}throw new Error(`@supabase/auth-js: client was created with userStorage option and there was no user stored in the user storage. Accessing the "${r}" property of the session object is not supported. Please use getUser() instead.`)},set:(e,r)=>{throw new Error(`@supabase/auth-js: client was created with userStorage option and there was no user stored in the user storage. Setting the "${r}" property of the session object is not supported. Please use getUser() to fetch a user object you can manipulate.`)},deleteProperty:(e,r)=>{throw new Error(`@supabase/auth-js: client was created with userStorage option and there was no user stored in the user storage. Deleting the "${r}" property of the session object is not supported. Please use getUser() to fetch a user object you can manipulate.`)}})}function tv(t,e){return new Proxy(t,{get:(r,s,a)=>{if(s==="__isInsecureUserWarningProxy")return!0;if(typeof s=="symbol"){const n=s.toString();if(n==="Symbol(Symbol.toPrimitive)"||n==="Symbol(Symbol.toStringTag)"||n==="Symbol(util.inspect.custom)"||n==="Symbol(nodejs.util.inspect.custom)")return Reflect.get(r,s,a)}return!e.value&&typeof s=="string"&&(console.warn("Using the user object as returned from supabase.auth.getSession() or from some supabase.auth.onAuthStateChange() events could be insecure! This value comes directly from the storage medium (usually cookies on the server) and may not be authentic. Use supabase.auth.getUser() instead which authenticates the data by contacting the Supabase Auth server."),e.value=!0),Reflect.get(r,s,a)}})}function Fo(t){return JSON.parse(JSON.stringify(t))}const Ft=t=>{if(typeof t=="object"&&t!==null){const e=t;if(typeof e.msg=="string")return e.msg;if(typeof e.message=="string")return e.message;if(typeof e.error_description=="string")return e.error_description;if(typeof e.error=="string")return e.error}return JSON.stringify(t)},Mo=[500,501,502,503,504,520,521,522,523,524,525,526,527,528,529,530];async function Lo(t){var e;if(!Lg(t))throw new Bs(Ft(t),0);let r;try{r=await t.json()}catch(n){throw Mo.includes(t.status)?new Bs(t.statusText||`HTTP ${t.status}`,t.status):new Ye(Ft(n),n)}if(Mo.includes(t.status))throw new Bs(Ft(r),t.status);let s;const a=Yg(t);if(a&&a.getTime()>=zu["2024-01-01"].timestamp&&typeof r=="object"&&r&&typeof r.code=="string"?s=r.code:typeof r=="object"&&r&&typeof r.error_code=="string"&&(s=r.error_code),s){if(s==="weak_password")throw new Ao(Ft(r),t.status,((e=r.weak_password)===null||e===void 0?void 0:e.reasons)||[]);if(s==="session_not_found")throw new Ee}else if(typeof r=="object"&&r&&typeof r.weak_password=="object"&&r.weak_password&&Array.isArray(r.weak_password.reasons)&&r.weak_password.reasons.length&&r.weak_password.reasons.reduce((n,i)=>n&&typeof i=="string",!0))throw new Ao(Ft(r),t.status,r.weak_password.reasons);throw new xg(Ft(r),t.status||500,s)}const rv=(t,e,r,s)=>{const a={method:t,headers:(e==null?void 0:e.headers)||{}};return t==="GET"?a:(a.headers=Object.assign({"Content-Type":"application/json;charset=UTF-8"},e==null?void 0:e.headers),a.body=JSON.stringify(s),Object.assign(Object.assign({},a),r))};async function Q(t,e,r,s){var a;const n=Object.assign({},s==null?void 0:s.headers);n[fn]||(n[fn]=zu["2024-01-01"].name),s!=null&&s.jwt&&(n.Authorization=`Bearer ${s.jwt}`);const i=(a=s==null?void 0:s.query)!==null&&a!==void 0?a:{};s!=null&&s.redirectTo&&(i.redirect_to=s.redirectTo);const o=Object.keys(i).length?"?"+new URLSearchParams(i).toString():"",l=await sv(t,e,r+o,{headers:n,noResolveJson:s==null?void 0:s.noResolveJson},{},s==null?void 0:s.body);return s!=null&&s.xform?s==null?void 0:s.xform(l):{data:Object.assign({},l),error:null}}async function sv(t,e,r,s,a,n){const i=rv(e,s,a,n);let o;try{o=await t(r,Object.assign({},i))}catch(l){throw new Bs(Ft(l),0)}if(o.ok||await Lo(o),s!=null&&s.noResolveJson)return o;try{return await o.json()}catch(l){await Lo(l)}}function Ve(t){var e;let r=null;iv(t)&&(r=Object.assign({},t),t.expires_at||(r.expires_at=Vu(t.expires_in)));const s=(e=t.user)!==null&&e!==void 0?e:typeof(t==null?void 0:t.id)=="string"?t:null;return{data:{session:r,user:s},error:null}}function Bo(t){const e=Ve(t);return!e.error&&t.weak_password&&typeof t.weak_password=="object"&&Array.isArray(t.weak_password.reasons)&&t.weak_password.reasons.length&&t.weak_password.message&&typeof t.weak_password.message=="string"&&t.weak_password.reasons.reduce((r,s)=>r&&typeof s=="string",!0)&&(e.data.weak_password=t.weak_password),e}function zt(t){var e;return{data:{user:(e=t.user)!==null&&e!==void 0?e:t},error:null}}function av(t){return{data:t,error:null}}function nv(t){const{action_link:e,email_otp:r,hashed_token:s,redirect_to:a,verification_type:n}=t,i=ca(t,["action_link","email_otp","hashed_token","redirect_to","verification_type"]),o={action_link:e,email_otp:r,hashed_token:s,redirect_to:a,verification_type:n},l=Object.assign({},i);return{data:{properties:o,user:l},error:null}}function No(t){return t}function iv(t){return!!t.access_token&&!!t.refresh_token&&!!t.expires_in}const Ta=["global","local","others"];class ov{constructor({url:e="",headers:r={},fetch:s,experimental:a}){this.url=e,this.headers=r,this.fetch=Gu(s),this.experimental=a??{},this.mfa={listFactors:this._listFactors.bind(this),deleteFactor:this._deleteFactor.bind(this)},this.oauth={listClients:this._listOAuthClients.bind(this),createClient:this._createOAuthClient.bind(this),getClient:this._getOAuthClient.bind(this),updateClient:this._updateOAuthClient.bind(this),deleteClient:this._deleteOAuthClient.bind(this),regenerateClientSecret:this._regenerateOAuthClientSecret.bind(this)},this.customProviders={listProviders:this._listCustomProviders.bind(this),createProvider:this._createCustomProvider.bind(this),getProvider:this._getCustomProvider.bind(this),updateProvider:this._updateCustomProvider.bind(this),deleteProvider:this._deleteCustomProvider.bind(this)},this.passkey={listPasskeys:this._adminListPasskeys.bind(this),deletePasskey:this._adminDeletePasskey.bind(this)}}async signOut(e,r=Ta[0]){if(Ta.indexOf(r)<0)throw new Error(`@supabase/auth-js: Parameter scope must be one of ${Ta.join(", ")}`);try{return await Q(this.fetch,"POST",`${this.url}/logout?scope=${r}`,{headers:this.headers,jwt:e,noResolveJson:!0}),{data:null,error:null}}catch(s){if(z(s))return{data:null,error:s};throw s}}async inviteUserByEmail(e,r={}){try{return await Q(this.fetch,"POST",`${this.url}/invite`,{body:{email:e,data:r.data},headers:this.headers,redirectTo:r.redirectTo,xform:zt})}catch(s){if(z(s))return{data:{user:null},error:s};throw s}}async generateLink(e){try{const{options:r}=e,s=ca(e,["options"]),a=Object.assign(Object.assign({},s),r);return"newEmail"in s&&(a.new_email=s==null?void 0:s.newEmail,delete a.newEmail),await Q(this.fetch,"POST",`${this.url}/admin/generate_link`,{body:a,headers:this.headers,xform:nv,redirectTo:r==null?void 0:r.redirectTo})}catch(r){if(z(r))return{data:{properties:null,user:null},error:r};throw r}}async createUser(e){try{return await Q(this.fetch,"POST",`${this.url}/admin/users`,{body:e,headers:this.headers,xform:zt})}catch(r){if(z(r))return{data:{user:null},error:r};throw r}}async listUsers(e){var r,s,a,n,i,o,l;try{const c={nextPage:null,lastPage:0,total:0},p=await Q(this.fetch,"GET",`${this.url}/admin/users`,{headers:this.headers,noResolveJson:!0,query:{page:(s=(r=e==null?void 0:e.page)===null||r===void 0?void 0:r.toString())!==null&&s!==void 0?s:"",per_page:(n=(a=e==null?void 0:e.perPage)===null||a===void 0?void 0:a.toString())!==null&&n!==void 0?n:""},xform:No});if(p.error)throw p.error;const f=await p.json(),v=(i=p.headers.get("x-total-count"))!==null&&i!==void 0?i:0,b=(l=(o=p.headers.get("link"))===null||o===void 0?void 0:o.split(","))!==null&&l!==void 0?l:[];return b.length>0&&(b.forEach(w=>{const y=parseInt(w.split(";")[0].split("=")[1].substring(0,1)),j=JSON.parse(w.split(";")[1].split("=")[1]);c[`${j}Page`]=y}),c.total=parseInt(v)),{data:Object.assign(Object.assign({},f),c),error:null}}catch(c){if(z(c))return{data:{users:[]},error:c};throw c}}async getUserById(e){pt(e);try{return await Q(this.fetch,"GET",`${this.url}/admin/users/${e}`,{headers:this.headers,xform:zt})}catch(r){if(z(r))return{data:{user:null},error:r};throw r}}async updateUserById(e,r){pt(e);try{return await Q(this.fetch,"PUT",`${this.url}/admin/users/${e}`,{body:r,headers:this.headers,xform:zt})}catch(s){if(z(s))return{data:{user:null},error:s};throw s}}async deleteUser(e,r=!1){pt(e);try{const{data:s,error:a}=await this.getUserById(e);return a?{data:{user:null},error:a}:(await Q(this.fetch,"DELETE",`${this.url}/admin/users/${e}`,{headers:this.headers,body:{should_soft_delete:r},noResolveJson:!0}),{data:s,error:null})}catch(s){if(z(s))return{data:{user:null},error:s};throw s}}async _listFactors(e){pt(e.userId);try{const{data:r,error:s}=await Q(this.fetch,"GET",`${this.url}/admin/users/${e.userId}/factors`,{headers:this.headers,xform:a=>({data:{factors:a},error:null})});return{data:r,error:s}}catch(r){if(z(r))return{data:null,error:r};throw r}}async _deleteFactor(e){pt(e.userId),pt(e.id);try{return{data:await Q(this.fetch,"DELETE",`${this.url}/admin/users/${e.userId}/factors/${e.id}`,{headers:this.headers}),error:null}}catch(r){if(z(r))return{data:null,error:r};throw r}}async _listOAuthClients(e){var r,s,a,n,i,o,l;try{const c={nextPage:null,lastPage:0,total:0},p=await Q(this.fetch,"GET",`${this.url}/admin/oauth/clients`,{headers:this.headers,noResolveJson:!0,query:{page:(s=(r=e==null?void 0:e.page)===null||r===void 0?void 0:r.toString())!==null&&s!==void 0?s:"",per_page:(n=(a=e==null?void 0:e.perPage)===null||a===void 0?void 0:a.toString())!==null&&n!==void 0?n:""},xform:No});if(p.error)throw p.error;const f=await p.json(),v=(i=p.headers.get("x-total-count"))!==null&&i!==void 0?i:0,b=(l=(o=p.headers.get("link"))===null||o===void 0?void 0:o.split(","))!==null&&l!==void 0?l:[];return b.length>0&&(b.forEach(w=>{const y=parseInt(w.split(";")[0].split("=")[1].substring(0,1)),j=JSON.parse(w.split(";")[1].split("=")[1]);c[`${j}Page`]=y}),c.total=parseInt(v)),{data:Object.assign(Object.assign({},f),c),error:null}}catch(c){if(z(c))return{data:{clients:[]},error:c};throw c}}async _createOAuthClient(e){try{return await Q(this.fetch,"POST",`${this.url}/admin/oauth/clients`,{body:e,headers:this.headers,xform:r=>({data:r,error:null})})}catch(r){if(z(r))return{data:null,error:r};throw r}}async _getOAuthClient(e){try{return await Q(this.fetch,"GET",`${this.url}/admin/oauth/clients/${e}`,{headers:this.headers,xform:r=>({data:r,error:null})})}catch(r){if(z(r))return{data:null,error:r};throw r}}async _updateOAuthClient(e,r){try{return await Q(this.fetch,"PUT",`${this.url}/admin/oauth/clients/${e}`,{body:r,headers:this.headers,xform:s=>({data:s,error:null})})}catch(s){if(z(s))return{data:null,error:s};throw s}}async _deleteOAuthClient(e){try{return await Q(this.fetch,"DELETE",`${this.url}/admin/oauth/clients/${e}`,{headers:this.headers,noResolveJson:!0}),{data:null,error:null}}catch(r){if(z(r))return{data:null,error:r};throw r}}async _regenerateOAuthClientSecret(e){try{return await Q(this.fetch,"POST",`${this.url}/admin/oauth/clients/${e}/regenerate_secret`,{headers:this.headers,xform:r=>({data:r,error:null})})}catch(r){if(z(r))return{data:null,error:r};throw r}}async _listCustomProviders(e){try{const r={};return e!=null&&e.type&&(r.type=e.type),await Q(this.fetch,"GET",`${this.url}/admin/custom-providers`,{headers:this.headers,query:r,xform:s=>{var a;return{data:{providers:(a=s==null?void 0:s.providers)!==null&&a!==void 0?a:[]},error:null}}})}catch(r){if(z(r))return{data:{providers:[]},error:r};throw r}}async _createCustomProvider(e){try{return await Q(this.fetch,"POST",`${this.url}/admin/custom-providers`,{body:e,headers:this.headers,xform:r=>({data:r,error:null})})}catch(r){if(z(r))return{data:null,error:r};throw r}}async _getCustomProvider(e){try{return await Q(this.fetch,"GET",`${this.url}/admin/custom-providers/${e}`,{headers:this.headers,xform:r=>({data:r,error:null})})}catch(r){if(z(r))return{data:null,error:r};throw r}}async _updateCustomProvider(e,r){try{return await Q(this.fetch,"PUT",`${this.url}/admin/custom-providers/${e}`,{body:r,headers:this.headers,xform:s=>({data:s,error:null})})}catch(s){if(z(s))return{data:null,error:s};throw s}}async _deleteCustomProvider(e){try{return await Q(this.fetch,"DELETE",`${this.url}/admin/custom-providers/${e}`,{headers:this.headers,noResolveJson:!0}),{data:null,error:null}}catch(r){if(z(r))return{data:null,error:r};throw r}}async _adminListPasskeys(e){pt(e.userId);try{return await Q(this.fetch,"GET",`${this.url}/admin/users/${e.userId}/passkeys`,{headers:this.headers,xform:r=>({data:r,error:null})})}catch(r){if(z(r))return{data:null,error:r};throw r}}async _adminDeletePasskey(e){pt(e.userId),pt(e.passkeyId);try{return await Q(this.fetch,"DELETE",`${this.url}/admin/users/${e.userId}/passkeys/${e.passkeyId}`,{headers:this.headers,noResolveJson:!0}),{data:null,error:null}}catch(r){if(z(r))return{data:null,error:r};throw r}}}function Io(t={}){return{getItem:e=>t[e]||null,setItem:(e,r)=>{t[e]=r},removeItem:e=>{delete t[e]}}}globalThis&&Hu()&&globalThis.localStorage&&globalThis.localStorage.getItem("supabase.gotrue-js.locks.debug");class lv extends Error{constructor(e){super(e),this.isAcquireTimeout=!0}}function uv(){if(typeof globalThis!="object")try{Object.defineProperty(Object.prototype,"__magic__",{get:function(){return this},configurable:!0}),__magic__.globalThis=__magic__,delete Object.prototype.__magic__}catch{typeof self<"u"&&(self.globalThis=self)}}function Wu(t){if(!/^0x[a-fA-F0-9]{40}$/.test(t))throw new Error(`@supabase/auth-js: Address "${t}" is invalid.`);return t.toLowerCase()}function cv(t){return parseInt(t,16)}function dv(t){const e=new TextEncoder().encode(t);return"0x"+Array.from(e,s=>s.toString(16).padStart(2,"0")).join("")}function pv(t){var e;const{chainId:r,domain:s,expirationTime:a,issuedAt:n=new Date,nonce:i,notBefore:o,requestId:l,resources:c,scheme:p,uri:f,version:v}=t;{if(!Number.isInteger(r))throw new Error(`@supabase/auth-js: Invalid SIWE message field "chainId". Chain ID must be a EIP-155 chain ID. Provided value: ${r}`);if(!s)throw new Error('@supabase/auth-js: Invalid SIWE message field "domain". Domain must be provided.');if(i&&i.length<8)throw new Error(`@supabase/auth-js: Invalid SIWE message field "nonce". Nonce must be at least 8 characters. Provided value: ${i}`);if(!f)throw new Error('@supabase/auth-js: Invalid SIWE message field "uri". URI must be provided.');if(v!=="1")throw new Error(`@supabase/auth-js: Invalid SIWE message field "version". Version must be '1'. Provided value: ${v}`);if(!((e=t.statement)===null||e===void 0)&&e.includes(`
`))throw new Error(`@supabase/auth-js: Invalid SIWE message field "statement". Statement must not include '\\n'. Provided value: ${t.statement}`)}const b=Wu(t.address),w=p?`${p}://${s}`:s,y=t.statement?`${t.statement}
`:"",j=`${w} wants you to sign in with your Ethereum account:
${b}

${y}`;let C=`URI: ${f}
Version: ${v}
Chain ID: ${r}${i?`
Nonce: ${i}`:""}
Issued At: ${n.toISOString()}`;if(a&&(C+=`
Expiration Time: ${a.toISOString()}`),o&&(C+=`
Not Before: ${o.toISOString()}`),l&&(C+=`
Request ID: ${l}`),c){let A=`
Resources:`;for(const k of c){if(!k||typeof k!="string")throw new Error(`@supabase/auth-js: Invalid SIWE message field "resources". Every resource must be a valid string. Provided value: ${k}`);A+=`
- ${k}`}C+=A}return`${j}
${C}`}class _e extends Error{constructor({message:e,code:r,cause:s,name:a}){var n;super(e,{cause:s}),this.__isWebAuthnError=!0,this.name=(n=a??(s instanceof Error?s.name:void 0))!==null&&n!==void 0?n:"Unknown Error",this.code=r}toJSON(){return{name:this.name,message:this.message,code:this.code}}}class Zs extends _e{constructor(e,r){super({code:"ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",cause:r,message:e}),this.name="WebAuthnUnknownError",this.originalError=r}}function hv({error:t,options:e}){var r,s,a;const{publicKey:n}=e;if(!n)throw Error("options was missing required publicKey property");if(t.name==="AbortError"){if(e.signal instanceof AbortSignal)return new _e({message:"Registration ceremony was sent an abort signal",code:"ERROR_CEREMONY_ABORTED",cause:t})}else if(t.name==="ConstraintError"){if(((r=n.authenticatorSelection)===null||r===void 0?void 0:r.requireResidentKey)===!0)return new _e({message:"Discoverable credentials were required but no available authenticator supported it",code:"ERROR_AUTHENTICATOR_MISSING_DISCOVERABLE_CREDENTIAL_SUPPORT",cause:t});if(e.mediation==="conditional"&&((s=n.authenticatorSelection)===null||s===void 0?void 0:s.userVerification)==="required")return new _e({message:"User verification was required during automatic registration but it could not be performed",code:"ERROR_AUTO_REGISTER_USER_VERIFICATION_FAILURE",cause:t});if(((a=n.authenticatorSelection)===null||a===void 0?void 0:a.userVerification)==="required")return new _e({message:"User verification was required but no available authenticator supported it",code:"ERROR_AUTHENTICATOR_MISSING_USER_VERIFICATION_SUPPORT",cause:t})}else{if(t.name==="InvalidStateError")return new _e({message:"The authenticator was previously registered",code:"ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED",cause:t});if(t.name==="NotAllowedError")return new _e({message:t.message,code:"ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",cause:t});if(t.name==="NotSupportedError")return n.pubKeyCredParams.filter(o=>o.type==="public-key").length===0?new _e({message:'No entry in pubKeyCredParams was of type "public-key"',code:"ERROR_MALFORMED_PUBKEYCREDPARAMS",cause:t}):new _e({message:"No available authenticator supported any of the specified pubKeyCredParams algorithms",code:"ERROR_AUTHENTICATOR_NO_SUPPORTED_PUBKEYCREDPARAMS_ALG",cause:t});if(t.name==="SecurityError"){const i=window.location.hostname;if(Ku(i)){if(n.rp.id!==i)return new _e({message:`The RP ID "${n.rp.id}" is invalid for this domain`,code:"ERROR_INVALID_RP_ID",cause:t})}else return new _e({message:`${window.location.hostname} is an invalid domain`,code:"ERROR_INVALID_DOMAIN",cause:t})}else if(t.name==="TypeError"){if(n.user.id.byteLength<1||n.user.id.byteLength>64)return new _e({message:"User ID was not between 1 and 64 characters",code:"ERROR_INVALID_USER_ID_LENGTH",cause:t})}else if(t.name==="UnknownError")return new _e({message:"The authenticator was unable to process the specified options, or could not create a new credential",code:"ERROR_AUTHENTICATOR_GENERAL_ERROR",cause:t})}return new _e({message:"a Non-Webauthn related error has occurred",code:"ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",cause:t})}function mv({error:t,options:e}){const{publicKey:r}=e;if(!r)throw Error("options was missing required publicKey property");if(t.name==="AbortError"){if(e.signal instanceof AbortSignal)return new _e({message:"Authentication ceremony was sent an abort signal",code:"ERROR_CEREMONY_ABORTED",cause:t})}else{if(t.name==="NotAllowedError")return new _e({message:t.message,code:"ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",cause:t});if(t.name==="SecurityError"){const s=window.location.hostname;if(Ku(s)){if(r.rpId!==s)return new _e({message:`The RP ID "${r.rpId}" is invalid for this domain`,code:"ERROR_INVALID_RP_ID",cause:t})}else return new _e({message:`${window.location.hostname} is an invalid domain`,code:"ERROR_INVALID_DOMAIN",cause:t})}else if(t.name==="UnknownError")return new _e({message:"The authenticator was unable to process the specified options, or could not create a new assertion signature",code:"ERROR_AUTHENTICATOR_GENERAL_ERROR",cause:t})}return new _e({message:"a Non-Webauthn related error has occurred",code:"ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",cause:t})}class fv{createNewAbortSignal(){if(this.controller){const r=new Error("Cancelling existing WebAuthn API call for new one");r.name="AbortError",this.controller.abort(r)}const e=new AbortController;return this.controller=e,e.signal}cancelCeremony(){if(this.controller){const e=new Error("Manually cancelling existing WebAuthn API call");e.name="AbortError",this.controller.abort(e),this.controller=void 0}}}const gn=new fv;function $o(t){if(!t)throw new Error("Credential creation options are required");if(typeof PublicKeyCredential<"u"&&"parseCreationOptionsFromJSON"in PublicKeyCredential&&typeof PublicKeyCredential.parseCreationOptionsFromJSON=="function")return PublicKeyCredential.parseCreationOptionsFromJSON(t);const{challenge:e,user:r,excludeCredentials:s}=t,a=ca(t,["challenge","user","excludeCredentials"]),n=hr(e).buffer,i=Object.assign(Object.assign({},r),{id:hr(r.id).buffer}),o=Object.assign(Object.assign({},a),{challenge:n,user:i});if(s&&s.length>0){o.excludeCredentials=new Array(s.length);for(let l=0;l<s.length;l++){const c=s[l];o.excludeCredentials[l]=Object.assign(Object.assign({},c),{id:hr(c.id).buffer,type:c.type||"public-key",transports:c.transports})}}return o}function zo(t){if(!t)throw new Error("Credential request options are required");if(typeof PublicKeyCredential<"u"&&"parseRequestOptionsFromJSON"in PublicKeyCredential&&typeof PublicKeyCredential.parseRequestOptionsFromJSON=="function")return PublicKeyCredential.parseRequestOptionsFromJSON(t);const{challenge:e,allowCredentials:r}=t,s=ca(t,["challenge","allowCredentials"]),a=hr(e).buffer,n=Object.assign(Object.assign({},s),{challenge:a});if(r&&r.length>0){n.allowCredentials=new Array(r.length);for(let i=0;i<r.length;i++){const o=r[i];n.allowCredentials[i]=Object.assign(Object.assign({},o),{id:hr(o.id).buffer,type:o.type||"public-key",transports:o.transports})}}return n}function Uo(t){var e;if("toJSON"in t&&typeof t.toJSON=="function")return t.toJSON();const r=t;return{id:t.id,rawId:t.id,response:{attestationObject:$t(new Uint8Array(t.response.attestationObject)),clientDataJSON:$t(new Uint8Array(t.response.clientDataJSON))},type:"public-key",clientExtensionResults:t.getClientExtensionResults(),authenticatorAttachment:(e=r.authenticatorAttachment)!==null&&e!==void 0?e:void 0}}function Vo(t){var e;if("toJSON"in t&&typeof t.toJSON=="function")return t.toJSON();const r=t,s=t.getClientExtensionResults(),a=t.response;return{id:t.id,rawId:t.id,response:{authenticatorData:$t(new Uint8Array(a.authenticatorData)),clientDataJSON:$t(new Uint8Array(a.clientDataJSON)),signature:$t(new Uint8Array(a.signature)),userHandle:a.userHandle?$t(new Uint8Array(a.userHandle)):void 0},type:"public-key",clientExtensionResults:s,authenticatorAttachment:(e=r.authenticatorAttachment)!==null&&e!==void 0?e:void 0}}function Ku(t){return t==="localhost"||/^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i.test(t)}function ea(){var t,e;return!!(Ae()&&"PublicKeyCredential"in window&&window.PublicKeyCredential&&"credentials"in navigator&&typeof((t=navigator==null?void 0:navigator.credentials)===null||t===void 0?void 0:t.create)=="function"&&typeof((e=navigator==null?void 0:navigator.credentials)===null||e===void 0?void 0:e.get)=="function")}async function Ju(t){try{const e=await navigator.credentials.create(t);return e?e instanceof PublicKeyCredential?{data:e,error:null}:{data:null,error:new Zs("Browser returned unexpected credential type",e)}:{data:null,error:new Zs("Empty credential response",e)}}catch(e){return{data:null,error:hv({error:e,options:t})}}}async function Yu(t){try{const e=await navigator.credentials.get(t);return e?e instanceof PublicKeyCredential?{data:e,error:null}:{data:null,error:new Zs("Browser returned unexpected credential type",e)}:{data:null,error:new Zs("Empty credential response",e)}}catch(e){return{data:null,error:mv({error:e,options:t})}}}const gv={hints:["security-key"],authenticatorSelection:{authenticatorAttachment:"cross-platform",requireResidentKey:!1,userVerification:"preferred",residentKey:"discouraged"},attestation:"direct"},vv={userVerification:"preferred",hints:["security-key"],attestation:"direct"};function ta(...t){const e=a=>a!==null&&typeof a=="object"&&!Array.isArray(a),r=a=>a instanceof ArrayBuffer||ArrayBuffer.isView(a),s={};for(const a of t)if(a)for(const n in a){const i=a[n];if(i!==void 0)if(Array.isArray(i))s[n]=i;else if(r(i))s[n]=i;else if(e(i)){const o=s[n];e(o)?s[n]=ta(o,i):s[n]=ta(i)}else s[n]=i}return s}function bv(t,e){return ta(gv,t,e||{})}function yv(t,e){return ta(vv,t,e||{})}class wv{constructor(e){this.client=e,this.enroll=this._enroll.bind(this),this.challenge=this._challenge.bind(this),this.verify=this._verify.bind(this),this.authenticate=this._authenticate.bind(this),this.register=this._register.bind(this)}async _enroll(e){return this.client.mfa.enroll(Object.assign(Object.assign({},e),{factorType:"webauthn"}))}async _challenge({factorId:e,webauthn:r,friendlyName:s,signal:a},n){var i;try{const{data:o,error:l}=await this.client.mfa.challenge({factorId:e,webauthn:r});if(!o)return{data:null,error:l};const c=a??gn.createNewAbortSignal();if(o.webauthn.type==="create"){const{user:p}=o.webauthn.credential_options.publicKey;if(!p.name){const f=s;if(f)p.name=`${p.id}:${f}`;else{const b=(await this.client.getUser()).data.user,w=((i=b==null?void 0:b.user_metadata)===null||i===void 0?void 0:i.name)||(b==null?void 0:b.email)||(b==null?void 0:b.id)||"User";p.name=`${p.id}:${w}`}}p.displayName||(p.displayName=p.name)}switch(o.webauthn.type){case"create":{const p=bv(o.webauthn.credential_options.publicKey,n==null?void 0:n.create),{data:f,error:v}=await Ju({publicKey:p,signal:c});return f?{data:{factorId:e,challengeId:o.id,webauthn:{type:o.webauthn.type,credential_response:f}},error:null}:{data:null,error:v}}case"request":{const p=yv(o.webauthn.credential_options.publicKey,n==null?void 0:n.request),{data:f,error:v}=await Yu(Object.assign(Object.assign({},o.webauthn.credential_options),{publicKey:p,signal:c}));return f?{data:{factorId:e,challengeId:o.id,webauthn:{type:o.webauthn.type,credential_response:f}},error:null}:{data:null,error:v}}}}catch(o){return z(o)?{data:null,error:o}:{data:null,error:new Ye("Unexpected error in challenge",o)}}}async _verify({challengeId:e,factorId:r,webauthn:s}){return this.client.mfa.verify({factorId:r,challengeId:e,webauthn:s})}async _authenticate({factorId:e,webauthn:{rpId:r=typeof window<"u"?window.location.hostname:void 0,rpOrigins:s=typeof window<"u"?[window.location.origin]:void 0,signal:a}={}},n){if(!r)return{data:null,error:new rs("rpId is required for WebAuthn authentication")};try{if(!ea())return{data:null,error:new Ye("Browser does not support WebAuthn",null)};const{data:i,error:o}=await this.challenge({factorId:e,webauthn:{rpId:r,rpOrigins:s},signal:a},{request:n});if(!i)return{data:null,error:o};const{webauthn:l}=i;return this._verify({factorId:e,challengeId:i.challengeId,webauthn:{type:l.type,rpId:r,rpOrigins:s,credential_response:l.credential_response}})}catch(i){return z(i)?{data:null,error:i}:{data:null,error:new Ye("Unexpected error in authenticate",i)}}}async _register({friendlyName:e,webauthn:{rpId:r=typeof window<"u"?window.location.hostname:void 0,rpOrigins:s=typeof window<"u"?[window.location.origin]:void 0,signal:a}={}},n){if(!r)return{data:null,error:new rs("rpId is required for WebAuthn registration")};try{if(!ea())return{data:null,error:new Ye("Browser does not support WebAuthn",null)};const{data:i,error:o}=await this._enroll({friendlyName:e});if(!i)return await this.client.mfa.listFactors().then(p=>{var f;return(f=p.data)===null||f===void 0?void 0:f.all.find(v=>v.factor_type==="webauthn"&&v.friendly_name===e&&v.status==="unverified")}).then(p=>p?this.client.mfa.unenroll({factorId:p==null?void 0:p.id}):void 0),{data:null,error:o};const{data:l,error:c}=await this._challenge({factorId:i.id,friendlyName:i.friendly_name,webauthn:{rpId:r,rpOrigins:s},signal:a},{create:n});return l?this._verify({factorId:i.id,challengeId:l.challengeId,webauthn:{rpId:r,rpOrigins:s,type:l.webauthn.type,credential_response:l.webauthn.credential_response}}):{data:null,error:c}}catch(i){return z(i)?{data:null,error:i}:{data:null,error:new Ye("Unexpected error in register",i)}}}}uv();const _v={url:qg,storageKey:jg,autoRefreshToken:!0,persistSession:!0,detectSessionInUrl:!0,headers:Pg,flowType:"implicit",debug:!1,hasCustomAuthorizationHeader:!1,throwOnError:!1,lockAcquireTimeout:5e3,skipAutoInitialize:!1,experimental:{}},rr={};let Ho=!1;class as{get jwks(){var e,r;return(r=(e=rr[this.storageKey])===null||e===void 0?void 0:e.jwks)!==null&&r!==void 0?r:{keys:[]}}set jwks(e){rr[this.storageKey]=Object.assign(Object.assign({},rr[this.storageKey]),{jwks:e})}get jwks_cached_at(){var e,r;return(r=(e=rr[this.storageKey])===null||e===void 0?void 0:e.cachedAt)!==null&&r!==void 0?r:Number.MIN_SAFE_INTEGER}set jwks_cached_at(e){rr[this.storageKey]=Object.assign(Object.assign({},rr[this.storageKey]),{cachedAt:e})}constructor(e){var r,s,a;this.userStorage=null,this.memoryStorage=null,this.stateChangeEmitters=new Map,this.autoRefreshTicker=null,this.autoRefreshTickTimeout=null,this.visibilityChangedCallback=null,this.refreshingDeferred=null,this.lastRefreshFailure=null,this._sessionRemovalEpoch=0,this.initializePromise=null,this._pendingInitNotifications=null,this.detectSessionInUrl=!0,this.hasCustomAuthorizationHeader=!1,this.suppressGetSessionWarning=!1,this.lock=null,this.lockAcquired=!1,this.pendingInLock=[],this.broadcastChannel=null,this.logger=console.log;const n=Object.assign(Object.assign({},_v),e);if(this.storageKey=n.storageKey,this.instanceID=(r=as.nextInstanceID[this.storageKey])!==null&&r!==void 0?r:0,as.nextInstanceID[this.storageKey]=this.instanceID+1,this.logDebugMessages=!!n.debug,typeof n.debug=="function"&&(this.logger=n.debug),this.instanceID>0&&Ae()){const i=`${this._logPrefix()} Multiple GoTrueClient instances detected in the same browser context. It is not an error, but this should be avoided as it may produce undefined behavior when used concurrently under the same storage key.`;console.warn(i),this.logDebugMessages&&console.trace(i)}if(this.persistSession=n.persistSession,this.autoRefreshToken=n.autoRefreshToken,this.experimental=(s=n.experimental)!==null&&s!==void 0?s:{},this.admin=new ov({url:n.url,headers:n.headers,fetch:n.fetch,experimental:this.experimental}),this.url=n.url,this.headers=n.headers,this.fetch=Gu(n.fetch),this.detectSessionInUrl=n.detectSessionInUrl,this.flowType=n.flowType,this.hasCustomAuthorizationHeader=n.hasCustomAuthorizationHeader,this.throwOnError=n.throwOnError,this.lockAcquireTimeout=n.lockAcquireTimeout,n.lock!=null&&(this.lock=n.lock,Ho||(Ho=!0,console.warn(`${this._logPrefix()} The "lock" option is deprecated and will be removed in v3. The client now coordinates session refreshes without a lock, so most apps can drop the option. See https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/migrations/lockless-coordination.md`))),this.jwks||(this.jwks={keys:[]},this.jwks_cached_at=Number.MIN_SAFE_INTEGER),this.mfa={verify:this._verify.bind(this),enroll:this._enroll.bind(this),unenroll:this._unenroll.bind(this),challenge:this._challenge.bind(this),listFactors:this._listFactors.bind(this),challengeAndVerify:this._challengeAndVerify.bind(this),getAuthenticatorAssuranceLevel:this._getAuthenticatorAssuranceLevel.bind(this),webauthn:new wv(this),recoveryCodes:{getStatus:this._getRecoveryCodesStatus.bind(this),generate:this._generateRecoveryCodes.bind(this),verify:this._verifyRecoveryCode.bind(this),regenerate:this._regenerateRecoveryCodes.bind(this),unenroll:this._unenrollRecoveryCodes.bind(this)}},this.oauth={getAuthorizationDetails:this._getAuthorizationDetails.bind(this),approveAuthorization:this._approveAuthorization.bind(this),denyAuthorization:this._denyAuthorization.bind(this),listGrants:this._listOAuthGrants.bind(this),revokeGrant:this._revokeOAuthGrant.bind(this)},this.passkey={startRegistration:this._startPasskeyRegistration.bind(this),verifyRegistration:this._verifyPasskeyRegistration.bind(this),startAuthentication:this._startPasskeyAuthentication.bind(this),verifyAuthentication:this._verifyPasskeyAuthentication.bind(this),list:this._listPasskeys.bind(this),update:this._updatePasskey.bind(this),delete:this._deletePasskey.bind(this)},this.persistSession?(n.storage?this.storage=n.storage:Hu()?this.storage=globalThis.localStorage:(this.memoryStorage={},this.storage=Io(this.memoryStorage)),n.userStorage&&(this.userStorage=n.userStorage)):(this.memoryStorage={},this.storage=Io(this.memoryStorage)),Ae()&&globalThis.BroadcastChannel&&this.persistSession&&this.storageKey){try{this.broadcastChannel=new globalThis.BroadcastChannel(this.storageKey)}catch(i){console.error("Failed to create a new BroadcastChannel, multi-tab state changes will not be available",i)}(a=this.broadcastChannel)===null||a===void 0||a.addEventListener("message",async i=>{this._debug("received broadcast notification from other tab or client",i),(i.data.event==="TOKEN_REFRESHED"||i.data.event==="SIGNED_IN")&&(this.lastRefreshFailure=null);try{await this._notifyAllSubscribers(i.data.event,i.data.session,!1)}catch(o){this._debug("#broadcastChannel","error",o)}})}n.skipAutoInitialize||this.initialize().catch(i=>{this._debug("#initialize()","error",i)})}isThrowOnErrorEnabled(){return this.throwOnError}_returnResult(e){if(this.throwOnError&&e&&e.error)throw e.error;return e}_logPrefix(){return`GoTrueClient@${this.storageKey}:${this.instanceID} (${$u}) ${new Date().toISOString()}`}_debug(...e){return this.logDebugMessages&&this.logger(this._logPrefix(),...e),this}async initialize(){var e;if(this.initializePromise)return await this.initializePromise;this._pendingInitNotifications=[],this.initializePromise=(async()=>this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>await this._initialize()):await this._initialize())();const r=await this.initializePromise,s=(e=this._pendingInitNotifications)!==null&&e!==void 0?e:[];this._pendingInitNotifications=null;for(const a of s)await this._notifyAllSubscribers(a.event,a.session,a.broadcast);return r}async _initialize(){var e;try{let r={},s="none";if(Ae()&&(r=Do(window.location.href),this._isImplicitGrantCallback(r)?s="implicit":await this._isPKCECallback(r)&&(s="pkce")),Ae()&&this.detectSessionInUrl&&s!=="none"){const{data:a,error:n}=await this._getSessionFromURL(r,s);if(n){if(this._debug("#_initialize()","error detecting session from URL",n),kg(n)){const l=(e=n.details)===null||e===void 0?void 0:e.code;if(l==="identity_already_exists"||l==="identity_not_found"||l==="single_identity_not_deletable")return{error:n}}return{error:n}}const{session:i,redirectType:o}=a;return this._debug("#_initialize()","detected session in URL",i,"redirect type",o),await this._saveSession(i),setTimeout(async()=>{o==="recovery"?await this._notifyAllSubscribers("PASSWORD_RECOVERY",i):await this._notifyAllSubscribers("SIGNED_IN",i)},0),{error:null}}return await this._recoverAndRefresh(),{error:null}}catch(r){return z(r)?this._returnResult({error:r}):this._returnResult({error:new Ye("Unexpected error during initialization",r)})}finally{await this._handleVisibilityChange(),this._debug("#_initialize()","end")}}async signInAnonymously(e){var r,s,a;try{const n=await Q(this.fetch,"POST",`${this.url}/signup`,{headers:this.headers,body:{data:(s=(r=e==null?void 0:e.options)===null||r===void 0?void 0:r.data)!==null&&s!==void 0?s:{},gotrue_meta_security:{captcha_token:(a=e==null?void 0:e.options)===null||a===void 0?void 0:a.captchaToken}},xform:Ve}),{data:i,error:o}=n;if(o||!i)return this._returnResult({data:{user:null,session:null},error:o});const l=i.session,c=i.user;return i.session&&(await this._saveSession(i.session),await this._notifyAllSubscribers("SIGNED_IN",l)),this._returnResult({data:{user:c,session:l},error:null})}catch(n){if(z(n))return this._returnResult({data:{user:null,session:null},error:n});throw n}}async signUp(e){var r,s,a;let n=null;try{let i;if("email"in e){const{email:f,password:v,options:b}=e;let w=null,y=null;this.flowType==="pkce"&&([w,y,n]=await this._getCodeChallengeAndMethod()),i=await Q(this.fetch,"POST",`${this.url}/signup`,{headers:this.headers,redirectTo:this._maybeAppendFlowIdToRedirect(b==null?void 0:b.emailRedirectTo,n),body:{email:f,password:v,data:(r=b==null?void 0:b.data)!==null&&r!==void 0?r:{},gotrue_meta_security:{captcha_token:b==null?void 0:b.captchaToken},code_challenge:w,code_challenge_method:y},xform:Ve})}else if("phone"in e){const{phone:f,password:v,options:b}=e;i=await Q(this.fetch,"POST",`${this.url}/signup`,{headers:this.headers,body:{phone:f,password:v,data:(s=b==null?void 0:b.data)!==null&&s!==void 0?s:{},channel:(a=b==null?void 0:b.channel)!==null&&a!==void 0?a:"sms",gotrue_meta_security:{captcha_token:b==null?void 0:b.captchaToken}},xform:Ve})}else throw new Ps("You must provide either an email or phone number and a password");const{data:o,error:l}=i;if(l||!o)return await We(this.storage,this.storageKey,n),this._returnResult({data:{user:null,session:null},error:l});const c=o.session,p=o.user;return o.session&&(await this._saveSession(o.session),await this._notifyAllSubscribers("SIGNED_IN",c)),this._returnResult({data:{user:p,session:c},error:null})}catch(i){if(await We(this.storage,this.storageKey,n),z(i))return this._returnResult({data:{user:null,session:null},error:i});throw i}}async signInWithPassword(e){try{let r;if("email"in e){const{email:n,password:i,options:o}=e;r=await Q(this.fetch,"POST",`${this.url}/token?grant_type=password`,{headers:this.headers,body:{email:n,password:i,gotrue_meta_security:{captcha_token:o==null?void 0:o.captchaToken}},xform:Bo})}else if("phone"in e){const{phone:n,password:i,options:o}=e;r=await Q(this.fetch,"POST",`${this.url}/token?grant_type=password`,{headers:this.headers,body:{phone:n,password:i,gotrue_meta_security:{captcha_token:o==null?void 0:o.captchaToken}},xform:Bo})}else throw new Ps("You must provide either an email or phone number and a password");const{data:s,error:a}=r;if(a)return this._returnResult({data:{user:null,session:null},error:a});if(!s||!s.session||!s.user){const n=new tr;return this._returnResult({data:{user:null,session:null},error:n})}return s.session&&(await this._saveSession(s.session),await this._notifyAllSubscribers("SIGNED_IN",s.session)),this._returnResult({data:Object.assign({user:s.user,session:s.session},s.weak_password?{weakPassword:s.weak_password}:null),error:a})}catch(r){if(z(r))return this._returnResult({data:{user:null,session:null},error:r});throw r}}async signInWithOAuth(e){var r,s,a,n;return await this._handleProviderSignIn(e.provider,{redirectTo:(r=e.options)===null||r===void 0?void 0:r.redirectTo,scopes:(s=e.options)===null||s===void 0?void 0:s.scopes,queryParams:(a=e.options)===null||a===void 0?void 0:a.queryParams,skipBrowserRedirect:(n=e.options)===null||n===void 0?void 0:n.skipBrowserRedirect})}async exchangeCodeForSession(e,r){return await this.initializePromise,this.lock!=null?this._acquireLock(this.lockAcquireTimeout,async()=>this._exchangeCodeForSession(e,r)):this._exchangeCodeForSession(e,r)}async signInWithWeb3(e){const{chain:r}=e;switch(r){case"ethereum":return await this.signInWithEthereum(e);case"solana":return await this.signInWithSolana(e);default:throw new Error(`@supabase/auth-js: Unsupported chain "${r}"`)}}async signInWithEthereum(e){var r,s,a,n,i,o,l,c,p,f,v;let b,w;if("message"in e)b=e.message,w=e.signature;else{const{chain:y,wallet:j,statement:C,options:A}=e;let k;if(Ae())if(typeof j=="object")k=j;else{const ee=window;if("ethereum"in ee&&typeof ee.ethereum=="object"&&"request"in ee.ethereum&&typeof ee.ethereum.request=="function")k=ee.ethereum;else throw new Error("@supabase/auth-js: No compatible Ethereum wallet interface on the window object (window.ethereum) detected. Make sure the user already has a wallet installed and connected for this app. Prefer passing the wallet interface object directly to signInWithWeb3({ chain: 'ethereum', wallet: resolvedUserWallet }) instead.")}else{if(typeof j!="object"||!(A!=null&&A.url))throw new Error("@supabase/auth-js: Both wallet and url must be specified in non-browser environments.");k=j}const N=new URL((r=A==null?void 0:A.url)!==null&&r!==void 0?r:window.location.href),I=await k.request({method:"eth_requestAccounts"}).then(ee=>ee).catch(()=>{throw new Error("@supabase/auth-js: Wallet method eth_requestAccounts is missing or invalid")});if(!I||I.length===0)throw new Error("@supabase/auth-js: No accounts available. Please ensure the wallet is connected.");const U=Wu(I[0]);let H=(s=A==null?void 0:A.signInWithEthereum)===null||s===void 0?void 0:s.chainId;if(!H){const ee=await k.request({method:"eth_chainId"});H=cv(ee)}const te={domain:N.host,address:U,statement:C,uri:N.href,version:"1",chainId:H,nonce:(a=A==null?void 0:A.signInWithEthereum)===null||a===void 0?void 0:a.nonce,issuedAt:(i=(n=A==null?void 0:A.signInWithEthereum)===null||n===void 0?void 0:n.issuedAt)!==null&&i!==void 0?i:new Date,expirationTime:(o=A==null?void 0:A.signInWithEthereum)===null||o===void 0?void 0:o.expirationTime,notBefore:(l=A==null?void 0:A.signInWithEthereum)===null||l===void 0?void 0:l.notBefore,requestId:(c=A==null?void 0:A.signInWithEthereum)===null||c===void 0?void 0:c.requestId,resources:(p=A==null?void 0:A.signInWithEthereum)===null||p===void 0?void 0:p.resources};b=pv(te),w=await k.request({method:"personal_sign",params:[dv(b),U]})}try{const{data:y,error:j}=await Q(this.fetch,"POST",`${this.url}/token?grant_type=web3`,{headers:this.headers,body:Object.assign({chain:"ethereum",message:b,signature:w},!((f=e.options)===null||f===void 0)&&f.captchaToken?{gotrue_meta_security:{captcha_token:(v=e.options)===null||v===void 0?void 0:v.captchaToken}}:null),xform:Ve});if(j)throw j;if(!y||!y.session||!y.user){const C=new tr;return this._returnResult({data:{user:null,session:null},error:C})}return y.session&&(await this._saveSession(y.session),await this._notifyAllSubscribers("SIGNED_IN",y.session)),this._returnResult({data:Object.assign({},y),error:j})}catch(y){if(z(y))return this._returnResult({data:{user:null,session:null},error:y});throw y}}async signInWithSolana(e){var r,s,a,n,i,o,l,c,p,f,v,b;let w,y;if("message"in e)w=e.message,y=e.signature;else{const{chain:j,wallet:C,statement:A,options:k}=e;let N;if(Ae())if(typeof C=="object")N=C;else{const U=window;if("solana"in U&&typeof U.solana=="object"&&("signIn"in U.solana&&typeof U.solana.signIn=="function"||"signMessage"in U.solana&&typeof U.solana.signMessage=="function"))N=U.solana;else throw new Error("@supabase/auth-js: No compatible Solana wallet interface on the window object (window.solana) detected. Make sure the user already has a wallet installed and connected for this app. Prefer passing the wallet interface object directly to signInWithWeb3({ chain: 'solana', wallet: resolvedUserWallet }) instead.")}else{if(typeof C!="object"||!(k!=null&&k.url))throw new Error("@supabase/auth-js: Both wallet and url must be specified in non-browser environments.");N=C}const I=new URL((r=k==null?void 0:k.url)!==null&&r!==void 0?r:window.location.href);if("signIn"in N&&N.signIn){const U=await N.signIn(Object.assign(Object.assign(Object.assign({issuedAt:new Date().toISOString()},k==null?void 0:k.signInWithSolana),{version:"1",domain:I.host,uri:I.href}),A?{statement:A}:null));let H;if(Array.isArray(U)&&U[0]&&typeof U[0]=="object")H=U[0];else if(U&&typeof U=="object"&&"signedMessage"in U&&"signature"in U)H=U;else throw new Error("@supabase/auth-js: Wallet method signIn() returned unrecognized value");if("signedMessage"in H&&"signature"in H&&(typeof H.signedMessage=="string"||H.signedMessage instanceof Uint8Array)&&H.signature instanceof Uint8Array)w=typeof H.signedMessage=="string"?H.signedMessage:new TextDecoder().decode(H.signedMessage),y=H.signature;else throw new Error("@supabase/auth-js: Wallet method signIn() API returned object without signedMessage and signature fields")}else{if(!("signMessage"in N)||typeof N.signMessage!="function"||!("publicKey"in N)||typeof N!="object"||!N.publicKey||!("toBase58"in N.publicKey)||typeof N.publicKey.toBase58!="function")throw new Error("@supabase/auth-js: Wallet does not have a compatible signMessage() and publicKey.toBase58() API");w=[`${I.host} wants you to sign in with your Solana account:`,N.publicKey.toBase58(),...A?["",A,""]:[""],"Version: 1",`URI: ${I.href}`,`Issued At: ${(a=(s=k==null?void 0:k.signInWithSolana)===null||s===void 0?void 0:s.issuedAt)!==null&&a!==void 0?a:new Date().toISOString()}`,...!((n=k==null?void 0:k.signInWithSolana)===null||n===void 0)&&n.notBefore?[`Not Before: ${k.signInWithSolana.notBefore}`]:[],...!((i=k==null?void 0:k.signInWithSolana)===null||i===void 0)&&i.expirationTime?[`Expiration Time: ${k.signInWithSolana.expirationTime}`]:[],...!((o=k==null?void 0:k.signInWithSolana)===null||o===void 0)&&o.chainId?[`Chain ID: ${k.signInWithSolana.chainId}`]:[],...!((l=k==null?void 0:k.signInWithSolana)===null||l===void 0)&&l.nonce?[`Nonce: ${k.signInWithSolana.nonce}`]:[],...!((c=k==null?void 0:k.signInWithSolana)===null||c===void 0)&&c.requestId?[`Request ID: ${k.signInWithSolana.requestId}`]:[],...!((f=(p=k==null?void 0:k.signInWithSolana)===null||p===void 0?void 0:p.resources)===null||f===void 0)&&f.length?["Resources",...k.signInWithSolana.resources.map(H=>`- ${H}`)]:[]].join(`
`);const U=await N.signMessage(new TextEncoder().encode(w),"utf8");if(!U||!(U instanceof Uint8Array))throw new Error("@supabase/auth-js: Wallet signMessage() API returned an recognized value");y=U}}try{const{data:j,error:C}=await Q(this.fetch,"POST",`${this.url}/token?grant_type=web3`,{headers:this.headers,body:Object.assign({chain:"solana",message:w,signature:$t(y)},!((v=e.options)===null||v===void 0)&&v.captchaToken?{gotrue_meta_security:{captcha_token:(b=e.options)===null||b===void 0?void 0:b.captchaToken}}:null),xform:Ve});if(C)throw C;if(!j||!j.session||!j.user){const A=new tr;return this._returnResult({data:{user:null,session:null},error:A})}return j.session&&(await this._saveSession(j.session),await this._notifyAllSubscribers("SIGNED_IN",j.session)),this._returnResult({data:Object.assign({},j),error:C})}catch(j){if(z(j))return this._returnResult({data:{user:null,session:null},error:j});throw j}}async _exchangeCodeForSession(e,r){const s=(r==null?void 0:r.flowId)!=null,a=s?Ns(r==null?void 0:r.flowId):Ae()?Ns(Do(window.location.href)[It]):null;s&&!a&&this._debug("#_exchangeCodeForSession()","provided flowId is not a valid flow id",r==null?void 0:r.flowId);const{verifier:n,flowId:i}=s&&!a?{verifier:null,flowId:null}:await Gg(this.storage,this.storageKey,a),[o,l]=(n??"").split("/");try{if(!o&&this.flowType==="pkce")throw new Ag;const{data:c,error:p}=await Q(this.fetch,"POST",`${this.url}/token?grant_type=pkce`,{headers:this.headers,body:{auth_code:e,code_verifier:o},xform:Ve});if(await We(this.storage,this.storageKey,i),p)throw p;if(!c||!c.session||!c.user){const f=new tr;return this._returnResult({data:{user:null,session:null,redirectType:null},error:f})}return c.session&&(await this._saveSession(c.session),await this._notifyAllSubscribers(l==="recovery"?"PASSWORD_RECOVERY":"SIGNED_IN",c.session)),this._returnResult({data:Object.assign(Object.assign({},c),{redirectType:l??null}),error:p})}catch(c){if(await We(this.storage,this.storageKey,i),z(c))return this._returnResult({data:{user:null,session:null,redirectType:null},error:c});throw c}}async signInWithIdToken(e){try{const{options:r,provider:s,token:a,access_token:n,nonce:i}=e,o=await Q(this.fetch,"POST",`${this.url}/token?grant_type=id_token`,{headers:this.headers,body:{provider:s,id_token:a,access_token:n,nonce:i,gotrue_meta_security:{captcha_token:r==null?void 0:r.captchaToken}},xform:Ve}),{data:l,error:c}=o;if(c)return this._returnResult({data:{user:null,session:null},error:c});if(!l||!l.session||!l.user){const p=new tr;return this._returnResult({data:{user:null,session:null},error:p})}return l.session&&(await this._saveSession(l.session),await this._notifyAllSubscribers("SIGNED_IN",l.session)),this._returnResult({data:l,error:c})}catch(r){if(z(r))return this._returnResult({data:{user:null,session:null},error:r});throw r}}async signInWithOtp(e){var r,s,a,n,i;let o=null;try{if("email"in e){const{email:l,options:c}=e;let p=null,f=null;this.flowType==="pkce"&&([p,f,o]=await this._getCodeChallengeAndMethod());const{error:v}=await Q(this.fetch,"POST",`${this.url}/otp`,{headers:this.headers,body:{email:l,data:(r=c==null?void 0:c.data)!==null&&r!==void 0?r:{},create_user:(s=c==null?void 0:c.shouldCreateUser)!==null&&s!==void 0?s:!0,gotrue_meta_security:{captcha_token:c==null?void 0:c.captchaToken},code_challenge:p,code_challenge_method:f},redirectTo:this._maybeAppendFlowIdToRedirect(c==null?void 0:c.emailRedirectTo,o)});return this._returnResult({data:{user:null,session:null},error:v})}if("phone"in e){const{phone:l,options:c}=e,{data:p,error:f}=await Q(this.fetch,"POST",`${this.url}/otp`,{headers:this.headers,body:{phone:l,data:(a=c==null?void 0:c.data)!==null&&a!==void 0?a:{},create_user:(n=c==null?void 0:c.shouldCreateUser)!==null&&n!==void 0?n:!0,gotrue_meta_security:{captcha_token:c==null?void 0:c.captchaToken},channel:(i=c==null?void 0:c.channel)!==null&&i!==void 0?i:"sms"}});return this._returnResult({data:{user:null,session:null,messageId:p==null?void 0:p.message_id},error:f})}throw new Ps("You must provide either an email or phone number.")}catch(l){if(await We(this.storage,this.storageKey,o),z(l))return this._returnResult({data:{user:null,session:null},error:l});throw l}}async verifyOtp(e){var r,s;try{let a,n;"options"in e&&(a=(r=e.options)===null||r===void 0?void 0:r.redirectTo,n=(s=e.options)===null||s===void 0?void 0:s.captchaToken);const{data:i,error:o}=await Q(this.fetch,"POST",`${this.url}/verify`,{headers:this.headers,body:Object.assign(Object.assign({},e),{gotrue_meta_security:{captcha_token:n}}),redirectTo:a,xform:Ve});if(o)throw o;if(!i)throw new Error("An error occurred on token verification.");const l=i.session,c=i.user;return l!=null&&l.access_token&&(await this._saveSession(l),await this._notifyAllSubscribers(e.type=="recovery"?"PASSWORD_RECOVERY":"SIGNED_IN",l)),this._returnResult({data:{user:c,session:l},error:null})}catch(a){if(z(a))return this._returnResult({data:{user:null,session:null},error:a});throw a}}async signInWithSSO(e){var r,s,a,n;let i=null;try{let o=null,l=null;this.flowType==="pkce"&&([o,l,i]=await this._getCodeChallengeAndMethod());const c=await Q(this.fetch,"POST",`${this.url}/sso`,{body:Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({},"providerId"in e?{provider_id:e.providerId}:null),"domain"in e?{domain:e.domain}:null),{redirect_to:this._maybeAppendFlowIdToRedirect((r=e.options)===null||r===void 0?void 0:r.redirectTo,i)}),!((s=e==null?void 0:e.options)===null||s===void 0)&&s.captchaToken?{gotrue_meta_security:{captcha_token:e.options.captchaToken}}:null),{skip_http_redirect:!0,code_challenge:o,code_challenge_method:l}),headers:this.headers,xform:av});return!((a=c.data)===null||a===void 0)&&a.url&&Ae()&&!(!((n=e.options)===null||n===void 0)&&n.skipBrowserRedirect)&&window.location.assign(c.data.url),this._returnResult(c)}catch(o){if(await We(this.storage,this.storageKey,i),z(o))return this._returnResult({data:null,error:o});throw o}}async reauthenticate(){return await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>await this._reauthenticate()):await this._reauthenticate()}async _reauthenticate(){try{return await this._useSession(async e=>{const{data:{session:r},error:s}=e;if(s)throw s;if(!r)throw new Ee;const{error:a}=await Q(this.fetch,"GET",`${this.url}/reauthenticate`,{headers:this.headers,jwt:r.access_token});return this._returnResult({data:{user:null,session:null},error:a})})}catch(e){if(z(e))return this._returnResult({data:{user:null,session:null},error:e});throw e}}async resend(e){let r=null;try{const s=`${this.url}/resend`;if("email"in e){const{email:a,type:n,options:i}=e;let o=null,l=null;this.flowType==="pkce"&&([o,l,r]=await this._getCodeChallengeAndMethod());const{error:c}=await Q(this.fetch,"POST",s,{headers:this.headers,body:{email:a,type:n,gotrue_meta_security:{captcha_token:i==null?void 0:i.captchaToken},code_challenge:o,code_challenge_method:l},redirectTo:this._maybeAppendFlowIdToRedirect(i==null?void 0:i.emailRedirectTo,r)});return c&&await We(this.storage,this.storageKey,r),this._returnResult({data:{user:null,session:null},error:c})}else if("phone"in e){const{phone:a,type:n,options:i}=e,{data:o,error:l}=await Q(this.fetch,"POST",s,{headers:this.headers,body:{phone:a,type:n,gotrue_meta_security:{captcha_token:i==null?void 0:i.captchaToken}}});return this._returnResult({data:{user:null,session:null,messageId:o==null?void 0:o.message_id},error:l})}throw new Ps("You must provide either an email or phone number and a type")}catch(s){if(await We(this.storage,this.storageKey,r),z(s))return this._returnResult({data:{user:null,session:null},error:s});throw s}}async getSession(){return await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>this._useSession(async e=>e)):await this._useSession(async e=>e)}async _acquireLock(e,r){this._debug("#_acquireLock","begin",e);try{if(this.lockAcquired){const s=this.pendingInLock.length?this.pendingInLock[this.pendingInLock.length-1]:Promise.resolve(),a=(async()=>(await s,await r()))();return this.pendingInLock.push((async()=>{try{await a}catch{}})()),a}return await this.lock(`lock:${this.storageKey}`,e,async()=>{this._debug("#_acquireLock","lock acquired for storage key",this.storageKey);try{this.lockAcquired=!0;const s=r();for(this.pendingInLock.push((async()=>{try{await s}catch{}})()),await s;this.pendingInLock.length;){const a=[...this.pendingInLock];await Promise.all(a),this.pendingInLock.splice(0,a.length)}return await s}finally{this._debug("#_acquireLock","lock released for storage key",this.storageKey),this.lockAcquired=!1}})}finally{this._debug("#_acquireLock","end")}}async _useSession(e){this._debug("#_useSession","begin");try{const r=await this.__loadSession();return await e(r)}finally{this._debug("#_useSession","end")}}async __loadSession(){this._debug("#__loadSession()","begin"),this.lock!=null&&!this.lockAcquired&&this._debug("#__loadSession()","used outside of an acquired lock!",new Error().stack);try{let e=null;const r=await Te(this.storage,this.storageKey);if(this._debug("#getSession()","session from storage",r),r!==null&&(this._isValidSession(r)?e=r:(this._debug("#getSession()","session from storage is not valid"),await this._removeSession())),!e)return{data:{session:null},error:null};const s=e.expires_at?e.expires_at*1e3-Date.now()<ka:!1;if(this._debug("#__loadSession()",`session has${s?"":" not"} expired`,"expires_at",e.expires_at),!s)return{data:{session:await this._hydrateSessionUser(e)},error:null};const{data:a,error:n}=await this._callRefreshToken(e.refresh_token);if(n){const i=await Te(this.storage,this.storageKey);return i&&this._isValidSession(i)&&i.expires_at&&i.expires_at*1e3>Date.now()?this._returnResult({data:{session:await this._hydrateSessionUser(i)},error:null}):this._returnResult({data:{session:null},error:n})}return this._returnResult({data:{session:a},error:null})}finally{this._debug("#__loadSession()","end")}}async _hydrateSessionUser(e){if(this.userStorage){const r=await Te(this.userStorage,this.storageKey+"-user");e.user=r!=null&&r.user?r.user:Aa()}if(this.storage.isServer&&e.user&&!e.user.__isUserNotAvailableProxy){const r={value:this.suppressGetSessionWarning};e.user=tv(e.user,r),r.value&&(this.suppressGetSessionWarning=!0)}return e}async getUser(e){if(e)return await this._getUser(e);await this.initializePromise;let r;return this.lock!=null?r=await this._acquireLock(this.lockAcquireTimeout,async()=>await this._getUser()):r=await this._getUser(),r.data.user&&(this.suppressGetSessionWarning=!0),r}async _getUser(e){try{return e?await Q(this.fetch,"GET",`${this.url}/user`,{headers:this.headers,jwt:e,xform:zt}):await this._useSession(async r=>{var s,a,n;const{data:i,error:o}=r;if(o)throw o;return!(!((s=i.session)===null||s===void 0)&&s.access_token)&&!this.hasCustomAuthorizationHeader?{data:{user:null},error:new Ee}:await Q(this.fetch,"GET",`${this.url}/user`,{headers:this.headers,jwt:(n=(a=i.session)===null||a===void 0?void 0:a.access_token)!==null&&n!==void 0?n:void 0,xform:zt})})}catch(r){if(z(r))return js(r)&&await this._removeSession(),this._returnResult({data:{user:null},error:r});throw r}}async updateUser(e,r={}){return await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>await this._updateUser(e,r)):await this._updateUser(e,r)}async _updateUser(e,r={}){let s=null;try{return await this._useSession(async a=>{const{data:n,error:i}=a;if(i)throw i;if(!n.session)throw new Ee;const o=n.session;let l=null,c=null;this.flowType==="pkce"&&e.email!=null&&([l,c,s]=await this._getCodeChallengeAndMethod());const{data:p,error:f}=await Q(this.fetch,"PUT",`${this.url}/user`,{headers:this.headers,redirectTo:this._maybeAppendFlowIdToRedirect(r==null?void 0:r.emailRedirectTo,s),body:Object.assign(Object.assign({},e),{code_challenge:l,code_challenge_method:c}),jwt:o.access_token,xform:zt});if(f)throw f;return o.user=p.user,await this._saveSession(o),await this._notifyAllSubscribers("USER_UPDATED",o),this._returnResult({data:{user:o.user},error:null})})}catch(a){if(await We(this.storage,this.storageKey,s),z(a))return this._returnResult({data:{user:null},error:a});throw a}}async setSession(e){return await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>await this._setSession(e)):await this._setSession(e)}async _setSession(e){try{if(!e.access_token||!e.refresh_token)throw new Ee;const r=Date.now()/1e3;let s=r,a=!0,n=null;const{payload:i}=Cs(e.access_token);if(i.exp&&(s=i.exp,a=s<=r),a){const{data:o,error:l}=await this._callRefreshToken(e.refresh_token);if(l)return this._returnResult({data:{user:null,session:null},error:l});if(!o)return{data:{user:null,session:null},error:null};n=o}else{const{data:o,error:l}=await this._getUser(e.access_token);if(l)return this._returnResult({data:{user:null,session:null},error:l});n={access_token:e.access_token,refresh_token:e.refresh_token,user:o.user,token_type:"bearer",expires_in:s-r,expires_at:s},await this._saveSession(n),await this._notifyAllSubscribers("SIGNED_IN",n)}return this._returnResult({data:{user:n.user,session:n},error:null})}catch(r){if(z(r))return this._returnResult({data:{session:null,user:null},error:r});throw r}}async refreshSession(e){return await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>await this._refreshSession(e)):await this._refreshSession(e)}async _refreshSession(e){try{return await this._useSession(async r=>{var s;if(!e){const{data:i,error:o}=r;if(o)throw o;e=(s=i.session)!==null&&s!==void 0?s:void 0}if(!(e!=null&&e.refresh_token))throw new Ee;const{data:a,error:n}=await this._callRefreshToken(e.refresh_token);return n?this._returnResult({data:{user:null,session:null},error:n}):a?this._returnResult({data:{user:a.user,session:a},error:null}):this._returnResult({data:{user:null,session:null},error:null})})}catch(r){if(z(r))return this._returnResult({data:{user:null,session:null},error:r});throw r}}async _getSessionFromURL(e,r){var s;try{if(!Ae())throw new Ss("No browser detected.");if(e.error||e.error_description||e.error_code)throw new Ss(e.error_description||"Error in URL with unspecified error_description",{error:e.error||"unspecified_error",code:e.error_code||"unspecified_code"});switch(r){case"implicit":if(this.flowType==="pkce")throw new Eo("Not a valid PKCE flow url.");break;case"pkce":if(this.flowType==="implicit")throw new Ss("Not a valid implicit grant flow url.");break;default:}if(r==="pkce"){if(this._debug("#_initialize()","begin","is PKCE flow",!0),!e.code)throw new Eo("No code detected.");const{data:k,error:N}=await this._exchangeCodeForSession(e.code,{flowId:e[It]});if(N)throw N;const I=new URL(window.location.href);return I.searchParams.delete("code"),I.searchParams.delete(It),window.history.replaceState(window.history.state,"",I.toString()),{data:{session:k.session,redirectType:(s=k.redirectType)!==null&&s!==void 0?s:null},error:null}}const{provider_token:a,provider_refresh_token:n,access_token:i,refresh_token:o,expires_in:l,expires_at:c,token_type:p}=e;if(!i||!l||!o||!p)throw new Ss("No session defined in URL");const f=Math.round(Date.now()/1e3),v=parseInt(l);let b=f+v;c&&(b=parseInt(c));const w=b-f;w*1e3<=gt&&console.warn(`@supabase/gotrue-js: Session as retrieved from URL expires in ${w}s, should have been closer to ${v}s`);const y=b-v;f-y>=120?console.warn("@supabase/gotrue-js: Session as retrieved from URL was issued over 120s ago, URL could be stale",y,b,f):f-y<0&&console.warn("@supabase/gotrue-js: Session as retrieved from URL was issued in the future? Check the device clock for skew",y,b,f);const{data:j,error:C}=await this._getUser(i);if(C)throw C;const A={provider_token:a,provider_refresh_token:n,access_token:i,expires_in:v,expires_at:b,refresh_token:o,token_type:p,user:j.user};return window.location.hash="",this._debug("#_getSessionFromURL()","clearing window.location.hash"),this._returnResult({data:{session:A,redirectType:e.type},error:null})}catch(a){if(z(a))return this._returnResult({data:{session:null,redirectType:null},error:a});throw a}}_isImplicitGrantCallback(e){return typeof this.detectSessionInUrl=="function"?this.detectSessionInUrl(new URL(window.location.href),e):!!(e.access_token||e.error||e.error_description||e.error_code)}async _isPKCECallback(e){if(!e.code)return!1;const r=Ns(e[It]);return r&&await Te(this.storage,mr(this.storageKey,r))?!0:!!await Te(this.storage,`${this.storageKey}-code-verifier`)}async signOut(e={scope:"global"}){return await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>await this._signOut(e)):await this._signOut(e)}async _signOut({scope:e="global"}={}){return await this._useSession(async r=>{var s;const a=async()=>{await this._removeSession()},{data:n,error:i}=r;if(i&&!js(i))return e==="local"&&Pr(i)&&await a(),this._returnResult({error:i});const o=(s=n.session)===null||s===void 0?void 0:s.access_token;let l=null;const c=p=>{if(l)throw l.thrown;return p};if(e==="local")try{await a()}catch(p){l={thrown:p}}if(o){const{error:p}=await this.admin.signOut(o,e);if(p&&!(Co(p)&&(p.status===404||p.status===401||p.status===403)||js(p)))return c(this._returnResult({error:p}))}return e==="global"&&await a(),c(this._returnResult({error:null}))})}onAuthStateChange(e){const r=Mg(),s={id:r,callback:e,unsubscribe:()=>{this._debug("#unsubscribe()","state change callback with id removed",r),this.stateChangeEmitters.delete(r)}};return this._debug("#onAuthStateChange()","registered callback with id",r),this.stateChangeEmitters.set(r,s),(async()=>(await this.initializePromise,this.lock!=null?await this._acquireLock(this.lockAcquireTimeout,async()=>{this._emitInitialSession(r)}):await this._emitInitialSession(r)))(),{data:{subscription:s}}}async _emitInitialSession(e){return await this._useSession(async r=>{var s,a;try{const{data:{session:n},error:i}=r;if(i)throw i;await((s=this.stateChangeEmitters.get(e))===null||s===void 0?void 0:s.callback("INITIAL_SESSION",n)),this._debug("INITIAL_SESSION","callback id",e,"session",n)}catch(n){if(await((a=this.stateChangeEmitters.get(e))===null||a===void 0?void 0:a.callback("INITIAL_SESSION",null)),this._debug("INITIAL_SESSION","callback id",e,"error",n),ko(n))return;js(n)||Pr(n)||Co(n)&&(n.code==="refresh_token_not_found"||n.code==="refresh_token_already_used"||n.code==="session_expired")?console.warn(n):console.error(n)}})}async resetPasswordForEmail(e,r={}){let s=null,a=null,n=null;this.flowType==="pkce"&&([s,a,n]=await this._getCodeChallengeAndMethod(!0));try{return await Q(this.fetch,"POST",`${this.url}/recover`,{body:{email:e,code_challenge:s,code_challenge_method:a,gotrue_meta_security:{captcha_token:r.captchaToken}},headers:this.headers,redirectTo:this._maybeAppendFlowIdToRedirect(r.redirectTo,n)})}catch(i){if(await We(this.storage,this.storageKey,n),z(i))return this._returnResult({data:null,error:i});throw i}}async getUserIdentities(){var e;try{const{data:r,error:s}=await this.getUser();if(s)throw s;return this._returnResult({data:{identities:(e=r.user.identities)!==null&&e!==void 0?e:[]},error:null})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async linkIdentity(e){return"token"in e?this.linkIdentityIdToken(e):this.linkIdentityOAuth(e)}async linkIdentityOAuth(e){var r;let s=null;try{const{data:a,error:n}=await this._useSession(async i=>{var o,l,c,p,f;const{data:v,error:b}=i;if(b)throw b;const{url:w,flowId:y}=await this._getUrlForProvider(`${this.url}/user/identities/authorize`,e.provider,{redirectTo:(o=e.options)===null||o===void 0?void 0:o.redirectTo,scopes:(l=e.options)===null||l===void 0?void 0:l.scopes,queryParams:(c=e.options)===null||c===void 0?void 0:c.queryParams,skipBrowserRedirect:!0});return s=y,await Q(this.fetch,"GET",w,{headers:this.headers,jwt:(f=(p=v.session)===null||p===void 0?void 0:p.access_token)!==null&&f!==void 0?f:void 0})});if(n)throw n;return Ae()&&!(!((r=e.options)===null||r===void 0)&&r.skipBrowserRedirect)&&window.location.assign(a==null?void 0:a.url),this._returnResult({data:{provider:e.provider,url:a==null?void 0:a.url,flowId:s},error:null})}catch(a){if(z(a))return this._returnResult({data:{provider:e.provider,url:null,flowId:s},error:a});throw a}}async linkIdentityIdToken(e){return await this._useSession(async r=>{var s;try{const{error:a,data:{session:n}}=r;if(a)throw a;const{options:i,provider:o,token:l,access_token:c,nonce:p}=e,f=await Q(this.fetch,"POST",`${this.url}/token?grant_type=id_token`,{headers:this.headers,jwt:(s=n==null?void 0:n.access_token)!==null&&s!==void 0?s:void 0,body:{provider:o,id_token:l,access_token:c,nonce:p,link_identity:!0,gotrue_meta_security:{captcha_token:i==null?void 0:i.captchaToken}},xform:Ve}),{data:v,error:b}=f;return b?this._returnResult({data:{user:null,session:null},error:b}):!v||!v.session||!v.user?this._returnResult({data:{user:null,session:null},error:new tr}):(v.session&&(await this._saveSession(v.session),await this._notifyAllSubscribers("USER_UPDATED",v.session)),this._returnResult({data:v,error:b}))}catch(a){if(await We(this.storage,this.storageKey,null),z(a))return this._returnResult({data:{user:null,session:null},error:a});throw a}})}async unlinkIdentity(e){try{return await this._useSession(async r=>{var s,a;const{data:n,error:i}=r;if(i)throw i;return await Q(this.fetch,"DELETE",`${this.url}/user/identities/${e.identity_id}`,{headers:this.headers,jwt:(a=(s=n.session)===null||s===void 0?void 0:s.access_token)!==null&&a!==void 0?a:void 0})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _refreshAccessToken(e){const r="#_refreshAccessToken()";this._debug(r,"begin");try{const s=Date.now();return await Ng(async a=>(a>0&&await Bg(200*Math.pow(2,a-1)),this._debug(r,"refreshing attempt",a),await Q(this.fetch,"POST",`${this.url}/token?grant_type=refresh_token`,{body:{refresh_token:e},headers:this.headers,xform:Ve})),(a,n)=>{const i=200*Math.pow(2,a);return n&&Pr(n)&&Date.now()+i-s<gt})}catch(s){if(this._debug(r,"error",s),z(s))return this._returnResult({data:{session:null,user:null},error:s});throw s}finally{this._debug(r,"end")}}_isValidSession(e){return typeof e=="object"&&e!==null&&"access_token"in e&&"refresh_token"in e&&"expires_at"in e}async _handleProviderSignIn(e,r){const{url:s,flowId:a}=await this._getUrlForProvider(`${this.url}/authorize`,e,{redirectTo:r.redirectTo,scopes:r.scopes,queryParams:r.queryParams});return this._debug("#_handleProviderSignIn()","provider",e,"options",r,"url",s),Ae()&&!r.skipBrowserRedirect&&window.location.assign(s),{data:{provider:e,url:s,flowId:a},error:null}}async _recoverAndRefresh(){var e,r;const s="#_recoverAndRefresh()";this._debug(s,"begin");try{const a=await Te(this.storage,this.storageKey);if(a&&this.userStorage){let i=await Te(this.userStorage,this.storageKey+"-user");!this.storage.isServer&&Object.is(this.storage,this.userStorage)&&!i&&(i={user:a.user},await bt(this.userStorage,this.storageKey+"-user",i)),a.user=(e=i==null?void 0:i.user)!==null&&e!==void 0?e:Aa()}else if(a&&!a.user&&!a.user){const i=await Te(this.storage,this.storageKey+"-user");i&&(i!=null&&i.user)?(a.user=i.user,await Le(this.storage,this.storageKey+"-user"),await bt(this.storage,this.storageKey,a)):a.user=Aa()}if(this._debug(s,"session from storage",a),!this._isValidSession(a)){this._debug(s,"session is not valid"),a!==null&&await this._removeSession();return}const n=((r=a.expires_at)!==null&&r!==void 0?r:1/0)*1e3-Date.now()<ka;if(this._debug(s,`session has${n?"":" not"} expired with margin of ${ka}s`),n){if(this.autoRefreshToken&&a.refresh_token){const{error:i}=await this._callRefreshToken(a.refresh_token);i&&(ko(i)?this._debug(s,"refresh discarded by commit guard",i):this._debug(s,"refresh failed",i))}}else if(a.user&&a.user.__isUserNotAvailableProxy===!0)try{const{data:i,error:o}=await this._getUser(a.access_token);!o&&(i!=null&&i.user)?(a.user=i.user,await this._saveSession(a),await this._notifyAllSubscribers("SIGNED_IN",a)):this._debug(s,"could not get user data, skipping SIGNED_IN notification")}catch(i){console.error("Error getting user data:",i),this._debug(s,"error getting user data, skipping SIGNED_IN notification",i)}else await this._notifyAllSubscribers("SIGNED_IN",a)}catch(a){this._debug(s,"error",a),Pr(a)?console.warn(a):console.error(a);return}finally{this._debug(s,"end")}}async _callRefreshToken(e){var r,s;if(!e)throw new Ee;if(this.refreshingDeferred)return this.refreshingDeferred.promise;if(this.lastRefreshFailure&&this.lastRefreshFailure.refreshToken===e&&Date.now()<this.lastRefreshFailure.expiresAt)return this._debug("#_callRefreshToken()","returning cached failure (cooldown active)"),this.lastRefreshFailure.result;const a="#_callRefreshToken()";this._debug(a,"begin");try{this.refreshingDeferred=new da,this.refreshingDeferred.promise.then(void 0,()=>{});const n=await Te(this.storage,this.storageKey),{data:i,error:o}=await this._refreshAccessToken(e);if(o)throw o;if(!i.session)throw new Ee;const l=await Te(this.storage,this.storageKey);if(n!==null&&(l===null||l.refresh_token!==n.refresh_token)){this._debug(a,"commit guard: storage changed since refresh started, discarding rotated tokens",{startedWith:"present",nowHolds:l?"replaced":"cleared"});const v={data:null,error:new xo};return this.refreshingDeferred.resolve(v),v}const p=this._sessionRemovalEpoch;if(await this._saveSession(i.session),this._sessionRemovalEpoch!==p){this._debug(a,"commit guard (post-save): _removeSession ran during _saveSession, undoing write"),await Le(this.storage,this.storageKey),this.userStorage&&await Le(this.userStorage,this.storageKey+"-user");const v={data:null,error:new xo};return this.refreshingDeferred.resolve(v),v}await this._notifyAllSubscribers("TOKEN_REFRESHED",i.session);const f={data:i.session,error:null};return this.lastRefreshFailure=null,this.refreshingDeferred.resolve(f),f}catch(n){if(this._debug(a,"error",n),z(n)){const i={data:null,error:n};if(!Pr(n)){const o=await Te(this.storage,this.storageKey);!!(o!=null&&o.expires_at&&o.expires_at*1e3>Date.now())?this._debug(a,"proactive refresh failed, access token still valid — preserving session"):await this._removeSession()}return this.lastRefreshFailure={refreshToken:e,result:i,expiresAt:Date.now()+_g},(r=this.refreshingDeferred)===null||r===void 0||r.resolve(i),i}throw(s=this.refreshingDeferred)===null||s===void 0||s.reject(n),n}finally{this.refreshingDeferred=null,this._debug(a,"end")}}async _notifyAllSubscribers(e,r,s=!0){if(this._pendingInitNotifications!==null&&s){this._pendingInitNotifications.push({event:e,session:r,broadcast:s});return}const a=`#_notifyAllSubscribers(${e})`;this._debug(a,"begin",r,`broadcast = ${s}`);try{this.broadcastChannel&&s&&this.broadcastChannel.postMessage({event:e,session:r});const n=[],i=Array.from(this.stateChangeEmitters.values()).map(async o=>{try{await o.callback(e,r)}catch(l){n.push(l)}});if(await Promise.all(i),n.length>0){for(let o=0;o<n.length;o+=1)console.error(n[o]);throw n[0]}}finally{this._debug(a,"end")}}async _saveSession(e){this._debug("#_saveSession()",e),this.suppressGetSessionWarning=!0;const r=Object.assign({},e),s=r.user&&r.user.__isUserNotAvailableProxy===!0;if(this.userStorage){!s&&r.user&&await bt(this.userStorage,this.storageKey+"-user",{user:r.user});const a=Object.assign({},r);delete a.user;const n=Fo(a);await bt(this.storage,this.storageKey,n)}else{const a=Fo(r);await bt(this.storage,this.storageKey,a)}}async _removeSession(){this._sessionRemovalEpoch+=1,this._debug("#_removeSession()"),this.lastRefreshFailure=null,this.suppressGetSessionWarning=!1,await Le(this.storage,this.storageKey),await Qg(this.storage,this.storageKey),await Le(this.storage,this.storageKey+"-user"),this.userStorage&&await Le(this.userStorage,this.storageKey+"-user"),await this._notifyAllSubscribers("SIGNED_OUT",null)}_removeVisibilityChangedCallback(){this._debug("#_removeVisibilityChangedCallback()");const e=this.visibilityChangedCallback;this.visibilityChangedCallback=null;try{e&&Ae()&&(window!=null&&window.removeEventListener)&&window.removeEventListener("visibilitychange",e)}catch(r){console.error("removing visibilitychange callback failed",r)}}async _startAutoRefresh(){await this._stopAutoRefresh(),this._debug("#_startAutoRefresh()");const e=setInterval(()=>this._autoRefreshTokenTick(),gt);this.autoRefreshTicker=e,e&&typeof e=="object"&&typeof e.unref=="function"?e.unref():typeof Deno<"u"&&typeof Deno.unrefTimer=="function"&&Deno.unrefTimer(e);const r=setTimeout(async()=>{await this.initializePromise,await this._autoRefreshTokenTick()},0);this.autoRefreshTickTimeout=r,r&&typeof r=="object"&&typeof r.unref=="function"?r.unref():typeof Deno<"u"&&typeof Deno.unrefTimer=="function"&&Deno.unrefTimer(r)}async _stopAutoRefresh(){this._debug("#_stopAutoRefresh()");const e=this.autoRefreshTicker;this.autoRefreshTicker=null,e&&clearInterval(e);const r=this.autoRefreshTickTimeout;this.autoRefreshTickTimeout=null,r&&clearTimeout(r)}async startAutoRefresh(){this._removeVisibilityChangedCallback(),await this._startAutoRefresh()}async stopAutoRefresh(){this._removeVisibilityChangedCallback(),await this._stopAutoRefresh()}async dispose(){var e;this._removeVisibilityChangedCallback(),await this._stopAutoRefresh(),(e=this.broadcastChannel)===null||e===void 0||e.close(),this.broadcastChannel=null,this.stateChangeEmitters.clear()}async _autoRefreshTokenTick(){if(this._debug("#_autoRefreshTokenTick()","begin"),this.lock!=null){try{await this._acquireLock(0,async()=>{try{const e=Date.now();try{return await this._useSession(async r=>{const{data:{session:s}}=r;if(!s||!s.refresh_token||!s.expires_at){this._debug("#_autoRefreshTokenTick()","no session");return}const a=Math.floor((s.expires_at*1e3-e)/gt);this._debug("#_autoRefreshTokenTick()",`access token expires in ${a} ticks, a tick lasts ${gt}ms, refresh threshold is ${zr} ticks`),a<=zr&&await this._callRefreshToken(s.refresh_token)})}catch(r){console.error("Auto refresh tick failed with error. This is likely a transient error.",r)}}finally{this._debug("#_autoRefreshTokenTick()","end")}})}catch(e){if(e instanceof lv)this._debug("auto refresh token tick lock not available");else throw e}return}if(this.refreshingDeferred!==null){this._debug("#_autoRefreshTokenTick()","refresh already in flight, skipping");return}try{const e=Date.now();try{await this._useSession(async r=>{const{data:{session:s}}=r;if(!s||!s.refresh_token||!s.expires_at){this._debug("#_autoRefreshTokenTick()","no session");return}const a=Math.floor((s.expires_at*1e3-e)/gt);this._debug("#_autoRefreshTokenTick()",`access token expires in ${a} ticks, a tick lasts ${gt}ms, refresh threshold is ${zr} ticks`),a<=zr&&await this._callRefreshToken(s.refresh_token)})}catch(r){console.error("Auto refresh tick failed with error. This is likely a transient error.",r)}}finally{this._debug("#_autoRefreshTokenTick()","end")}}async _handleVisibilityChange(){if(this._debug("#_handleVisibilityChange()"),!Ae()||!(window!=null&&window.addEventListener))return this.autoRefreshToken&&this.startAutoRefresh(),!1;try{this.visibilityChangedCallback=async()=>{try{await this._onVisibilityChanged(!1)}catch(e){this._debug("#visibilityChangedCallback","error",e)}},window==null||window.addEventListener("visibilitychange",this.visibilityChangedCallback),await this._onVisibilityChanged(!0)}catch(e){console.error("_handleVisibilityChange",e)}}async _onVisibilityChanged(e){const r=`#_onVisibilityChanged(${e})`;if(this._debug(r,"visibilityState",document.visibilityState),document.visibilityState==="visible"){if(this.autoRefreshToken&&this._startAutoRefresh(),!e)if(await this.initializePromise,this.lock!=null)await this._acquireLock(this.lockAcquireTimeout,async()=>{if(document.visibilityState!=="visible"){this._debug(r,"acquired the lock to recover the session, but the browser visibilityState is no longer visible, aborting");return}await this._recoverAndRefresh()});else{if(document.visibilityState!=="visible"){this._debug(r,"visibilityState is no longer visible, skipping recovery");return}await this._recoverAndRefresh()}}else document.visibilityState==="hidden"&&this.autoRefreshToken&&this._stopAutoRefresh()}async _getUrlForProvider(e,r,s){let a=s==null?void 0:s.redirectTo,n=null,i=null,o=null;this.flowType==="pkce"&&([n,i,o]=await this._getCodeChallengeAndMethod(),a=this._maybeAppendFlowIdToRedirect(a,o));const l=[`provider=${encodeURIComponent(r)}`];if(a&&l.push(`redirect_to=${encodeURIComponent(a)}`),s!=null&&s.scopes&&l.push(`scopes=${encodeURIComponent(s.scopes)}`),n!=null&&i!=null){const c=new URLSearchParams({code_challenge:`${encodeURIComponent(n)}`,code_challenge_method:`${encodeURIComponent(i)}`});l.push(c.toString())}if(s!=null&&s.queryParams){const c=new URLSearchParams(s.queryParams);l.push(c.toString())}return s!=null&&s.skipBrowserRedirect&&l.push(`skip_http_redirect=${s.skipBrowserRedirect}`),{url:`${e}?${l.join("&")}`,flowId:o}}_maybeAppendFlowIdToRedirect(e,r){return!e||!r||!this.experimental.appendPkceFlowIdToRedirects?e??void 0:Wg(e,r)}async _getCodeChallengeAndMethod(e=!1){return Kg(this.storage,this.storageKey,e,r=>this._debug("#_getCodeChallengeAndMethod()","evicted oldest pending PKCE verifier slot",r))}async _unenroll(e){try{return await this._useSession(async r=>{var s;const{data:a,error:n}=r;return n?this._returnResult({data:null,error:n}):await Q(this.fetch,"DELETE",`${this.url}/factors/${e.factorId}`,{headers:this.headers,jwt:(s=a==null?void 0:a.session)===null||s===void 0?void 0:s.access_token})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _enroll(e){try{return await this._useSession(async r=>{var s,a;const{data:n,error:i}=r;if(i)return this._returnResult({data:null,error:i});const o=Object.assign({friendly_name:e.friendlyName,factor_type:e.factorType},e.factorType==="phone"?{phone:e.phone}:e.factorType==="totp"?{issuer:e.issuer}:{}),{data:l,error:c}=await Q(this.fetch,"POST",`${this.url}/factors`,{body:o,headers:this.headers,jwt:(s=n==null?void 0:n.session)===null||s===void 0?void 0:s.access_token});return c?this._returnResult({data:null,error:c}):(e.factorType==="totp"&&l.type==="totp"&&(!((a=l==null?void 0:l.totp)===null||a===void 0)&&a.qr_code)&&(l.totp.qr_code=`data:image/svg+xml;utf-8,${l.totp.qr_code}`),this._returnResult({data:l,error:null}))})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _verify(e){const r=async()=>{try{return await this._useSession(async s=>{var a;const{data:n,error:i}=s;if(i)return this._returnResult({data:null,error:i});const o=Object.assign({challenge_id:e.challengeId},"webauthn"in e?{webauthn:Object.assign(Object.assign({},e.webauthn),{credential_response:e.webauthn.type==="create"?Uo(e.webauthn.credential_response):Vo(e.webauthn.credential_response)})}:{code:e.code}),{data:l,error:c}=await Q(this.fetch,"POST",`${this.url}/factors/${e.factorId}/verify`,{body:o,headers:this.headers,jwt:(a=n==null?void 0:n.session)===null||a===void 0?void 0:a.access_token});return c?this._returnResult({data:null,error:c}):(await this._saveSession(Object.assign({expires_at:Math.round(Date.now()/1e3)+l.expires_in},l)),await this._notifyAllSubscribers("MFA_CHALLENGE_VERIFIED",l),this._returnResult({data:l,error:c}))})}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}};return this.lock!=null?this._acquireLock(this.lockAcquireTimeout,r):r()}async _challenge(e){const r=async()=>{try{return await this._useSession(async s=>{var a;const{data:n,error:i}=s;if(i)return this._returnResult({data:null,error:i});const o=await Q(this.fetch,"POST",`${this.url}/factors/${e.factorId}/challenge`,{body:e,headers:this.headers,jwt:(a=n==null?void 0:n.session)===null||a===void 0?void 0:a.access_token});if(o.error)return o;const{data:l}=o;if(l.type!=="webauthn")return{data:l,error:null};switch(l.webauthn.type){case"create":return{data:Object.assign(Object.assign({},l),{webauthn:Object.assign(Object.assign({},l.webauthn),{credential_options:Object.assign(Object.assign({},l.webauthn.credential_options),{publicKey:$o(l.webauthn.credential_options.publicKey)})})}),error:null};case"request":return{data:Object.assign(Object.assign({},l),{webauthn:Object.assign(Object.assign({},l.webauthn),{credential_options:Object.assign(Object.assign({},l.webauthn.credential_options),{publicKey:zo(l.webauthn.credential_options.publicKey)})})}),error:null}}})}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}};return this.lock!=null?this._acquireLock(this.lockAcquireTimeout,r):r()}async _challengeAndVerify(e){const{data:r,error:s}=await this._challenge({factorId:e.factorId});return s?this._returnResult({data:null,error:s}):await this._verify({factorId:e.factorId,challengeId:r.id,code:e.code})}async _listFactors(){var e;const{data:{user:r},error:s}=await this.getUser();if(s)return{data:null,error:s};const a={all:[],phone:[],totp:[],webauthn:[],recovery_code:[]};for(const n of(e=r==null?void 0:r.factors)!==null&&e!==void 0?e:[])a.all.push(n),n.status==="verified"&&n.factor_type in a&&Array.isArray(a[n.factor_type])&&a[n.factor_type].push(n);return{data:a,error:null}}async _getAuthenticatorAssuranceLevel(e){var r,s,a,n;if(e)try{const{payload:b}=Cs(e);let w=null;b.aal&&(w=b.aal);let y=w;const{data:{user:j},error:C}=await this.getUser(e);if(C)return this._returnResult({data:null,error:C});((s=(r=j==null?void 0:j.factors)===null||r===void 0?void 0:r.filter(N=>N.status==="verified"))!==null&&s!==void 0?s:[]).length>0&&(y="aal2");const k=b.amr||[];return{data:{currentLevel:w,nextLevel:y,currentAuthenticationMethods:k},error:null}}catch(b){if(z(b))return this._returnResult({data:null,error:b});throw b}const{data:{session:i},error:o}=await this.getSession();if(o)return this._returnResult({data:null,error:o});if(!i)return{data:{currentLevel:null,nextLevel:null,currentAuthenticationMethods:[]},error:null};const{payload:l}=Cs(i.access_token);let c=null;l.aal&&(c=l.aal);let p=c;((n=(a=i.user.factors)===null||a===void 0?void 0:a.filter(b=>b.status==="verified"))!==null&&n!==void 0?n:[]).length>0&&(p="aal2");const v=l.amr||[];return{data:{currentLevel:c,nextLevel:p,currentAuthenticationMethods:v},error:null}}async _getRecoveryCodesStatus(){Sr(this.experimental);try{return await this._useSession(async e=>{var r;const{data:s,error:a}=e;if(a)return this._returnResult({data:null,error:a});const{data:n,error:i}=await Q(this.fetch,"GET",`${this.url}/factors/recovery-codes`,{headers:this.headers,jwt:(r=s==null?void 0:s.session)===null||r===void 0?void 0:r.access_token});return i?this._returnResult({data:null,error:i}):this._returnResult({data:n,error:null})})}catch(e){if(z(e))return this._returnResult({data:null,error:e});throw e}}async _generateRecoveryCodes(e){Sr(this.experimental);try{return await this._useSession(async r=>{var s;const{data:a,error:n}=r;if(n)return this._returnResult({data:null,error:n});const{data:i,error:o}=await Q(this.fetch,"POST",`${this.url}/factors/recovery-codes`,{body:e!=null&&e.friendlyName?{friendly_name:e.friendlyName}:void 0,headers:this.headers,jwt:(s=a==null?void 0:a.session)===null||s===void 0?void 0:s.access_token});return o?this._returnResult({data:null,error:o}):this._returnResult({data:i,error:null})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _verifyRecoveryCode(e){Sr(this.experimental);const r=async()=>{try{return await this._useSession(async s=>{var a;const{data:n,error:i}=s;if(i)return this._returnResult({data:null,error:i});const{data:o,error:l}=await Q(this.fetch,"POST",`${this.url}/factors/recovery-codes/verify`,{body:{code:e.code},headers:this.headers,jwt:(a=n==null?void 0:n.session)===null||a===void 0?void 0:a.access_token});if(l)return this._returnResult({data:null,error:l});const c=Object.assign({expires_at:Vu(o.expires_in)},o);return await this._saveSession(c),await this._notifyAllSubscribers("MFA_CHALLENGE_VERIFIED",c),this._returnResult({data:o,error:null})})}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}};return this.lock!=null?this._acquireLock(this.lockAcquireTimeout,r):r()}async _regenerateRecoveryCodes(){Sr(this.experimental);try{return await this._useSession(async e=>{var r;const{data:s,error:a}=e;if(a)return this._returnResult({data:null,error:a});const{data:n,error:i}=await Q(this.fetch,"POST",`${this.url}/factors/recovery-codes/regenerate`,{headers:this.headers,jwt:(r=s==null?void 0:s.session)===null||r===void 0?void 0:r.access_token});return i?this._returnResult({data:null,error:i}):this._returnResult({data:n,error:null})})}catch(e){if(z(e))return this._returnResult({data:null,error:e});throw e}}async _unenrollRecoveryCodes(){Sr(this.experimental);try{return await this._useSession(async e=>{var r;const{data:s,error:a}=e;if(a)return this._returnResult({data:null,error:a});const{data:n,error:i}=await Q(this.fetch,"DELETE",`${this.url}/factors/recovery-codes`,{headers:this.headers,jwt:(r=s==null?void 0:s.session)===null||r===void 0?void 0:r.access_token});return i?this._returnResult({data:null,error:i}):this._returnResult({data:n,error:null})})}catch(e){if(z(e))return this._returnResult({data:null,error:e});throw e}}async _getAuthorizationDetails(e){try{return await this._useSession(async r=>{const{data:{session:s},error:a}=r;return a?this._returnResult({data:null,error:a}):s?await Q(this.fetch,"GET",`${this.url}/oauth/authorizations/${e}`,{headers:this.headers,jwt:s.access_token,xform:n=>({data:n,error:null})}):this._returnResult({data:null,error:new Ee})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _approveAuthorization(e,r){try{return await this._useSession(async s=>{const{data:{session:a},error:n}=s;if(n)return this._returnResult({data:null,error:n});if(!a)return this._returnResult({data:null,error:new Ee});const i=await Q(this.fetch,"POST",`${this.url}/oauth/authorizations/${e}/consent`,{headers:this.headers,jwt:a.access_token,body:{action:"approve"},xform:o=>({data:o,error:null})});return i.data&&i.data.redirect_url&&Ae()&&!(r!=null&&r.skipBrowserRedirect)&&window.location.assign(i.data.redirect_url),i})}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}}async _denyAuthorization(e,r){try{return await this._useSession(async s=>{const{data:{session:a},error:n}=s;if(n)return this._returnResult({data:null,error:n});if(!a)return this._returnResult({data:null,error:new Ee});const i=await Q(this.fetch,"POST",`${this.url}/oauth/authorizations/${e}/consent`,{headers:this.headers,jwt:a.access_token,body:{action:"deny"},xform:o=>({data:o,error:null})});return i.data&&i.data.redirect_url&&Ae()&&!(r!=null&&r.skipBrowserRedirect)&&window.location.assign(i.data.redirect_url),i})}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}}async _listOAuthGrants(){try{return await this._useSession(async e=>{const{data:{session:r},error:s}=e;return s?this._returnResult({data:null,error:s}):r?await Q(this.fetch,"GET",`${this.url}/user/oauth/grants`,{headers:this.headers,jwt:r.access_token,xform:a=>({data:a,error:null})}):this._returnResult({data:null,error:new Ee})})}catch(e){if(z(e))return this._returnResult({data:null,error:e});throw e}}async _revokeOAuthGrant(e){try{return await this._useSession(async r=>{const{data:{session:s},error:a}=r;return a?this._returnResult({data:null,error:a}):s?(await Q(this.fetch,"DELETE",`${this.url}/user/oauth/grants`,{headers:this.headers,jwt:s.access_token,query:{client_id:e.clientId},noResolveJson:!0}),{data:{},error:null}):this._returnResult({data:null,error:new Ee})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async fetchJwk(e,r={keys:[]}){let s=r.keys.find(o=>o.kid===e);if(s)return s;const a=Date.now();if(s=this.jwks.keys.find(o=>o.kid===e),s&&this.jwks_cached_at+Eg>a)return s;const{data:n,error:i}=await Q(this.fetch,"GET",`${this.url}/.well-known/jwks.json`,{headers:this.headers});if(i)throw i;return!n.keys||n.keys.length===0||(this.jwks=n,this.jwks_cached_at=a,s=n.keys.find(o=>o.kid===e),!s)?null:s}async getClaims(e,r={}){try{let s=e;if(!s){const{data:b,error:w}=await this.getSession();if(w||!b.session)return this._returnResult({data:null,error:w});s=b.session.access_token}const{header:a,payload:n,signature:i,raw:{header:o,payload:l}}=Cs(s);if(!(r!=null&&r.allowExpired))try{Xg(n.exp)}catch(b){throw new Ys(b instanceof Error?b.message:"JWT validation failed")}const c=!a.alg||a.alg.startsWith("HS")||!a.kid||!("crypto"in globalThis&&"subtle"in globalThis.crypto)?null:await this.fetchJwk(a.kid,r!=null&&r.keys?{keys:r.keys}:r==null?void 0:r.jwks);if(!c){const{error:b}=await this.getUser(s);if(b)throw b;return{data:{claims:n,header:a,signature:i},error:null}}const p=Zg(a.alg),f=await crypto.subtle.importKey("jwk",c,p,!0,["verify"]);if(!await crypto.subtle.verify(p,f,i,Fg(`${o}.${l}`)))throw new Ys("Invalid JWT signature");return{data:{claims:n,header:a,signature:i},error:null}}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}}async signInWithPasskey(e){var r,s,a,n;try{if(!ea())return this._returnResult({data:null,error:new Ye("Browser does not support WebAuthn",null)});const{data:i,error:o}=await this._startPasskeyAuthentication({options:{captchaToken:(r=e==null?void 0:e.options)===null||r===void 0?void 0:r.captchaToken}});if(o||!i)return this._returnResult({data:null,error:o});const l=zo(i.options),c=(a=(s=e==null?void 0:e.options)===null||s===void 0?void 0:s.signal)!==null&&a!==void 0?a:gn.createNewAbortSignal(),{data:p,error:f}=await Yu({publicKey:l,signal:c,mediation:(n=e==null?void 0:e.options)===null||n===void 0?void 0:n.mediation});if(f||!p)return this._returnResult({data:null,error:f??new Ye("WebAuthn ceremony failed",null)});const v=Vo(p);return this._verifyPasskeyAuthentication({challengeId:i.challenge_id,credential:v})}catch(i){if(z(i))return this._returnResult({data:null,error:i});throw i}}async registerPasskey(e){var r,s;try{if(!ea())return this._returnResult({data:null,error:new Ye("Browser does not support WebAuthn",null)});const{data:a,error:n}=await this._startPasskeyRegistration();if(n||!a)return this._returnResult({data:null,error:n});const i=$o(a.options),o=(s=(r=e==null?void 0:e.options)===null||r===void 0?void 0:r.signal)!==null&&s!==void 0?s:gn.createNewAbortSignal(),{data:l,error:c}=await Ju({publicKey:i,signal:o});if(c||!l)return this._returnResult({data:null,error:c??new Ye("WebAuthn ceremony failed",null)});const p=Uo(l);return this._verifyPasskeyRegistration({challengeId:a.challenge_id,credential:p})}catch(a){if(z(a))return this._returnResult({data:null,error:a});throw a}}async _startPasskeyRegistration(){try{return await this._useSession(async e=>{const{data:{session:r},error:s}=e;if(s)return this._returnResult({data:null,error:s});if(!r)return this._returnResult({data:null,error:new Ee});const{data:a,error:n}=await Q(this.fetch,"POST",`${this.url}/passkeys/registration/options`,{headers:this.headers,jwt:r.access_token,body:{}});return n?this._returnResult({data:null,error:n}):this._returnResult({data:a,error:null})})}catch(e){if(z(e))return this._returnResult({data:null,error:e});throw e}}async _verifyPasskeyRegistration(e){try{return await this._useSession(async r=>{const{data:{session:s},error:a}=r;if(a)return this._returnResult({data:null,error:a});if(!s)return this._returnResult({data:null,error:new Ee});const{data:n,error:i}=await Q(this.fetch,"POST",`${this.url}/passkeys/registration/verify`,{headers:this.headers,jwt:s.access_token,body:{challenge_id:e.challengeId,credential:e.credential}});return i?this._returnResult({data:null,error:i}):this._returnResult({data:n,error:null})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _startPasskeyAuthentication(e){var r;try{const{data:s,error:a}=await Q(this.fetch,"POST",`${this.url}/passkeys/authentication/options`,{headers:this.headers,body:{gotrue_meta_security:{captcha_token:(r=e==null?void 0:e.options)===null||r===void 0?void 0:r.captchaToken}}});return a?this._returnResult({data:null,error:a}):this._returnResult({data:s,error:null})}catch(s){if(z(s))return this._returnResult({data:null,error:s});throw s}}async _verifyPasskeyAuthentication(e){try{const{data:r,error:s}=await Q(this.fetch,"POST",`${this.url}/passkeys/authentication/verify`,{headers:this.headers,body:{challenge_id:e.challengeId,credential:e.credential},xform:Ve});return s?this._returnResult({data:null,error:s}):(r.session&&(await this._saveSession(r.session),await this._notifyAllSubscribers("SIGNED_IN",r.session)),this._returnResult({data:r,error:null}))}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _listPasskeys(){try{return await this._useSession(async e=>{const{data:{session:r},error:s}=e;if(s)return this._returnResult({data:null,error:s});if(!r)return this._returnResult({data:null,error:new Ee});const{data:a,error:n}=await Q(this.fetch,"GET",`${this.url}/passkeys`,{headers:this.headers,jwt:r.access_token,xform:i=>({data:i,error:null})});return n?this._returnResult({data:null,error:n}):this._returnResult({data:a,error:null})})}catch(e){if(z(e))return this._returnResult({data:null,error:e});throw e}}async _updatePasskey(e){try{return await this._useSession(async r=>{const{data:{session:s},error:a}=r;if(a)return this._returnResult({data:null,error:a});if(!s)return this._returnResult({data:null,error:new Ee});const{data:n,error:i}=await Q(this.fetch,"PATCH",`${this.url}/passkeys/${e.passkeyId}`,{headers:this.headers,jwt:s.access_token,body:{friendly_name:e.friendlyName}});return i?this._returnResult({data:null,error:i}):this._returnResult({data:n,error:null})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}async _deletePasskey(e){try{return await this._useSession(async r=>{const{data:{session:s},error:a}=r;if(a)return this._returnResult({data:null,error:a});if(!s)return this._returnResult({data:null,error:new Ee});const{error:n}=await Q(this.fetch,"DELETE",`${this.url}/passkeys/${e.passkeyId}`,{headers:this.headers,jwt:s.access_token,noResolveJson:!0});return n?this._returnResult({data:null,error:n}):this._returnResult({data:null,error:null})})}catch(r){if(z(r))return this._returnResult({data:null,error:r});throw r}}}as.nextInstanceID={};const qv=as,jv="2.119.0";let Ur="",ra;if(typeof Deno<"u"){var Ra;Ur="deno",ra=(Ra=Deno.version)===null||Ra===void 0?void 0:Ra.deno}else if(typeof document<"u")Ur="web";else if(typeof navigator<"u"&&navigator.product==="ReactNative")Ur="react-native";else{var Oa;Ur="node";const t=globalThis.process;ra=t==null||(Oa=t.version)===null||Oa===void 0?void 0:Oa.replace(/^v/,"")}const Xu=[`runtime=${Ur}`];ra&&Xu.push(`runtime-version=${ra}`);const Pv={"X-Client-Info":`supabase-js/${jv}; ${Xu.join("; ")}`},Sv={headers:Pv},Cv={schema:"public"},Ev={autoRefreshToken:!0,persistSession:!0,detectSessionInUrl:!0,flowType:"implicit"},xv={},kv={enabled:!1,respectSamplingDecision:!0};function Av(t){if(!t||typeof t!="string")return null;const e=t.split("-");if(e.length!==4)return null;const[r,s,a,n]=e;if(r.length!==2||s.length!==32||a.length!==16||n.length!==2)return null;const i=/^[0-9a-f]+$/i;return!i.test(r)||!i.test(s)||!i.test(a)||!i.test(n)||s==="00000000000000000000000000000000"||a==="0000000000000000"?null:{version:r,traceId:s,parentId:a,traceFlags:n,isSampled:(parseInt(n,16)&1)===1}}function Tv(t,e){if(!t||!e||e.length===0)return!1;let r;if(t instanceof URL)r=t;else try{r=new URL(t)}catch{return!1}for(const s of e)try{if(typeof s=="string"){if(Rv(r.hostname,s))return!0}else if(s instanceof RegExp){if(s.test(r.hostname))return!0}else if(typeof s=="function"&&s(r))return!0}catch{continue}return!1}function Rv(t,e){if(e===t)return!0;if(e.startsWith("*.")){const r=e.slice(2);if(t.endsWith(r)&&(t===r||t.endsWith("."+r)))return!0}return!1}function Ov(t){const e=[];try{const r=new URL(t);e.push(r.hostname)}catch{}return e.push("*.supabase.co","*.supabase.in"),e.push("localhost","127.0.0.1","[::1]"),e}function ns(t){"@babel/helpers - typeof";return ns=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(e){return typeof e}:function(e){return e&&typeof Symbol=="function"&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},ns(t)}function Dv(t,e){if(ns(t)!="object"||!t)return t;var r=t[Symbol.toPrimitive];if(r!==void 0){var s=r.call(t,e);if(ns(s)!="object")return s;throw new TypeError("@@toPrimitive must return a primitive value.")}return(e==="string"?String:Number)(t)}function Fv(t){var e=Dv(t,"string");return ns(e)=="symbol"?e:e+""}function Mv(t,e,r){return(e=Fv(e))in t?Object.defineProperty(t,e,{value:r,enumerable:!0,configurable:!0,writable:!0}):t[e]=r,t}function Go(t,e){var r=Object.keys(t);if(Object.getOwnPropertySymbols){var s=Object.getOwnPropertySymbols(t);e&&(s=s.filter(function(a){return Object.getOwnPropertyDescriptor(t,a).enumerable})),r.push.apply(r,s)}return r}function ye(t){for(var e=1;e<arguments.length;e++){var r=arguments[e]!=null?arguments[e]:{};e%2?Go(Object(r),!0).forEach(function(s){Mv(t,s,r[s])}):Object.getOwnPropertyDescriptors?Object.defineProperties(t,Object.getOwnPropertyDescriptors(r)):Go(Object(r)).forEach(function(s){Object.defineProperty(t,s,Object.getOwnPropertyDescriptor(r,s))})}return t}const Zu=t=>t?(...e)=>t(...e):(...e)=>fetch(...e),Lv=()=>Headers,ec=t=>t.startsWith("sb_publishable_")||t.startsWith("sb_secret_"),Bv="sb_temp_",Qo=new Set,Nv=t=>{var e,r;if(!t.startsWith("sb_")||ec(t)||t.startsWith(Bv))return;const s=(e=(r=t.match(/^sb_[a-zA-Z0-9]+_/))===null||r===void 0?void 0:r[0])!==null&&e!==void 0?e:"unknown";Qo.has(s)||(Qo.add(s),console.warn("@supabase/supabase-js: Unrecognized Supabase API key format. The client will proceed and send this key as-is; if you see authentication errors you may need to upgrade @supabase/supabase-js to a version that recognizes this key type."))},Da=(t,e,r,s,a,n)=>{const i=Zu(s),o=Lv(),l=(a==null?void 0:a.enabled)===!0,c=(a==null?void 0:a.respectSamplingDecision)!==!1,p=l?Ov(e):null,f=!(n!=null&&n.omitApiKeyAsBearer&&ec(t));return async(v,b)=>{const w=await r();let y=new o(b==null?void 0:b.headers);if(y.has("apikey")||y.set("apikey",t),!y.has("Authorization")){const j=w??(f?t:null);j&&y.set("Authorization",`Bearer ${j}`)}if(p){const j=Iv(v,p,c);j&&(j.traceparent&&!y.has("traceparent")&&y.set("traceparent",j.traceparent),j.tracestate&&!y.has("tracestate")&&y.set("tracestate",j.tracestate),j.baggage&&!y.has("baggage")&&y.set("baggage",j.baggage))}return i(v,ye(ye({},b),{},{headers:y}))}};let Wo=!1,Ko=!1;function Iv(t,e,r){const s=Bm();if(!s)return Wo||(Wo=!0,console.warn("@supabase/supabase-js: tracePropagation is enabled but the tracing runtime is not loaded, so trace headers will not be attached. Add `import '@supabase/supabase-js/tracing'` at your application entry point (requires the OpenTelemetry API package to be installed). The CDN/UMD build does not support trace propagation.")),null;if(!Tv(typeof t=="string"||t instanceof URL?t:t.url,e))return null;const a=s();if(!a||!a.traceparent){var n;if(!(a==null||(n=a.carrierKeys)===null||n===void 0)&&n.length&&!Ko){Ko=!0;const i=a.carrierKeys.includes("sentry-trace")?" Sentry detected: set `propagateTraceparent: true` in Sentry.init() to emit it.":" Configure your tracing SDK to emit W3C trace context on outgoing requests.";console.warn(`@supabase/supabase-js: tracePropagation is enabled and a tracing SDK is active, but its propagator wrote [${a.carrierKeys.join(", ")}] and no W3C traceparent header, so trace headers will not be attached.`+i)}return null}if(r){const i=Av(a.traceparent);if(i&&!i.isSampled)return{traceparent:a.traceparent}}return a}function Jo(t){return typeof t=="boolean"?{enabled:t}:t}function $v(t){return t.endsWith("/")?t:t+"/"}let Yo=!1;function zv(t){Yo||typeof t!="object"||t===null||!("schema"in t)||t.schema===void 0||(Yo=!0,console.warn(`@supabase/supabase-js: The "schema" option must be nested under "db", e.g. createClient(url, key, { db: { schema: 'myschema' } }). A top-level "schema" is ignored and queries go to the default schema.`))}function Uv(t,e){var r,s,a,n,i,o;const{db:l,auth:c,realtime:p,global:f}=t,{db:v,auth:b,realtime:w,global:y}=e,j=Jo(t.tracePropagation),C=Jo(e.tracePropagation),A={db:ye(ye({},v),l),auth:ye(ye({},b),c),realtime:ye(ye({},w),p),storage:{},global:ye(ye(ye({},y),f),{},{headers:ye(ye({},(r=y==null?void 0:y.headers)!==null&&r!==void 0?r:{}),(s=f==null?void 0:f.headers)!==null&&s!==void 0?s:{})}),tracePropagation:{enabled:(a=(n=j==null?void 0:j.enabled)!==null&&n!==void 0?n:C==null?void 0:C.enabled)!==null&&a!==void 0?a:!1,respectSamplingDecision:(i=(o=j==null?void 0:j.respectSamplingDecision)!==null&&o!==void 0?o:C==null?void 0:C.respectSamplingDecision)!==null&&i!==void 0?i:!0},accessToken:async()=>""};return t.accessToken?A.accessToken=t.accessToken:delete A.accessToken,A}function Vv(t){const e=t==null?void 0:t.trim();if(!e)throw new Error("supabaseUrl is required.");if(!e.match(/^https?:\/\//i))throw new Error("Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL.");try{return new URL($v(e))}catch{throw Error("Invalid supabaseUrl: Provided URL is malformed.")}}var Hv=class extends qv{constructor(t){super(t)}},Gv=class{constructor(t,e,r){var s,a;this.supabaseUrl=t,this.supabaseKey=e;const n=Vv(t);if(!e)throw new Error("supabaseKey is required.");Nv(e),zv(r),this.realtimeUrl=new URL("realtime/v1",n),this.realtimeUrl.protocol=this.realtimeUrl.protocol.replace("http","ws"),this.authUrl=new URL("auth/v1",n),this.storageUrl=new URL("storage/v1",n),this.functionsUrl=new URL("functions/v1",n);const i=`sb-${n.hostname.split(".")[0]}-auth-token`,o={db:Cv,realtime:xv,auth:ye(ye({},Ev),{},{storageKey:i}),global:Sv,tracePropagation:kv},l=Uv(r??{},o);if(this.settings=l,this.storageKey=(s=l.auth.storageKey)!==null&&s!==void 0?s:"",this.headers=(a=l.global.headers)!==null&&a!==void 0?a:{},l.accessToken)this.accessToken=l.accessToken,this.auth=new Proxy({},{get:(p,f)=>{throw new Error(`@supabase/supabase-js: Supabase Client is configured with the accessToken option, accessing supabase.auth.${String(f)} is not possible`)}});else{var c;this.auth=this._initSupabaseAuthClient((c=l.auth)!==null&&c!==void 0?c:{},this.headers,l.global.fetch)}this.fetch=Da(e,t,this._getSessionToken.bind(this),l.global.fetch,l.tracePropagation),this.functionsFetch=Da(e,t,this._getSessionToken.bind(this),l.global.fetch,l.tracePropagation,{omitApiKeyAsBearer:!0}),this.realtime=this._initRealtimeClient(ye({headers:this.headers,accessToken:this._getAccessToken.bind(this),fetch:this.fetch},l.realtime)),this.accessToken&&Promise.resolve(this.accessToken()).then(p=>this.realtime.setAuth(p)).catch(p=>console.warn("Failed to set initial Realtime auth token:",p)),this.rest=new Zm(new URL("rest/v1",n).href,{headers:this.headers,schema:l.db.schema,fetch:Zu(l.global.fetch),wrapFetch:p=>Da(e,t,this._getSessionToken.bind(this),p,l.tracePropagation),timeout:l.db.timeout,urlLengthLimit:l.db.urlLengthLimit,retry:l.db.retry}),this.storage=new wg(this.storageUrl.href,this.headers,this.fetch,r==null?void 0:r.storage),l.accessToken||this._listenForAuthEvents()}get functions(){return new zm(this.functionsUrl.href,{headers:this.headers,customFetch:this.functionsFetch})}from(t,e){return this.rest.from(t,e)}schema(t){return this.rest.schema(t)}getOpenApiSpec(){return this.rest.getOpenApiSpec()}rpc(t,e={},r={head:!1,get:!1,count:void 0}){return this.rest.rpc(t,e,r)}channel(t,e={config:{}}){return this.realtime.channel(t,e)}getChannels(){return this.realtime.getChannels()}removeChannel(t){return this.realtime.removeChannel(t)}removeAllChannels(){return this.realtime.removeAllChannels()}async _getSessionToken(){var t=this,e,r;if(t.accessToken)return await t.accessToken();const{data:s}=await t.auth.getSession();return(e=(r=s.session)===null||r===void 0?void 0:r.access_token)!==null&&e!==void 0?e:null}async _getAccessToken(){var t=this,e;return(e=await t._getSessionToken())!==null&&e!==void 0?e:t.supabaseKey}_initSupabaseAuthClient({autoRefreshToken:t,persistSession:e,detectSessionInUrl:r,storage:s,userStorage:a,storageKey:n,flowType:i,lock:o,debug:l,throwOnError:c,experimental:p,lockAcquireTimeout:f,skipAutoInitialize:v},b,w){const y={Authorization:`Bearer ${this.supabaseKey}`,apikey:`${this.supabaseKey}`};return new Hv({url:this.authUrl.href,headers:ye(ye({},y),b),storageKey:n,autoRefreshToken:t,persistSession:e,detectSessionInUrl:r,storage:s,userStorage:a,flowType:i,lock:o,debug:l,throwOnError:c,experimental:p,fetch:w,lockAcquireTimeout:f,skipAutoInitialize:v,hasCustomAuthorizationHeader:Object.keys(this.headers).some(j=>j.toLowerCase()==="authorization")})}_initRealtimeClient(t){return new Uf(this.realtimeUrl.href,ye(ye({},t),{},{params:ye(ye({},{apikey:this.supabaseKey}),t==null?void 0:t.params)}))}_listenForAuthEvents(){return this.auth.onAuthStateChange((t,e)=>{this._handleTokenChanged(t,"CLIENT",e==null?void 0:e.access_token)})}_handleTokenChanged(t,e,r){(t==="TOKEN_REFRESHED"||t==="SIGNED_IN"||t==="INITIAL_SESSION")&&this.changedAccessToken!==r?(this.changedAccessToken=r,this.realtime.setAuth(r)):t==="SIGNED_OUT"&&(this.realtime.setAuth(),e=="STORAGE"&&this.auth.signOut(),this.changedAccessToken=void 0)}};const Qv=(t,e,r)=>new Gv(t,e,r);function Wv(){if(typeof window<"u"||globalThis.Deno!==void 0)return!1;const t=globalThis.process;if(!t)return!1;const e=t.version;if(e==null)return!1;const r=e.match(/^v(\d+)\./);return r?parseInt(r[1],10)<=20:!1}Wv()&&console.warn("⚠️  Node.js 20 and below are deprecated and will no longer be supported in future versions of @supabase/supabase-js. Please upgrade to Node.js 22 or later. For more information, visit: https://github.com/orgs/supabase/discussions/45715");let Is="";function Kv(t){!t||t===Is||!_t("compteGarder")||(Is=t,qe.compteGarder({jeton:t}).catch(()=>{Is=""}))}function Fa(){Is="",_t("compteOublier")&&qe.compteOublier().catch(()=>{})}async function Jv(){if(!_t("compteLire"))return null;try{return(await qe.compteLire()).jeton||null}catch{return null}}const Yv=4*36e5;function Xv(t,e,r=Date.now()){const s=(a,n)=>t.some(i=>i.from_member===e&&i.to_member===a&&i.created_at>n);return t.filter(a=>a.to_member===e&&!a.seen_at&&r-Date.parse(a.created_at)<Yv&&!s(a.from_member,a.created_at)).reduce((a,n)=>!a||n.created_at>a.created_at?n:a,null)}const Xo="nidoo.geste.direct";let Es=null;function c1(t,e,r){if(!qe||!_t("geste"))return;const s=Xv(t,r.id),a=s&&e.find(n=>n.id===s.from_member);if(!s||!a){Es!==""&&qe.gesteFin({}).catch(()=>{}),Es="";return}if(Es!==s.id){Es=s.id;try{if(localStorage.getItem(Xo)===s.id)return;localStorage.setItem(Xo,s.id)}catch{}qe.geste({id:s.id,k:s.kind,de:a.id,nom:a.display_name,moi:r.id,monNom:r.display_name,s:dh(s),...s.message?{mot:s.message.slice(0,140)}:{}}).catch(()=>{})}}async function Zv(){return!qe||!_t("gestesRendus")?new Set:qe.gestesRendus().then(t=>new Set(t.ids),()=>new Set)}let xs=null,Zo=!1;async function eb(t){if(!qe||!_t("jetonDirect"))return;xs=t,Zo||(Zo=!0,await qe.addListener("jetonDirect",r=>xs==null?void 0:xs(r.jeton)).catch(()=>{}));const{jeton:e}=await qe.jetonDirect().catch(()=>({jeton:void 0}));e&&t(e)}function tb(t,e=()=>Date.now(),r=55*6e4,s){const a=new Map;let n=null;const i=()=>n??(n=(s?s.lire():Promise.resolve(null)).then(o=>{for(const[l,c]of Object.entries(o??{}))c&&typeof c.url=="string"&&c.refreshAt>e()&&!a.has(l)&&a.set(l,c)},()=>{}));return async(o,l)=>{s&&await i();const c=[...new Set(l.filter(f=>typeof f=="string"&&f.length>0))],p=c.filter(f=>{const v=a.get(o+":"+f);return!v||v.refreshAt<=e()});if(p.length){const f=await t(o,p),v=e()+r;for(const b of f)b.path&&b.signedUrl&&p.includes(b.path)&&a.set(o+":"+b.path,{url:b.signedUrl,refreshAt:v});if(s){for(const[b,w]of a)w.refreshAt<=e()&&a.delete(b);s.ecrire(Object.fromEntries(a))}}return new Map(c.flatMap(f=>{const v=a.get(o+":"+f);return v&&v.refreshAt>e()?[[f,v.url]]:[]}))}}let vn=null;const d1=t=>{vn=t},rb=t=>vn?vn(t):t,bn=[{key:"anniversaire",label:"Anniversaire",court:"Anniversaire",art:"mochi/anniversaire",couleur:"#F58B5C",exemple:"Son prénom",lieu:"Où se fête-t-il ?",notes:"Ajouter un détail (idée de cadeau…)",journee:!0,heures:["12:00","16:00","19:30"],raccourcis:"aucun"},{key:"evenement",label:"Fête",court:"Fête",art:"mochi/fetes",couleur:"#7050D5",exemple:"Ex. : Noël, fête de l’école",lieu:"Ex. : Chez Mamie",notes:"Ajouter un détail (qui apporte quoi…)",journee:!1,heures:["19:30","12:00","16:00"],raccourcis:"fetes"},{key:"rdv",label:"Rendez-vous",court:"Rendez-vous",art:"mochi/rdv",couleur:"#3E9BE9",exemple:"Ex. : Dentiste de Léa",lieu:"Ex. : Cabinet du Dr Martin",notes:"Ajouter un détail (papiers à apporter…)",journee:!1,heures:["09:00","14:00","17:00"],raccourcis:"semaine"},{key:"activite",label:"Sport",court:"Sport",art:"mochi/sport",couleur:"#4C9A2A",exemple:"Ex. : Judo de Léa, foot",lieu:"Ex. : Gymnase Jean-Moulin",notes:"Ajouter un détail (tenue, matériel, qui l’emmène…)",journee:!1,heures:["17:00","14:00","10:00"],raccourcis:"semaine",repete:"semaine"},{key:"repas",label:"Repas en famille",court:"Repas",art:"mochi/repas",couleur:"#E9A100",exemple:"Ex. : Déjeuner chez Mamie",lieu:"Ex. : Chez Mamie, à Lyon",notes:"Ajouter un détail (menu, qui apporte quoi…)",journee:!1,heures:["12:00","12:30","19:30"],raccourcis:"fetes"},{key:"sortie",label:"Sortie",court:"Sortie",art:"mochi/sorties",couleur:"#12A594",exemple:"Ex. : Zoo, cinéma, parc",lieu:"Ex. : Parc de la Tête d’Or",notes:"Ajouter un détail (billets, goûter…)",journee:!0,heures:["10:00","14:00","16:00"],raccourcis:"weekend"},{key:"vacances",label:"Vacances",court:"Vacances",art:"mochi/vacances",couleur:"#D6409F",exemple:"Ex. : Vacances à la mer",lieu:"Ex. : Biarritz",notes:"Ajouter un détail (train, location…)",journee:!0,plusieurs:!0,heures:["08:00","10:00","14:00"],raccourcis:"weekend"},{key:"ecole",label:"École",court:"École",art:"mochi/ecole",couleur:"#E5484D",exemple:"Ex. : Réunion parents-profs",lieu:"Ex. : École Jean-Jaurès",notes:"Ajouter un détail (à apporter, qui y va…)",journee:!1,heures:["08:30","16:30","18:00"],raccourcis:"semaine"},{key:"autre",label:"Autre",court:"Autre",art:"mochi/autres",couleur:"#8E8AA6",exemple:"Ex. : Réunion de parents",lieu:"Où ?",notes:"Ajouter un détail",journee:!0,heures:["09:00","14:00","18:00"],raccourcis:"weekend"}],p1=bn.filter(t=>!t.cache),h1=t=>bn.find(e=>e.key===t)??bn.find(e=>e.key==="evenement"),sb=["anniversaire","rdv","evenement"],el=t=>sb.includes(t)?t:"evenement",tc=[["ecole",["reunion parents","parents profs","sortie scolaire","classe verte","classe de neige","rentree","conseil de classe","cantine","portes ouvertes","brevet","bac blanc","examen blanc","partiels","controle de math","controle de francais","controle d anglais","controle d histoire"]],["evenement",["fete","aid","aid el fitr","aid el kebir","aid el adha","ramadan","iftar","mawlid","hanouka","hanoucca","hanoukka","pessah","roch hachana","kippour","pourim","bar mitsva","bat mitsva","bar mitzvah","bat mitzvah","diwali","epiphanie","chandeleur","saint valentin","saint nicolas","cousinade","baby shower","noel","reveillon","nouvel an","mariage","bapteme","anniv*","halloween","paques","chasse aux oeufs","communion","soiree","carnaval","kermesse","cremaillere","enterrement de vie","feu d artifice"]],["sortie",["spectacle","gala","concert","festival","exposition","expo"]],["rdv",["dentiste","dentaire","detartrage","medecin","docteur","dr","generaliste","pediatre","orthodont*","orthophon*","orthopt*","kine","kinesi*","ophtalmo*","opticien","vaccin","vaccination","vacciner","rdv","rendez vous","coiffeur","coiffeuse","coiffure","pedicure","veto","veterinaire","notaire","banque","banquier","osteo*","dermato*","gyneco*","cardio*","neuro*","pneumo*","rhumato*","pmi","educateur","educatrice","assistante sociale","assistant social","assistante maternelle","conduite","examen","permis","visite de l appartement","visite d appartement","visite de la maison","etat des lieux","syndic","proprietaire","agence immobiliere","prefecture","mairie","passeport","allergo*","podologue","psy","psycho*","orl","radio","irm","scanner","echo","echographie","prise de sang","analyse","labo","laboratoire","hopital","clinique","maternite","sage femme","infirmier","infirmiere","nutritionniste","dieteticien*","visite medicale","plombier","electricien","chauffagiste","serrurier","ramoneur","ramonage","technicien","technicienne","mecanicien","garagiste","garage","controle technique","livraison","livreur","avocat","comptable","assureur","prefecture","mairie","passeport","entretien","estheticienne","manucure","etat des lieux"]],["vacances",["vacances","voyage","sejour","avion","aeroport","vol pour","vol vers","vol retour","vol aller","train pour","train vers","tgv","camping","colo","week end a","weekend a","week end chez","weekend chez","week end en","weekend en"]],["activite",["foot","football","judo","danse","tennis","basket","rugby","gym","gymnastique","natation","bebe nageur","bebes nageurs","equitation","poney","karate","taekwondo","escrime","escalade","athletisme","patinage","yoga","pilates","zumba","fitness","muscu","musculation","padel","badminton","ping pong","sport","entrainement","match","tournoi","competition","piano","guitare","violon","batterie","solfege","chorale","musique","eveil musical","cours de","cours d","velo","course a pied","footing","running","marathon","hand","handball","volley","boxe","ski","surf","piscine","scout"]],["repas",["diner","dejeuner","dejeune","repas","brunch","gouter","barbecue","bbq","apero","aperitif","resto","restaurant","pique nique","raclette","fondue","crepe","galette","petit dej"]],["sortie",["cinema","cine","zoo","parc","musee","theatre","cirque","balade","ballade","promenade","randonnee","rando","plage","aquarium","bowling","patinoire","karting","laser game","escape game","accrobranche","disneyland","disney","brocante","vide grenier","vernissage","fete foraine","bibliotheque","mediatheque","ludotheque"]],["ecole",["ecole","college","lycee","creche","maternelle","classe"]]],ab=tc.map(([t,e])=>[t,new RegExp(` (?:${e.map(r=>r.endsWith("*")?`${r.slice(0,-1)}[a-z]*`:`${r}[sx]?`).join("|")}) `)]),nb=[...tc.flatMap(([t,e])=>e.filter(r=>!r.includes(" ")&&!r.endsWith("*")).map(r=>[t,r])),...["anniversaire"].map(t=>["evenement",t]),...["orthodontiste","orthophoniste","ophtalmologue","osteopathe","dermatologue","psychologue"].map(t=>["rdv",t])],ib=new Set(["cousine","cousines","partie","parties","partir","anouka","hanouna","neurone","conduire"]);function m1(t){const e=rb(t),r=` ${ji(e)} `;if(r.trim().length<3)return null;if(/ (?:ski|surf|neige|montagne|mer|campagne) /.test(r)&&/ du .*\d.* au /.test(r))return"vacances";for(const[s,a]of ab)if(a.test(r))return s;for(const s of ji(e).split(" ")){if(s.length<5||kd.has(s)||ib.has(s))continue;const a=kl(s,nb,([,n])=>n,(n,i)=>n[0]===i[0]);if(a)return a[0]}return null}const sa={fr:"fr",en:"en",es:"es",pt:"pt-BR",it:"it",de:"de"},rc=(t,e)=>Promise.race([t,new Promise((r,s)=>window.setTimeout(()=>s(new Error("long")),e))]);async function ni(t){return!qe||!_t("traduire")?"non":rc(qe.traductionEtat({de:sa[t]??t,vers:sa[os()]}),4e3).then(e=>e.etat,()=>"non")}async function ii(t,e,r=2e4){if(!qe)return null;try{const{avantTraduction:s,apresTraduction:a}=await vt(async()=>{const{avantTraduction:i,apresTraduction:o}=await import("./traduits-D9Z19nqm.js");return{avantTraduction:i,apresTraduction:o}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12]),import.meta.url),{textes:n}=await rc(qe.traduire({textes:t.map(i=>s(i.texte,e)),de:sa[e]??e,vers:sa[os()]}),r);return n.length===t.length?n.map((i,o)=>a(i,t[o].quoi)||t[o].texte):null}catch{return null}}const yn=t=>`nidoo.traduction.non.${t}.${os()}`,ob=t=>{try{return!!localStorage.getItem(yn(t))}catch{return!1}},lb=(t,e)=>{try{e?localStorage.setItem(yn(t),"1"):localStorage.removeItem(yn(t))}catch{}};async function ub(t,e){if(!t.langue)return t;const r=t.etapesBrutes?t.etapes.flatMap((p,f)=>p===e?[]:[{k:f,texte:p}]):[],s=t.ingredients.flatMap((p,f)=>p.brut?[{k:f,texte:p.brut}]:[]),a=[...t.nomBrut?[{texte:t.nomBrut,quoi:"nom"}]:[],...s.map(({texte:p})=>({texte:p,quoi:"nom"})),...r.map(({texte:p})=>({texte:p,quoi:"etape"}))];if(!a.length||await ni(t.langue)!=="prete")return t;const n=await ii(a,t.langue,12e3);if(!n)return t;const i=[...n],o=t.nomBrut?i.shift():t.nom,l=new Map(s.map(({k:p})=>[p,i.shift()])),c=new Map(r.map(({k:p})=>[p,i.shift()]));return{...t,nom:o.slice(0,60),ingredients:t.ingredients.map(({brut:p,...f},v)=>({...f,nom:(l.get(v)??f.nom).slice(0,60)})),etapes:t.etapes.map((p,f)=>c.get(f)??p),langue:void 0,nomBrut:void 0,etapesBrutes:void 0}}async function cb(t){if(!t.langue)return t;const e=[...new Set([t.titreBrut,...t.articles.map(n=>n.brut),...(t.plats??[]).map(n=>n.brut)].filter(n=>!!n))];if(!e.length||await ni(t.langue)!=="prete")return t;const r=await ii(e.map(n=>({texte:n,quoi:"nom"})),t.langue,12e3);if(!r)return t;const s=new Map(e.map((n,i)=>[n,r[i]])),a=({brut:n,...i})=>({...i,nom:n&&s.get(n)||i.nom});return{...t,titre:t.titreBrut&&s.get(t.titreBrut)||t.titre,articles:t.articles.map(a),...t.plats?{plats:t.plats.map(a)}:{},langue:void 0,titreBrut:void 0}}function f1(t,e,r,s){const[a,n]=S.useState("rien"),i=S.useRef({de:e,l:r,rendre:s,cle:t});i.current={de:e,l:r,rendre:s,cle:t};const o=S.useCallback(async l=>{const{de:c,l:p,cle:f}=i.current;if(!c||!p.length)return;n("cours");const v=await ii(p,c,l);i.current.cle===f&&(v&&i.current.rendre(v),lb(c,!v),n(v?"fait":"rate"))},[]);return S.useEffect(()=>{let l=!0;return n("rien"),e&&r.length&&ni(e).then(c=>{l&&c!=="non"&&(c==="a-telecharger"&&ob(e)?n("propose"):o(c==="prete"?2e4:18e4))}),()=>{l=!1}},[t]),{etat:a,lancer:()=>void o(18e4)}}const wn="nidoo.allergies.",db="nidoo.cuisine.",pb=t=>wn+t,hb=t=>db+t;function aa(t=[]){try{const e=new Set(t.map(r=>pb(r.family.id)));for(const r of Object.keys(localStorage))r.startsWith(wn)&&!e.has(r)&&(localStorage.removeItem(r),localStorage.removeItem(hb(r.slice(wn.length))))}catch{}}const mb={apple:"Apple",google:"Google"};function tl(t){const e=[];for(let f=2;e.length<64;f++)e.every(v=>f%v)&&e.push(f);const r=f=>(f-Math.floor(f))*4294967296|0,s=e.map(f=>r(Math.cbrt(f))),a=e.slice(0,8).map(f=>r(Math.sqrt(f))),n=new TextEncoder().encode(t),i=new Uint8Array(n.length+72>>6<<6);i.set(n),i[n.length]=128;const o=new DataView(i.buffer);o.setUint32(i.length-4,n.length*8);const l=(f,v)=>f>>>v|f<<32-v,c=new Int32Array(64);for(let f=0;f<i.length;f+=64){for(let N=0;N<16;N++)c[N]=o.getInt32(f+N*4);for(let N=16;N<64;N++){const I=c[N-15],U=c[N-2];c[N]=c[N-16]+c[N-7]+(l(I,7)^l(I,18)^I>>>3)+(l(U,17)^l(U,19)^U>>>10)|0}let[v,b,w,y,j,C,A,k]=a;for(let N=0;N<64;N++){const I=k+(l(j,6)^l(j,11)^l(j,25))+(j&C^~j&A)+s[N]+c[N]|0,U=(l(v,2)^l(v,13)^l(v,22))+(v&b^v&w^b&w)|0;k=A,A=C,C=j,j=y+I|0,y=w,w=b,b=v,v=I+U|0}[v,b,w,y,j,C,A,k].forEach((N,I)=>{a[I]=a[I]+N|0})}const p=new Uint8Array(32);return a.forEach((f,v)=>new DataView(p.buffer).setInt32(v*4,f)),p}const fb=t=>Array.from(t,e=>e.toString(16).padStart(2,"0")).join(""),sc=t=>btoa(String.fromCharCode(...t)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),ac=t=>t.split(".").reverse().join("."),nc=t=>`${ac(t)}:/oauth2redirect`;function gb(t){return`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({client_id:t.client,redirect_uri:nc(t.client),response_type:"code",scope:"openid email",code_challenge:sc(tl(t.verif)),code_challenge_method:"S256",state:t.etat,nonce:fb(tl(t.nonce)),prompt:"select_account",hl:t.langue??"fr"})}`}function vb(t,e){var a;const r=new URLSearchParams(((a=t.split("?")[1])==null?void 0:a.split("#")[0])??"");if(r.get("error")==="access_denied")return null;const s=r.get("code");if(!s||r.get("state")!==e)throw new Error("CONNEXION_ECHEC");return s}function g1(t,e,r=!1){const{message:s="",code:a=""}=typeof t=="object"&&t?t:{message:String(t)},n=mb[e];return/CONNEXION_FERMEE|provider_disabled|manual_linking_disabled|is not enabled|linking is disabled/i.test(`${a} ${s}`)?`La connexion avec ${n} n’est pas encore activée.${r?" Touche « Passer pour le test ».":""}`:/identity_already_exists|already linked/i.test(`${a} ${s}`)?`Ce compte ${n} ouvre déjà une autre maison Nidoo.`:/fetch|load failed|network|internet|offline|timed? ?out/i.test(s)?"Pas de connexion. Réessaie dans un instant.":`${n} n’a pas répondu comme prévu. Réessaie.`}const v1=()=>_t("connexionApple"),$s=()=>sc(crypto.getRandomValues(new Uint8Array(32)));let _n=null;function bb(){return _n??(_n=fetch(`${bl}/auth/v1/settings`,{headers:{apikey:yl}}).then(async t=>{if(!t.ok)throw new Error("Failed to fetch (settings)");return(await t.json()).external??{}}).catch(t=>{throw _n=null,t}))}async function yb(){const t=$s(),e=await qe.connexionApple({nonce:t});return e.annule||!e.jeton?null:{provider:"apple",token:e.jeton,nonce:t}}async function wb(){const[t,e,r]=[$s(),$s(),$s()],s=await qe.connexionWeb({url:gb({client:Mr,nonce:t,verif:e,etat:r,langue:os()}),schema:ac(Mr)});if(s.annule||!s.url)return null;const a=vb(s.url,r);if(!a)return null;const{status:n,data:i}=await zc.post({url:"https://oauth2.googleapis.com/token",headers:{"Content-Type":"application/x-www-form-urlencoded"},data:{client_id:Mr,code:a,code_verifier:e,grant_type:"authorization_code",redirect_uri:nc(Mr)}}),o=typeof i=="string"?JSON.parse(i):i;if(n!==200||!(o!=null&&o.id_token))throw new Error("CONNEXION_ECHEC");return{provider:"google",token:o.id_token,nonce:t,access_token:o.access_token}}async function _b(t){if(!(await bb())[t]||t==="google"&&!Mr)throw _n=null,new Error("CONNEXION_FERMEE");return t==="apple"?yb():wb()}const rl=t=>!!t&&t.code==="23514"&&/events_kind_check/.test(t.message??""),sl=7;let ks;const al=new Map;let qn=null;async function Vt(t){const e=al.get(t);if(e!=null&&e.ok||e&&Date.now()-e.at<6e4||!qn)return(e==null?void 0:e.ok)??!1;const{error:r}=await qn.from("moments").select(t).limit(1);return al.set(t,{ok:!r,at:Date.now()}),!r}const Rt=()=>vt(()=>import("./lecteur-CfnmymD7.js"),__vite__mapDeps([13,4,5,11,3,6,8,1,14,10,7]),import.meta.url),Cr=()=>vt(()=>import("./lien-D3qRl_mX.js"),__vite__mapDeps([9,1,3,4,5,6,2,7,8,10,11,12]),import.meta.url),qb=async t=>("carte"in t||await vt(()=>import("./lectureLangue-BHv58-rS.js"),__vite__mapDeps([15,4,5,2,1,3,6,7,8,16]),import.meta.url).then(e=>{var r,s,a;return e.preparerLecture([t.titre,t.legende||t.page.slice(0,4e3),(r=t.recette)==null?void 0:r.nom,(s=t.recette)==null?void 0:s.ingredients.join(" "),(a=t.recette)==null?void 0:a.etapes.join(" ")].filter(Boolean).join(" "))}).catch(()=>{}),t),jb=()=>Vt("reply_to"),Pb=()=>Vt("video_path"),Sb=()=>Vt("photos"),Cb=()=>Vt("hors_fil"),Eb=()=>Vt("modifie_le"),xb=()=>Vt("vise"),Ma=t=>[t.image_path,t.audio_path,t.video_path,t.poster_path,...t.photos??[]].filter(e=>!!e),kb=()=>Vt("deleted_at");function E(t){if(t.error)throw new Error(t.error.message);return t.data}const nl="id, family_id, nom, adresse, lat, lon, rayon_m, created_at, telephone",jn=t=>`nidoo.endroits.${t}`,Ab=t=>{const e=t;return!!e&&typeof e.id=="string"&&typeof e.nom=="string"&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)&&Number.isFinite(e.rayon_m)};function La(t){try{const e=JSON.parse(localStorage.getItem(jn(t))??"[]");return Array.isArray(e)?e.filter(Ab):[]}catch{return[]}}function As(t,e){try{e.length?localStorage.setItem(jn(t),JSON.stringify(e)):localStorage.removeItem(jn(t))}catch{}}const il="PAS_DEMANDE",Tb=t=>{const e=t==null?[]:typeof t=="string"?[t]:[...new Set(t)];return{assigned_to:e[0]??null,...e.length>1?{aussi_a:e.slice(1)}:{}}},jt=t=>/PGRST205|42P01/.test(t.code??"")||/schema cache|does not exist/i.test(t.message),Ke=t=>/42703|PGRST204/.test(t.code??"")||/column .* does not exist/i.test(t.message),sr=t=>/PGRST202|42883/.test(t.code??"")||/could not find the function/i.test(t.message);let Er=null,xr=!1,kr=!1,ol=0,Ts=0,Ar=null,ll=0;const Pn=t=>`nidoo.numero.${t}`;function Rb(t){try{return localStorage.getItem(Pn(t))}catch{return null}}function Ba(t,e){try{e?localStorage.setItem(Pn(t),e):localStorage.removeItem(Pn(t))}catch{}}function Ob(){const t=new Map;let e=!1;const r=async()=>{var u,d;return e||(e=!!((d=(u=await s.functions.invoke("notifier",{body:{sorte:"etat"}}).catch(()=>null))==null?void 0:u.data)!=null&&d.pret))},s=Qv(bl,yl,{auth:{persistSession:!0,autoRefreshToken:!0,storageKey:"nidoo.auth"}}),a=async u=>{var g,_;const{data:d,error:h}=await s.functions.invoke("lire-lien",{body:{url:u,mode:"texte"}});if(h){const q=await((_=(g=h.context)==null?void 0:g.json)==null?void 0:_.call(g).then(x=>x==null?void 0:x.erreur,()=>{}));throw new Error(q??"reseau")}const m=d;if(!m||"erreur"in m)throw new Error((m==null?void 0:m.erreur)??"reseau");return m},n=new Map,i=async u=>{var m;const d=n.get(u);if(d&&Date.now()-d.quand<18e4)return d.l;const h=await qb(await a(u));return"carte"in h||(h.lien=Il(h.lien),(m=h.photos)!=null&&m.length&&(await Cr()).photosALire(h)&&(window.dispatchEvent(new Event("nidoo-lit-photos")),h.surPhotos=await Rt().then(g=>g.lirePhotosLien(h.photos)).catch(()=>[]))),n.size>5&&n.delete(n.keys().next().value),n.set(u,{quand:Date.now(),l:h}),h};qn=s,s.auth.onAuthStateChange((u,d)=>{d!=null&&d.refresh_token?Kv(d.refresh_token):u==="SIGNED_OUT"&&Fa()});const o=tb(async(u,d)=>{const{data:h,error:m}=await s.storage.from(u).createSignedUrls(d,sl*86400);if(m)throw new Error(m.message);return(h??[]).flatMap(g=>g.path&&g.signedUrl?[{path:g.path,signedUrl:g.signedUrl}]:[])},void 0,(sl-1)*864e5,{lire:async()=>{var u;return p?((u=await Ll("liens",p))==null?void 0:u.valeur)??null:null},ecrire:u=>{if(!p)return;window.clearTimeout(ks);const d=p;ks=window.setTimeout(()=>void Bl("liens",d,u),2e3)}}),l=async(u,d,h)=>{const{enHls:m,publierHls:g}=await vt(async()=>{const{enHls:D,publierHls:B}=await import("./teleHls-B7DZ8tDP.js");return{enHls:D,publierHls:B}},__vite__mapDeps([17,4,5]),import.meta.url),_=await m(d),q=[],x=async()=>{q.length&&await s.storage.from("dossiers").remove(q).catch(()=>{})};try{return{url:await g(_,{poser:async(B,$,O)=>{if(h!=null&&h.aborted)throw new Error("ANNULEE");E(await s.storage.from("dossiers").upload(`${u}-${B}`,$,{contentType:O})),q.push(`${u}-${B}`)},signer:async B=>{if(h!=null&&h.aborted)throw new Error("ANNULEE");const{data:$,error:O}=await s.storage.from("dossiers").createSignedUrls(B.map(F=>`${u}-${F}`),3*3600),M=F=>{var V;return(V=$==null?void 0:$.find(G=>G.path===`${u}-${F}`))==null?void 0:V.signedUrl};if(O||B.some(F=>!M(F)))throw new Error((O==null?void 0:O.message)??"LIEN_TELE");return new Map(B.map(F=>[F,M(F)]))}}),retirer:x}}catch(D){throw await x(),D}},c=async u=>{var m,g;const[d,h]=await Promise.all([s.from("folder_items").select("id").or(`image_path.eq.${u},media_path.eq.${u}`).limit(1),s.from("folders").select("id").eq("cover_path",u).limit(1)]);!d.error&&!h.error&&!((m=d.data)!=null&&m.length)&&!((g=h.data)!=null&&g.length)&&await s.storage.from("dossiers").remove([u])};let p="",f="",v=null;const b=async()=>{f&&await s.rpc("enregistrer_langue",{p_jeton:f,p_langue:Hc()}).then(()=>{},()=>{})},w=new Map,y=async u=>{const d=os();if(w.get(u)===d)return s.from("mot_langues").select("langue").eq("family_id",u).maybeSingle();const h=await s.rpc("mot_ma_langue",{p_family:u,p_langue:d});return h.error||w.set(u,d),h};vi(()=>{for(const u of I.values())u()});const j=new Map,C=async(u,d)=>{let h=await s.from("drawings").select("photo_path, vignette_path").in(u,d);return h.error&&Ke(h.error)&&(h=await s.from("drawings").select("photo_path").in(u,d)),[...new Set((E(h)??[]).flatMap(m=>[m.photo_path,m.vignette_path]).filter(m=>!!m))]};let A=null,k=0;const N=new Map,I=new Map,U=new Map,H=new Set,te=u=>{const d=I.get(u);if(!d||U.has(u)||A!==!0)return;const h=s.channel(`famille:${u}:endroits`);h.on("postgres_changes",{event:"*",schema:"public",table:"endroits",filter:`family_id=eq.${u}`},d),h.subscribe(),U.set(u,h)},ee=new Map,ne=new Map,we=u=>{const d=I.get(u);if(!d||ne.has(u)||Ar!==!0)return;const h=s.channel(`famille:${u}:coeurs`);h.on("postgres_changes",{event:"*",schema:"public",table:"answer_hearts",filter:`family_id=eq.${u}`},d),h.subscribe(),ne.set(u,h)},de=async(u,d)=>{const h=La(u);if(d.error)return d.error.message!==il&&jt(d.error)&&(A=!1,k=Date.now()),A!==!1?{endroits:N.get(u)??h,endroitsPartages:A!==null||!h.length}:{endroits:h,endroitsPartages:!1};A=!0,te(u);let m=d.data??[];if(h.length){const g=h.filter(_=>!wi(_.nom,m));if(!g.length||H.has(u))m=[...m,...g];else{H.add(u);try{const _=await s.from("endroits").insert(g.map(q=>({family_id:u,nom:q.nom,adresse:q.adresse,lat:q.lat,lon:q.lon,rayon_m:q.rayon_m,telephone:q.telephone??null}))).select(nl);_.error?m=[...m,...g]:m=[...m,..._.data??[]],_.error||As(u,[])}finally{H.delete(u)}}g.length||As(u,[])}return N.set(u,m),{endroits:m,endroitsPartages:!0}},le=new Map,he=new Map,Se=new Map,ve=(u,d)=>{d&&(he.has(u)||he.set(u,new Set),he.get(u).add(d));let h=le.get(u);return h||(h=s.realtime.setAuth().then(()=>new Promise((m,g)=>{const _=s.channel(`nidoo:famille:${u}`,{config:{private:!0,broadcast:{self:!1}}});_.on("broadcast",{event:"invite"},q=>{var x;return(x=he.get(u))==null?void 0:x.forEach(D=>D(q))}),_.on("broadcast",{event:"ecrit"},q=>{var D;const x=q.payload;x!=null&&x.m&&((D=Se.get(u))==null||D.forEach(B=>B(x)))}),_.subscribe(q=>{q==="SUBSCRIBED"?m(_):(q==="CHANNEL_ERROR"||q==="TIMED_OUT")&&(le.delete(u),g(new Error("RESEAU")))})})),le.set(u,h)),h};return{mode:"supabase",async enviesLieux(u){const{data:d,error:h}=await s.from("envies_lieux").select("*").eq("family_id",u).order("created_at",{ascending:!1});if(h)throw new Error(h.message);return d??[]},async ajouterEnvieLieu(u,d){const{data:h,error:m}=await s.from("envies_lieux").insert({family_id:u,...d}).select("*").single();if(m)throw new Error(m.message);return h},async modifierEnvieLieu(u,d,h){const{error:m}=await s.from("envies_lieux").update(h).eq("family_id",u).eq("id",d);if(m)throw new Error(m.message)},async envieLieuAussi(u,d,h){const{error:m}=await s.rpc("envie_lieu_aussi",{p_id:d,p_oui:h});if(m)throw new Error(m.message)},async reagirEnvieLieu(u,d,h){const{error:m}=await s.rpc("envie_lieu_reagir",{p_id:d,p_emoji:h});if(m)throw new Error(m.message)},async retirerEnvieLieu(u,d){const{error:h}=await s.from("envies_lieux").delete().eq("family_id",u).eq("id",d);if(h)throw new Error(h.message)},async lireEnvie(u){var _;const d=Pi(u);if(d)return(await vt(async()=>{const{envieDeLAgenda:q}=await import("./envie-DGCUW81Q.js");return{envieDeLAgenda:q}},__vite__mapDeps([14,8,3,4,5,6,1]),import.meta.url)).envieDeLAgenda(d);const[h,{envieDe:m}]=await Promise.all([i(u),Cr()]),g=m(h);return{...g,titre:ys(g.titre),adresse:ys(g.adresse),liste:(_=g.liste)==null?void 0:_.map(q=>({...q,titre:ys(q.titre),adresse:ys(q.adresse)}))}},async chercherArticle(u){var g,_;if(/^2(?:\d{7}|\d{11,12})$/.test(u))return null;const{data:d,error:h}=await s.functions.invoke("chercher-prix",{body:{code:u}});if(h){const q=await((_=(g=h.context)==null?void 0:g.json)==null?void 0:_.call(g).then(x=>x==null?void 0:x.erreur,()=>{}));throw new Error(q??"reseau")}const m=d;if(!m||m.erreur!==void 0)throw new Error((m==null?void 0:m.erreur)??"reseau");return m.nom?{nom:m.nom.replace(/^[A-ZÀ-Ý][A-ZÀ-Ý&' -]+\s(?:SA\/NV|SAS|SA|SARL|GMBH|LTD|INC|NV|BV|SPA)\s+(?=\S)/,""),prix:m.prix??"",marchand:m.marchand??"",image:m.image??null}:null},async lireEvenement(u){const d=Pi(u);if(d)return(await vt(async()=>{const{avecGenre:g}=await import("./evenement-CmsA-_bl.js");return{avecGenre:g}},__vite__mapDeps([10,1,3,4,5,6,8,11]),import.meta.url)).avecGenre(d);const[h,{evenementDe:m}]=await Promise.all([i(u),Cr()]);return m(h)},async lireEvenementDocument(u){return(await Rt()).lireEvenementIci(u)},async lireEnvieDocument(u){return(await Rt()).lireEnvieIci(u)},async envies(u){var g,_;const[d,h,m]=await Promise.all([s.from("gift_wishes").select("*").eq("family_id",u).order("created_at",{ascending:!1}),s.from("gift_reservations").select("wish_id,family_id,member_id,a_plusieurs").eq("family_id",u),s.from("gift_lists").select("*").eq("family_id",u)]);if(d.error||h.error)throw new Error(((g=d.error)==null?void 0:g.message)??((_=h.error)==null?void 0:_.message));return{wishes:d.data??[],reservations:h.data??[],listes:m.error?[]:m.data??[]}},async ajouterEnvie(u,d){const{data:h,error:m}=await s.from("gift_wishes").insert({family_id:u,...d}).select("id").single();if(m)throw new Error(m.message);return h.id},async modifierEnvie(u,d,h){const{error:m}=await s.from("gift_wishes").update(h).eq("family_id",u).eq("id",d);if(m)throw new Error(m.message)},async retirerEnvie(u,d){const{error:h}=await s.from("gift_wishes").delete().eq("family_id",u).eq("id",d);if(h)throw new Error(h.message)},async ecrireListeEnvie(u,d,h,m){var x;const g=()=>s.from("gift_lists");if(!m){const{error:D}=await g().delete().eq("family_id",u).eq("owner_id",d).eq("cle",h);if(D)throw new Error(D.message);return}const _=await g().update({masquee:m.masquee}).eq("family_id",u).eq("owner_id",d).eq("cle",h).select("cle");if(_.error)throw new Error(_.error.message);if((x=_.data)!=null&&x.length)return;const{error:q}=await g().insert({family_id:u,owner_id:d,cle:h,masquee:m.masquee});if((q==null?void 0:q.code)==="23505")return void await g().update({masquee:m.masquee}).eq("family_id",u).eq("owner_id",d).eq("cle",h);if(q)throw new Error(q.message)},async liensEvenements(u){const{data:d,error:h}=await s.from("gift_lists").select("owner_id,cle,event_id").eq("family_id",u).not("event_id","is",null);if((h==null?void 0:h.code)==="42703"||(h==null?void 0:h.code)==="PGRST204")return null;if(h)throw new Error(h.message);return d??[]},async lierListe(u,d,h,m){var x;const g=()=>s.from("gift_lists").update({event_id:m}).eq("family_id",u).eq("owner_id",d).eq("cle",h).select("cle"),_=await g();if(_.error)throw new Error(_.error.message);if((x=_.data)!=null&&x.length||!m)return;const{error:q}=await s.from("gift_lists").insert({family_id:u,owner_id:d,cle:h,masquee:!1,event_id:m});if((q==null?void 0:q.code)==="23505")return void E(await g());if(q)throw new Error(q.message)},async reserverEnvie(u,d,h,m,g=!1){const{error:_}=m!=="retirer"?g?await s.from("gift_reservations").update({a_plusieurs:m==="plusieurs"}).eq("family_id",u).eq("wish_id",d).eq("member_id",h):await s.from("gift_reservations").insert({family_id:u,wish_id:d,member_id:h,a_plusieurs:m==="plusieurs"}):await s.from("gift_reservations").delete().eq("family_id",u).eq("wish_id",d).eq("member_id",h);if(_)throw new Error(_.code==="23505"?"Ce cadeau vient d’être réservé.":_.message)},async lireLien(u,d){const[h,{lectureDe:m}]=await Promise.all([i(u),Cr()]);return cb(m(h,d))},async lireRecette(u,d){if(!u&&d)return{recette:(await Rt()).lireRecetteTexte(d),image:null,lien:""};const[h,{recetteDe:m,VOIR_LA_VIDEO:g}]=await Promise.all([i(u),Cr()]);return{recette:await ub(m(h,d),g),image:"carte"in h?null:h.image,lien:"carte"in h?u:h.lien}},async lireRecetteDocument(u){return(await Rt()).lireRecetteIci(u)},async recettesAjoutees(u){const{data:d,error:h}=await s.from("recettes_ajoutees").select("*").eq("family_id",u).order("created_at",{ascending:!1});if(h)throw new Error(h.message);return d??[]},async garderRecette(u,d){const{data:h,error:m}=await s.from("recettes_ajoutees").insert({family_id:u,...d}).select("*").single();if(m)throw new Error(m.message);return h},async corrigerRecette(u,d,h){const{error:m}=await s.from("recettes_ajoutees").update({recette:h}).eq("family_id",u).eq("id",d);if(m)throw new Error(m.message)},async retirerRecette(u,d){const{error:h}=await s.from("recettes_ajoutees").delete().eq("family_id",u).eq("id",d);if(h)throw new Error(h.message)},async lirePhoto(u){return(await Rt()).lirePhotoIci(u)},async apercuLien(u){var g,_;const{data:d,error:h}=await s.functions.invoke("lire-lien",{body:{url:u,mode:"apercu"}});if(h){const q=await((_=(g=h.context)==null?void 0:g.json)==null?void 0:_.call(g).then(x=>x==null?void 0:x.erreur,()=>{}));throw new Error(q??"reseau")}const m=d;if(!m||m.erreur!==void 0)throw new Error((m==null?void 0:m.erreur)??"reseau");if(/^(?:connexion|se connecter|log ?in|sign in)\b/i.test(m.titre??"")&&/\/(?:accounts\/)?(?:login|connexion)/.test(m.lien??""))throw new Error("page");return m},async abonnementsCours(u){const{data:d,error:h}=await s.from("cours_enfants").select("*").eq("family_id",u).not("ical_nom","is",null);if(h)throw new Error(h.message);return{enfants:d??[]}},async cours(u){var M;const d=new Date(Date.now()-6912e5).toISOString(),h=new Date(Date.now()+22*864e5).toISOString(),[m,g,_,q,x,D,B,$]=await Promise.all([s.from("cours").select("id, family_id, member_id, jour, debut, fin, titre, salle, semaine, preparatifs").eq("family_id",u),s.from("cours_seances").select("*").eq("family_id",u).gte("fin",d).lt("debut",h).order("debut").limit(2e3),s.from("cours_enfants").select("*").eq("family_id",u),s.from("cours_prets").select("member_id, jour, libelle, par").eq("family_id",u).gte("jour",d.slice(0,10)),s.from("cours_reglages").select("zone").eq("family_id",u).maybeSingle(),s.from("cours_partages").select("member_id, mode, avec").eq("family_id",u).maybeSingle(),s.from("cours_exceptions").select("cours_id, member_id, jour, annule, debut, fin, titre, salle, preparatifs").eq("family_id",u).gte("jour",d.slice(0,10)),s.from("calendriers_ecole").select("member_id, pays, region, etablissement, debut, jours, periodes, ecartes, lu_at, maj_at").eq("family_id",u)]),O=m.error??g.error??_.error??q.error??x.error??(D.error&&!jt(D.error)?D.error:null)??(B.error&&!jt(B.error)?B.error:null)??($.error&&!jt($.error)?$.error:null);if(O)throw new Error(O.message);return{cours:(m.data??[]).map(F=>({...F,debut:Ne(F.debut),fin:Ne(F.fin)})),seances:g.data??[],enfants:_.data??[],prets:q.data??[],zone:((M=x.data)==null?void 0:M.zone)??null,partage:D.error?null:D.data??null,exceptions:B.error?[]:(B.data??[]).map(F=>({...F,debut:F.debut?Ne(F.debut):null,fin:F.fin?Ne(F.fin):null})),...$.error?{}:{calendriers:$.data??[]}}},async ajouterCours(u,d){if(!d.length)return;const{error:h}=await s.from("cours").insert(d.map(m=>({...m,family_id:u})));if(h)throw new Error(h.message)},async modifierCours(u,d,h){const{error:m}=await s.from("cours").update(h).eq("family_id",u).eq("id",d);if(m)throw new Error(m.message)},async retirerCours(u,d){if(!d.length)return;const{error:h}=await s.from("cours").delete().eq("family_id",u).in("id",d);if(h)throw new Error(h.message)},async changerCoursCeJour(u,d){const{error:h}=await s.from("cours_exceptions").upsert({...d,family_id:u,maj_le:new Date().toISOString()},{onConflict:"cours_id,jour"});if(h)throw new Error(h.message)},async retablirCoursCeJour(u,d,h){const{error:m}=await s.from("cours_exceptions").delete().eq("family_id",u).eq("cours_id",d).eq("jour",h);if(m)throw new Error(m.message)},async reglerSemaineA(u,d,h){const{error:m}=await s.from("cours_enfants").upsert({member_id:d,family_id:u,semaine_a:h},{onConflict:"member_id"});if(m)throw new Error(m.message)},async cocherPret(u,d,h,m,g){var x;const _=g?((x=(await s.from("members").select("id").eq("family_id",u).eq("user_id",p).maybeSingle()).data)==null?void 0:x.id)??null:null,{error:q}=g?await s.from("cours_prets").upsert({family_id:u,member_id:d,jour:h,libelle:m,par:_},{onConflict:"member_id,jour,libelle",ignoreDuplicates:!0}):await s.from("cours_prets").delete().eq("family_id",u).eq("member_id",d).eq("jour",h).eq("libelle",m);if(q)throw new Error(q.message)},async reglerZone(u,d){const{error:h}=await s.from("cours_reglages").upsert({family_id:u,zone:d},{onConflict:"family_id"});if(h)throw new Error(h.message)},async reglerCalendrier(u,d,h,m){return E(await s.rpc("regler_calendrier_ecole",{p_membre:d,p_x:h,p_vu:m}))},async reglerPartageCours(u,{mode:d,avec:h}){var _;const m=(_=(await s.from("members").select("id").eq("family_id",u).eq("user_id",p).maybeSingle()).data)==null?void 0:_.id;if(!m)throw new Error("PAS_MEMBRE");const{error:g}=await s.from("cours_partages").upsert({member_id:m,family_id:u,mode:d,avec:d==="selection"?h.filter(q=>q!==m):[],maj_le:new Date().toISOString()},{onConflict:"member_id"});if(g)throw new Error(g.message)},async lireEmploiDuTemps(u){return(await Rt()).lireEmploiIci(u)},async synchroniserCours(u,d,h={}){var q,x;const{data:m,error:g}=await s.functions.invoke("sync-ical",{body:{famille:u,membre:d,auto:h.auto,url:h.url,ics:h.ics,nom:h.nom,fuseau:Vc()??bi()??void 0,oublier:h.oublier}});if(g){const D=await((x=(q=g.context)==null?void 0:q.json)==null?void 0:x.call(q).then(B=>B==null?void 0:B.erreur,()=>{}));throw new Error(D??"reseau")}const _=m;if(!(_!=null&&_.ok))throw new Error((_==null?void 0:_.erreur)??"reseau");if(h.ics!==void 0&&typeof _.nb!="number")throw new Error("reseau")},async historiqueNuits(u,d,h,m){const g=[];for(;;){const{data:x,error:D}=await s.from("nuit_reveils").select("id, family_id, bebe_id, member_id, kind, cote, at, commentaire, ml").eq("family_id",u).eq("bebe_id",d).gte("at",h).lt("at",m).order("at").order("id").range(g.length,g.length+399);if(D)throw D;if(g.push(...x),x.length<400)break}if(Er===!1)return{reveils:g};const{data:_,error:q}=await s.from("nuit_changements").select("id, bebe_id, par, at, avant, apres").eq("family_id",u).eq("bebe_id",d).gte("at",h).order("at",{ascending:!1}).limit(30);if(q)throw q;return{reveils:g,changements:_}},async nuits(u){var D,B;const d=new Date(Date.now()-6912e5).toISOString(),h=Er!==!1,[m,g,_,q]=await Promise.all([s.from("nuits").select("*").eq("family_id",u),s.from("nuit_reveils").select("id, family_id, bebe_id, member_id, kind, cote, at, commentaire, ml").eq("family_id",u).gte("at",d).order("at",{ascending:!1}).limit(400),h?s.rpc("nuits_prises",{p_family:u}):null,h?s.from("nuit_changements").select("id, bebe_id, par, at, avant, apres").eq("family_id",u).order("at",{ascending:!1}).limit(30):null]);if(m.error&&jt(m.error))return null;if(m.error||g.error)throw new Error(((D=m.error)==null?void 0:D.message)??((B=g.error)==null?void 0:B.message));if(_!=null&&_.error&&!sr(_.error))throw new Error(_.error.message);return _&&(Er=!_.error),{reglages:(m.data??[]).map(({updated_at:$,...O})=>O),reveils:g.data??[],prises:(_==null?void 0:_.data)??[],changements:(q==null?void 0:q.data)??[],trace:!!Er}},async reglerNuits(u,d){const{fuseau:h,...m}=d,{error:g}=await s.from("nuits").upsert({...m,...Er?{fuseau:h??null}:{},family_id:u,updated_at:new Date().toISOString()},{onConflict:"bebe_id"});if(g)throw new Error(g.message)},async noterReveil(u,d){const{error:h}=await s.from("nuit_reveils").insert({...d,family_id:u});if(h)throw new Error(h.message)},async retirerReveil(u,d){const{error:h}=await s.from("nuit_reveils").delete().eq("family_id",u).eq("id",d);if(h)throw new Error(h.message)},async deuxMaisons(u){if(Ts&&Date.now()-Ts<10*6e4)return null;const{data:d,error:h}=await s.rpc("mes_deux_maisons",{p_family:u});if(h&&sr(h))return Ts=Date.now(),null;if(h)throw new Error(h.message);return Ts=0,d??[]},async relierEnfant(u,d,h,m,g){return E(await s.rpc("relier_enfant",{p_enfant:d,p_moi:h,p_autre:m,p_lien:g??null}))},async deuxAgir(u,d,h,m={}){E(await s.rpc("deux_agir",{p_enfant:u,p_action:h,p_x:m}))},async deuxHistorique(u){const{data:d,error:h}=await s.rpc("deux_historique",{p_enfant:u});if(h&&sr(h))return null;if(h)throw new Error(h.message);return d},async deuxDocument(u,d,h){const{data:m,error:g}=await s.rpc("deux_document",{p_enfant:u,p_du:d,p_au:h});if(g&&sr(g))return null;if(g)throw new Error(g.message);return m},async deuxCopies(){const{data:u,error:d}=await s.rpc("mes_copies_deux");if(d&&sr(d))return[];if(d)throw new Error(d.message);return u??[]},async effacerCopieDeux(u){E(await s.rpc("effacer_copie_deux",{p_id:u}))},async deuxApercu(u){return E(await s.rpc("deux_apercu",{p_jeton:u}))??null},async deuxRejoindre(u,d,h){return E(await s.rpc("deux_rejoindre",{p_jeton:u,p_family:d,p_enfants:h}))},async cuisine(u){const{data:d,error:h}=await s.from("cuisine").select("prefs").eq("family_id",u).maybeSingle();if(h)throw new Error(h.message);return(d==null?void 0:d.prefs)??null},async garderCuisine(u,d){const{error:h}=await s.from("cuisine").upsert({family_id:u,prefs:d,updated_at:new Date().toISOString()});if(h)throw new Error(h.message)},ecouterCuisine(u,d){const h=s.channel(`cuisine:${u}:${ke()}`);return h.on("postgres_changes",{event:"*",schema:"public",table:"cuisine",filter:`family_id=eq.${u}`},()=>d()),h.subscribe(),()=>void s.removeChannel(h)},async allergies(u){const{data:d,error:h}=await s.rpc("lire_allergies",{p_family:u});if((h==null?void 0:h.code)==="PGRST202")return[];if(h)throw new Error(h.message);return d??[]},async garderAllergies(u,d){E(await s.rpc("garder_allergies",{p_membre:u,p_statut:d.statut,p_liste:d.liste,p_consigne:d.consigne,p_prevenir:d.prevenir,p_visibilite:d.acces.visibilite,p_visible_par:d.acces.visible_par}))},async effacerAllergies(u){E(await s.rpc("effacer_allergies",{p_membre:u}))},async habitudes(u){const{data:d,error:h}=await s.rpc("lire_habitudes",{p_family:u});if((h==null?void 0:h.code)==="PGRST202")return[];if(h)throw new Error(h.message);return d??[]},async garderHabitudes(u,d,h){E(await s.rpc("garder_habitudes",{p_membre:u,p_liste:d,p_visibilite:h.visibilite,p_visible_par:h.visible_par}))},async partages(u){return E(await s.rpc("mes_partages",{p_family:u}))??[]},async partagerFiche(u,d,h){return E(await s.rpc("partager_fiche",{p_id:u,p_membre:d,p_x:h}))},async retirerPartage(u){E(await s.rpc("retirer_partage",{p_id:u}))},async suspendrePartage(u,d){E(await s.rpc("suspendre_partage",{p_id:u,p_oui:d}))},async historiquePartage(u){return E(await s.rpc("historique_partage",{p_id:u}))??[]},async partagesVus(u,d){E(await s.rpc("partages_vus",{p_membre:u,p_correction:d??null}))},async menus(u,d,h){const{data:m,error:g}=await s.from("menus").select("*").eq("family_id",u).gte("jour",d).lte("jour",h).order("jour").order("ordre");if(g)throw new Error(g.message);return m??[]},async poserMenus(u,d){if(!d.length)return;const{error:h}=await s.from("menus").insert(d.map(({created_at:m,...g})=>({...g,family_id:u})));if(h)throw new Error(h.message)},async changerMenu(u,d,h){const{error:m}=await s.from("menus").update(h).eq("family_id",u).eq("id",d);if(m)throw new Error(m.message)},async retirerMenus(u,d){if(!d.length)return;const{error:h}=await s.from("menus").delete().eq("family_id",u).in("id",d);if(h)throw new Error(h.message)},ecouterMenus(u,d){const h=s.channel(`menus:${u}:${ke()}`);return h.on("postgres_changes",{event:"*",schema:"public",table:"menus",filter:`family_id=eq.${u}`},()=>d()),h.subscribe(),()=>void s.removeChannel(h)},async budget(u,d){return E(await s.rpc("lire_budgets",{p_family:u,p_depuis:d}))},async noterDepense(u,d){E(await s.rpc("noter_depense",{p_family:u,p_id:d.id,p_ou:d.ou,p_total:d.total,p_jour:d.jour,p_poste:d.poste,p_articles:d.articles,p_prive:d.prive,p_mensuel:d.mensuel,p_enveloppe:d.enveloppe??null}))},async retirerDepense(u,d,h=!1){E(await s.rpc("retirer_depense",{p_id:d,p_suite:h}))},async reglerRepere(u,d){E(await s.rpc("regler_repere",{p_family:u,p_repere:d}))},async reglerAccesBudget(u,d){E(await s.rpc("regler_acces_budget",{p_family:u,p_visibilite:d.visibilite,p_visible_par:d.visible_par}))},async garderEnveloppe(u,d){var h,m;E(await s.rpc("garder_enveloppe",{p_family:u,p_id:d.id,p_nom:d.nom,p_image:d.image,p_montant:d.montant,p_mensuel:d.mensuel,p_visibilite:((h=d.acces)==null?void 0:h.visibilite)??null,p_visible_par:((m=d.acces)==null?void 0:m.visible_par)??null}))},async rangerEnveloppe(u,d,h){E(await s.rpc("ranger_enveloppe",{p_id:d,p_ranger:h}))},async supprimerEnveloppe(u,d){E(await s.rpc("supprimer_enveloppe",{p_id:d}))},ecouterBudget(u,d){const h=s.channel(`budget:${u}:${ke()}`);for(const m of["budgets","enveloppes"])h.on("postgres_changes",{event:"*",schema:"public",table:m,filter:`family_id=eq.${u}`},()=>d());return h.subscribe(),()=>void s.removeChannel(h)},ecouterNuits(u,d){const h=s.channel(`nuits:${u}`);for(const m of["nuits","nuit_reveils"])h.on("postgres_changes",{event:"*",schema:"public",table:m,filter:`family_id=eq.${u}`},()=>d());return h.subscribe(),()=>void s.removeChannel(h)},async start(){var g,_,q,x;const{data:u}=await s.auth.getSession();if(u.session)return p=u.session.user.id,p;let d=!1;try{d=!!((g=JSON.parse(localStorage.getItem("nidoo.auth")??"null"))!=null&&g.refresh_token)}catch{}if(d)throw new Error("Failed to fetch (session)");const h=await Jv();if(h){const D=await s.auth.refreshSession({refresh_token:h});if(D.data.session)return p=D.data.session.user.id,p;const B=((_=D.error)==null?void 0:_.status)??0;if(B<400||B===429||B>=500)throw new Error("Failed to fetch (session)");Fa()}const m=await s.auth.signInAnonymously();if(m.error||!m.data.user)throw new Error(/anonymous/i.test(((q=m.error)==null?void 0:q.message)??"")?"ANONYME_DESACTIVE":((x=m.error)==null?void 0:x.message)??"NON_CONNECTE");return p=m.data.user.id,p},async circles(){const u=E(await s.from("members").select("*").eq("user_id",p).order("joined_at"));if(!u.length)return[];const d=E(await s.from("families").select("*").in("id",u.map(h=>h.family_id)));return u.map(h=>({me:h,family:d.find(m=>m.id===h.family_id)})).filter(h=>!!h.family)},async createFamily(u){return E(await s.rpc(u.compagnon?"create_family_with_pet":"create_family",{...u.compagnon?{p_species:u.compagnon.species,p_pet_name:u.compagnon.name}:{},p_name:u.name,p_house_type:u.houseType,p_display_name:u.displayName,p_avatar:u.avatar,p_color:u.color}))},async apercuInvitation(u){return E(await s.rpc("apercu_invitation",{p_code:u}))},async joinFamily(u){t.clear();const d=E(await s.rpc("join_family",{p_code:u.code,p_display_name:u.displayName,p_avatar:u.avatar,p_color:u.color}));if(!d)throw new Error("CODE_INCONNU");return d},async myRequests(){const u=E(await s.rpc("my_requests"))??[];if(u.some(d=>!t.has(d.id))){const{data:d}=await s.from("join_requests").select("id, display_name, avatar, color").in("id",u.map(h=>h.id));for(const{id:h,...m}of d??[])t.set(h,m)}return u.map(d=>({...d,moi:t.get(d.id)}))},async cancelRequest(u){E(await s.from("join_requests").delete().eq("id",u))},async previentAcceptation(){const{data:u,error:d}=await s.rpc("previent_acceptation");return d||typeof u!="boolean"?null:await r()?{inscrit:u}:null},async rappelerDemande(u){if(!await r())return null;const{data:d,error:h}=await s.rpc("rappeler_demande",{p_request:u});if((h==null?void 0:h.code)==="PGRST202")return null;const m=E({data:d,error:h});return m==="envoye"?"envoye":m==="trop_tot"?"trop-tot":null},async answerRequest(u,d){E(await s.rpc("answer_request",{p_request:u,p_accept:d}))},async refuserEtProteger(u,d){return E(await s.rpc("refuser_et_proteger",{p_request:u,p_bloquer:d.bloquer,p_nouveau_code:d.nouveauCode}))??null},async personnesBloquees(u){return E(await s.from("personnes_bloquees").select("id, display_name, avatar, color, bloque_par, created_at").eq("family_id",u).order("created_at",{ascending:!1}))??[]},async debloquerPersonne(u){E(await s.rpc("debloquer_personne",{p_id:u}))},async historiqueDemandes(u){return E(await s.from("demandes_historique").select("id, display_name, avatar, color, issue, repondu_par, repondu_le").eq("family_id",u).order("repondu_le",{ascending:!1}).limit(100))??[]},async reglerAcces(u,d){E(await s.rpc("regler_acces",{p_family:u,p_invite:d.qui_invite??null,p_accepte:d.qui_accepte??null,p_proches:d.invitation_proches??null}))},async claimWeekly(u){return E(await s.rpc("claim_weekly",{p_family:u}))},async renewInvite(u){E(await s.rpc("renew_invite",{p_family:u}))},async setRole(u,d){E(await s.rpc("set_member_role",{p_member:u,p_role:d}))},async addChild(u,d){E(await s.rpc("add_child",{p_family:u,p_name:d.displayName,p_avatar:d.avatar,p_color:d.color}))},async removeMember(u){E(await s.rpc("remove_member",{p_member:u}))},async retirerEtBloquer(u,d){return E(await s.rpc("retirer_et_bloquer",{p_member:u,p_nouveau_code:d}))??null},async load(u){const d=Promise.all([jb(),Pb(),Sb(),Cb(),Eb(),kb()]);d.catch(()=>{}),Date.now()-(ee.get(u)??0)>15*6e4&&(ee.set(u,Date.now()),await s.rpc("check_cabane",{p_family:u}).then(()=>{},()=>{}));const h=new Date(Date.now()-14*864e5).toISOString(),m=new Date(Date.now()-7*864e5).toISOString(),[g,_,q,x,D,B,$,O,M,F,V,G,J,W,oe,re,pe,be,L,X,me,ue,ae,fe,ut,Ze,Ge,je,et]=await Promise.all([s.from("families").select("*").eq("id",u).single(),s.from("members").select("*").eq("family_id",u).order("joined_at"),s.from("join_requests").select("*").eq("family_id",u).eq("status","attente").order("created_at"),s.rpc("weekly_challenge",{p_family:u}),s.from("moments").select("*").eq("family_id",u).order("created_at",{ascending:!1}).limit(200),s.from("poll_votes").select("moment_id, member_id, family_id, option_index, choix").eq("family_id",u),s.from("folders").select("*").eq("family_id",u).order("created_at"),s.from("folder_members").select("folder_id, member_id").eq("family_id",u),s.from("folder_items").select("*").eq("family_id",u).order("created_at").limit(2e3),s.from("reactions").select("moment_id, member_id, emoji").eq("family_id",u),s.from("thoughts").select("*").eq("family_id",u).gte("created_at",h).order("created_at",{ascending:!1}).limit(80),s.from("drawings").select("id, family_id, from_member, to_member, created_at, photo_path").eq("family_id",u).order("created_at",{ascending:!1}).limit(30),s.from("events").select("*").eq("family_id",u).order("starts_at"),s.from("list_items").select("*").eq("family_id",u).order("created_at"),s.from("daily_answers").select("id, member_id, day, question_key, answer, photo_path, created_at").eq("family_id",u).eq("day",fa()),s.from("house_items").select("item_key, unlocked_at").eq("family_id",u),s.from("star_log").select("id, member_id, reason, amount, created_at").eq("family_id",u).order("created_at",{ascending:!1}).limit(120),s.from("house_care").select("item_key, day, member_id, created_at").eq("family_id",u).gte("day",_i(6)),s.from("pets").select("species, name, love, outfit, bed, adopted_at, collection").eq("family_id",u),s.from("family_stock").select("item_key, qty").eq("family_id",u),s.from("shop_items").select("item_key").eq("family_id",u),s.from("games").select("*").eq("family_id",u).or(`status.eq.en_cours,updated_at.gt."${m}"`).order("updated_at",{ascending:!1}).limit(40),s.from("parties").select("*").eq("family_id",u).or(`status.eq.en_cours,updated_at.gt."${m}"`).order("updated_at",{ascending:!1}).limit(40),s.from("mot_maison").select("day, mots, motifs, auteurs, trouve, etoiles, solution, reprise, langue").eq("family_id",u).gte("day",_i(2)).order("day",{ascending:!1}).limit(4),y(u),s.from("app_flags").select("key, enabled, starts_at, ends_at"),s.from("advent_doors").select("year, day, opened_by, opened_at").eq("family_id",u),s.from("positions").select("member_id").eq("family_id",u),A===!1&&Date.now()-k<15*6e4?Promise.resolve({data:null,error:{message:il}}):s.from("endroits").select(nl).eq("family_id",u).order("created_at")]),De=(E(L)??[])[0]??null,tt=E(_),ze=tt.find(R=>R.user_id===p);if(!ze)throw new Error("PAS_MEMBRE");const Ht=tt.length>0&&"telephone"in tt[0],Et=Rb(ze.id);Et!==null&&(Ht?(await s.from("members").update({telephone:Et||null}).eq("id",ze.id)).error||(ze.telephone=Et||null,Ba(ze.id,null)):ze.telephone=Et||null);const xt=E(D),Gt=E(oe)??[],pa=[],kt=R=>{pa.push(R())};kt(async()=>{if(Gt.length&&(Ar!==!1||Date.now()-ll>15*6e4)){const R=await s.from("answer_hearts").select("answer_id, member_id").in("answer_id",Gt.map(Z=>Z.id));if(R.error)jt(R.error)&&(Ar=!1,ll=Date.now());else{Ar=!0;for(const Z of Gt)Z.coeurs=R.data.filter(se=>se.answer_id===Z.id).map(se=>se.member_id);we(u)}}});const ui=[...xt.flatMap(Ma),...Gt.map(R=>R.photo_path)].filter(R=>!!R);ui.length&&kt(async()=>{var Z;const R=await o("moments",ui);for(const se of xt)se.image_url=se.image_path?R.get(se.image_path)??null:null,se.audio_url=se.audio_path?R.get(se.audio_path)??null:null,se.video_url=se.video_path?R.get(se.video_path)??null:null,se.poster_url=se.poster_path?R.get(se.poster_path)??null:null,(Z=se.photos)!=null&&Z.length&&(se.photo_urls=se.photos.map(qt=>R.get(qt)??null));for(const se of Gt)se.photo_url=se.photo_path?R.get(se.photo_path)??null:null});const At=E($)??[],Qt=E(M)??[],ci=[...new Set([...Qt.flatMap(R=>[R.image_path,R.media_path]),...At.map(R=>R.cover_path)].filter(R=>!!R))];ci.length&&kt(async()=>{const R=await o("dossiers",ci);for(const Z of Qt)Z.image_url=Z.image_path?R.get(Z.image_path)??null:null,Z.media_url=Z.media_path?R.get(Z.media_path)??null:null;for(const Z of At)Z.cover_url=Z.cover_path?R.get(Z.cover_path)??null:null});const di=E(V)??[];kt(async()=>{const R=await Zv(),Z=di.filter(qt=>!qt.seen_at&&R.has(qt.id));if(!Z.length)return;const se=new Date().toISOString();for(const qt of Z)qt.seen_at=se;s.from("thoughts").update({seen_at:se}).in("id",Z.map(qt=>qt.id)).then(()=>{},()=>{})});const ps=E(G)??[],pi=ps.filter(R=>!j.has(R.id)).map(R=>R.id);pi.length&&kt(async()=>{for(const R of E(await s.from("drawings").select("id, data").in("id",pi)))j.set(R.id,R.data)});const hi=ps.map(R=>R.photo_path).filter(R=>!!R);hi.length&&kt(async()=>{const R=await o("instants",hi);for(const Z of ps)Z.photo_url=Z.photo_path?R.get(Z.photo_path)??null:null});const Ec=(E(ue)??[]).filter(Np),ha=ae.data??[],mi=[...new Set(ha.flatMap(R=>R.kind==="annee"?R.state.photos:[]))];mi.length&&kt(async()=>{const R=await o("jeux",mi);for(const Z of ha)Z.kind==="annee"&&(Z.photos=Z.state.photos.map(se=>R.get(se)??null))});const fi=de(u,et);pa.push(fi),await Promise.all(pa);const[xc,kc,Ac,Tc,Rc,Oc]=await d,Dc=!1,dt=R=>!!R.deleted_at,Wt=dt,gi=new Set(At.filter(R=>!dt(R)&&!At.some(Z=>Z.id===R.root_id&&dt(Z))).map(R=>R.id)),Fc=R=>{const Z=Qt.filter(se=>!dt(se)&&(se.folder_id===R||se.root_id===R));return{photos:Z.filter(se=>se.kind==="photo").length,videos:Z.filter(se=>se.kind==="video").length,notes:Z.filter(se=>se.kind==="note"||se.kind==="dessin").length}},Mc={moments:xt.filter(R=>dt(R)&&!Wt(R)),folders:At.filter(R=>dt(R)&&!Wt(R)).map(R=>({...R,contenu:Fc(R.id)})),folderItems:Qt.filter(R=>dt(R)&&!Wt(R))};if(Oc){const R={moments:xt.filter(Wt),folders:At.filter(Wt),folderItems:Qt.filter(Wt)};(R.moments.length||R.folders.length||R.folderItems.length)&&(async()=>{for(const Z of R.moments)await this.deleteMoment(Z).catch(()=>{});for(const Z of R.folderItems)await this.deleteFolderItem(Z).catch(()=>{});for(const Z of R.folders)await this.deleteFolder(Z).catch(()=>{})})()}return{family:E(g),me:ze,members:tt,requests:E(q)??[],weekly:(()=>{const R=E(x);return{counts:{...ph(),...R==null?void 0:R.counts},claimed:(R==null?void 0:R.claimed)??null}})(),moments:xt.filter(R=>!dt(R)),pollVotes:E(B)??[],folders:At.filter(R=>gi.has(R.id)),folderMembers:E(O)??[],folderItems:Qt.filter(R=>!dt(R)&&gi.has(R.folder_id)),reactions:E(F)??[],thoughts:di,drawings:ps.filter(R=>j.has(R.id)).map(R=>({...R,data:j.get(R.id)})),events:(E(J)??[]).filter(R=>Hd(R,ze.id)).map(Uc),items:E(W)??[],answers:Gt,...Ar?{reponsesVivantes:!0}:{},houseItems:E(re).map(R=>R.item_key),houseSince:{...Object.fromEntries(E(re).map(R=>[R.item_key,R.unlocked_at])),...De?{compagnon:De.adopted_at}:{}},pet:De,stock:Object.fromEntries((E(X)??[]).map(R=>[R.item_key,R.qty])),owned:(E(me)??[]).map(R=>R.item_key),starLog:E(pe)??[],cares:E(be)??[],games:Ec,parties:$p(ha),mot:(fe.data??[]).find(R=>{var Z;return R.day===su(new Date,((Z=g.data)==null?void 0:Z.fuseau)??"Europe/Paris")})??null,motLangue:ut.data??null,flags:Object.fromEntries((Ze.data??[]).map(({key:R,...Z})=>[R,Z])),advent:Ge.data??[],positions:je.data??[],commentaires:xc,videos:kc,photos:Ac,defiHorsFil:Tc,modifiables:Rc,corbeille:Dc,jetes:Mc,...await fi,numerosPartages:Ht}},subscribe(u,d){const h=s.channel(`famille:${u}`);for(const _ of["members","join_requests","weekly_rewards","moments","poll_votes","folders","folder_members","folder_items","reactions","thoughts","drawings","events","list_items","daily_answers","house_items","house_care","pets","family_stock","shop_items","games","parties","mot_maison","mot_langues","advent_doors","positions"])h.on("postgres_changes",{event:"*",schema:"public",table:_,filter:`family_id=eq.${u}`},d);h.on("postgres_changes",{event:"UPDATE",schema:"public",table:"families",filter:`id=eq.${u}`},d);let m=!1,g;return h.subscribe(_=>{m||(_==="SUBSCRIBED"?(clearInterval(g),g=void 0,d()):g===void 0&&(g=setInterval(()=>{!m&&!document.hidden&&navigator.onLine&&d()},3e4)))}),I.set(u,d),te(u),()=>{m=!0,clearInterval(g),s.removeChannel(h),I.delete(u);const _=U.get(u);U.delete(u),_&&s.removeChannel(_);const q=ne.get(u);ne.delete(u),q&&s.removeChannel(q)}},async soiree(u,d,h,m,g,_){return E(await s.rpc("soiree",{p_famille:u,p_jeu:d,p_action:h,p_id:m??null,p_manche:g??null,p_valeur:_??null}))},suivreSoiree(u,d){const h=s.channel(`soiree-${u}`).on("postgres_changes",{event:"UPDATE",schema:"public",table:"soirees",filter:`id=eq.${u}`},d).subscribe(m=>{m==="SUBSCRIBED"&&d()});return()=>{s.removeChannel(h)}},async inviterJeu(u,d,h,m){return E(await s.rpc("inviter_jeu",{p_family:u,p_jeu:d,p_nom:h.slice(0,80),p_a:m}))??0},async invitationJeu(u){return E(await s.rpc("mes_invitations_jeu",{p_family:u}))},async soireesActives(u){const{data:d}=await s.from("soirees").select("jeu, joueurs").eq("family_id",u).gt("maj",new Date(Date.now()-9e5).toISOString());return(d??[]).filter(h=>{var m;return(m=h.joueurs)==null?void 0:m.length})},async startGame(u,d,h){return E(await s.rpc("start_game",{p_family:u,p_kind:h,p_opponent:d,p_photos:null}))},async playGame(u,d){E(await s.rpc("play_game",{p_game:u.id,p_move:d}))},async quitGame(u){E(await s.rpc("quit_game",{p_game:u}))},async startPartie(u,d,h,m={},g){const _=[];try{for(const x of g??[]){const D=`${u}/${ke()}.jpg`;E(await s.storage.from("jeux").upload(D,await ma(x,900,.82),{contentType:"image/jpeg"})),_.push(D)}const q=d==="annee"?{...m,photos:_}:m;return E(await s.rpc("start_partie",{p_family:u,p_kind:d,p_players:h,p_setup:q}))}catch(q){throw _.length&&await s.storage.from("jeux").remove(_),q}},async actPartie(u,d){return E(await s.rpc("act_partie",{p_partie:u.id,p_action:d}))??{}},async secretPartie(u){return E(await s.rpc("secret_partie",{p_partie:u.id}))??{}},async quitPartie(u){E(await s.rpc("quit_partie",{p_partie:u}))},async motProposer(u,d,h,m){return E(await s.rpc("mot_proposer",{p_family:u,p_mot:d,p_rang:h,p_langue:m}))},async etoileDuJour(u){return E(await s.rpc("etoile_du_jour",{p_family:u}))},async porteRecords(u,d){const h=E(await s.from("porte_records").select("niveau, etoiles, temps").eq("family_id",u).eq("member_id",d));return Object.fromEntries(h.map(m=>[m.niveau,{e:m.etoiles,t:Number(m.temps)}]))},async arreterPosition(u){E(await s.rpc("position_arreter",{p_family:u}))},async enregistrerEndroit(u,d){var q;const h=id(d.nom);if(!h)throw new Error("ENDROIT_NOM");const m={nom:h,adresse:((q=d.adresse)==null?void 0:q.trim().slice(0,200))||null,lat:Math.round(d.lat*1e5)/1e5,lon:Math.round(d.lon*1e5)/1e5,rayon_m:d.rayon_m??od,telephone:Ha(d.telephone)},g=La(u),_=d.id?g.findIndex(x=>x.id===d.id):-1;if(A!==!1&&_<0){const x=d.id?await s.from("endroits").update(m).eq("id",d.id):await s.from("endroits").insert({family_id:u,...m});if(!x.error)return;if(!jt(x.error))throw new Error(x.error.message);A=!1}if(wi(h,g,d.id))throw new Error("ENDROIT_EXISTE");if(_>=0)g[_]={...g[_],...m};else{if(g.length>=ld)throw new Error("ENDROITS_COMPLET");g.push({id:ke(),family_id:u,...m,created_at:new Date().toISOString()})}As(u,g)},async supprimerEndroit(u,d){const h=La(u);if(h.some(m=>m.id===d))return As(u,h.filter(m=>m.id!==d));A!==!1&&E(await s.from("endroits").delete().eq("id",d))},async widgetCle(u){return E(await s.rpc("widget_cle",{p_family:u}))??""},async widgetFuseau(u,d){E(await s.rpc("widget_fuseau",{p_family:u,p_fuseau:d}))},async porteFini(u,d,h,m){return E(await s.rpc("porte_fini",{p_family:u,p_niveau:d,p_etoiles:h,p_temps:Math.round(m*10)/10}))},async inviteLive(u,d,h,m,g){const _=ke();if(await(await ve(u)).send({type:"broadcast",event:"invite",payload:{session:_,from:d,to:h,at:Date.now(),...m?{jeu:m}:{},...g?{salle:g}:{}}})!=="ok")throw new Error("RESEAU");return _},onLiveInvite(u,d,h){let m=null,g=!1;const _=q=>{const x=q.payload;(x==null?void 0:x.to)===d&&Date.now()-x.at<12e4&&h(x)};return ve(u,_).then(q=>{g||(m=q)}).catch(()=>{}),()=>{var q;g=!0,m&&((q=he.get(u))==null||q.delete(_))}},joinLive(u,d,h,m){const g=s.channel(`nidoo:dessin:${u}:${d}`,{config:{private:!0,broadcast:{self:!1}}});g.on("broadcast",{event:"live"},x=>m(x.payload));let _=!1;const q=[];return s.realtime.setAuth().then(()=>g.subscribe(x=>{if(x==="SUBSCRIBED"){_=!0;for(const D of q.splice(0))g.send({type:"broadcast",event:"live",payload:D})}})),{send(x){_?g.send({type:"broadcast",event:"live",payload:x}):q.push(x)},leave(){setTimeout(()=>void s.removeChannel(g),300)}}},async mesHumeurs(u,d,h){return E(await s.from("humeurs_privees").select("jour,humeur,note").eq("membre",u).gte("jour",d).lt("jour",h))??[]},async humeurPassee(u,d,h,m){if(d>=fa())throw new Error("HUMEUR_DATE");E(h?await s.from("humeurs_privees").upsert({membre:u,jour:d,humeur:h,note:m}):await s.from("humeurs_privees").delete().eq("membre",u).eq("jour",d))},async setMood(u,d,h,m){if(m){E(await s.rpc("partager_mon_humeur",{p_membre:u,p_jour:m,p_humeur:d,p_note:h}));return}if(!E(await s.from("members").update({mood:d,mood_note:d?h:null}).eq("id",u).select("id").maybeSingle()))throw new Error("HUMEUR_NON_ENREGISTREE")},async updateMember(u,d){E(await s.from("members").update(d).eq("id",u))},async enregistrerNumero(u,d){const h=Ha(d),m=await s.from("members").update({telephone:h}).eq("id",u);if(!m.error)return Ba(u,null);if(!Ke(m.error))throw new Error(m.error.message);Ba(u,h)},async naissanceGardee(){var h,m;const{data:u}=await s.auth.getUser(),d=(m=(h=u.user)==null?void 0:h.user_metadata)==null?void 0:m.naissance;return typeof d=="string"&&/^\d{2}-\d{2}$/.test(d)?d:null},async garderNaissance(u){const d=await s.auth.updateUser({data:{naissance:u}});if(d.error)throw new Error(d.error.message)},async reglerDevise(u,d,{detectee:h=!1,de:m,taux:g,rond:_=!1}={}){E(await s.rpc("regler_devise",{p_family:u,p_devise:d,p_detectee:h,p_de:m??null,p_taux:g??null,p_rond:_}))},async reglerFuseau(u,d,h=!1,m=null){E(await s.rpc("regler_fuseau",{p_family:u,p_fuseau:d,p_detecte:h,p_avant:m}))},async updateFamily(u,d){E(await s.from("families").update(d).eq("id",u))},async leave(u){E(await s.from("members").delete().eq("id",u))},async deleteAccount(){try{const d=E(await s.from("members").select("id").eq("user_id",p)).map(h=>h.id);if(d.length){const m=E(await s.from("moments").select("*").in("member_id",d)).flatMap(Ma);for(let _=0;_<m.length;_+=100)await s.storage.from("moments").remove(m.slice(_,_+100));const g=await C("from_member",d);for(let _=0;_<g.length;_+=100)await s.storage.from("instants").remove(g.slice(_,_+100))}}catch{}const u=await s.rpc("delete_my_account");if(u.error)throw new Error(u.error.message);await s.auth.signOut().catch(()=>{}),window.clearTimeout(ks),await Wa(),aa()},async attachHouseMemory(u,d,h){const m=`${u}/${h.id}.jpg`,g=await s.storage.from("moments").upload(m,h.blob,{contentType:"image/jpeg"});if(g.error)throw new Error(g.error.message);const _=await s.rpc("accrocher_souvenir_maison",{p_family:u,p_member:d,p_id:h.id,p_image:m,p_partager:h.partager,p_attendu:h.attendu,p_places:h.places});if(_.error)throw/^(P0001|22|23|42)/.test(_.error.code??"")&&await s.storage.from("moments").remove([m]).catch(()=>{}),new Error(_.error.message)},async postMoment(u,d,h){var $,O,M;let m=null;if(h.blob){m=`${u}/${ke()}.jpg`;const F=await s.storage.from("moments").upload(m,h.blob,{contentType:"image/jpeg"});if(F.error)throw new Error(F.error.message)}let g=[];if(h.blob&&(($=h.photos)!=null&&$.length)){const F=await Promise.all(h.photos.slice(0,9).map(async G=>{var oe;const J=`${u}/${ke()}.jpg`,W=await s.storage.from("moments").upload(J,G,{contentType:"image/jpeg"});return{chemin:J,ok:!W.error,message:(oe=W.error)==null?void 0:oe.message}}));g=F.filter(G=>G.ok).map(G=>G.chemin);const V=F.find(G=>!G.ok);if(V)throw await s.storage.from("moments").remove([...m?[m]:[],...g]).catch(()=>{}),new Error(V.message??"ENVOI_PHOTOS")}let _=null;if(h.audio){const F=h.audio.blob.type.split(";")[0]||"audio/mp4",V=F.includes("webm")?"webm":F.includes("ogg")?"ogg":F.includes("mpeg")?"mp3":F.includes("aac")?"aac":"m4a";_=`${u}/${ke()}.${V}`;const G=await s.storage.from("moments").upload(_,h.audio.blob,{contentType:F});if(G.error)throw new Error(G.error.message)}let q=null,x=null;if(h.video){const F=h.video.blob.type.split(";")[0]||"video/mp4";q=`${u}/${ke()}.${F.includes("quicktime")?"mov":F.includes("webm")?"webm":"mp4"}`;const V=await s.storage.from("moments").upload(q,h.video.blob,{contentType:F});if(V.error)throw new Error(V.error.message);h.video.affiche&&(x=`${u}/${ke()}.jpg`,(await s.storage.from("moments").upload(x,h.video.affiche,{contentType:"image/jpeg"})).error&&(x=null))}const D=h.replyTo&&h.vise&&h.vise!==h.replyTo&&await xb()?h.vise:null,B=await s.from("moments").insert({family_id:u,member_id:d,image_path:m,body:((O=h.body)==null?void 0:O.trim())||null,challenge:h.challenge??null,audio_path:_,duree:h.audio?Math.max(1,Math.min(300,Math.round(h.audio.duree))):h.video?Math.max(1,Math.min(300,Math.round(h.video.duree))):null,ondes:h.audio?h.audio.ondes.slice(0,64):null,sticker:((M=h.sticker)==null?void 0:M.slice(0,60))||null,poll_options:h.pollOptions??null,...h.replyTo?{reply_to:h.replyTo}:{},...D?{vise:D}:{},...h.apercuLienMasque?{apercu_lien_masque:h.apercuLienMasque}:{},...h.apercuLien?{apercu_lien:h.apercuLien}:{},...q?{video_path:q,poster_path:x}:{},...g.length?{photos:g}:{},...h.horsFil&&h.challenge?{hors_fil:!0}:{},...h.widget&&m?{widget:!0}:{}});if(B.error){const F=[m,_,q,x,...g].filter(V=>!!V);throw F.length&&await s.storage.from("moments").remove(F).catch(()=>{}),new Error(B.error.message)}},async votePoll(u,d,h){var _;const m=((_=u.poll_options)==null?void 0:_.length)??0,g=typeof h=="number"?[h]:h;if(!m||g.some(q=>!(q>=0&&q<m)))throw new Error("SONDAGE_INVALIDE");if(!g.length)return void E(await s.from("poll_votes").update({choix:[]}).eq("moment_id",u.id).eq("member_id",d));E(await s.from("poll_votes").upsert({moment_id:u.id,family_id:u.family_id,member_id:d,option_index:g[0],...typeof h=="number"?{}:{choix:h}},{onConflict:"moment_id,member_id"}))},ecrit(u,d,h){ve(u).then(m=>m.send({type:"broadcast",event:"ecrit",payload:{m:d,quoi:h}})).catch(()=>{})},onEcrit(u,d,h){Se.has(u)||Se.set(u,new Set);const m=g=>g.m!==d&&h(g);return Se.get(u).add(m),ve(u).catch(()=>{}),()=>{var g;return void((g=Se.get(u))==null?void 0:g.delete(m))}},async jeter(u,d){E(await s.rpc("corbeille_jeter",{p_table:u,p_id:d}))},async restaurer(u,d){E(await s.rpc("corbeille_restaurer",{p_table:u,p_id:d}))},async modifierCommentaire(u,d){E(await s.rpc("commentaire_modifier",{p_id:u.id,p_body:d.trim().slice(0,1e3)}))},async deleteMoment(u){const d=Ma(u);d.length&&await s.storage.from("moments").remove(d),E(await s.from("moments").delete().eq("id",u.id))},async createFolder(u,d){if(d.parentId)throw new Error("Les dossiers imbriqués ne sont plus disponibles.");return E(await s.rpc("create_folder",{p_family:u,p_name:d.name.trim(),p_parent:d.parentId??null,p_members:d.memberIds??[],...d.reserve?{p_reserve:!0}:{}}))},async renameFolder(u,d){E(await s.from("folders").update({name:d.trim()}).eq("id",u))},async decrireAlbum(u,d){E(await s.from("folders").update({description:d}).eq("id",u))},async albumsDecrits(){const{error:u}=await s.from("folders").select("description").limit(1);return!u},async setFolderCover(u,d){let h=null;if(d&&"blob"in d){h=`${u.root_id}/couverture-${ke()}.jpg`;const m=await s.storage.from("dossiers").upload(h,d.blob,{contentType:"image/jpeg"});if(m.error)throw new Error(m.error.message)}else d&&(h=d.path);E(await s.from("folders").update({cover_path:h}).eq("id",u.id)),u.cover_path&&u.cover_path!==h&&u.cover_path.includes("/couverture-")&&await s.storage.from("dossiers").remove([u.cover_path])},async lierAlbum(u,d){const h=E(await s.from("folders").update({event_id:d}).eq("id",u).select("id"));if(!(h!=null&&h.length))throw new Error("PAS_ADMIN")},async reglerAccesAlbum(u,d){E(await s.rpc("regler_acces_album",{p_folder:u,p_reserve:d.reserve,p_members:d.memberIds}))},async albumsPrives(){const{error:u}=await s.from("folders").select("reserve").limit(1);return!u},async setFolderMembers(u,d){E(await s.rpc("set_folder_members",{p_folder:u,p_members:d}))},async leaveFolder(u,d){E(await s.from("folder_members").delete().eq("folder_id",u).eq("member_id",d))},async deleteFolder(u){const d=E(await s.from("folders").select("id, parent_id, cover_path").eq("root_id",u.root_id))??[],h=new Set([u.id]);for(let q=!0;q;){q=!1;for(const x of d)x.parent_id&&h.has(x.parent_id)&&!h.has(x.id)&&(h.add(x.id),q=!0)}const m=E(await s.from("folder_items").select("image_path,media_path").in("folder_id",[...h]))??[],g=d.filter(q=>{var x;return h.has(q.id)&&((x=q.cover_path)==null?void 0:x.includes("/couverture-"))}).map(q=>q.cover_path);E(await s.from("folders").delete().eq("id",u.id));const _=[...m.flatMap(q=>[q.image_path,q.media_path]),...g].filter(q=>!!q);_.length&&await s.storage.from("dossiers").remove(_)},async lienTele(u,d,h){var B,$,O;const m=Li("video",d),g=`${u.root_id}/tele-${ke()}`,_=`${g}.${m.extension}`,{data:q}=await s.storage.from("dossiers").list(u.root_id,{search:"tele-",limit:100}),x=(q??[]).filter(M=>M.name.startsWith("tele-")&&Date.now()-Date.parse(M.created_at??"")>3*36e5).map(M=>`${u.root_id}/${M.name}`);if(x.length&&await s.storage.from("dossiers").remove(x).catch(()=>{}),(B=h==null?void 0:h.signal)!=null&&B.aborted)return null;if(h!=null&&h.hls){const M=await l(g,d,h.signal).catch(()=>null);if(M)return{...M,hls:!0}}if(($=h==null?void 0:h.signal)!=null&&$.aborted)return null;E(await s.storage.from("dossiers").upload(_,d,{contentType:m.mime}));const D=async()=>void await s.storage.from("dossiers").remove([_]).catch(()=>{});try{if((O=h==null?void 0:h.signal)!=null&&O.aborted)throw new Error("ANNULEE");const{data:M,error:F}=await s.storage.from("dossiers").createSignedUrl(_,3*3600);if(F||!(M!=null&&M.signedUrl))throw new Error((F==null?void 0:F.message)??"LIEN_TELE");return{url:M.signedUrl,hls:!1,retirer:D}}catch(M){throw await D(),M}},async addFolderItem(u,d,h){var g,_;let m=null;if(h.blob){const q=Li(h.kind,h.blob);m=`${u.root_id}/${ke()}.${q.extension}`,E(await s.storage.from("dossiers").upload(m,h.blob,{contentType:q.mime}))}try{return E(await s.from("folder_items").insert({folder_id:u.id,author_id:d,kind:h.kind,title:((g=h.title)==null?void 0:g.trim())||null,body:((_=h.body)==null?void 0:_.trim())||null,image_path:h.kind==="photo"||h.kind==="dessin"?m:null,media_path:h.kind==="audio"||h.kind==="video"?m:null,source_moment_id:h.sourceMomentId??null}).select("id").single()).id}catch(q){throw m&&await s.storage.from("dossiers").remove([m]),q}},async updateFolderItem(u,d){var h,m;E(await s.from("folder_items").update({title:((h=d.title)==null?void 0:h.trim())||null,body:((m=d.body)==null?void 0:m.trim())||null}).eq("id",u).eq("kind","note").select("id").single())},async deleteFolderItem(u){E(await s.from("folder_items").delete().eq("id",u.id)),u.image_path&&await c(u.image_path),u.media_path&&await c(u.media_path)},async react(u,d,h){E(h?await s.from("reactions").upsert({moment_id:u.id,member_id:d,family_id:u.family_id,emoji:h},{onConflict:"moment_id,member_id"}):await s.from("reactions").delete().eq("moment_id",u.id).eq("member_id",d))},async sendThought(u,d,h,m,g,_){E(await s.from("thoughts").insert({family_id:u,from_member:d,to_member:h,kind:m,message:(g==null?void 0:g.trim())||null,..._===void 0?{}:{scene:_}}))},async sendThoughts(u,d,h,m,g,_){if(!h.length)return[];const q=(g==null?void 0:g.trim())||null;return(E(await s.from("thoughts").insert(h.map(D=>({family_id:u,from_member:d,to_member:D,kind:m,message:q,scene:(_==null?void 0:_[D])??null}))).select("id"))??[]).map(D=>D.id)},async markSeen(u){u.length&&E(await s.from("thoughts").update({seen_at:new Date().toISOString()}).in("id",u))},async sendDrawing(u,d,h,m,g){const _=s.storage.from("instants"),q=[],x=async J=>{const W=`${u}/${ke()}.jpg`;return E(await _.upload(W,J,{contentType:"image/jpeg"})),q.push(W),W},D=Date.now()-ol>15*6e4,[B,$]=await Promise.allSettled([g?x(g):null,D?vt(async()=>{const{estNue:J,vignetteDe:W}=await import("./vignette-dWm_TpMg.js");return{estNue:J,vignetteDe:W}},__vite__mapDeps([18,19,4,5,6,3,12]),import.meta.url).then(({estNue:J,vignetteDe:W})=>g&&J(m)?null:W(m,g??null).then(oe=>oe?x(oe):null)):null]);if(B.status==="rejected")throw q.length&&await _.remove(q).catch(()=>{}),B.reason;const O=B.value,F=D&&$.status==="fulfilled"&&!$.value&&O&&(await vt(async()=>{const{estNue:J}=await import("./vignette-dWm_TpMg.js");return{estNue:J}},__vite__mapDeps([18,19,4,5,6,3,12]),import.meta.url)).estNue(m)?O:$.status==="fulfilled"?$.value:null,V={family_id:u,from_member:d,to_member:h,data:m,photo_path:O};let G=await s.from("drawings").insert({...V,...D?{vignette_path:F}:{}});D&&G.error&&Ke(G.error)&&(ol=Date.now(),F&&F!==O&&await _.remove([F]).catch(()=>{}),G=await s.from("drawings").insert(V)),G.error&&q.length&&await _.remove(q),E(G)},async deleteDrawing(u){const d=await C("id",[u]);E(await s.from("drawings").delete().eq("id",u)),d.length&&await s.storage.from("instants").remove(d),j.delete(u)},async addEvent(u,d,{fuseau:h,...m}){var x;const g=m.all_day?null:h??bi(),_={family_id:u,created_by:d,...m,...g&&!xr?{fuseau:g}:{}};let q=await s.from("events").insert(_).select("id").single();return q.error&&_.fuseau&&Ke(q.error)&&(xr=!0,delete _.fuseau,q=await s.from("events").insert(_).select("id").single()),rl(q.error)&&(q=await s.from("events").insert({..._,kind:el(_.kind)}).select("id").single()),E(q),(x=q.data)==null?void 0:x.id},async billets(u,d){const{data:h,error:m}=await s.from("evenement_billets").select("*").eq("family_id",u).eq("event_id",d).order("created_at");if(m)throw new Error(m.message);const g=h??[],_=await o("billets",g.map(q=>q.chemin)).catch(()=>new Map);return g.map(q=>({...q,url:_.get(q.chemin)??null}))},async billetsDeLaMaison(u){const{data:d,error:h}=await s.from("evenement_billets").select("event_id, type, nom").eq("family_id",u);if(h)throw new Error(h.message);return d??[]},async ajouterBillet(u,d,h,m){const g=m.type==="application/pdf"?"pdf":m.type==="image/png"?"png":m.type==="image/webp"?"webp":"jpg",_=`${u}/${h}/${crypto.randomUUID()}.${g}`,q=await s.storage.from("billets").upload(_,m.blob,{contentType:m.type});if(q.error)throw new Error(q.error.message);const{data:x,error:D}=await s.from("evenement_billets").insert({family_id:u,event_id:h,chemin:_,type:m.type,nom:m.nom.slice(0,120),ajoute_par:d}).select("*").single();if(D)throw await s.storage.from("billets").remove([_]).catch(()=>{}),new Error(D.message);const B=await o("billets",[_]).catch(()=>new Map);return{...x,url:B.get(_)??null}},async retirerBillet(u,d){await s.storage.from("billets").remove([d.chemin]);const{error:h}=await s.from("evenement_billets").delete().eq("family_id",u).eq("id",d.id);if(h)throw new Error(h.message)},async reglerAccesEvenement(u,d){const h=await s.rpc("regler_acces_evenement",{p_event:u,p_visibilite:d.visibilite,p_visible_par:d.visible_par});E(h);const m=h.data??{};return{preparatifs_detaches:m.preparatifs_detaches??0,liens_retires:m.liens_retires??0}},async updateEvent(u,d){const h=g=>{var _,q,x;return s.from("events").update({...d.title!==void 0?{title:d.title.trim().slice(0,60)}:{},...d.kind!==void 0?{kind:d.kind}:{},...d.sticker!==void 0?{sticker:d.sticker}:{},...d.starts_at!==void 0?{starts_at:d.starts_at}:{},...d.all_day!==void 0?{all_day:d.all_day}:{},...d.yearly!==void 0?{yearly:d.yearly}:{},...d.weekly!==void 0?{weekly:d.weekly}:{},...d.repete!==void 0?{repete:d.repete}:{},...d.ends_on!==void 0?{ends_on:d.ends_on}:{},...d.description!==void 0?{description:((_=d.description)==null?void 0:_.trim())||null}:{},...d.lieu!==void 0?{lieu:((q=d.lieu)==null?void 0:q.trim().slice(0,200))||null}:{},...d.visio!==void 0?{visio:((x=d.visio)==null?void 0:x.trim().slice(0,500))||null}:{},...d.members?{members:d.members}:{},...d.fuseau!==void 0&&!xr?{fuseau:d.fuseau}:{}}).eq("id",u).select("id")};let m=await h();if(m.error&&d.fuseau!==void 0&&!xr&&Ke(m.error)&&(xr=!0,m=await h()),rl(m.error)&&d.kind&&(m=await h({...d,kind:el(d.kind)})),!m.error&&!(m.data??[]).length)throw new Error("AUTEUR_SEUL");E(m)},async deleteEvent(u){const d=await s.from("events").delete().eq("id",u).select("id");if(!d.error&&!(d.data??[]).length)throw new Error("AUTEUR_SEUL");E(d)},async addItem(u,d,h,m,g,_,q,x,D,B,$,O){var V;const M={...O?{id:O}:{},...$&&x&&h==="tache"&&!kr?{heure:$}:{},...x?{echeance:x}:{},...D&&h==="tache"?{categorie:D}:{},...B&&h==="tache"?{repete:B}:{},family_id:u,created_by:d,kind:h,title:m.trim(),...Tb(g),..._?{event_id:_}:{},...q&&q.visibilite!=="famille"?{visibilite:q.visibilite,visible_par:q.visible_par}:{}},F=await s.from("list_items").insert(M);if(F.error&&M.heure&&Ke(F.error)){kr=!0;const{heure:G,...J}=M;E(await s.from("list_items").insert(J));return}O&&((V=F.error)==null?void 0:V.code)==="23505"||E(F)},async categoriesTaches(u){const{data:d,error:h}=await s.from("categories_taches").select("id, family_id, nom, emoji, created_by, created_at").eq("family_id",u).order("created_at");if(h){if(jt(h))return[];throw new Error(h.message)}return d??[]},async ajouterCategorieTache(u,d,h){const{data:m,error:g}=await s.from("categories_taches").insert({family_id:u,created_by:d,nom:h.nom.trim().slice(0,24),emoji:h.emoji}).select("id, family_id, nom, emoji, created_by, created_at").single();if(g)throw new Error(g.message);return m},async modifierCategorieTache(u,d,h){E(await s.from("categories_taches").update({nom:h.nom.trim().slice(0,24),emoji:h.emoji}).eq("family_id",u).eq("id",d))},async retirerCategorieTache(u,d){E(await s.from("categories_taches").delete().eq("family_id",u).eq("id",d))},async updateTask(u,d){var q;if(!Object.keys(d).length)return;const{heure:h,...m}=d,g=x=>s.from("list_items").update({...m,...x&&h!==void 0?{heure:h}:{},...d.title!==void 0?{title:d.title.trim().slice(0,80)}:{}}).eq("id",u).eq("kind","tache").select("id");let _=await g(!kr);if(_.error&&h!==void 0&&!kr&&Ke(_.error)&&(kr=!0,_=await g(!1)),E(_),!((q=_.data)!=null&&q.length))throw new Error("Cette tâche n’est plus disponible.")},async toggleItem(u,d){var g,_;const h=await s.from("list_items").update({done:!u.done,done_by:u.done?null:d}).eq("id",u.id).eq("done",u.done).select("id");if(E(h),(g=h.data)!=null&&g.length||u.kind!=="tache")return;const m=await s.from("list_items").select("id").eq("id",u.id);if(E(m),!((_=m.data)!=null&&_.length))throw new Error("Cette tâche n’est plus disponible.")},async linkItem(u,d){E(await s.from("list_items").update({event_id:d}).eq("id",u))},async repetitions(){const{error:u}=await s.from("events").select("repete").limit(1);return!u},async tachesRepetees(){const{error:u}=await s.from("list_items").select("repete").limit(1);return!u},async accesTaches(){const{error:u}=await s.from("list_items").select("visibilite").limit(1);return!u},async lienTaches(){const{error:u}=await s.from("list_items").select("event_id").limit(1);return!u},async renameItem(u,d){E(await s.from("list_items").update({title:d.trim().slice(0,80)}).eq("id",u))},async deleteItem(u){var h;const d=await s.from("list_items").delete().eq("id",u).select("id");return E(d),!!((h=d.data)!=null&&h.length)},async answer(u,d,h,m,g){let _=null;g&&(_=`${u}/${ke()}.jpg`,E(await s.storage.from("moments").upload(_,await ma(g,1400,.82),{contentType:"image/jpeg"}))),E(await s.from("daily_answers").insert({family_id:u,member_id:d,question_key:h,answer:m.trim(),photo_path:_,day:fa()}))},async enregistrerAppareil(u){f=u,await s.rpc("enregistrer_appareil",{p_jeton:u}),v??(v=vi(()=>void b())),b(),eb(d=>void s.rpc("enregistrer_direct",{p_jeton:u,p_direct:d}).then(()=>{},()=>{}))},async reglagesNotifications(){var _,q,x,D,B,$,O,M,F,V;let u=await s.from("reglages_notifications").select("taches, reponses, gestes, demandes, maisons, nuits, relais, jeux, mot, cours").maybeSingle();const d=!!u.error&&Ke(u.error);d&&(u=await s.from("reglages_notifications").select("taches, reponses, gestes, demandes, maisons, nuits, relais, jeux, mot").maybeSingle());const h=!!u.error&&Ke(u.error);h&&(u=await s.from("reglages_notifications").select("taches, reponses, gestes, demandes, maisons, nuits, relais").maybeSingle());const m=!!u.error&&Ke(u.error);m&&(u=await s.from("reglages_notifications").select("taches, reponses, gestes, demandes").maybeSingle());const g=!!u.error&&Ke(u.error);return g&&(u=await s.from("reglages_notifications").select("taches, reponses").maybeSingle()),u.error?null:{...d?{}:{cours:((_=u.data)==null?void 0:_.cours)??!0},taches:((q=u.data)==null?void 0:q.taches)??!0,reponses:((x=u.data)==null?void 0:x.reponses)??!0,...g?{}:{gestes:((D=u.data)==null?void 0:D.gestes)??!0,demandes:((B=u.data)==null?void 0:B.demandes)??!0},...m?{}:{maisons:(($=u.data)==null?void 0:$.maisons)??!0,nuits:((O=u.data)==null?void 0:O.nuits)??!0,relais:((M=u.data)==null?void 0:M.relais)??!1},...h?{}:{jeux:((F=u.data)==null?void 0:F.jeux)??!0,mot:((V=u.data)==null?void 0:V.mot)??!0}}},async reglerNotifications(u){E(await s.from("reglages_notifications").upsert({...u},{onConflict:"user_id"}))},async coeurReponse(u,d,h,m){E(m?await s.from("answer_hearts").upsert({answer_id:d.id,member_id:h,family_id:u},{onConflict:"answer_id,member_id",ignoreDuplicates:!0}):await s.from("answer_hearts").delete().eq("answer_id",d.id).eq("member_id",h))},async modifierReponse(u,d,h,m){let g=m==="garder"?d.photo_path??null:null;m instanceof Blob&&(g=`${u}/${ke()}.jpg`,E(await s.storage.from("moments").upload(g,await ma(m,1400,.82),{contentType:"image/jpeg"})));const _=await s.rpc("reponse_modifier",{p_id:d.id,p_answer:h.trim(),p_photo_path:g});if(_.error)throw m instanceof Blob&&g&&await s.storage.from("moments").remove([g]).catch(()=>{}),new Error(_.error.message);d.photo_path&&d.photo_path!==g&&await s.storage.from("moments").remove([d.photo_path]).catch(()=>{})},async supprimerReponse(u){E(await s.rpc("reponse_supprimer",{p_id:u.id})),u.photo_path&&await s.storage.from("moments").remove([u.photo_path]).catch(()=>{})},async care(u,d){return E(await s.rpc("care_item",{p_family:u,p_key:d}))},async buyFood(u){return E(await s.rpc("buy_food",{p_family:u}))},async pet(u,d){return E(await s.rpc("pet_animal",{p_family:u,p_key:d}))},async buyItem(u,d){E(await s.rpc("buy_item",{p_family:u,p_key:d}))},async adoptPet(u,d,h,m){E(await s.rpc("adopt_pet_confirmed",{p_family:u,p_species:d,p_name:h.trim(),p_prix:m??null}))},async dressPet(u,d){E(await s.rpc("dress_pet",{p_family:u,p_outfit:d.outfit??"",p_bed:d.bed??"",p_name:d.name}))},async giveTreat(u){return E(await s.rpc("give_treat",{p_family:u}))},async playPet(u,d){return E(await s.rpc("play_pet",{p_family:u,p_toy:d}))},async brushPet(u){const d=await s.rpc("brush_pet",{p_family:u});return d.error&&sr(d.error)?0:E(d)},async openAdvent(u,d){E(await s.rpc("open_advent_door",{p_family:u,p_day:d}))},async unlock(u,d){E(await s.rpc("unlock_item",{p_family:u,p_key:d}))},async compte(){const{data:u,error:d}=await s.auth.getUser();if(d||!u.user)throw new Error((d==null?void 0:d.message)??"NON_CONNECTE");const h=(u.user.identities??[]).map(m=>m.provider);return{fournisseur:["apple","google"].find(m=>h.includes(m))??null,email:u.user.email||null}},async connecter(u,d){const h=await _b(u);if(!h)return!1;const m=d?await s.auth.linkIdentity(h):await s.auth.signInWithIdToken(h);if(m.error)throw m.error;const g="user"in m.data?m.data.user:null;if(!g)throw new Error("CONNEXION_ECHEC");return p=g.id,!0},async deconnecter(){f&&await s.rpc("oublier_appareil",{p_jeton:f}).then(()=>{},()=>{}),await s.auth.signOut({scope:"local"}),Fa(),window.clearTimeout(ks),await Wa(),aa()}}}class Db{constructor(){this.base=null,this.cle=null,this.liste=[]}relu(e,r=null){return this.liste=e===null||r!==this.cle?[]:this.liste.filter(s=>!s.ecrit),this.base=e,this.cle=r,this.vu()}montrer(e){const r={f:e,ecrit:!1};return this.liste.push(r),{ecrit:()=>{r.ecrit=!0},retirer:()=>(this.liste=this.liste.filter(s=>s!==r),this.vu())}}vu(){return this.base===null?null:this.liste.reduce((e,r)=>r.f(e),this.base)}}function Sn(t,e){if(Object.is(t,e)||typeof t!="object"||typeof e!="object"||!t||!e)return e;if(Array.isArray(e)){if(!Array.isArray(t))return e;const o=p=>p&&typeof p=="object"&&"id"in p?p.id:void 0,l=new Map;for(const p of t){const f=o(p);f!==void 0&&l.set(f,p)}const c=e.map((p,f)=>{const v=o(p);return Sn(v===void 0?t[f]:l.get(v),p)});return c.length===t.length&&c.every((p,f)=>Object.is(p,t[f]))?t:c}if(Array.isArray(t)||Object.getPrototypeOf(e)!==Object.prototype||Object.getPrototypeOf(t)!==Object.prototype)return e;const r=t,s=e,a={},n=Object.keys(s);let i=n.length===Object.keys(r).length;for(const o of n)a[o]=Sn(r[o],s[o]),(!Object.is(a[o],r[o])||!(o in r))&&(i=!1);return i?r:a}const zs={nom:"Bambou",species:"panda",outfit:null};let Cn=zs;function Fb(t){var r,s;if(!t){Cn=zs;return}Cn={nom:((r=t.name)==null?void 0:r.trim())||((s=Gc.find(a=>a.key===t.species))==null?void 0:s.prenom)||zs.nom,species:t.species||zs.species,outfit:t.outfit??null}}const b1=()=>Cn,ic="nidoo.nuits.",Mb=(t,e)=>`${ic}${t}|${e}`;function Lb(t){try{const e=new Set(t.map(r=>Mb(r.family.id,r.me.id)));for(const r of Object.keys(localStorage))r.startsWith(ic)&&!e.has(r)&&localStorage.removeItem(r)}catch{}}const oc="nidoo.deux.",lc="nidoo.attente-deux.",Bb=(t,e)=>`${oc}${t}|${e}`,Nb=(t,e)=>`${lc}${t}|${e}`;function Ib(t){try{const e=new Set(t.flatMap(r=>[Bb(r.family.id,r.me.id),Nb(r.family.id,r.me.id)]));for(const r of Object.keys(localStorage))(r.startsWith(oc)||r.startsWith(lc))&&!e.has(r)&&localStorage.removeItem(r)}catch{}}const En=["nidoo.naissance","nidoo.naissance.profil","nidoo.urgences.contacts"],xn="nidoo.perso.compte",Na="nidoo.perso.coffre.";function $b(t){try{const e=localStorage.getItem(xn);if(e===t)return!1;if(e){const r={};for(const a of En){const n=localStorage.getItem(a);n!==null&&(r[a]=n),localStorage.removeItem(a)}Object.keys(r).length&&localStorage.setItem(Na+e,JSON.stringify(r));const s=JSON.parse(localStorage.getItem(Na+t)??"{}");for(const a of En)typeof(s==null?void 0:s[a])=="string"&&localStorage.setItem(a,s[a]);localStorage.removeItem(Na+t)}return localStorage.setItem(xn,t),!!e}catch{return!1}}function y1(){try{for(const t of[...En,xn])localStorage.removeItem(t)}catch{}}const zb=1200,Ub=15e3,ul=[8e3,2e4,6e4];let or={fraiche:!1,lente:!1,echec:!1};const kn=new Set;function Tr(t){const e={...or,...t};if(!(e.fraiche===or.fraiche&&e.lente===or.lente&&e.echec===or.echec)){or=e;for(const r of kn)r()}}let Rs=0,Ia=0,$a=[],cl;async function uc(t,e){clearTimeout(cl);const r=++Rs;$a.forEach(clearTimeout),$a=[setTimeout(()=>Tr({lente:!0}),zb),setTimeout(()=>Tr({echec:!0,lente:!1}),Ub)];try{if(await t(),r!==Rs)return;Ia=0,Tr({fraiche:!0,echec:!1})}catch(s){throw r!==Rs||(Tr({echec:!0}),e()&&Ia<ul.length&&(cl=setTimeout(()=>void uc(t,e).catch(()=>{}),ul[Ia++]))),s}finally{r===Rs&&($a.forEach(clearTimeout),Tr({lente:!1}))}}const Vb=t=>(kn.add(t),()=>void kn.delete(t)),w1=()=>S.useSyncExternalStore(Vb,()=>or),cc="nidoo.urgences.contacts",na=5,_1=["Parent","Enfant","Conjoint(e)","Frère ou sœur","Grand-parent","Ami(e)","Voisin(e)","Collègue","Autre"];function Hb(){try{const t=JSON.parse(localStorage.getItem(cc)??"[]");return Array.isArray(t)?t.filter(e=>!!e&&typeof e.id=="string"&&typeof e.nom=="string"&&typeof e.numero=="string"&&(e.lien===void 0||typeof e.lien=="string")).slice(0,na):[]}catch{return[]}}function q1(t){try{localStorage.setItem(cc,JSON.stringify(t.slice(0,na)))}catch{}}function j1(t,e,r){const{lien:s,...a}=e,n={...a,nom:e.nom.trim().slice(0,40),numero:Ha(e.numero)??"",...s!=null&&s.trim()?{lien:s.trim().slice(0,30)}:{}},i=t.filter(l=>l.id!==e.id),o=t.findIndex(l=>l.id===e.id);return r?[n,...i].slice(0,na):o===0&&i.length?[i[0],n,...i.slice(1)]:o>=0?[...i.slice(0,o),n,...i.slice(o)]:[...i,n].slice(0,na)}const P1=(t,e)=>t.filter(r=>r.id!==e),Gb=(t,e,r)=>t.find(s=>s.id!==r&&Kc(s.numero,e))??null,Qb=t=>{const e=Qc(t);return!!(e!=null&&e.startsWith("+"))&&Wc(e)};function S1(t,e,r,s){return t.trim()?e.trim()?Qb(e)?Gb(r,e,s)?"un autre numéro":null:"un numéro complet":"son téléphone":"le nom du contact"}const Wb=t=>t===0?"Contact principal":t===1?"Contact secondaire":"Contact",C1=(t,e)=>[Wb(e),t.lien].filter(Boolean).join(" · "),E1=t=>(t.trim().charAt(0)||"?").toUpperCase();function Kb(t=Hb()){var e,r;(r=qe)==null||r.urgences({principal:((e=t[0])==null?void 0:e.nom)??null}).catch(()=>{})}const dl=!0,Ie=Ob(),Os="nidoo.maison",pl="demarrage",Jb=20*36e5,za=(t,e)=>t===e||JSON.stringify(t)===JSON.stringify(e);let Rr=null;const Ua=t=>{$b(t)&&(aa(),Kb())},dc=S.createContext([]),Yb=()=>S.useContext(dc),pc=S.createContext(null),hc=()=>{const t=S.useContext(pc);if(!t)throw new Error("Store manquant");return t},x1=()=>{const t=hc();if(!t.state)throw new Error("Maison non chargée");return{...t,state:t.state}};function k1({children:t}){const[e,r]=S.useState("loading"),[s,a]=S.useState(null),[n,i]=S.useState([]),[o,l]=S.useState([]),c=S.useRef([]),[p,f]=S.useState(null),[v,b]=S.useState([]),[w,y]=S.useState(0),j=S.useRef(null),C=S.useRef(""),A=S.useRef(void 0),k=S.useRef(null),N=S.useRef(0),I=S.useRef(0),U=S.useRef(0),H=S.useRef(0),te=S.useRef(null),ee=S.useRef(0),ne=S.useRef(new Db),we=S.useCallback(O=>{var F;const M=Sn(k.current,O);k.current!==M&&(k.current=M,Si(M?M.family.devise??va((F=M.me)==null?void 0:F.telephone):null),Jc((M==null?void 0:M.family.fuseau)??null,ee.current>1),f(M))},[]),de=S.useRef(0),le=S.useCallback(O=>{de.current++,we(ne.current.relu(O,(O==null?void 0:O.family.id)??null))},[we]),he=S.useCallback((O,M="ok",F)=>{const V=Date.now()+Math.random();return b(G=>[...G,{id:V,text:O,tone:M,action:F}]),window.setTimeout(()=>b(G=>G.filter(J=>J.id!==V)),F?4e3:2800),V},[]),Se=S.useCallback(O=>b(M=>M.filter(F=>F.id!==O)),[]),ve=S.useRef(0),u=S.useCallback(async()=>{var ue;window.clearTimeout(ve.current);const O=j.current,M=N.current,F=++U.current,V=Date.now(),G=I.current>0;if(!C.current){const ae=await(Rr=Ie.start());if(F!==U.current)return;C.current=ae,Ua(ae)}const J=C.current,W=()=>F<H.current||J!==C.current||G||I.current>0||N.current!==M,oe=O?Ie.load(O).then(ae=>({v:ae}),ae=>({e:ae})):null,[re,pe]=await Promise.all([Ie.circles(),Ie.myRequests()]);if(W()||j.current!==O)return;H.current=F,ee.current=re.length;const be=c.current.find(ae=>ae.status==="attente"&&!pe.some(fe=>fe.id===ae.id)&&re.some(fe=>fe.family.id===ae.family_id));c.current=pe,l(ae=>za(ae,pe)?ae:pe),be&&(j.current=be.family_id),i(ae=>za(ae,re)?ae:re),Lb(re),Ib(re),aa(re);const L=j.current&&re.some(ae=>ae.family.id===j.current)?j.current:((ue=re[0])==null?void 0:ue.family.id)??null;j.current=L;try{L?localStorage.setItem(Os,L):localStorage.removeItem(Os)}catch{}if(!L){le(null),window.clearTimeout(A.current),Wa();return}const X=oe&&L===O?await oe:{v:await Ie.load(L)};if(W()||j.current!==L)return;if("e"in X)throw X.e;const me=X.v;if(le(me),te.current!==k.current&&(te.current=k.current,window.dispatchEvent(new Event("nidoo:maison-confirmee"))),window.dispatchEvent(new CustomEvent("nidoo:frais",{detail:V})),C.current){window.clearTimeout(A.current);const ae=C.current;A.current=window.setTimeout(()=>void Bl(pl,ae,{circles:re,state:me}),1500)}},[le]),d=S.useCallback(()=>uc(u,()=>!!k.current),[u]),h=S.useCallback(async O=>{window.clearTimeout(A.current),j.current=O;try{localStorage.setItem(Os,O)}catch{}await d()},[d]),m=S.useCallback(async(O,M)=>await Ie.connecter(O,M)?(Rr=null,C.current=await(Rr=Ie.start()),Ua(C.current),!0):!1,[]),g=S.useCallback(async O=>{N.current++,I.current++;try{return await O()}finally{I.current--}},[]),_=S.useCallback(async(O,M,F,V)=>{var oe,re;const G=k.current,J=F&&G?ne.current.montrer(F):null,W=G==null?void 0:G.family.id;try{if(J&&F&&G){const pe=F(G);N.current++,I.current++,k.current=pe,Si(k.current.family.devise??va((oe=k.current.me)==null?void 0:oe.telephone)),f(k.current)}try{await O(Ie),J==null||J.ecrit()}finally{J&&I.current--}}catch(pe){if(J){const be=J.retirer(),L=de.current;await d().catch(()=>{}),be&&de.current===L&&((re=k.current)==null?void 0:re.family.id)===W&&we(ne.current.vu())}return V!=null&&V.erreur?V.erreur(hs(pe)):he(hs(pe),"err"),!1}if(V!=null&&V.relireApres)d().catch(()=>{});else try{await d()}catch(pe){if(!k.current)return he(hs(pe),"err"),!1}return M&&he(M),!0},[d,he,we]);S.useEffect(()=>{let O=!0;return r("loading"),(async()=>{var F,V;let M=!1;try{try{j.current=localStorage.getItem(Os)}catch{j.current=null}const G=async W=>{const oe=await Ll(pl,W),re=oe&&(!j.current||oe.valeur.state.family.id===j.current)?oe:null;if(!re||!O)return!1;const pe=Date.now()-re.at<Jb;i(re.valeur.circles),ee.current=re.valeur.circles.length;const be={...re.valeur.state,positions:re.valeur.state.positions??[],endroits:re.valeur.state.endroits??[],endroitsPartages:re.valeur.state.endroitsPartages??!0};return le(pe?be:Ka(be)),r("ready"),!0};let J=null;if(dl&&!k.current){try{J=((V=(F=JSON.parse(localStorage.getItem("nidoo.auth")??"null"))==null?void 0:F.user)==null?void 0:V.id)??null}catch{J=null}J&&(M=await G(J))}C.current=await(Rr??(Rr=Ie.start())),Ua(C.current),M&&J!==C.current&&(M=!1,le(null),O&&r("loading")),dl&&!k.current&&!M&&(M=await G(C.current)),await d(),O&&r("ready")}catch(G){O&&!M&&(a(hs(G)),r("error"))}})(),()=>{O=!1}},[w,d,le]);const q=p==null?void 0:p.family.id;S.useEffect(()=>{if(!q)return;let O=!1,M=!1,F=!1;const V=()=>{F||j.current!==q||(window.clearTimeout(ve.current),ve.current=window.setTimeout(()=>{if(!(F||j.current!==q)){if(O){M=!0;return}O=!0,d().catch(()=>{}).finally(()=>{O=!1,M&&(M=!1,V())})}},250))},G=Ie.subscribe(q,V),J=()=>{document.visibilityState==="visible"&&V()};document.addEventListener("visibilitychange",J);const W=V;return window.addEventListener("online",W),()=>{F=!0,G(),window.clearTimeout(ve.current),document.removeEventListener("visibilitychange",J),window.removeEventListener("online",W)}},[q,d]);const x=p&&p.family.devise===null&&p.me.role==="responsable"?p.family.id:null,D=p==null?void 0:p.me.telephone;S.useEffect(()=>{x&&Ie.reglerDevise(x,va(D),{detectee:!0}).then(()=>d()).catch(()=>{})},[x]);const B=o.some(O=>O.status==="attente");S.useEffect(()=>{if(!B)return;let O=!1,M=!1;const F=async()=>{if(!(O||document.hidden)){O=!0;try{const G=await Ie.myRequests();!M&&!za(c.current,G)&&await d()}catch{}finally{O=!1}}},V=window.setInterval(F,4e3);return document.addEventListener("visibilitychange",F),()=>{M=!0,window.clearInterval(V),document.removeEventListener("visibilitychange",F)}},[B,d]);const $=S.useMemo(()=>(Fb(p==null?void 0:p.pet),{api:Ie,status:e,error:s,circles:n,requests:o,state:p,toast:he,fermerToast:Se,run:_,open:h,reload:d,ecrire:g,connecter:m,retry:()=>{Rr=null,y(O=>O+1)}}),[e,s,n,o,p,he,Se,_,h,d,g,m]);return P(pc.Provider,{value:$,children:P(dc.Provider,{value:v,children:t})})}function mc(t){return!!t&&t.type==="file"&&/image/.test(t.accept)&&!/video/.test(t.accept)&&!t.hasAttribute("capture")&&_t("choisirPhotos")}function Xb(t,e){const r=new DataTransfer;for(const s of e)r.items.add(s);t.files=r.files,t.dispatchEvent(new Event("change",{bubbles:!0}))}function Zb(t){if(!t)return!1;if(!mc(t)||!qe)return t.click(),!1;const e=t.multiple?Math.max(1,Number(t.dataset.max)||10):1;return(async()=>{try{const r=await qe.choisirPhotos({max:e});if(r.annule||!r.fichiers.length)return;const s=[];for(const a of r.fichiers){const n=await fetch(Yc.convertFileSrc(a.chemin));n.ok&&s.push(new File([await n.blob()],a.nom,{type:a.type}))}s.length&&t.isConnected&&Xb(t,s)}catch{t.click()}})(),!0}const e0=new Set(["heureux","serein","motive","fete","fatigue","stresse","nostalgique","triste","malade","bof","agace","chagrin"]),Ot="#5B3A1E",Va="#7A3B1E";function t0({mood:t,size:e=22}){if(e0.has(t))return P("span",{"aria-hidden":!0,className:"relative inline-block shrink-0",style:{width:e,height:e},children:P("img",{src:`./art/humeur-${t}.webp`,alt:"",draggable:!1,className:"pointer-events-none absolute max-w-none select-none",style:{width:"118%",height:"118%",left:"-9%",top:"-9%"}})});const r=(n=9.6)=>K(Oe.Fragment,{children:[P("ellipse",{cx:8.3,cy:n,rx:1.25,ry:1.55,fill:Ot}),P("ellipse",{cx:15.7,cy:n,rx:1.25,ry:1.55,fill:Ot})]}),s=(n,i=1.3)=>P("path",{d:n,fill:"none",stroke:Ot,strokeWidth:i,strokeLinecap:"round"});let a=null;switch(t){case"heureux":a=K(Oe.Fragment,{children:[r(),P("path",{d:"M6.8 13.2 Q12 19.6 17.2 13.2 Q12 14.4 6.8 13.2 Z",fill:Va})]});break;case"serein":a=K(Oe.Fragment,{children:[s("M6.3 10 Q8.3 12 10.3 10"),s("M13.7 10 Q15.7 12 17.7 10"),s("M8.6 15 Q12 17.6 15.4 15")]});break;case"motive":a=K(Oe.Fragment,{children:[s("M5.8 7 L10.2 8.4"),s("M18.2 7 L13.8 8.4"),r(10.2),P("path",{d:"M7.2 13.6 Q12 18.8 16.8 13.6 Q12 14.6 7.2 13.6 Z",fill:Va}),P("path",{d:"M8.6 14 Q12 14.8 15.4 14 L15 15 Q12 15.6 9 15 Z",fill:"#FFFFFF"})]});break;case"fete":a=K(Oe.Fragment,{children:[s("M6.3 10.6 Q8.3 7.6 10.3 10.6"),s("M13.7 10.6 Q15.7 7.6 17.7 10.6"),P("path",{d:"M6.8 13 Q12 20.4 17.2 13 Q12 14.2 6.8 13 Z",fill:Va}),P("path",{d:"M13.6 2.6 L20.6 0.4 L18.4 7.2 Z",fill:"#E77BA0",stroke:"#FFFFFF",strokeWidth:.5}),P("circle",{cx:20.6,cy:.6,r:1.2,fill:"#8E6FF0"})]});break;case"fatigue":a=K(Oe.Fragment,{children:[s("M6.2 10.2 H10.4",1.5),s("M13.6 10.2 H17.8",1.5),P("ellipse",{cx:8.3,cy:11.2,rx:1.3,ry:.8,fill:Ot}),P("ellipse",{cx:15.7,cy:11.2,rx:1.3,ry:.8,fill:Ot}),s("M10 16.2 Q12 15.5 14 16.2"),P("text",{x:17.4,y:5.2,fontSize:5.4,fontWeight:800,fill:"#6E56CF",fontFamily:"'Nunito Variable', Nunito, ui-rounded, sans-serif",children:"z"})]});break;case"stresse":a=K(Oe.Fragment,{children:[s("M6 8.4 Q8.4 7.6 10.2 6.2"),s("M18 8.4 Q15.6 7.6 13.8 6.2"),r(10.4),s("M7.6 16.2 q1.1 -1.1 2.2 0 q1.1 1.1 2.2 0 q1.1 -1.1 2.2 0 q1.1 1.1 2.2 0",1.2),P("path",{d:"M20 5 Q22 8.4 20 9.8 Q18 8.4 20 5 Z",fill:"#8FD3FF",stroke:"#3E9BE9",strokeWidth:.4})]});break;case"nostalgique":a=K(Oe.Fragment,{children:[P("ellipse",{cx:7.8,cy:8.8,rx:1.25,ry:1.55,fill:Ot}),P("ellipse",{cx:15.2,cy:8.8,rx:1.25,ry:1.55,fill:Ot}),s("M9.4 15.4 Q12 16.8 14.6 15.4"),P("path",{d:"M18.6 3.2 c0.6 -0.9 2 -0.5 1.8 0.6 c-0.2 0.9 -1.8 1.9 -1.8 1.9 c0 0 -1.6 -1 -1.8 -1.9 c-0.2 -1.1 1.2 -1.5 1.8 -0.6 Z",fill:"#E5484D"})]});break;case"triste":a=K(Oe.Fragment,{children:[s("M6.2 8.2 Q8.4 7.6 10.2 6.6"),s("M17.8 8.2 Q15.6 7.6 13.8 6.6"),r(10.4),s("M8.2 17 Q12 13.6 15.8 17"),P("path",{d:"M7.4 12.4 Q9 15 7.4 16 Q5.8 15 7.4 12.4 Z",fill:"#8FD3FF",stroke:"#3E9BE9",strokeWidth:.4})]});break;default:a=K(Oe.Fragment,{children:[r(),s("M8.6 15 Q12 17.2 15.4 15")]})}return K("svg",{viewBox:"0 0 24 24",width:e,height:e,"aria-hidden":!0,style:{overflow:"visible"},children:[P("defs",{children:K("radialGradient",{id:"smiley-jaune",cx:"0.38",cy:"0.32",r:"0.75",children:[P("stop",{offset:"0",stopColor:"#FFEB8A"}),P("stop",{offset:"1",stopColor:"#F5B700"})]})}),P("circle",{cx:12,cy:12,r:11,fill:"url(#smiley-jaune)",stroke:"#D99A00",strokeWidth:.6}),a]})}const r0={etoiles:"./art/picto-etoile.webp",amour:"./art/picto-coeur.webp"},s0={etoiles:26,amour:23},a0={etoiles:8,amour:6},n0=200,i0=15e3,o0=()=>typeof window>"u"||window.matchMedia("(prefers-reduced-motion: reduce)").matches;let Vr=null;typeof window<"u"&&window.addEventListener("pointerdown",t=>{Vr={x:t.clientX,y:t.clientY,t:performance.now()}},{capture:!0,passive:!0});const l0=t=>t.width>0&&t.height>0&&t.bottom>0&&t.right>0&&t.top<window.innerHeight&&t.left<window.innerWidth;function fc(t){const e=[...document.querySelectorAll(`[data-cible="${t}"]`)].filter(s=>l0(s.getBoundingClientRect())),r=e.filter(s=>{const a=s.getBoundingClientRect(),n=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2);return!!n&&(s.contains(n)||n.contains(s)||!!n.closest("button")&&n.closest("button")===s.closest("button"))});return r[r.length-1]??e[e.length-1]??null}const ia={};function gc(t){let e=ia[t];return e||(e={gain:0,attentes:[],minuteur:window.setTimeout(()=>vc(t),16)},ia[t]=e),e}function hl(t,e){if(typeof window>"u"||e<=0)return;const r=gc(t);r.gain=Math.max(r.gain,e)}function u0(t){return typeof window>"u"?Promise.resolve({dans:0,pendant:0}):new Promise(e=>gc(t).attentes.push(e))}const Ds={duree:820,ecart:75};let An=0;const Tn=new Set;function A1(){An++;let t=!1;return()=>{if(!t&&(t=!0,!--An))for(const e of[...Tn])Tn.delete(e),vc(e)}}function vc(t){if(An)return void Tn.add(t);const e=ia[t];if(delete ia[t],!e)return;const r=e.gain>0&&e.gain<=n0?c0(t,e.gain):{dans:0,pendant:0};for(const s of e.attentes)s(r)}function c0(t,e){if(o0()||!Vr||performance.now()-Vr.t>i0)return{dans:0,pendant:0};const r=fc(t),s={x:Vr.x,y:Vr.y},a=r==null?void 0:r.getBoundingClientRect(),n=a?{x:a.left+a.width/2,y:a.top+a.height/2}:t==="etoiles"?{x:window.innerWidth-36,y:40}:{x:s.x,y:Math.max(24,s.y-150)},i=Math.max(1,Math.min(a0[t],e)),o=s0[t],l=document.createElement("div");l.setAttribute("aria-hidden","true"),l.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:2147482000;overflow:hidden",document.body.appendChild(l);let c=i;for(let p=0;p<i;p++){const f=document.createElement("img");f.src=r0[t],f.alt="",f.style.cssText=`position:absolute;left:0;top:0;width:${o}px;height:${o}px;will-change:transform,opacity;filter:drop-shadow(0 2px 4px rgba(120,80,0,0.25))`,l.appendChild(f);const v=-Math.PI/2+(i===1?0:(p/(i-1)-.5)*2.3)+(Math.random()-.5)*.5,b=34+Math.random()*26,w={x:s.x+Math.cos(v)*b,y:s.y+Math.sin(v)*b},y={x:(w.x+n.x)/2+(Math.random()-.5)*120,y:Math.min(w.y,n.y)-30-Math.random()*50},j=[],C=18;for(let k=0;k<=C;k++){const N=k/C;let I,U,H,te=1;if(N<=.26){const ee=1-(1-N/.26)**3;I=s.x+(w.x-s.x)*ee,U=s.y+(w.y-s.y)*ee,H=.35+.85*ee}else{const ee=((N-.26)/.74)**2*(3-2*((N-.26)/.74)),ne=ee*ee*.45+ee*.55;I=(1-ne)**2*w.x+2*(1-ne)*ne*y.x+ne*ne*n.x,U=(1-ne)**2*w.y+2*(1-ne)*ne*y.y+ne*ne*n.y,H=1.2-.6*ne,!a&&t==="amour"&&(te=1-Math.max(0,(ne-.55)/.45))}j.push({transform:`translate(${I-o/2}px, ${U-o/2}px) scale(${H})`,opacity:te,offset:N})}const A=f.animate(j,{duration:Ds.duree+Math.random()*120,delay:p*Ds.ecart,easing:"linear",fill:"both"});A.onfinish=()=>{f.remove(),a&&d0(t,p===0),--c===0&&l.remove()}}return a?{dans:Ds.duree,pendant:(i-1)*Ds.ecart+160}:{dans:0,pendant:0}}function d0(t,e){if(e)return Ct();const r=fc(t);!r||typeof r.animate!="function"||r.animate([{transform:"scale(1)"},{transform:"scale(1.22)",offset:.35},{transform:"scale(1)"}],{duration:260,easing:"cubic-bezier(0.3, 1.4, 0.5, 1)"})}function T1(t,e,r,s){const a=S.useRef({famille:t,etoiles:e,compagnon:r,amour:s});S.useEffect(()=>{const n=a.current;a.current={famille:t,etoiles:e,compagnon:r,amour:s},!(t==null||t!==n.famille)&&(e!=null&&n.etoiles!=null&&e>n.etoiles&&hl("etoiles",e-n.etoiles),r!=null&&r===n.compagnon&&s!=null&&n.amour!=null&&s>n.amour&&hl("amour",s-n.amour))},[t,e,r,s])}function p0(t,e){const[r,s]=S.useState(t),[a,n]=S.useState(0),i=S.useRef(t);return S.useEffect(()=>{const o=i.current;if(o===t)return;let l=0,c=0,p=!1;const f=b=>{if(p)return;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return i.current=t,s(t);n(j=>j+1);const w=performance.now(),y=j=>{const C=Math.min(1,(j-w)/b),A=Math.round(o+(t-o)*(1-(1-C)**3));i.current=A,s(A),C<1&&(l=requestAnimationFrame(y))};l=requestAnimationFrame(y)},v=Math.min(900,280+Math.abs(t-o)*70);return t<o?f(v):u0(e).then(({dans:b,pendant:w})=>{if(!b)return f(v);c=window.setTimeout(()=>f(Math.max(w,300)),b)}),()=>{p=!0,cancelAnimationFrame(l),window.clearTimeout(c)}},[t,e]),{vu:r,saut:a}}const bc='input:not([type="file"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="date"], [type="time"], [type="hidden"]), textarea',oi=t=>t instanceof HTMLElement&&t.matches(bc);function R1(t){return t.readOnly||t.dataset.sansOk!==void 0?!1:t.tagName==="TEXTAREA"?!t.enterKeyHint:/^(numeric|decimal|tel)$/.test(t.inputMode)||/^(tel|number)$/.test(t.type)}function h0(t){return t.tagName!=="TEXTAREA"&&t.form&&t.form.dataset.ok===void 0?null:t.enterKeyHint==="done"?"ranger":t.enterKeyHint==="next"?"suite":null}let yt;function m0(t){return yt=t,()=>{yt===t&&(yt=void 0)}}function O1(t,e){let r=!1,s=0,a=0;const n=()=>window.clearTimeout(s),i=()=>{var f;if(!t()||r||(f=document.activeElement)!=null&&f.matches('input, textarea, [contenteditable="true"]'))return;r=!0;const p=a;e().catch(()=>{a===p&&(r=!1)})},o=m0(i),l=p=>{!oi(p.target)&&!(p.target instanceof HTMLElement&&p.target.matches('[contenteditable="true"]'))||(n(),s=window.setTimeout(i,0))};document.addEventListener("focusout",l),document.addEventListener("focusin",n);const c=()=>{a++,r=!1,n()};return{nouveauCycle:c,retirer(){c(),o(),document.removeEventListener("focusout",l),document.removeEventListener("focusin",n)}}}function li(t=document.activeElement){var e;return!t||document.activeElement!==t||!t.matches('input:not([type="file"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="date"], [type="time"], [type="hidden"]), textarea, [contenteditable="true"]')?!1:(t.blur(),(e=document.activeElement)!=null&&e.matches('input, textarea, [contenteditable="true"]')||yt==null||yt(),!0)}function f0(t,e){var n,i;const r=[...((n=t.form)==null?void 0:n.elements)??[]].find(o=>o instanceof HTMLButtonElement&&o.type==="submit"&&!o.disabled),s=t.form,a=r&&(s==null?void 0:s.dataset.okEnvoie)!==void 0;if(!li(t)&&!((i=document.activeElement)!=null&&i.matches('input, textarea, [contenteditable="true"]'))&&(yt==null||yt()),a&&s)return void s.requestSubmit();r&&window.setTimeout(()=>{r.isConnected&&!oi(document.activeElement)&&e(r)},420)}function D1(t){const e=r=>{var n;const s=r.target;if(r.key!=="Enter"||r.defaultPrevented||r.isComposing||r.shiftKey||!oi(s))return;const a=h0(s);if(a){if(r.preventDefault(),a==="suite"){const i=[...((n=s.closest('form, [role="dialog"], .nidoo-screen-scroll'))==null?void 0:n.querySelectorAll(bc))??[]].filter(l=>!l.disabled&&!l.readOnly&&l.offsetParent),o=i[i.indexOf(s)+1];if(o)return o.focus()}f0(s,t)}};return document.addEventListener("keydown",e),()=>document.removeEventListener("keydown",e)}function g0({name:t,size:e,className:r="",alt:s=""}){return P("img",{src:`./art/${t}.webp`,alt:s,width:e,height:e,draggable:!1,decoding:"async",className:`select-none object-contain ${r}`,style:e?{width:e,height:e}:void 0})}const F1=t=>{if(!t)return;t.style.fontSize="";const e=document.createRange();e.selectNodeContents(t);const r=e.getBoundingClientRect().width,s=t.parentElement.getBoundingClientRect().width-3;s>20&&r>s&&(t.style.fontSize=`${Math.max(10.5,Math.floor(parseFloat(getComputedStyle(t).fontSize)*s*9.9/r)/10)}px`)};function M1({m:t,size:e=44,mood:r=!1,ring:s=!1}){const a=yi[t.color]??yi.lavande,n=r&&pd(t.mood_at??null)&&t.mood?t.mood:null,i=S.useMemo(()=>Xc(t.avatar,t.user_id??t.id??""),[t.avatar,t.user_id,t.id]);return K("span",{className:"relative inline-block shrink-0 align-top",style:{width:e,height:e},children:[P("span",{className:"block h-full w-full overflow-hidden rounded-full",style:{background:`linear-gradient(160deg, ${a.bg}, ${a.deep})`,boxShadow:s?`0 0 0 2.5px #fff, 0 0 0 5px ${a.ring}`:"inset 0 0 0 0.5px rgba(29,26,43,0.06)"},children:P(rd,{look:i,mood:n,bust:!0,recul:1.22,still:e<44,className:"block h-full w-full",blinkDelay:e%7*.6})}),n&&e>=36&&P("span",{className:"absolute -bottom-0.5 -right-0.5 flex rounded-full bg-white p-[1.5px] shadow-[0_2px_5px_rgba(29,26,43,0.18)]",children:P(t0,{mood:n,size:Math.round(e*.34)})})]})}function L1({children:t,onClick:e,label:r,tint:s=!1}){return P("button",{onClick:e,"aria-label":r,className:`presse cible flex items-center justify-center gap-1.5 rounded-full text-appel font-semibold ${s?"h-10 min-w-10 bg-teinte px-2.5 text-white shadow-[0_4px_12px_-6px_rgba(87,55,182,0.45)]":"h-11 min-w-11 glass-control px-3 text-encre"}`,children:t})}const yc=t=>{Ct(),document.activeElement instanceof HTMLElement&&document.activeElement.blur(),t()};function v0({onClick:t}){return K("button",{type:"button",onClick:()=>yc(t),className:"presse verre flex h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold","aria-label":"Retour à l’accueil",children:[P(oa,{size:22,strokeWidth:2.4,className:"shrink-0"}),P(Rd,{size:18,strokeWidth:2.3,className:"mr-1.5 shrink-0 text-teinte-fonce","aria-hidden":"true"}),"Accueil"]})}const B1=t=>t.vers==="maison"?"Accueil":"Agenda";function N1({retour:t}){return t.vers==="maison"?P(v0,{onClick:t.aller}):K("button",{type:"button",onClick:()=>yc(t.aller),className:"presse verre flex h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold","aria-label":"Retour à l’agenda",children:[P(oa,{size:22,strokeWidth:2.4,className:"shrink-0"}),P(Zc,{size:18,strokeWidth:2.3,className:"mr-1.5 shrink-0 text-teinte-fonce","aria-hidden":"true"}),"Agenda"]})}function I1({children:t}){const e=S.useRef(null),[r,s]=S.useState(null);return S.useLayoutEffect(()=>{var a,n;return s(((a=e.current)==null?void 0:a.closest("[data-tab]"))??((n=e.current)==null?void 0:n.closest(".app-frame"))??null)},[]),K(Oe.Fragment,{children:[P("span",{ref:e,hidden:!0}),r&&wl.createPortal(t,r)]})}const Rn="#e9e0fb";function wc(t,e){const r=S.useRef(null);return S.useLayoutEffect(()=>{var o;const s=r.current;if(!s)return;s.style.setProperty("transition","none","important");const a=()=>{s.style.fontSize="",s.style.whiteSpace="nowrap";const l=getComputedStyle(s),c=s.clientWidth-parseFloat(l.paddingLeft)-parseFloat(l.paddingRight),p=document.createRange();p.selectNodeContents(s);const f=()=>p.getBoundingClientRect().width;let v=parseFloat(l.fontSize);for(;f()>c&&v>e;)v-=1,s.style.fontSize=`${v}px`;f()>c&&(s.style.fontSize=`${Math.min(e+2,parseFloat(l.fontSize)+2)}px`),s.style.whiteSpace=""};let n="";const i=new ResizeObserver(()=>{const l=`${s.clientWidth} ${document.documentElement.classList.contains("grand-texte")}`;s.clientWidth>0&&l!==n&&(n=l,a())});return i.observe(s.parentElement??s),a(),(o=document.fonts)==null||o.ready.then(()=>s.clientWidth>0&&a()),()=>i.disconnect()},[t,e]),r}function $1({title:t,trailing:e,leading:r,children:s,tete:a,pose:n=!0,compact:i=!1,titreClasse:o="",titreBarre:l,barreClasse:c="inset-x-24",principal:p=!1}){const[f,v]=S.useState(!1),[b,w]=S.useState(!1),y=!i&&!r,j=wc(t,p?22:27);return K("div",{className:"relative h-full","data-bande":Rn,children:[P("div",{className:"barre-etat pointer-events-none absolute inset-x-0 top-0 z-30",style:{height:"var(--sat)",background:Rn},"aria-hidden":"true"}),P("div",{"data-retour":r?"":void 0,className:"ios-topbar pointer-events-none absolute inset-x-0 top-0 z-20 border-b border-transparent ciel-barre","data-posee":i||b||void 0,style:{paddingTop:"var(--sat)"},children:K("div",{className:"relative flex h-[52px] items-center justify-between px-4",children:[P("div",{className:"pointer-events-auto flex items-center gap-2",children:r}),i?P("h1",{className:"absolute inset-x-20 truncate text-center text-corps font-bold tracking-[-0.2px]",children:t}):P("p",{"aria-hidden":"true",className:`absolute ${c} truncate text-center text-corps font-semibold transition-opacity duration-200 ${f?"opacity-100":"opacity-0"}`,children:l??t}),P("div",{className:"pointer-events-auto flex items-center gap-2",children:e})]})}),P("div",{className:`nidoo-screen-scroll no-bar absolute inset-x-0 bottom-0 isolate overflow-y-auto overscroll-contain ${i?"":"ciel-derriere"}`,style:i?{top:"calc(var(--sat) + 52px)"}:{top:"var(--sat)",paddingTop:y?"9px":"52px"},onScroll:C=>{const A=C.currentTarget.scrollTop;w(A>8),v(A>(y?8:34))},children:K("div",{className:"ciel-corps",children:[!i&&K("header",{className:"ciel","data-pose":n||void 0,children:[P("h1",{ref:j,className:`wrap-break-word px-5 font-rond ${p?"nidoo-titre-ecran pb-1 pt-1":"titre-page pb-1.5 pt-2"} ${y&&e?"pr-[74px]":""} ${o}`,children:t}),a]}),s]})})]})}function _c(t,e,r,s=320){const a=t==null?void 0:t.parentElement;if(!t||!a||performance.now()-e<400||window.matchMedia("(prefers-reduced-motion: reduce)").matches||t.querySelector("iframe"))return;const n=document.getElementById("root");if(n&&hd(n))return;const i=t.cloneNode(!0),o=i.querySelectorAll("canvas, video, img");t.querySelectorAll("canvas, video, img").forEach((v,b)=>{var y;const w=o[b];try{if(v instanceof HTMLCanvasElement)(y=w.getContext("2d"))==null||y.drawImage(v,0,0);else if(v instanceof HTMLVideoElement||v instanceof HTMLImageElement){const j=md(v);j&&w.replaceWith(j)}}catch{}}),i.classList.add("fantome"),i.setAttribute("aria-hidden","true"),i.setAttribute("inert","");for(const v of["role","aria-modal","aria-label","tabindex","id"])i.removeAttribute(v);i.querySelectorAll("[id]").forEach(v=>v.removeAttribute("id")),i.querySelectorAll('[role="dialog"], [role="alertdialog"]').forEach(v=>v.removeAttribute("role"));const l="input, textarea, select",c=t.querySelectorAll(l);i.querySelectorAll(l).forEach((v,b)=>{const w=c[b];w&&(w.type==="checkbox"||w.type==="radio"?v.checked=w.checked:w.type!=="file"&&(v.value=w.value))}),a.appendChild(i);const p=".overflow-y-auto, .overflow-x-auto, .overflow-auto",f=t.querySelectorAll(p);i.querySelectorAll(p).forEach((v,b)=>{const w=f[b];w&&(w.scrollTop||w.scrollLeft)&&v.scrollTo(w.scrollLeft,w.scrollTop)});try{r(i)}catch{i.remove();return}return window.setTimeout(()=>i.remove(),s+60),i}const b0="cubic-bezier(0.32, 0.72, 0, 1)",Mt={duration:270,easing:"cubic-bezier(0.3, 0.05, 0.65, 0.8)",fill:"forwards"},qc=(t,e,r)=>{const s=e==null?void 0:e.animate(r,Mt);s&&(s.onfinish=()=>t.remove())};let Or=null;const Dr=new WeakMap;function y0(t){const e=t.closest("[data-tab]")??t.closest(".app-frame"),r=[...(e==null?void 0:e.querySelectorAll(".nidoo-screen-scroll, .nidoo-home-scroll, .nidoo-sheet-scroll"))??[]].filter(s=>!t.contains(s)&&!s.contains(t));for(const s of r)Dr.set(s,(Dr.get(s)??0)+1),s.classList.add("nidoo-scroll-verrouille");return()=>{for(const s of r){const a=(Dr.get(s)??1)-1;a>0?Dr.set(s,a):(Dr.delete(s),s.classList.remove("nidoo-scroll-verrouille"))}}}const Fr=new WeakMap;function w0(t){const e=[];for(let r=t.previousElementSibling;r;r=r.previousElementSibling)e.push(r);for(const r of e)Fr.set(r,(Fr.get(r)??0)+1),r.setAttribute("data-fige","");return()=>{for(const r of e){const s=(Fr.get(r)??1)-1;s>0?Fr.set(r,s):(Fr.delete(r),r.removeAttribute("data-fige"))}}}function jc(t,e){if(!(t!=null&&t.isConnected))return;const r=document.activeElement;r&&r!==document.body&&!(e!=null&&e.contains(r))||t.focus({preventScroll:!0})}function Pc(t,e,r){const s=document.activeElement instanceof HTMLElement?document.activeElement:null,a=requestAnimationFrame(()=>{e.contains(document.activeElement)||e.focus({preventScroll:!0})});function n(i){if(i.defaultPrevented||i.key!=="Escape"&&i.key!=="Tab")return;const o=Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"]')).filter(b=>b.getClientRects().length>0);if(o[o.length-1]!==t)return;if(i.key==="Escape"){i.preventDefault(),r();return}const l=Array.from(e.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]')).filter(b=>b.tabIndex>=0&&!b.matches(":disabled")&&!b.closest('[aria-hidden="true"], [inert]')&&b.getClientRects().length>0),c=l[0],p=l[l.length-1],f=document.activeElement;if(f===e||!e.contains(f)||f===(i.shiftKey?c:p)||!c){i.preventDefault();const b=i.shiftKey?p:c;b==null||b.focus()}}return window.addEventListener("keydown",n),()=>{cancelAnimationFrame(a),window.removeEventListener("keydown",n),jc(s,t)}}function _0({ciel:t,compact:e,children:r}){return t?P("div",{className:`ciel-corps ${e?"flex min-h-0 flex-1 flex-col":""}`,children:r}):P(Oe.Fragment,{children:r})}function z1({title:t,croixJeu:e,back:r="Retour",onClose:s,trailing:a,guide:n,children:i,tete:o,pose:l=!0,scrollKey:c,compact:p=!1,jeu:f=!1,soleil:v,immersif:b=!1,pastille:w=!1}){const[y,j]=S.useState(!1),[C,A]=S.useState(!1),k=!b&&!v&&!f,N=S.useRef(null),I=S.useRef(null),U=wc(t,v?29:25),H=S.useRef(s);H.current=s,S.useEffect(()=>{var d;(d=N.current)==null||d.scrollTo({top:0})},[c]),S.useEffect(()=>{if(I.current)return Pc(I.current,I.current,()=>H.current())},[]);const te=S.useRef(performance.now());S.useLayoutEffect(()=>()=>{_c(I.current,te.current,d=>{ki()||qc(d,d,[{transform:d.style.transform||"translateX(0)"},{transform:"translateX(100%)"}])},ki()?1500:320)},[]);const[ee,ne]=S.useState(0),[we,de]=S.useState(!1),le=S.useRef(null),he=S.useRef(!1),Se=we&&ee===0;S.useLayoutEffect(()=>{if(Se&&I.current)return w0(I.current)},[Se]);const ve=()=>{var d;return(((d=I.current)==null?void 0:d.clientWidth)??390)*.34},u=()=>{le.current=null,he.current=!1,ne(0)};return K("div",{ref:I,tabIndex:-1,className:`${we?"":"anim-glisse"} absolute inset-0 z-40 bg-fond outline-hidden shadow-[-8px_0_30px_rgba(29,26,43,0.12)] ${v?"page-soleil":""}`,style:{...v?{"--s0":"#F4EFFC","--s1":"#F9F6FF","--s2":"#EDE5F8"}:{},transform:ee?`translateX(${ee}px)`:void 0,transition:le.current?"none":"transform 0.32s var(--ressort)"},onAnimationEnd:d=>d.target===d.currentTarget&&de(!0),"data-sans-place":f?"":void 0,"data-nidoo-page":"",role:"dialog","aria-modal":"true","aria-label":t,children:[P("div",{className:"absolute bottom-0 left-0 z-30 w-[18px] touch-none",style:{top:"calc(var(--sat) + 52px)"},"aria-hidden":"true",onPointerDown:d=>{le.current={x:d.clientX,t:performance.now(),id:d.pointerId,bouge:!1},d.currentTarget.setPointerCapture(d.pointerId),de(!0)},onPointerMove:d=>{const h=le.current;if(!h||h.id!==d.pointerId)return;const m=Math.max(0,d.clientX-h.x);m>6&&(h.bouge=!0),m>ve()!==he.current&&(he.current=m>ve(),_l()),ne(m)},onPointerUp:d=>{const h=le.current;if(!h)return;const m=Math.max(0,d.clientX-h.x),g=m/Math.max(1,performance.now()-h.t)>.5,_=h.bouge&&(m>ve()||m>30&&g);if(!h.bouge){const q=d.currentTarget;q.style.pointerEvents="none";const x=document.elementFromPoint(d.clientX,d.clientY);q.style.pointerEvents="";const D=x instanceof HTMLElement?x.closest('button, a[href], [role="button"], label'):null;D&&(Ct(),D.click())}le.current=null,he.current=!1,_?(Ct(),H.current(),requestAnimationFrame(()=>requestAnimationFrame(()=>ne(0)))):ne(0)},onPointerCancel:u}),P("div",{className:`barre-etat pointer-events-none absolute inset-x-0 top-0 z-30 transition-colors duration-200 ${v?y?"bg-(--s0)":"":b&&!y?"":k?"bg-[#e9e0fb]":"bg-fond"}`,style:{height:"var(--sat)"},"aria-hidden":"true"}),P("div",{"data-bande":v?"#F4EFFC":k?Rn:b&&y?"#F8F7FC":void 0,className:`ios-topbar ${b?"barre-immersive":""} absolute inset-x-0 top-0 z-20 transition-[background-color,backdrop-filter,border-color] duration-200 ${k?"ciel-barre border-b border-transparent":y?"ios-toolbar-active":"border-b border-transparent"}`,"data-posee":k&&(C||p&&!o)||void 0,style:{paddingTop:"var(--sat)"},children:K("div",{className:"relative flex h-[52px] items-center justify-between pl-1.5 pr-4",children:[P("button",{onClick:()=>{Ct(),s()},type:"button","aria-label":e?"Quitter la partie":void 0,className:e?"jeu-barre-bouton relative z-10 ml-2 min-h-11 w-11 justify-center":f?"jeu-barre-bouton relative z-10 ml-2 pl-1.5 pr-3.5":"presse verre cible relative z-10 ml-2.5 flex h-10 items-center rounded-full pl-1.5 pr-3.5 text-sous font-bold text-teinte-fonce",children:e?P(Mn,{size:21,strokeWidth:2.8,"aria-hidden":"true"}):K(Oe.Fragment,{children:[P(oa,{size:22,strokeWidth:f?3:2.6,className:"-mr-0.5","aria-hidden":"true"})," ",r]})}),w&&P("h1",{"aria-hidden":y||void 0,className:`verre absolute left-1/2 max-w-[46%] max-[359px]:hidden -translate-x-1/2 truncate rounded-full px-3.5 py-1.5 font-rond text-corps font-bold transition-opacity duration-200 ${y?"opacity-0":""}`,children:t}),P("p",{className:`${v&&a?"page-jeu-titre min-w-0 flex-1 px-1.5":v?"absolute inset-x-[100px]":p&&!f?"absolute inset-x-[88px]":n&&!a?"titre-souple":a||t.length<=16?"barre-titre absolute inset-x-28 max-[359px]:inset-x-[90px]":"titre-souple"} truncate text-center ${v?`jeu-titre font-rond font-extrabold ${a?"text-[16px]":"text-[18px]"}`:f?"font-rond text-[17px] font-extrabold text-[#111]":"text-corps font-semibold max-[359px]:text-[14px]"} transition-opacity duration-200 ${y||p?"opacity-100":"opacity-0"}`,"data-guide":n&&!a?"":void 0,children:P("span",{children:t})}),K("div",{className:"relative z-10 flex items-center gap-2",children:[n&&P(Pl,{onClick:n}),a]})]})}),P("div",{ref:N,className:`no-bar absolute inset-x-0 bottom-0 isolate overflow-y-auto overscroll-contain ${p?"flex flex-col":""} ${k?"ciel-derriere":""}`,style:{top:b?0:"var(--sat)",paddingTop:b?0:"52px",paddingBottom:p?"calc(var(--sab) + 8px)":"calc(var(--sab) + 28px)"},onScroll:d=>{const h=d.currentTarget.scrollTop;A(h>8),j(h>(p?4:b?150:34))},children:K(_0,{ciel:k,compact:p,children:[!p&&!b&&K("header",{className:v?void 0:"ciel","data-pose":l||void 0,children:[P("h1",{ref:U,className:v?"soiree-contour px-5 pb-3 pt-2 font-rond text-grand font-extrabold tracking-[-0.8px] text-teinte-fonce":"titre-page px-5 pb-1.5 pt-2 font-rond",children:t}),o]}),p&&k&&o&&P("header",{className:"ciel shrink-0","data-pose":!0,children:o}),i]})})]})}const On=S.createContext(null),Sc=S.createContext(null),Dn=S.createContext(!1);function U1({pause:t,children:e}){const r=S.useContext(Dn);return P(Dn.Provider,{value:r||t,children:e})}function q0(t){const e=a=>!!a&&(a.hasAttribute("hidden")||a.classList.contains("onglet-part")),[r,s]=S.useState(()=>e(t));return S.useEffect(()=>{if(!t)return;const a=()=>s(e(t));a();const n=new MutationObserver(a);return n.observe(t,{attributes:!0,attributeFilter:["hidden","class"]}),()=>n.disconnect()},[t]),r}const j0=S.createContext(!1);let Cc=0;const P0=t=>{Cc=performance.now()+t};function V1({ouvert:t,deborde:e=0,children:r}){const s=S.useRef(null);t&&(s.current=r);const[a,n]=S.useState(t),i=S.useRef(!0);return S.useLayoutEffect(()=>{if(i.current)return void(i.current=!1);if(P0(420),t)return n(!0);const o=window.setTimeout(()=>n(!1),Wr()?0:340);return()=>window.clearTimeout(o)},[t]),P("div",{"data-sans-place":"",className:"etage","data-ouvert":t||void 0,"aria-hidden":!t||void 0,inert:t?void 0:"",children:P("div",{className:"min-h-0 overflow-hidden",style:e?{marginInline:-e,paddingInline:e,marginBottom:-e,paddingBottom:e}:void 0,children:t||a?s.current:null})})}function H1(t){const e=S.useContext(On),r=!!e,s=S.useContext(Sc),a=S.useRef(null),[n,i]=S.useState(r?null:void 0),[o,l]=S.useState(s);S.useLayoutEffect(()=>{var v,b,w;if(n!==void 0)return;l(((v=a.current)==null?void 0:v.closest("[data-tab]"))??null);const f=(w=(b=a.current)==null?void 0:b.closest(".nidoo-panes"))==null?void 0:w.closest(".app-frame");i(f??Ld(a.current,getComputedStyle,document.body))},[n]);const[c,p]=S.useState(()=>!e||!!e());return S.useLayoutEffect(()=>{c||p(!0)},[c]),n===void 0||!c?P("span",{ref:a,hidden:!0}):P(S0,{...t,hors:n,onglet:o})}function S0({title:t,croixJeu:e,onClose:r,children:s,tall:a=!1,footer:n,cacherBasAuClavier:i=!1,ferme:o=!1,action:l,retour:c,guide:p,enTete:f,sansFilet:v=!1,sombre:b=!1,aCote:w,lieu:y,rapide:j=!1,basCompact:C=!1,contenuStable:A=!1,hors:k,onglet:N}){const I=S.useContext(j0),[U,H]=S.useState(0),[te,ee]=S.useState(!1),ne=S.useRef(!1);c&&(ne.current=!0);const[we,de]=S.useState(!1),le=S.useRef(null),he=S.useRef(null);S.useEffect(()=>{const L=le.current;if(!L)return;const X=()=>{const ue=Math.max(0,L.scrollHeight-L.clientHeight);L.scrollTop>ue+1&&(L.scrollTop=ue),n&&de(L.scrollHeight-L.scrollTop-L.clientHeight>6)};X();const me=new ResizeObserver(X);return me.observe(L),he.current&&me.observe(he.current),()=>me.disconnect()},[n]);const Se=S.useRef(0),ve=S.useRef(null),u=S.useRef(null),d=S.useContext(On),h=S.useRef(void 0);h.current===void 0&&(h.current=(d==null?void 0:d())??k??null);const[m]=S.useState(()=>d??(()=>{var L;return((L=u.current)==null?void 0:L.parentElement)??null})),[g]=S.useState(()=>{const L=Or;return!L||L.repris?null:(L.repris=!0,Or=null,L)}),_=S.useRef(null),q=S.useRef(null),x=S.useRef(-1),D=S.useRef(null),B=S.useRef(null),$=S.useRef(null),O=S.useCallback(L=>{var X,me;$.current&&$.current!==L&&((X=B.current)==null||X.unobserve($.current)),$.current=L,L&&((me=B.current)==null||me.observe(L))},[]);S.useEffect(()=>{var ut,Ze;const L=_.current,X=q.current;if(A||!L||!X||typeof ResizeObserver>"u")return;const me=(ut=window.matchMedia)==null?void 0:ut.call(window,"(prefers-reduced-motion: reduce)").matches;let ue=((Ze=u.current)==null?void 0:Ze.clientHeight)??0,ae=-1e3;const fe=new ResizeObserver(Ge=>{var Et;const je=D.current,et=((Et=u.current)==null?void 0:Et.clientHeight)??0;if(Math.abs(et-ue)>.5&&(ue=et,ae=performance.now()),performance.now()-ae<160){(je==null?void 0:je.anim.playState)==="running"&&je.anim.cancel(),x.current=L.getBoundingClientRect().height;return}const ct=Ge.some(xt=>xt.target!==L),De=(je==null?void 0:je.anim.playState)==="running";if(De&&!ct)return;const tt=De?L.getBoundingClientRect().height:x.current,ze=Number((je==null?void 0:je.anim.currentTime)??0);De&&je.anim.cancel();const Ht=L.getBoundingClientRect().height;x.current=Ht,!(performance.now()<Cc)&&(!ct||tt<0||me||Math.abs(Ht-tt)<2||(D.current=xi(L,tt,Ht,De?{glisse:je,temps:ze}:null)))});return fe.observe(L),fe.observe(X),$.current&&fe.observe($.current),B.current=fe,()=>{var Ge;fe.disconnect(),B.current=null,(Ge=D.current)==null||Ge.anim.cancel()}},[]),S.useLayoutEffect(()=>{var ae,fe,ut,Ze,Ge;if(!g)return;const L=_.current,X=(ae=window.matchMedia)==null?void 0:ae.call(window,"(prefers-reduced-motion: reduce)").matches,me=(L==null?void 0:L.getBoundingClientRect().height)??0,ue=(fe=g.copie)==null?void 0:fe.children[1];if(L&&ue&&!X){const je=((ut=ue.querySelector(".nidoo-sheet-scroll"))==null?void 0:ut.scrollTop)??0;(Ze=ue.getAnimations)==null||Ze.call(ue).forEach(De=>De.cancel()),ue.setAttribute("inert",""),ue.className=`${ue.className.replace(/\b(relative|anim-monte|feuille-relais)\b/g,"")} feuille-ancienne`,ue.style.cssText+=`;height:${g.hauteur}px;transform:none;transition:none`,L.appendChild(ue);const et=ue.querySelector(".nidoo-sheet-scroll");et&&je&&(et.scrollTop=je);const ct=ue.animate([{opacity:1},{opacity:0}],{duration:220,easing:"ease-in-out",fill:"forwards"});ct.onfinish=ct.oncancel=()=>ue.remove()}(Ge=g.copie)==null||Ge.remove(),L&&(x.current=me,!(X||Math.abs(me-g.hauteur)<2)&&(D.current=xi(L,g.hauteur,me)))},[g]),S.useLayoutEffect(()=>{const L=le.current,X=(y==null?void 0:y.current)??0;if(!L||!X)return;let me=0;const ue=performance.now()+(g?320:0),ae=()=>{L.scrollTop=X,performance.now()<ue&&(me=requestAnimationFrame(ae))},fe=()=>cancelAnimationFrame(me);return ae(),L.addEventListener("touchstart",fe,{once:!0,passive:!0}),()=>{fe(),L.removeEventListener("touchstart",fe)}},[]);const M=S.useRef(r);M.current=r;const F=S.useContext(Dn),V=q0(N)||F;S.useEffect(()=>{if(!V&&u.current&&_.current){const L=y0(u.current),X=Pc(u.current,_.current,()=>M.current());return()=>{L(),X()}}},[V]);const G=S.useRef(performance.now()),J=S.useRef(o);J.current=o,S.useLayoutEffect(()=>()=>{var me;if(J.current)return;const L=u.current,X={hauteur:((me=_.current)==null?void 0:me.getBoundingClientRect().height)??0,repris:!1};Or=X,requestAnimationFrame(()=>{Or===X&&(Or=null)}),X.copie=_c(L,G.current,ue=>{const ae=ue.children[0],fe=ue.children[1];ae==null||ae.animate([{opacity:getComputedStyle(ae).opacity},{opacity:0}],zd()?{...Mt,duration:110}:Mt),qc(ue,fe,[{transform:(fe==null?void 0:fe.style.transform)||"translateY(0)"},{transform:"translateY(calc(100% + 24px))"}])})},[]);const W=S.useRef(!1),oe=L=>{const X=Math.max(0,L);X>110!==W.current&&(W.current=X>110,_l()),H(X)},re=L=>{W.current=!1;const X=ve.current===null?0:Math.max(0,L.clientY-ve.current),me=X/Math.max(1,performance.now()-Se.current);(X>110||X>40&&me>.65)&&M.current(),ve.current=null,H(0)},pe=K("div",{ref:u,"data-nidoo-sheet":"","data-sans-place":A?"":void 0,hidden:V||void 0,className:`absolute inset-0 z-40 flex flex-col justify-end ${o?"pointer-events-none":""}`,style:V?{display:"none"}:void 0,role:"dialog","aria-modal":"true","aria-label":t,onSubmit:h.current?L=>L.stopPropagation():void 0,children:[P("button",{"data-haptique":"non",className:`feuille-voile ${g?"":"anim-fondu"} absolute inset-0 ${b||I?"bg-[#0B0C1C]/55":"bg-black/30"}`,style:{opacity:o?0:Math.max(.3,1-U/400),transition:o?`opacity ${Mt.duration}ms ${Mt.easing}`:void 0},onClick:r,"aria-label":"Fermer"}),K("div",{ref:_,tabIndex:-1,className:`ios-sheet ${g?"feuille-relais":"anim-monte"} ${j?"feuille-rapide":""} relative outline-hidden flex flex-col rounded-t-feuille ${b?"feuille-sombre":I?"feuille-parcours":"bg-fond text-encre"} ${a?"h-[92%]":"max-h-[92%]"}`,style:{paddingBottom:n?C?"calc(var(--sab) + 8px)":"calc(var(--sab) + 14px)":0,transform:o?"translateY(105%)":U?`translateY(${U}px)`:void 0,transition:o?`transform ${Mt.duration}ms ${Mt.easing}`:ve.current===null?A?"transform 0.35s var(--ressort)":"transform 0.35s var(--ressort), padding-bottom 0.26s cubic-bezier(0.38, 0.7, 0.125, 1), height 0.26s cubic-bezier(0.38, 0.7, 0.125, 1), max-height 0.26s cubic-bezier(0.38, 0.7, 0.125, 1)":"none"},children:[K("div",{className:`sheet-header touch-none shrink-0 rounded-t-feuille ${te?"sheet-header-scrolled":""}`,onPointerDown:L=>{Se.current=performance.now(),ve.current=L.clientY,L.currentTarget.setPointerCapture(L.pointerId)},onPointerMove:L=>ve.current!==null&&oe(L.clientY-ve.current),onPointerUp:re,onPointerCancel:()=>{ve.current=null,W.current=!1,H(0)},children:[P("div",{className:`poignee mx-auto mt-[6px] h-[5px] rounded-full ${U>110?"w-12 bg-brume":U>0?"w-11 bg-brume/70":"w-9 bg-pale"}`}),K("div",{className:`relative flex ${C?"min-h-[54px] py-1":"min-h-[60px] py-2"} items-center justify-center px-5`,children:[c&&!l&&P("button",{onClick:()=>(Ct(),c()),onPointerDown:L=>L.stopPropagation(),className:"presse absolute left-2.5 z-[1] flex h-11 w-11 items-center justify-center rounded-full text-teinte","aria-label":"Retour",children:P(oa,{size:28,strokeWidth:2.4})}),f?P("div",{className:"min-w-0 flex-1 pr-[54px]",onPointerDown:L=>L.stopPropagation(),children:f}):w&&!l?K("div",{className:"flex min-w-0 items-center justify-center gap-2 px-8",children:[P("h2",{className:`min-w-0 truncate text-center text-corps font-semibold leading-snug ${ne.current?"anim-fondu":""}`,children:t},t),P("span",{className:"contents",onPointerDown:L=>L.stopPropagation(),children:w})]}):P("h2",{className:`text-center font-semibold leading-snug ${ne.current?"anim-fondu":""} ${l?"truncate px-20 text-corps max-[359px]:px-[68px] max-[359px]:text-[14.5px]":p?"px-[98px] text-corps max-[359px]:px-[92px]":"px-12 text-corps"}`,children:t},t),p&&!l&&P("div",{className:"absolute right-[66px] flex items-center",onPointerDown:L=>L.stopPropagation(),children:P(Pl,{onClick:p})}),P("button",{onClick:r,onPointerDown:L=>L.stopPropagation(),className:e?"jeu-barre-bouton absolute left-4 min-h-11 w-11 justify-center":`presse absolute ${l?"left-4":"right-4"} flex h-11 w-11 items-center justify-center rounded-full glass-control text-encre/70`,"aria-label":"Fermer",children:P(Mn,{size:e?21:16,strokeWidth:2.8})}),l&&P("div",{className:"absolute right-5 flex items-center",onPointerDown:L=>L.stopPropagation(),children:l})]})]}),P("div",{ref:le,className:`nidoo-sheet-scroll no-bar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-0.5 ${n?C?"pb-2":"pb-8":C?"pb-[calc(var(--sab)+12px)]":"pb-[calc(var(--sab)+30px)]"}`,onScroll:L=>{const X=L.currentTarget;y&&(y.current=X.scrollTop),ee(X.scrollTop>8),n&&de(X.scrollHeight-X.scrollTop-X.clientHeight>6)},children:P("div",{ref:L=>{q.current=L,he.current=n?L:null},className:"flow-root",children:s})}),n&&P("div",{ref:O,className:`sheet-footer shrink-0 px-5 ${C?"pt-2":"pt-4"} ${we&&!v?"sheet-footer-dessous":""} ${v?"sheet-footer-fondu":""} ${i?"sheet-footer-clavier":""}`,children:i?P("div",{className:"sheet-footer-dedans",children:n}):n})]})]}),be=P(Sc.Provider,{value:N,children:P(On.Provider,{value:m,children:pe})});return h.current?wl.createPortal(be,h.current):be}function G1({children:t,onClick:e,kind:r="plein",disabled:s,className:a="",type:n="button",form:i,manque:o,onManque:l,neutreDesactive:c=!1}){const p={plein:"ios-primary text-white",teinte:"bg-teinte-doux text-teinte-fonce",gris:"bg-remplissage text-encre",blanc:"bg-white text-teinte-fonce",texte:"bg-transparent text-teinte-fonce"}[r],[f,v]=S.useState(0);S.useEffect(()=>{if(!f)return;const w=window.setTimeout(()=>v(0),2600);return()=>window.clearTimeout(w)},[f]);const b=!s&&!!o;return K("div",{className:`relative w-full ${r==="texte"?"min-w-0":""} ${a}`,children:[b&&f>0&&P("div",{className:"pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 flex justify-center",children:K("p",{role:"alert",className:"anim-pop rounded-full bg-encre px-3.5 py-1.5 text-center text-note font-bold text-white shadow-[0_6px_16px_-6px_rgba(29,26,43,0.5)]",children:["Il manque ",o]},f)}),P("button",{type:n,form:i,onClick:()=>{if(b){Ln(),v(w=>w+1),l==null||l();return}e==null||e()},disabled:s,"aria-disabled":b||void 0,className:`presse btn-fondu flex leading-snug shrink-0 w-full items-center justify-center gap-2 ${r==="texte"?"min-h-11 h-full rounded-xl px-2 py-2 text-sous font-semibold [overflow-wrap:anywhere]":"min-h-[52px] rounded-full px-5 py-3 text-corps font-bold"} ${r==="plein"?c?"btn-desactive-neutre":"btn-desactive":"disabled:opacity-50"} ${b?"btn-incomplet":""} ${b&&f?"secoue":""} ${p}`,children:t},b&&f?`m${f}`:"ok")]})}function Q1({value:t,onChange:e,placeholder:r="Rechercher",label:s=r,onAnnuler:a,autoFocus:n=!1,sansAnnuler:i=!1}){const o=S.useRef(null),[l,c]=S.useState(!1);return S.useLayoutEffect(()=>{var p;n&&((p=o.current)==null||p.focus({preventScroll:!0}))},[]),K("div",{className:"ios-search mx-4 mb-5 flex items-center gap-3",children:[K("div",{className:`flex min-h-[46px] min-w-0 flex-1 items-center gap-2 rounded-[14px] bg-carte pl-3 transition-shadow duration-200 ${l?"shadow-[inset_0_0_0_1.5px_#6840CC]":"shadow-[inset_0_0_0_1px_#E4DFF2]"}`,children:[P(Ad,{size:18,strokeWidth:2.2,className:"shrink-0 text-brume"}),P("input",{ref:o,type:"search",enterKeyHint:"search",autoComplete:"off","aria-label":s,placeholder:r,value:t,onChange:p=>e(p.target.value),onFocus:()=>c(!0),onKeyDown:p=>{var f,v;p.key==="Enter"&&((f=o.current)==null||f.blur()),p.key==="Escape"&&(p.preventDefault(),p.stopPropagation(),e(""),c(!1),(v=o.current)==null||v.blur(),a==null||a())},className:"min-w-0 flex-1 appearance-none bg-transparent py-3 text-corps text-encre outline-hidden placeholder:text-brume"}),t?P("button",{"aria-label":"Effacer la recherche",onPointerDown:p=>p.preventDefault(),onClick:()=>{var p;e(""),(p=o.current)==null||p.focus()},className:"flex h-11 w-11 shrink-0 items-center justify-center text-brume",children:P("span",{className:"flex h-[18px] w-[18px] items-center justify-center rounded-full bg-brume text-white",children:P(Mn,{size:12,strokeWidth:3})})}):P("span",{className:"w-3"})]}),!i&&(l||a)&&P("button",{onPointerDown:p=>p.preventDefault(),onClick:()=>{var p;e(""),c(!1),(p=o.current)==null||p.blur(),a==null||a()},className:"presse min-h-11 shrink-0 text-corps text-teinte-fonce",children:"Annuler"})]})}function ml(t,e){const r=t.replace("#",""),s=parseInt(r.length===3?[...r].map(o=>o+o).join(""):r,16),a=e>0?255:0,n=Math.abs(e);return`#${[s>>16&255,s>>8&255,s&255].map(o=>Math.round(o+(a-o)*n)).map(o=>o.toString(16).padStart(2,"0")).join("")}`}function W1({icon:t,tint:e="#7A5AE0",label:r,hint:s,value:a,onClick:n,danger:i,chevron:o=!0,last:l}){return K(n?"button":"div",{onClick:n,className:`flex w-full items-center gap-3 pl-4 text-left ${n?"presse-ligne ligne-glisse":""}`,children:[t&&P("span",{className:"vignette flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px]",style:{background:ml(i?"#FF453A":e,.8),color:ml(i?"#FF453A":e,-.22)},children:t}),K("span",{className:`ligne-trait flex min-h-[48px] min-w-0 flex-1 items-center gap-2 py-2 pr-4 ${l?"":"border-b border-trait"}`,children:[K("span",{className:"min-w-0 flex-1",children:[P("span",{className:`block wrap-break-word text-corps ${i?"text-rouge":""}`,children:r}),s&&P("span",{className:"block wrap-break-word text-note text-brume",children:s})]}),a&&P("span",{className:"max-w-[40%] shrink-0 truncate text-corps text-brume",children:a}),n&&o&&P(ed,{size:17,strokeWidth:2.6,className:"fleche shrink-0 text-pale"})]})]})}function K1({mochi:t,title:e,text:r,children:s}){return K("div",{className:"mx-4 flex flex-col items-center rounded-groupe bg-carte px-6 pb-6 pt-7 text-center shadow-carte",style:{backgroundImage:"radial-gradient(ellipse 75% 55% at 50% 22%, #f1ebff, transparent)"},children:[P(Dl,{pose:t}),P("p",{className:"font-rond text-titre2",children:e}),P("p",{className:"mt-1.5 text-sous text-brume",children:r}),s&&P("div",{className:"mt-5 w-full max-w-[280px]",children:s})]})}function C0(t){const[e,r]=S.useState(!1);return S.useLayoutEffect(()=>{if(!t)return r(!1);const s=document.querySelector(".app-frame"),a=()=>r(!!(s!=null&&s.querySelector('.nidoo-panes > :not([hidden]) [data-nidoo-sheet]:not(.fantome), :scope > [role="alertdialog"], :scope > [data-nidoo-sheet]:not(.fantome, [hidden])')));if(a(),!s||typeof MutationObserver>"u")return;const n=new MutationObserver(a);return n.observe(s,{childList:!0,subtree:!0}),()=>n.disconnect()},[t]),e}function J1(){const{fermerToast:t}=hc(),e=Yb(),r=S.useRef(new Set);S.useEffect(()=>{for(const i of e)r.current.has(i.id)||(r.current.add(i.id),i.tone==="err"?Ln():i.tone!=="info"&&!sd()&&ad(),i.tone==="ok"&&!i.action&&!Wr()&&Dd())},[e]);const s=i=>i.tone==="ok"&&!i.action&&!Wr(),a=[...vd().values()].filter(i=>i.bandeau&&i.phase==="attend"),n=C0(a.length+e.length>0);return K("div",{className:`nidoo-toasts ${n||a.length||e.some(i=>i.action)?"en-haut":""} pointer-events-none absolute inset-x-0 z-70 flex flex-col items-center gap-2 px-5`,"aria-live":"polite",children:[e.filter(s).map(i=>P("span",{className:"sr-only",children:i.text},i.id)),a.map(i=>P("div",{"data-vit":!0,className:"anim-hud verre flex items-center rounded-full p-1",children:P(bd,{dit:`Retiré : ${i.bandeau}`,duree:i.duree,onClick:()=>void yd(i.cle),className:"pointer-events-auto"},i.n)},i.cle)),e.filter(i=>!s(i)).map(i=>K("div",{"data-vit":!0,className:"anim-hud verre flex min-h-[44px] max-w-full items-center gap-2.5 rounded-full py-2 pl-2.5 pr-4 text-sous font-semibold text-encre",children:[P("span",{className:`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${i.tone==="err"?"bg-rouge":i.tone==="info"?"bg-teinte":"bg-vert"}`,children:i.tone==="err"?P(Td,{size:17,strokeWidth:2.6}):i.tone==="info"?P(wd,{size:17,strokeWidth:2.6}):P(nd,{size:17,strokeWidth:3})}),P("span",{className:"min-w-0",children:i.text}),i.action&&P("button",{onClick:()=>{Ct(),i.action.run(),t(i.id)},className:"presse pointer-events-auto -my-1 -mr-2 ml-1 min-h-11 shrink-0 rounded-full bg-teinte-doux px-3.5 text-sous font-bold text-teinte-fonce",children:i.action.label})]},i.id))]})}function E0({n:t,className:e=""}){const r=S.useRef(t),[s,a]=S.useState(null);return S.useEffect(()=>{if(t===r.current)return;const n=t>r.current?"monte":"descend";r.current=t,a(i=>({k:((i==null?void 0:i.k)??0)+1,sens:n}))},[t]),P("span",{className:`inline-block tabular-nums ${s?s.sens==="monte"?"chiffre-monte":"chiffre-descend":""} ${e}`,children:t},(s==null?void 0:s.k)??0)}function Y1({tour:t,couleur:e="#E8457A"}){return t?P("span",{className:"pointer-events-none absolute left-1/2 top-1/2 h-0 w-0","aria-hidden":"true",children:[0,1,2,3,4,5].map(r=>{const s=(r*60-90)*Math.PI/180,a=r%2?17:22;return P("svg",{viewBox:"0 0 24 24",className:"eclat absolute",style:{"--ex":`${Math.cos(s)*a}px`,"--ey":`${Math.sin(s)*a}px`,color:e,width:r%2?7:9,height:r%2?7:9,animationDelay:`${r*18}ms`},children:P("path",{fill:"currentColor",d:"M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.6C11.8 6.2 13.3 5 15.4 5 19 5 21.1 8.6 19.6 11.9 17.5 16.4 12 21 12 21z"})},r)})},t):null}function X1({phrases:t,vue:e,className:r=""}){return P("span",{className:`grid min-w-0 items-center ${r}`,children:t.map(s=>P("span",{"aria-hidden":s!==e,className:`col-start-1 row-start-1 min-w-0 transition-opacity duration-240 motion-reduce:transition-none ${s===e?"":"opacity-0"}`,children:s},s))})}function x0({o:t,choisi:e}){const r=t.icone;return K("span",{className:"flex flex-col items-center gap-[3px]",children:[K("span",{className:"relative flex h-[22px]",children:[P("span",{className:e?"onglet-saut":"inline-flex",children:P(r,{size:22,strokeWidth:e?2.3:2.1,className:e?"text-teinte-fonce":"text-encre opacity-65","aria-hidden":"true"})},e?"on":"off"),!!t.n&&P("span",{className:`absolute -top-[5px] left-3.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-teinte-doux px-1 text-[10.5px] font-extrabold tabular-nums leading-none text-teinte-fonce ring-2 ${e?"ring-white":"ring-[#f6f3fd]"}`,children:P("span",{"aria-hidden":"true",children:t.n>99?"99+":P(E0,{n:t.n})})})]}),K("span",{className:"onglet-nom whitespace-nowrap text-[12px] leading-[15px] max-[340px]:text-[11px] max-[340px]:tracking-[-0.35px]",children:[t.label,!!t.n&&K("span",{className:"sr-only",children:[" ",`${t.n} ${t.dit}`]})]})]})}function Z1({value:t,onChange:e,options:r,passage:s}){const a=Math.max(0,r.findIndex(l=>l.key===t)),n=S.useRef(null),i=r.every(l=>l.icone),o=l=>{if(!s||l===t)return e(l);gd(n.current,()=>e(l),{jusqua:typeof s=="string"?s:void 0})};return K("div",{ref:n,className:`ios-segments relative isolate flex min-h-11 p-[3px] ${i?"rounded-[26px]":"rounded-full"}`,role:"tablist",children:[P("span",{className:`absolute bottom-[3px] top-[3px] ${i?"rounded-[22px]":"rounded-full"} bg-white shadow-[0_2px_6px_rgba(29,26,43,0.08)] transition-transform duration-300`,style:{width:`calc((100% - 6px) / ${r.length})`,transform:`translateX(${a*100}%)`,transitionTimingFunction:"var(--ressort)"}}),r.map(l=>P("button",{role:"tab","aria-selected":t===l.key,tabIndex:t===l.key?0:-1,onKeyDown:c=>{var b,w;const p=r.findIndex(y=>y.key===l.key),f=c.key==="ArrowRight"?(p+1)%r.length:c.key==="ArrowLeft"?(p-1+r.length)%r.length:c.key==="Home"?0:c.key==="End"?r.length-1:-1;if(f<0)return;c.preventDefault(),o(r[f].key);const v=(b=c.currentTarget.parentElement)==null?void 0:b.querySelectorAll('[role="tab"]');(w=v==null?void 0:v[f])==null||w.focus()},onClick:()=>{ql(),o(l.key)},className:`segment relative z-10 min-h-11 min-w-0 flex-1 ${i?"rounded-[22px] pb-1.5 pt-[9px]":"rounded-full py-2"} text-note ${i?"":r.length>4?"whitespace-nowrap px-1 max-[380px]:px-0.5 max-[380px]:text-[12.5px]":r.length===3?"px-2 max-[380px]:px-0.5 max-[359px]:text-[13.5px] max-[359px]:tracking-[-0.02em]":"px-2 max-[380px]:px-1"} ${t===l.key?"font-bold text-encre":i?"font-medium text-encre/70":"font-medium text-encre/60"}`,children:i?P(x0,{o:l,choisi:t===l.key}):l.label},l.key))]})}function eq({n:t,taille:e=23}){const{vu:r,saut:s}=p0(t,"etoiles");return K(Oe.Fragment,{children:[P("span",{"data-cible":"etoiles",className:s?"etoile-saute inline-flex":"inline-flex",children:P(g0,{name:"picto-etoile",size:e})},s)," ",P("span",{className:"tabular-nums",children:r})]})}function tq({art:t="geste-coeur",count:e=14}){return P("div",{className:"pointer-events-none absolute inset-0 z-50 overflow-hidden","aria-hidden":!0,children:Array.from({length:e}).map((r,s)=>{const a=30+s*7%26,n={left:`${4+s*53%86}%`,bottom:"-60px",width:a,height:a,animation:`envol ${2.4+s*3%10/8}s ease-out ${s*.08}s both`,"--dx":`${s*37%80-40}px`,"--s":`${.9+s*11%8/10}`,"--r":`${s*29%50-25}deg`};return P("img",{src:`./art/${t}.webp`,alt:"",className:"absolute",style:n},s)})})}function rq({on:t,onChange:e,label:r,disabled:s}){return P("button",{type:"button",role:"switch","aria-checked":t,"aria-label":r,disabled:s,onClick:()=>{ql(),e(!t)},className:`interrupteur relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 ${t?"bg-teinte":"bg-[rgba(120,120,128,0.24)]"}`,children:P("span",{className:`interrupteur-pouce absolute top-[2px] h-[27px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.11),0_1px_1px_rgba(0,0,0,0.04)] ${t?"est-on":""}`})})}let is=null;function sq(t=!0){const e=S.useRef(null);return S.useEffect(()=>{if(!t)return;let r=0,s=0;const a=()=>{const n=e.current;if(n!=null&&n.isConnected)return void n.focus({preventScroll:!0});++r<20&&(s=requestAnimationFrame(a))};return a(),()=>cancelAnimationFrame(s)},[t]),e}const aq=t=>{t==null||t.focus({preventScroll:!0})};let Fn=!1;typeof window<"u"&&(window.addEventListener("keydown",t=>{(t.key==="Tab"||t.key.startsWith("Arrow"))&&(Fn=!0)},!0),window.addEventListener("pointerdown",()=>{Fn=!1},!0));function k0(t){return T0().then(()=>new Promise(e=>{if(!is)return e(-1);is({...t,resolve:e})}))}async function A0(t){if(!is)return window.confirm(t.title);t.destructive&&Ln();const e=t.icone??(t.destructive?P(_d,{size:24,strokeWidth:2.3}):void 0);return await k0({title:t.title,message:t.message,actions:[{label:t.confirm,destructive:t.destructive}],confirmation:{icone:e,destructive:t.destructive,jeu:t.jeu}})===0}function nq(){var w;const[t,e]=S.useState(null),[r,s]=S.useState(!1),[a,n]=S.useState(!1),i=S.useRef(void 0),o=S.useRef(!1);S.useEffect(()=>(is=y=>{window.clearTimeout(i.current),n(o.current),o.current=!1,s(!1),e(y)},()=>{is=null,window.clearTimeout(i.current)}),[]);const l=S.useRef(null),c=S.useRef(null),p=!!(t!=null&&t.confirmation)&&!r;if(S.useEffect(()=>{const y=document.documentElement;if(y.classList.contains("confirmation-ouverte")===p)return;y.classList.add("voile-en-fondu"),y.classList.toggle("confirmation-ouverte",p);const j=window.setTimeout(()=>y.classList.remove("voile-en-fondu"),320);return()=>window.clearTimeout(j)},[p]),S.useEffect(()=>()=>document.documentElement.classList.remove("confirmation-ouverte","voile-en-fondu"),[]),S.useEffect(()=>{if(!t)return;const y=document.activeElement instanceof HTMLElement?document.activeElement:null,j=()=>{var I;return Array.from(((I=l.current)==null?void 0:I.querySelectorAll('button:not([tabindex="-1"])'))??[])},C=requestAnimationFrame(()=>{var I,U;return(U=Fn?((I=l.current)==null?void 0:I.querySelector("[data-premier]"))??j()[0]:l.current)==null?void 0:U.focus({preventScroll:!0})}),A=()=>{t.resolve(-1),e(null)},k=I=>{var ee;if(I.key==="Escape"){I.preventDefault(),A();return}if(I.key!=="Tab")return;const U=j(),H=U[0],te=U[U.length-1];if(document.activeElement===l.current){I.preventDefault(),(ee=I.shiftKey?te:H)==null||ee.focus();return}I.shiftKey&&document.activeElement===H?(I.preventDefault(),te==null||te.focus()):!I.shiftKey&&document.activeElement===te&&(I.preventDefault(),H==null||H.focus())};window.addEventListener("keydown",k);const N=l.current;return()=>{var I;cancelAnimationFrame(C),window.removeEventListener("keydown",k),(I=c.current)==null||I.call(c),jc(y,N)}},[t]),!t)return null;const f=y=>{var j;o.current||((j=c.current)==null||j.call(c),o.current=!0,s(!0),t.resolve(y),i.current=window.setTimeout(()=>{o.current&&(o.current=!1,s(!1),e(null))},300))},v=y=>{var C;if(mc(y)){f(-1),Zb(y);return}(C=c.current)==null||C.call(c);const j=()=>{var A;(A=c.current)==null||A.call(c),f(-1)};c.current=()=>{y.removeEventListener("change",j),c.current=null},y.addEventListener("change",j),y.click()},b=t.confirmation;if(b!=null&&b.jeu){const y=t.actions[0];return K("div",{ref:l,tabIndex:-1,className:`absolute inset-0 z-60 outline-hidden flex items-center justify-center px-7 ${r?"pointer-events-none":""}`,style:{paddingTop:"var(--sat)",paddingBottom:"var(--sab)"},role:"alertdialog","aria-modal":"true","aria-labelledby":"confirmation-titre","aria-describedby":t.message?"confirmation-texte":void 0,children:[P("button",{"data-haptique":"non",className:`${r?"anim-efface":a?"":"anim-fondu"} absolute inset-0 bg-[#31224e]/30`,onClick:()=>f(-1),tabIndex:-1,"aria-label":"Annuler"}),K("div",{className:`${r?"dialogue-sort":"dialogue-entre"} jeu-dialogue relative w-full max-w-[310px] px-5 pb-5 pt-6 text-center`,children:[b.icone&&P("span",{className:"jeu-dialogue-icone mx-auto mb-3 flex h-14 w-14 items-center justify-center","aria-hidden":"true",children:b.icone}),P("p",{id:"confirmation-titre",className:"font-rond text-[22px] font-extrabold leading-7 text-encre",children:t.title}),t.message&&P("p",{id:"confirmation-texte",className:"mt-1 text-sous font-semibold text-brume",children:t.message}),K("div",{className:"mt-5 flex gap-2.5",children:[P("button",{"data-premier":!0,onClick:()=>f(-1),className:"jeu-dialogue-bouton flex-1 bg-[#fff]",children:"Rester"}),P("button",{"data-haptique":b.destructive?"alerte":void 0,onClick:()=>f(0),className:`jeu-dialogue-bouton flex-1 ${b.destructive?"jeu-dialogue-rouge":"bg-[#E9E0FA]"}`,children:y==null?void 0:y.label})]})]})]})}if(b){const y=t.actions[0];return K("div",{ref:l,tabIndex:-1,className:`absolute inset-0 z-60 outline-hidden flex items-center justify-center px-7 ${r?"pointer-events-none":""}`,style:{paddingTop:"var(--sat)",paddingBottom:"var(--sab)"},role:"alertdialog","aria-modal":"true","aria-labelledby":"confirmation-titre","aria-describedby":t.message?"confirmation-texte":void 0,children:[P("button",{"data-haptique":"non",className:`${r?"anim-efface":a?"":"anim-fondu"} absolute inset-0 bg-black/30`,onClick:()=>f(-1),tabIndex:-1,"aria-label":"Annuler"}),K("div",{className:`${r?"dialogue-sort":"dialogue-entre"} relative w-full max-w-[310px] rounded-[24px] bg-carte px-5 pb-1.5 pt-5 text-center shadow-[0_20px_50px_-24px_rgba(29,26,43,0.5)]`,children:[b.icone&&P("span",{className:`mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full [&_svg]:h-[19px] [&_svg]:w-[19px] ${b.destructive?"bg-[#FDE8EC] text-rouge":"bg-teinte-doux text-teinte-fonce"}`,"aria-hidden":"true",children:b.icone}),P("p",{id:"confirmation-titre",className:"font-rond text-[19px] font-bold leading-6",children:t.title}),t.message&&P("p",{id:"confirmation-texte",className:"mt-1 max-h-[34dvh] overflow-y-auto whitespace-pre-line wrap-anywhere text-note text-brume",children:t.message}),P("button",{"data-haptique":b.destructive?"alerte":void 0,onClick:()=>f(0),style:{boxShadow:"none"},className:`presse mt-4 flex min-h-[46px] w-full items-center justify-center rounded-full px-5 py-2.5 text-corps font-bold leading-snug text-white ${b.destructive?"bg-rouge":"ios-primary"}`,children:y==null?void 0:y.label}),P("button",{"data-premier":b.destructive||void 0,onClick:()=>f(b.second?1:-1),className:"presse min-h-11 w-full rounded-full text-sous font-semibold text-brume",children:b.second&&((w=t.actions[1])==null?void 0:w.label)||"Annuler"})]})]})}return K("div",{ref:l,tabIndex:-1,className:`absolute inset-0 z-60 outline-hidden flex flex-col justify-end px-2.5 ${r?"pointer-events-none":""}`,style:{paddingBottom:"calc(var(--sab) + 10px)"},role:"alertdialog","aria-modal":"true","aria-label":t.title??"Actions",children:[P("button",{"data-haptique":"non",className:`${r?"anim-efface":a?"":"anim-fondu"} absolute inset-0 bg-black/30`,onClick:()=>f(-1),tabIndex:-1,"aria-label":"Annuler"}),K("div",{className:`${r?"anim-descend":"anim-monte"} feuille-actions relative`,children:[K("div",{className:"verre overflow-hidden rounded-[26px] bg-white/85",children:[(t.title||t.message)&&K("div",{className:"border-b border-trait px-5 py-3.5 text-center",children:[t.title&&P("p",{className:"wrap-anywhere text-note font-semibold text-brume",children:t.title}),t.message&&P("p",{className:"mt-0.5 max-h-[34dvh] overflow-y-auto whitespace-pre-line wrap-anywhere text-note text-brume",children:t.message})]}),t.actions.map((y,j)=>P("button",{"data-haptique":y.destructive?"alerte":void 0,onClick:()=>{var C;return(C=y.fichier)!=null&&C.current?v(y.fichier.current):f(j)},className:`presse-ligne h-[56px] w-full text-titre3 font-normal ${j>0?"border-t border-trait":""} ${y.destructive?"text-rouge":"text-teinte"}`,children:y.label},y.label))]}),P("button",{onClick:()=>f(-1),className:"presse-ligne verre mt-2 h-[56px] w-full rounded-[26px] bg-white text-titre3 font-semibold text-teinte",children:"Annuler"})]})]})}function iq({derriere:t=!1}={}){const e=S.useMemo(()=>Array.from({length:26},(r,s)=>({x:s*37%100,d:.9+s*13%9/10,r:s*47%360,c:["#8E6CF0","#F58B5C","#FFC93C","#3FBF7F","#F06BAA","#5B9FE0"][s%6],l:s*7%5})),[]);return S.useEffect(()=>td(),[]),P("div",{className:`pointer-events-none fixed inset-0 ${t?"z-0":"z-70"} overflow-hidden`,"aria-hidden":"true",children:e.map((r,s)=>P("span",{className:"absolute top-[-20px] block h-3 w-2 rounded-[2px]",style:{left:`${r.x}%`,background:r.c,transform:`rotate(${r.r}deg)`,animation:`confetti ${r.d+1.2}s ${r.l*.08}s cubic-bezier(0.3, 0.6, 0.5, 1) forwards`}},s))})}const oq=(t,e)=>A0({title:`${t.charAt(0).toUpperCase()}${t.slice(1)} pour ${e} étoile${e>1?"s":""} ?`,message:"Les étoiles sont à toute la famille.",confirm:"Acheter"});function lq({id:t,label:e,aide:r,children:s,className:a="",compact:n=!1,erreur:i,etoile:o=!1}){return K("div",{className:a,children:[K("div",{className:"mb-1.5 flex items-baseline justify-between gap-3 px-1",children:[K("label",{htmlFor:t,className:`${n?"text-sous":"text-corps"} font-semibold text-encre`,children:[e,o&&K(Oe.Fragment,{children:[P("span",{"aria-hidden":"true",children:" *"}),P("span",{className:"sr-only",children:" (obligatoire)"})]})]}),!o&&P("span",{className:"text-note text-brume",children:"Obligatoire"})]}),P("div",{className:`overflow-hidden rounded-[14px] border bg-carte focus-within:ring-2 ${i?"border-peche focus-within:border-peche focus-within:ring-peche/15":"border-[#E3DFEB] focus-within:border-teinte focus-within:ring-teinte/15"}`,children:s}),i?P("p",{id:`${t}-aide`,role:"alert",className:"anim-entre mt-1.5 px-1 text-note font-semibold text-peche-fonce",children:i}):r?P("p",{id:`${t}-aide`,className:"mt-1.5 px-1 text-note text-brume",children:r}):null]})}const uq="h-[52px] w-full bg-transparent px-4 text-corps text-encre outline-hidden placeholder:text-brume";function cq(t,e,r=160,s=[],a={x:0,y:0}){const n=S.useRef(null),[i,o]=S.useState(null);return S.useLayoutEffect(()=>{const l=n.current,c=l==null?void 0:l.closest(".overflow-y-auto"),p=c==null?void 0:c.firstElementChild;if(!t||!l||!c||!p)return o(null);const f=()=>{const j=n.current;if(!j||!j.isConnected||!c.contains(j))return;const C=document.activeElement;if(document.documentElement.classList.contains("kb-ouvert")||C instanceof HTMLElement&&C.matches("input, textarea")&&c.contains(C))return;const A=getComputedStyle(c),k=c.clientHeight-parseFloat(A.paddingTop)-parseFloat(A.paddingBottom),N=p.offsetHeight-j.offsetHeight,I=c.clientWidth-parseFloat(A.paddingLeft)-parseFloat(A.paddingRight)-a.x,U=Math.floor(Math.max(r,Math.min(k-N,I/e+a.y)));o(H=>H!==null&&Math.abs(H-U)<3?H:U)};f();const v=new ResizeObserver(f);v.observe(c),v.observe(p);const b=()=>window.setTimeout(f,340);c.addEventListener("focusout",b);let w=document.documentElement.classList.contains("kb-ouvert");const y=new MutationObserver(()=>{const j=document.documentElement.classList.contains("kb-ouvert");w&&!j&&requestAnimationFrame(f),w=j});return y.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),()=>{v.disconnect(),y.disconnect(),c.removeEventListener("focusout",b)}},[t,e,r,...s]),{ref:n,h:i}}function T0(){return li()?new Promise(t=>window.setTimeout(t,320)):Promise.resolve()}function dq(t,e="nearest",r=!0){if(!(t instanceof HTMLElement))return;let s=t.parentElement;for(;s&&!/(auto|scroll)/.test(getComputedStyle(s).overflowY);)s=s.parentElement;if(!s)return;const a=t.getBoundingClientRect(),n=s.getBoundingClientRect(),i=12;let o=0;if(e==="start"?o=a.top-n.top-i:e==="end"?o=a.bottom-n.bottom+i:e==="center"?o=a.top+a.height/2-(n.top+n.height/2):o=a.bottom>n.bottom-i?a.bottom-n.bottom+i:a.top<n.top+i?a.top-n.top-i:0,!o)return;const l=Math.max(0,s.scrollHeight-s.clientHeight);s.scrollTo({top:Math.min(l,Math.max(0,s.scrollTop+o)),behavior:r&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"auto"})}function pq(t,e="voir"){const r=()=>{};let s=(t==null?void 0:t.parentElement)??null;for(;s&&!/(auto|scroll)/.test(getComputedStyle(s).overflowY);)s=s.parentElement;if(!t||!s||!s.clientHeight)return r;const a=s,n=t.getBoundingClientRect(),i=a.getBoundingClientRect(),o=e==="debut"?n.top-i.top-12:jl(n.top,n.bottom,i.top+12,i.bottom-12),l=a.scrollTop,c=Math.max(0,l+o);return Math.abs(c-l)<2?r:window.matchMedia("(prefers-reduced-motion: reduce)").matches?(a.scrollTop=c,r):fd(a,l,c)}function R0(t,e){var v;const r=e==="contenu"?t:t.parentElement;if(!r||!r.getClientRects().length||ud())return;const s=cd(r);if(!s||!s.clientHeight)return;const a=dd(s),n=a.haut+12,i=a.bas-12,o=r.getBoundingClientRect(),l=e==="contenu"?(v=t.previousElementSibling)==null?void 0:v.getBoundingClientRect():void 0,c=l&&l.height&&o.bottom-l.top<=i-n?l.top:o.top,p=jl(c,o.bottom,n,i,e==="fin"?"fin":"debut"),f=Math.min(Math.max(0,s.scrollHeight-s.clientHeight),Math.max(0,s.scrollTop+p));Math.abs(f-s.scrollTop)>1&&s.scrollTo({top:f,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}function hq(t){li()?window.setTimeout(t,320):t()}function mq({children:t,className:e=""}){const r=S.useRef(null),s=S.useRef(0),a=S.useRef(null);return S.useLayoutEffect(()=>{var l,c,p;const n=r.current;if(!(n!=null&&n.animate))return;const i=((l=a.current)==null?void 0:l.playState)==="running"?n.getBoundingClientRect().height:s.current;(c=a.current)==null||c.cancel();const o=n.offsetHeight;s.current=o,!(!i||!o||Math.abs(i-o)<2||(p=window.matchMedia)!=null&&p.call(window,"(prefers-reduced-motion: reduce)").matches)&&(a.current=Fl(n.animate([{height:`${i}px`},{height:`${o}px`}],{duration:260,easing:b0,fill:"backwards"}),440))}),P("div",{ref:r,className:`overflow-hidden ${e}`,children:t})}function fq(t){const e=S.useRef(t),[r,s]=S.useState(!1);return S.useEffect(()=>{if(e.current===t)return;e.current=t,s(!0);const a=window.setTimeout(()=>s(!1),700);return()=>window.clearTimeout(a)},[t]),r?"pastille-change":""}function gq({apres:t,children:e}){const[r,s]=S.useState(()=>t&&!Wr()?"plie":"pose");return S.useEffect(()=>{if(r==="pose")return;const a=r==="plie"?requestAnimationFrame(()=>s("ouvre")):window.setTimeout(()=>s("pose"),420);return()=>r==="plie"?cancelAnimationFrame(a):window.clearTimeout(a)},[r]),P("div",{className:r==="pose"?void 0:"grid",style:r==="pose"?void 0:{gridTemplateRows:r==="plie"?"0fr":"1fr",opacity:r==="plie"?0:1,transition:"grid-template-rows 380ms cubic-bezier(0.32, 0.72, 0, 1), opacity 260ms ease 90ms"},children:P("div",{className:r==="pose"?"flow-root":"min-h-0 overflow-hidden",children:e})})}function vq({ouvert:t,children:e,className:r="",deborde:s=0,guider:a,signal:n=0,id:i,accorde:o=!1}){const l=S.useRef(null),c=S.useRef({ouvert:t,signal:0});return S.useEffect(()=>{const p=!c.current.ouvert||c.current.signal!==n;if(c.current={ouvert:t,signal:n},!t||!p||!a)return;const f=window.setTimeout(()=>{v(),l.current&&!document.querySelector("[data-keyboard]")&&R0(l.current,a)},window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:320),v=()=>{window.clearTimeout(f),window.removeEventListener("pointerdown",v),window.removeEventListener("touchstart",v),window.removeEventListener("wheel",v)};return window.addEventListener("pointerdown",v,{passive:!0}),window.addEventListener("touchstart",v,{passive:!0}),window.addEventListener("wheel",v,{passive:!0}),v},[t,a,n]),P("div",{ref:l,id:i,className:`grid ${r}`,style:{gridTemplateRows:t?"1fr":"0fr",opacity:t?1:0,transition:Wr()?"none":t?"grid-template-rows 380ms cubic-bezier(0.32, 0.72, 0, 1), opacity 260ms ease 90ms":`grid-template-rows ${o?"380ms cubic-bezier(0.32, 0.72, 0, 1)":"400ms cubic-bezier(0.3, 0.05, 0.2, 1)"}, opacity 200ms ease-out`},"aria-hidden":!t||void 0,inert:t?void 0:"",children:P("div",{className:"min-h-0 overflow-hidden",style:s?{marginInline:-s,paddingInline:s}:void 0,children:e})})}export{iq as $,M1 as A,G1 as B,c_ as C,Nd as D,tq as E,d_ as F,hc as G,p0 as H,Qw as I,eq as J,p_ as K,Ji as L,Q0 as M,E0 as N,ei as O,Kn as P,f_ as Q,h_ as R,H1 as S,v_ as T,m_ as U,k0 as V,g_ as W,b_ as X,dl as Y,pq as Z,dq as _,Ja as a,rq as a$,A1 as a0,N0 as a1,lr as a2,Gw as a3,Kw as a4,Ww as a5,Jw as a6,Wp as a7,Yw as a8,Xw as a9,Hp as aA,Bw as aB,Mw as aC,$w as aD,rt as aE,Nw as aF,Fw as aG,n_ as aH,Gp as aI,Sw as aJ,Ew as aK,xw as aL,zw as aM,Cw as aN,Dw as aO,Z1 as aP,Nr as aQ,Yn as aR,Xl as aS,_w as aT,Jn as aU,yw as aV,bw as aW,Bi as aX,Dp as aY,Fp as aZ,ww as a_,Zw as aa,e_ as ab,t_ as ac,r_ as ad,a_ as ae,s_ as af,Bp as ag,Ow as ah,Hw as ai,it as aj,Tw as ak,zp as al,Aw as am,Lw as an,Gs as ao,o_ as ap,_a as aq,l_ as ar,u_ as as,i_ as at,Kp as au,Vw as av,Uw as aw,ru as ax,kw as ay,Iw as az,Wr as b,I0 as b$,Zb as b0,vw as b1,t0 as b2,Y0 as b3,wt as b4,Kt as b5,vq as b6,Xb as b7,gh as b8,z0 as b9,Hl as bA,Oy as bB,Ly as bC,My as bD,Ny as bE,$y as bF,Xa as bG,Rd as bH,Iy as bI,Hy as bJ,Gy as bK,V1 as bL,mq as bM,gy as bN,vy as bO,gq as bP,hy as bQ,Kd as bR,py as bS,rn as bT,m1 as bU,Gd as bV,P_ as bW,I1 as bX,j_ as bY,X0 as bZ,p1 as b_,uq as ba,lq as bb,B0 as bc,Ol as bd,Hd as be,Vn as bf,pp as bg,Vl as bh,Un as bi,dp as bj,Bb as bk,Nb as bl,xy as bm,Uy as bn,Oi as bo,Fy as bp,Kr as bq,Ry as br,ky as bs,By as bt,up as bu,zy as bv,Ty as bw,Ay as bx,Dy as by,Vy as bz,h1 as c,ep as c$,G0 as c0,dh as c1,Np as c2,n1 as c3,ry as c4,uh as c5,E1 as c6,Hb as c7,Qb as c8,Gb as c9,r1 as cA,s1 as cB,R_ as cC,Z_ as cD,T_ as cE,Dh as cF,cq as cG,T0 as cH,o1 as cI,Am as cJ,Zd as cK,f1 as cL,ay as cM,ny as cN,iy as cO,oy as cP,zn as cQ,Il as cR,_y as cS,Z0 as cT,Dl as cU,dy as cV,fq as cW,Q1 as cX,Jd as cY,by as cZ,wy as c_,S1 as ca,j1 as cb,P1 as cc,_1 as cd,na as ce,q1 as cf,Kb as cg,C1 as ch,j0 as ci,U0 as cj,rb as ck,V0 as cl,W1 as cm,fw as cn,Y1 as co,X1 as cp,oq as cq,Mb as cr,hq as cs,vu as ct,Zh as cu,e1 as cv,z_ as cw,Pa as cx,Re as cy,S_ as cz,R1 as d,Fi as d$,yy as d0,fy as d1,$0 as d2,Xd as d3,Ey as d4,uy as d5,my as d6,Yd as d7,cy as d8,G_ as d9,$_ as dA,Q_ as dB,W_ as dC,t1 as dD,Y_ as dE,Lh as dF,X_ as dG,om as dH,ti as dI,an as dJ,M_ as dK,D_ as dL,F_ as dM,A_ as dN,Td as dO,x_ as dP,k_ as dQ,Rm as dR,u1 as dS,l1 as dT,Eu as dU,i1 as dV,Tm as dW,aq as dX,w1 as dY,Zy as dZ,gw as d_,qy as da,$1 as db,Sy as dc,Cy as dd,Py as de,ly as df,ja as dg,I_ as dh,C_ as di,N_ as dj,L_ as dk,yu as dl,wu as dm,B_ as dn,U_ as dp,bu as dq,V_ as dr,Ih as ds,Qs as dt,O_ as du,lm as dv,E_ as dw,em as dx,Cm as dy,J_ as dz,ey as e,Ch as e$,mb as e0,v1 as e1,bb as e2,g1 as e3,Gn as e4,gp as e5,la as e6,ew as e7,Hn as e8,dw as e9,iw as eA,Xy as eB,Gl as eC,bp as eD,tw as eE,xp as eF,lw as eG,Wy as eH,Pp as eI,uw as eJ,sw as eK,rw as eL,U1 as eM,K_ as eN,a1 as eO,J0 as eP,T1 as eQ,c1 as eR,nq as eS,J1 as eT,W0 as eU,K0 as eV,ty as eW,Fl as eX,H_ as eY,d1 as eZ,k1 as e_,Qy as ea,mp as eb,Yy as ec,F1 as ed,ml as ee,N1 as ef,y1 as eg,qw as eh,Li as ei,K1 as ej,L1 as ek,sq as el,B1 as em,Pw as en,jy as eo,H0 as ep,Jy as eq,Ky as er,cw as es,hw as et,pw as eu,ow as ev,mw as ew,aw as ex,Qn as ey,nw as ez,$n as f,ie as f0,Sh as f1,Ah as f2,kh as f3,hb as f4,pb as f5,Ph as f6,jh as f7,Me as f8,jw as f9,ys as fa,A0 as g,lu as h,O1 as i,lh as j,uu as k,sp as l,w_ as m,sy as n,y_ as o,q_ as p,__ as q,li as r,g0 as s,D1 as t,x1 as u,f0 as v,z1 as w,Pc as x,Rw as y,b1 as z};
