import {z} from 'zod';

export const projectStatuses = [
  'Request submitted','Under review','Customer contacted','Quotation sent','Quotation accepted',
  'In progress','Testing','Completed','Delivered','Cancelled',
] as const;

export const serviceCategories = [
  'Hardware and electronic components','Academic project development and guidance','3D printing',
  'Custom 3D modelling','PCB design and prototyping','Embedded systems and IoT','Robotics',
  'Website development','Android application development','AI and machine learning',
  'Internships','Technical training','Workshops','Custom engineering solutions',
] as const;

export const profileFields = [
  ['name','Full name'],['mobile','Mobile number'],['whatsapp','WhatsApp number'],
  ['email','Email address'],['institution','College or institution'],['department','Department'],
  ['year','Year of study'],['city','City'],
] as const;

const limited = z.string().trim().max(120);
const phone = z.string().trim().regex(/^\+?[0-9][0-9 ()-]{7,18}$/,'Enter a valid phone number.');
export const contactSchema = z.object({
  name:limited.min(2,'Enter your full name.'),
  mobile:phone,
  whatsapp:z.union([phone,z.literal('')]),
  email:z.email('Enter a valid email address.').max(254),
  institution:limited,
  department:limited,
  year:limited,
  city:limited,
});
export type Contact = z.infer<typeof contactSchema>;

export const projectSchema = z.object({
  contact:contactSchema,
  title:z.string().trim().min(3,'Enter a project title.').max(160),
  category:z.enum(serviceCategories),
  description:z.string().trim().min(10,'Describe your project in at least ten characters.').max(5000),
  requirements:z.string().trim().max(3000),
  technical:z.string().trim().max(3000),
  budget:z.number().finite().min(0).max(100000000),
  expectedDate:z.iso.date(),
  team:z.enum(['Individual','Group']),
  teamSize:z.number().int().min(1).max(100),
  instructions:z.string().trim().max(3000),
  consent:z.literal(true,{error:'Consent is required before submitting.'}),
}).refine(data=>data.team==='Individual'?data.teamSize===1:data.teamSize>=2,{message:'Enter the number of people in your group.',path:['teamSize']});

export const projectAdminSchema=z.object({
  status:z.enum(projectStatuses),
  quotation:z.number().min(0).max(100000000),
  finalPrice:z.number().min(0).max(100000000),
  deadline:z.union([z.iso.date(),z.literal('')]),
  archived:z.boolean(),
  advance:z.number().min(0).max(100000000),
  remainingPayment:z.number().min(0).max(100000000),
  notes:z.string().trim().max(12000),
  communication:z.string().trim().max(12000),
}).refine(value=>value.advance+value.remainingPayment<=value.finalPrice,{message:'Recorded payments cannot exceed the final project price.'});
export type ProjectAdmin = z.infer<typeof projectAdminSchema>;

export function profileInput(contact:Partial<Contact>|undefined,email=''):Contact {
  return {name:'',mobile:'',whatsapp:'',institution:'',department:'',year:'',city:'',...contact,email:email||contact?.email||''};
}

export function whatsappNumber(value:string) {
  const digits=value.replace(/\D/g,'');
  return digits.length===10?'91'+digits:digits;
}
export const validationMessage=(error:unknown)=>error instanceof z.ZodError
  ? error.issues.map(issue=>issue.message).join(' ')
  : error instanceof Error ? error.message : 'The request could not be completed.';
