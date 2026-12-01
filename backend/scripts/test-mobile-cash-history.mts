import assert from 'node:assert/strict';
import { createJiti } from 'jiti';

const jiti=createJiti(import.meta.url,{tsconfigPaths:true});
const {mapFieldVisitLog,formatPkrAmount,parsePkrAmount}=await jiti.import<{
  mapFieldVisitLog:(row:Record<string,unknown>)=>{id:string;taskId:string|null;amt:number|null};
  formatPkrAmount:(value:unknown)=>string;
  parsePkrAmount:(value:unknown)=>number|null;
}>('../../rider-mobile/mobile/src/utils/collection-history.js');

const visits=[
  mapFieldVisitLog({field_collection_id:'FLD-1',task_id:'TASK-1',total_cash_counted_pkr:'1235.00'}),
  mapFieldVisitLog({field_collection_id:'FLD-2',task_id:'TASK-2',total_cash_counted_pkr:'245.00'}),
];
assert.deepEqual(visits.map(({taskId,amt})=>({taskId,amt})),[
  {taskId:'TASK-1',amt:1235},
  {taskId:'TASK-2',amt:245},
],'Each visit keeps its matching task and amount');
assert.equal(formatPkrAmount(visits[1].amt),'PKR 245');

const visitWithoutAmount=mapFieldVisitLog({field_collection_id:'FLD-3',task_id:'TASK-3',total_cash_counted_pkr:null});
assert.equal(visitWithoutAmount.amt,null,'A visit without an amount must not acquire a fake zero');
assert.equal(formatPkrAmount(visitWithoutAmount.amt),'Amount unavailable');
assert.equal(parsePkrAmount(undefined),null);
assert.equal(parsePkrAmount('   '),null);
assert.equal(parsePkrAmount('not-a-number'),null);
assert.equal(parsePkrAmount('0.00'),0,'An explicitly stored zero remains a real value');
console.log('PASS field history maps multiple persisted totals to the correct tasks and does not substitute zero for missing or invalid amounts.');
