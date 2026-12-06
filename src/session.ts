import { z } from 'zod';
import { B, GENRES, clone, initialRecovery, makeInput, referenceInput, validateColumn, validateInput, validateRecovery, type Input, type Plan, type Recovery } from './model';

export type Session = {
 schemaVersion:1; scenarioVersion:'festival-1'; step:number; groupCode:string;
 dossier:{prediction:string;usefulness:number;confidence:number};
 learning:{food:string[];exit:string[];columnsAttempts:{food:string[];exit:string[]}[];handAnswer:string;handExplanation:string;handAttempts:{answer:string;explanation:string}[];conservation:string;columnReason:string;weights:string[];weightSum:string};
 input:Input; runInput:Input|null; prediction:string; explanation:string; planName:string; plans:Plan[]; comparison:string[]; chosenId:string|null; rejection:string;
 crisis:{base:Plan;noActionPrediction:string;noActionRun:boolean;draft:Recovery;run:Recovery|null;confirmed:Recovery|null}|null;
 advice:{draft:string[];first:string[]|null;peer:{question:string;strength:string;suggestion:string};revised:string[];usefulness:number;confidence:number};
};
export function newSession():Session {return {
 schemaVersion:1,scenarioVersion:'festival-1',step:0,groupCode:'',dossier:{prediction:'',usefulness:3,confidence:3},
 learning:{food:Array(8).fill(''),exit:Array(8).fill(''),columnsAttempts:[],handAnswer:'',handExplanation:'',handAttempts:[],conservation:'',columnReason:'',weights:Array(8).fill(''),weightSum:''},
 input:makeInput(),runInput:null,prediction:'',explanation:'',planName:'',plans:[],comparison:[],chosenId:null,rejection:'',crisis:null,
 advice:{draft:Array(5).fill(''),first:null,peer:{question:'',strength:'',suggestion:''},revised:Array(5).fill(''),usefulness:3,confidence:3}
};}
export function modelReady(session:Session) {return !validateColumn(session.learning.food,4).length&&!validateColumn(session.learning.exit,7).length&&session.learning.handAttempts.length>0;}
export function makePlan(input:Input,name:string,prediction:string,explanation=''):Plan {return {id:crypto.randomUUID(),input:clone(input),name,prediction,explanation,createdAt:new Date().toISOString()};}
export function demoSession():Session {
 const s=newSession();s.groupCode='DEMO';s.input=referenceInput();
 const c=makePlan(s.input,'C · Samen afsluiten','Ik verwacht dat de headliners in ronde 3 veel bezoekers naar de podia brengen.','Referentie voor de leerkracht.');
 const reverse=clone(s.input);reverse.schedule.reverse();
 const spread=clone(s.input);[spread.schedule[0][0],spread.schedule[2][1]]=[spread.schedule[2][1],spread.schedule[0][0]];
 s.plans=[c,makePlan(reverse,'A · Groot beginnen','Ik verwacht meer podiumbezoek als de headliners beginnen.','Onderzoek de piek in de Tent.'),makePlan(spread,'B · Verspreide headliners','Ik verwacht een gelijkmatigere spreiding van de bezoekers.','Onderzoek de pieken in alle zones.')];
 s.comparison=s.plans.map(p=>p.id);s.chosenId=c.id;s.runInput=clone(s.input);return s;
}
const text=z.string().max(20000), short=z.string().max(200), id=z.string().min(1).max(100);
const act=z.object({id,name:short,genre:z.enum(GENRES),profile:z.enum(['headliner','pull','discovery'])});
const input=z.object({acts:z.array(act).length(12),schedule:z.array(z.array(short).length(4)).length(3),expansions:z.array(z.number().int().min(0).max(3)).max(2)});
const plan=z.object({id,name:short,input,prediction:text,explanation:text,createdAt:z.iso.datetime()});
const recovery=z.object({slots:z.array(id.nullable()).length(4),reserve:z.boolean(),reserveName:short,expansions:z.array(z.number().int().min(0).max(3)).max(2),prediction:text,explanation:text});
const rating=z.number().int().min(1).max(5), eight=z.array(z.string().max(100)).length(8), five=z.array(text).length(5);
const schema=z.object({
 schemaVersion:z.literal(1),scenarioVersion:z.literal('festival-1'),step:z.number().int().min(0).max(5),groupCode:short,
 dossier:z.object({prediction:text,usefulness:rating,confidence:rating}),
 learning:z.object({food:eight,exit:eight,columnsAttempts:z.array(z.object({food:eight,exit:eight})).max(1000),handAnswer:short,handExplanation:text,handAttempts:z.array(z.object({answer:short,explanation:text})).max(1000),conservation:text,columnReason:text,weights:eight,weightSum:short}),
 input,runInput:input.nullable(),prediction:text,explanation:text,planName:short,plans:z.array(plan).max(100),comparison:z.array(id).max(3),chosenId:id.nullable(),rejection:text,
 crisis:z.object({base:plan,noActionPrediction:text,noActionRun:z.boolean(),draft:recovery,run:recovery.nullable(),confirmed:recovery.nullable()}).nullable(),
 advice:z.object({draft:five,first:five.nullable(),peer:z.object({question:text,strength:text,suggestion:text}),revised:five,usefulness:rating,confidence:rating})
});
export function importSession(raw:string):Session {
 if(raw.length>5_000_000)throw Error('Dit bestand is te groot. Kies een FestivalLab-sessie van maximaal 5 MB.');
 let json:unknown;try{json=JSON.parse(raw);}catch{throw Error('Dit is geen geldig JSON-bestand.');}
 const versions=json as Partial<Session>|null;
 if(!versions||versions.schemaVersion!==1||versions.scenarioVersion!=='festival-1')throw Error('Onbekende sessie- of scenarioversie. Verwacht versie 1 / festival-1.');
 const parsed=schema.safeParse(json);
 if(!parsed.success)throw Error(`Ongeldige sessiegegevens bij ${parsed.error.issues[0].path.join('.')}. Controleer het originele exportbestand.`);
 const s=parsed.data as Session;
 // An unfinished working draft may fail educational criteria, but must remain structurally safe.
 const structural=(i:Input)=>{
  const ids=i.acts.map(a=>a.id);
  return new Set(ids).size===12&&new Set(i.expansions).size===i.expansions.length&&new Set(i.schedule.flat()).size===12&&i.schedule.flat().every(id=>ids.includes(id));
 };
 if(!structural(s.input))throw Error('Het werkrooster bevat onbekende of dubbele acts of uitbreidingen.');
 if(s.runInput&&validateInput(s.runInput).length)throw Error('De laatst gesimuleerde invoer is ongeldig.');
 const ids=s.plans.map(p=>p.id);
 if(new Set(ids).size!==ids.length)throw Error('Opgeslagen plannen hebben dubbele ID’s.');
 for(const p of s.plans)if(validateInput(p.input).length||!p.prediction.trim())throw Error(`Plan “${p.name}” bevat ongeldige brongegevens of geen voorspelling.`);
 if(new Set(s.comparison).size!==s.comparison.length||s.comparison.some(id=>!ids.includes(id))||(s.chosenId&&!ids.includes(s.chosenId)))throw Error('De planselectie verwijst naar een onbekend of dubbel plan.');
 if(s.crisis){
  const c=s.crisis,original=s.plans.find(p=>p.id===c.base.id);
  if(!original||JSON.stringify(original)!==JSON.stringify(c.base)||c.base.id!==s.chosenId)throw Error('De vastgezette gebeurtenisgeschiedenis past niet bij het gekozen plan.');
  // Drafts may exceed budget while being edited, but cannot resurrect the cancelled act.
  const draftErrors=validateRecovery(c.base,c.draft).filter(e=>!e.startsWith('Herstel kost')&&!e.startsWith('Geef de reserveact'));
  if(draftErrors.length)throw Error(draftErrors[0]);
  for(const r of [c.run,c.confirmed])if(r&&(validateRecovery(c.base,r).length||!r.prediction.trim()))throw Error('Een berekend herstelplan is ongeldig.');
  if(c.noActionRun&&!c.noActionPrediction.trim())throw Error('De voorspelling bij de afzegging ontbreekt.');
  if((c.run||c.confirmed)&&!c.noActionRun)throw Error('De volgorde van de gebeurtenisgeschiedenis klopt niet.');
 }
 return s;
}
export function download(name:string,data:string,type='application/json') {
 const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function correctLearning(s:Session):Session {const next=clone(s);next.learning.food=B.map(row=>String(row[4]/100));next.learning.exit=B.map(row=>String(row[7]/100));return next;}
export {initialRecovery};
