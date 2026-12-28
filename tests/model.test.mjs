import assert from 'node:assert/strict';
import {test} from 'node:test';
import { estimate, printSchema, requestSchema, validModel, fileLimit } from '../packages/shared/model.ts';

test('print model selection validates extension and byte limit',()=>{
  assert.equal(validModel('PART.3MF',fileLimit),true);
  assert.equal(validModel('part.obj',0),false);
  assert.equal(validModel('part.stl',fileLimit+1),false);
  assert.equal(validModel('part.stl.exe',100),false);
});
test('quotes use per-unit weight and quantity',()=>{
  assert.equal(estimate(2.17,3,7),45.57);
  assert.equal(estimate(0,1,5),0);
});
test('shared form validation trims text and rejects invalid print dimensions',()=>{
  const request=requestSchema.parse({title:'  Enclosure ',description:' Fit this board '});
  assert.equal(request.title,'Enclosure');
  const data={...request,material:'PETG',color:'Black',weight:12,quantity:2};
  assert.equal(printSchema.safeParse(data).success,true);
  assert.equal(printSchema.safeParse({...data,quantity:0}).success,false);
  assert.equal(printSchema.safeParse({...data,quantity:1.5}).success,false);
  assert.equal(printSchema.safeParse({...data,weight:-1}).success,false);
});
