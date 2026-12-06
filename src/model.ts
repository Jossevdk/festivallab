export const ZONES = [
  {id:'M',name:'Mainstage',color:'#744ce8',capacity:2400,start:1200},
  {id:'T',name:'The Tent',color:'#ee8858',capacity:1800,start:800},
  {id:'L',name:'Live Garden',color:'#349f8b',capacity:1400,start:600},
  {id:'D',name:'Discovery',color:'#dc6e9c',capacity:1000,start:400},
  {id:'F',name:'Food court',color:'#ba8709',capacity:1400,start:900},
  {id:'R',name:'Rustzone',color:'#398daf',capacity:1000,start:700},
  {id:'K',name:'Camping',color:'#778d3c',capacity:2200,start:1400},
  {id:'U',name:'Al vertrokken',color:'#8c8899',capacity:null,start:0},
] as const;
export const B = [[55,5,3,2,15,12,10,0],[5,55,5,3,10,8,8,0],[3,5,55,5,8,7,6,0],[2,3,5,55,7,5,4,0],[15,15,15,15,35,15,12,0],[8,7,7,10,10,35,10,0],[10,8,8,8,12,15,47,0],[2,2,2,2,3,3,3,100]];
export const X0:number[] = ZONES.map(z=>z.start);
export const PROFILES = {headliner:{label:'Headliner',factor:4,cost:40},pull:{label:'Publiekstrekker',factor:2,cost:20},discovery:{label:'Ontdekking',factor:1,cost:10}} as const;
export const GENRES = ['Pop / urban','Electronic','Rock / alternative','Gemengd'] as const;
export type Genre = typeof GENRES[number];
export type Profile = keyof typeof PROFILES;
export type Act = {id:string;name:string;genre:Genre;profile:Profile};
export type Input = {acts:Act[];schedule:string[][];expansions:number[]};
export type Plan = {id:string;name:string;input:Input;prediction:string;explanation:string;createdAt:string};
export type Recovery = {slots:(string|null)[];reserve:boolean;reserveName:string;expansions:number[];prediction:string;explanation:string};
export type Result = {states:number[][];matrices:number[][][];caps:(number|null)[][];average:number;peaks:{value:number;step:number}[];overflows:{zone:number;step:number;amount:number;capacity:number}[];cost:number};
export const COL_EPS = 1e-12, LIMIT_EPS = 1e-7;
export const clone = <T,>(x:T):T=>structuredClone(x);
export const fmt = (n:number, digits=0)=>new Intl.NumberFormat('nl-BE',{maximumFractionDigits:digits,minimumFractionDigits:digits}).format(n);
export function makeInput():Input {
 const acts = Array.from({length:12},(_,i)=>({id:`act-${i+1}`,name:`Act ${i+1}`,genre:GENRES[i%4],profile:(i<2?'headliner':i<6?'pull':'discovery') as Profile}));
 return {acts,schedule:[['act-1','act-7','act-3','act-8'],['act-9','act-4','act-10','act-2'],['act-5','act-11','act-6','act-12']],expansions:[]};
}
export function referenceInput():Input {
 const input=makeInput(); input.schedule=[['act-3','act-4','act-5','act-6'],['act-7','act-8','act-9','act-10'],['act-1','act-2','act-11','act-12']]; return input;
}
export function bookingCost(input:Input) { return input.acts.reduce((sum,a)=>sum+PROFILES[a.profile].cost,0)+input.expansions.length*25; }
export function validateInput(input:Input):string[] {
 const errors:string[]=[];
 if(input.acts.length!==12) errors.push('Boek precies twaalf acts.');
 const ids=input.acts.map(a=>a.id),names=input.acts.map(a=>a.name.trim().toLocaleLowerCase('nl'));
 if(new Set(ids).size!==ids.length)errors.push('Elke act moet een uniek ID hebben.');
 if(names.some(n=>!n))errors.push('Geef elke act een naam.');
 if(new Set(names).size!==names.length)errors.push('Twee acts hebben dezelfde naam. Geef ze een onderscheidende naam.');
 if(input.acts.filter(a=>a.profile==='headliner').length<2)errors.push('Kies minstens twee headliners.');
 if(input.acts.filter(a=>a.profile==='pull').length<4)errors.push('Kies minstens vier andere publiekstrekkers.');
 if(new Set(input.acts.map(a=>a.genre)).size<3)errors.push('Kies minstens drie genrelabels.');
 if(input.schedule.length!==3||input.schedule.some(r=>r.length!==4)) errors.push('Vul vier podia in drie rondes.');
 const slots=input.schedule.flat();
 if(slots.length!==12||new Set(slots).size!==12||slots.some(id=>!ids.includes(id)))errors.push('Plan elke act precies één keer in.');
 if(new Set(input.expansions).size!==input.expansions.length||input.expansions.length>2||input.expansions.some(i=>!Number.isInteger(i)||i<0||i>3))errors.push('Breid maximaal twee verschillende podia uit.');
 if(bookingCost(input)>270)errors.push(`Je plan kost ${bookingCost(input)} punten. Het budget is 270.`);
 return errors;
}
export function factors(input:Input, round:number):number[] {return input.schedule[round].map(id=>{const a=input.acts.find(a=>a.id===id); return a?PROFILES[a.profile].factor:0.25;});}
export function matrix(stageFactors:number[]):number[][] {
 if(stageFactors.length!==4||stageFactors.some(n=>!Number.isFinite(n)||n<=0))throw Error('Vier positieve, eindige podiumfactoren vereist.');
 const weights=[...stageFactors,1,1,1,1];
 const raw=B.map((row,i)=>row.map(n=>n*weights[i]));
 const sums=B[0].map((_,j)=>raw.reduce((s,row)=>s+row[j],0));
 return raw.map(row=>row.map((n,j)=>n/sums[j]));
}
export function multiply(m:number[][],x:number[]):number[] {return m.map(row=>row.reduce((s,n,j)=>s+n*x[j],0));}
export function capacities(expansions:number[]):(number|null)[] {return ZONES.map((z,i)=>z.capacity===null?null:z.capacity+(expansions.includes(i)?400:0));}
export function summarize(states:number[][],matrices:number[][][],caps:(number|null)[][],cost:number):Result {
 const peaks=ZONES.map((_,i)=>{let value=-Infinity,step=0;states.forEach((x,t)=>{if(x[i]>value){value=x[i];step=t;}});return {value,step};});
 const overflows:Result['overflows']=[];
 states.forEach((x,step)=>x.forEach((n,zone)=>{const c=caps[step][zone];if(c!==null&&n>c+LIMIT_EPS)overflows.push({zone,step,amount:n-c,capacity:c});}));
 const average=states.slice(1).reduce((s,x)=>s+x.slice(0,4).reduce((a,b)=>a+b,0),0)/12;
 return {states,matrices,caps,average,peaks,overflows,cost};
}
export function simulate(input:Input):Result {
 const matrices=[0,1,2].map(r=>matrix(factors(input,r))),states=[X0.slice()];
 for(let t=0;t<12;t++)states.push(multiply(matrices[Math.floor(t/4)],states[t]));
 return summarize(states,matrices,states.map(()=>capacities(input.expansions)),bookingCost(input));
}
export function initialRecovery(plan:Plan):Recovery {return {slots:[null,...plan.input.schedule[2].slice(1)],reserve:false,reserveName:'Reserveact',expansions:[],prediction:'',explanation:''};}
export function validateRecovery(plan:Plan,recovery:Recovery):string[] {
 const errors:string[]=[];
 const remaining=plan.input.schedule[2].slice(1),expected=[...remaining,...(recovery.reserve?['reserve']:[])];
 const ids=recovery.slots.filter((id):id is string=>id!==null);
 if(recovery.slots.length!==4||ids.length!==expected.length||new Set(ids).size!==ids.length||ids.some(id=>!expected.includes(id))||expected.some(id=>!ids.includes(id)))errors.push('Behoud de drie resterende acts; de afgezegde act kan niet terugkomen.');
 if(!recovery.reserve&&recovery.slots.filter(id=>id===null).length!==1)errors.push('Zonder reserveact blijft precies één podium leeg.');
 if(recovery.reserve&&(!recovery.reserveName.trim()||plan.input.acts.some(a=>a.name.trim().toLowerCase()===recovery.reserveName.trim().toLowerCase())))errors.push('Geef de reserveact een unieke naam.');
 const exp=[...plan.input.expansions,...recovery.expansions];
 if(exp.length>2||new Set(exp).size!==exp.length||exp.some(i=>!Number.isInteger(i)||i<0||i>3)) errors.push('Maximaal twee uitbreidingen totaal, één per podium.');
 const cost=bookingCost(plan.input)+(recovery.reserve?20:0)+recovery.expansions.length*25;
 if(cost>270)errors.push(`Herstel kost ${cost} punten; maximaal 270. Er is geen terugbetaling.`);
 return errors;
}
export function simulateRecovery(plan:Plan,recovery:Recovery):Result {
 const errors=validateRecovery(plan,recovery);if(errors.length)throw Error(errors.join(' '));
 const original=simulate(plan.input),states=original.states.slice(0,9).map(x=>x.slice());
 const f=recovery.slots.map(id=>id===null?0.25:id==='reserve'?2:PROFILES[plan.input.acts.find(a=>a.id===id)!.profile].factor);
 const m=matrix(f);
 for(let t=8;t<12;t++)states.push(multiply(m,states[t]));
 const caps=states.map((_,t)=>capacities([...plan.input.expansions,...(t>=9?recovery.expansions:[])]));
 return summarize(states,[...original.matrices.slice(0,2),m],caps,original.cost+(recovery.reserve?20:0)+25*recovery.expansions.length);
}
export function parseProbability(s:string):{value?:number;error?:string} {
 if(!s.trim())return {error:'Vul een kans in.'};
 if(!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s.trim()))return {error:'Gebruik een getal met een komma of punt.'};
 const value=Number(s.replace(',','.'));
 if(value<0||value>1)return {error:value===15?'15 betekent 1500%. Vul 0,15 in voor 15%.':'Een kans ligt tussen 0 en 1. Gebruik bijvoorbeeld 0,15 voor 15%.'};
 return {value};
}
export function validateColumn(values:string[],col:number):string[] {
 const parsed=values.map(parseProbability),errors=parsed.flatMap((p,i)=>p.error?[`${ZONES[i].id}: ${p.error}`]:[]);
 if(errors.length)return errors;
 if(Math.abs(parsed.reduce((s,p)=>s+p.value!,0)-1)>COL_EPS)return ['De kolom telt niet op tot 1. Controleer alle acht bestemmingen.'];
 if(parsed.some((p,i)=>Math.abs(p.value!-B[i][col]/100)>COL_EPS))return ['De som klopt, maar de verdeling niet. Vergelijk de kansen met de bestemmingsaantallen.'];
 return [];
}
export function sameActsDifferentPlacement(a:Plan,b:Plan):boolean {
 const key=(p:Plan)=>JSON.stringify([...p.input.acts].sort((a,b)=>a.id.localeCompare(b.id)));
 return key(a)===key(b)&&JSON.stringify(a.input.schedule)!==JSON.stringify(b.input.schedule);
}
export const GROUP_SHARES=[0.4,0.35,0.25];
export const PREFERENCES=[[1.6,0.7,0.8,1],[0.7,1.6,0.8,1],[0.8,0.8,1.6,1]];
export function groupMatrix(input:Input,round:number,group:number,changedAct='',adjustment=1):number[][] {
 return matrix(input.schedule[round].map(id=>{const a=input.acts.find(a=>a.id===id);return a?PROFILES[a.profile].factor*PREFERENCES[group][GENRES.indexOf(a.genre)]*(a.id===changedAct?adjustment:1):0.25;}));
}
export function blockMatrix(blocks:number[][][]):number[][] {return Array.from({length:24},(_,i)=>Array.from({length:24},(_,j)=>Math.floor(i/8)===Math.floor(j/8)?blocks[Math.floor(i/8)][i%8][j%8]:0));}
export function simulateGroups(input:Input,visitors=6000,changedAct='',adjustment=1) {
 const matrices=GROUP_SHARES.map((_,g)=>[0,1,2].map(r=>groupMatrix(input,r,g,changedAct,adjustment)));
 const groups=GROUP_SHARES.map((share,g)=>{const states=[X0.map(n=>n*share*visitors/6000)];for(let t=0;t<12;t++)states.push(multiply(matrices[g][Math.floor(t/4)],states[t]));return states;});
 const states=groups[0].map((_,t)=>ZONES.map((_,i)=>groups.reduce((s,g)=>s+g[t][i],0)));
 return {groups,matrices,result:summarize(states,[],states.map(()=>capacities(input.expansions)),bookingCost(input)),target:visitors*3500/6000};
}
