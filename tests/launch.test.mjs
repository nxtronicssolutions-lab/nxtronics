import assert from 'node:assert/strict';
import {test} from 'node:test';
import {contactSchema,projectSchema,projectAdminSchema,profileInput,whatsappNumber} from '../packages/shared/launch.ts';

const contact={...profileInput(undefined,'student@example.test'),name:'Synthetic Student',mobile:'+91 99900 00001'};
const input={contact,title:'Wireless controller',description:'Build a controller with Wi-Fi logging.',
  category:'Embedded systems and IoT',requirements:'',technical:'',expectedDate:'2027-02-15',
  budget:4500,team:'Group',teamSize:3,instructions:'',consent:true};

test('project submissions require valid contact, category, date, consent and group size',()=>{
  assert.equal(projectSchema.safeParse(input).success,true);
  for(const update of [{consent:false},{teamSize:1},{budget:-1},{category:'Unknown'},{expectedDate:'2027-02-30'}]){
    assert.equal(projectSchema.safeParse({...input,...update}).success,false);
  }
  assert.equal(contactSchema.safeParse({...contact,mobile:'123'}).success,false);
});

test('recorded payments cannot exceed the agreed project price',()=>{
  const base={status:'In progress',quotation:5200,finalPrice:5000,deadline:'',archived:false,advance:2000,remainingPayment:3000,notes:'',communication:''};
  assert.equal(projectAdminSchema.safeParse(base).success,true);
  assert.equal(projectAdminSchema.safeParse({...base,remainingPayment:3000.01}).success,false);
});

test('WhatsApp links normalize domestic and international phone numbers',()=>{
  assert.equal(whatsappNumber('99900 00001'),'919990000001');
  assert.equal(whatsappNumber('+44 20 7946 0958'),'442079460958');
});
