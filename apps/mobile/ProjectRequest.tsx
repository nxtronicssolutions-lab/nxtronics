import React,{useState} from 'react';
import {Pressable,Text,TextInput,View,type TextInputProps} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {contactSchema,profileFields,profileInput,projectSchema,serviceCategories,validationMessage,type Contact,type Identity} from '@nxtronics/shared';
import {platform} from './platform';

export type Palette={bg:string;panel:string;text:string;muted:string;line:string;accent:string};

export function Field({label,value,change,c,...input}:{label:string;value:string;change:(value:string)=>void;c:Palette}&TextInputProps){
  return <View style={{gap:6}}><Text style={{color:c.text,fontWeight:'600'}}>{label}</Text><TextInput {...input} accessibilityLabel={label} value={value} onChangeText={change} style={{backgroundColor:c.bg,color:c.text,borderColor:c.line,borderWidth:1,borderRadius:8,minHeight:44,padding:9}} placeholderTextColor={c.muted}/></View>;
}
export function ContactInputs({contact,change,c}:{contact:Contact;change:(contact:Contact)=>void;c:Palette}){
  return <>{profileFields.map(([field,label])=><Field key={field} label={label} value={contact[field]} change={value=>change({...contact,[field]:value})} c={c} maxLength={field==='email'?254:120} keyboardType={field==='email'?'email-address':field==='mobile'||field==='whatsapp'?'phone-pad':'default'} autoCapitalize={field==='email'?'none':'sentences'}/>)}</>;
}
export function ProjectRequest({c,user,contact:onFile,onSaved}:{c:Palette;user:Identity;contact?:Contact;onSaved:(id:string)=>void}){
  const [contact,setContact]=useState(()=>profileInput(onFile,user.email));
  const [data,setData]=useState({title:'',category:'',description:'',requirements:'',technical:'',budget:'',expectedDate:'',team:'Individual',teamSize:'1',instructions:''});
  const [categories,setCategories]=useState(false);
  const [file,setFile]=useState<DocumentPicker.DocumentPickerAsset>();
  const [consent,setConsent]=useState(false);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(){
    if(busy)return;
    setBusy(true);setNotice('');
    try {
      const model=projectSchema.parse({...data,contact:contactSchema.parse(contact),budget:data.budget.trim()?Number(data.budget):NaN,teamSize:data.team==='Individual'?1:Number(data.teamSize),consent});
      const attachment=file?{name:file.name,bytes:await (await fetch(file.uri)).arrayBuffer()}:undefined;
      const id=await platform.submitProject(model,user,attachment);
      onSaved(id);
    } catch(error){setNotice(validationMessage(error));}
    finally{setBusy(false);}
  }
  const button=(label:string,action:()=>void,primary=false)=><Pressable key={label} accessibilityRole="button" disabled={busy} onPress={action} style={{padding:12,minHeight:44,borderRadius:9,backgroundColor:primary?'#2058db':c.panel,borderColor:c.line,borderWidth:1}}><Text style={{color:primary?'#fff':c.accent,fontWeight:'700'}}>{label}</Text></Pressable>;
  const field=(key:keyof typeof data,label:string,props:TextInputProps={})=><Field c={c} label={label} value={data[key]} change={value=>setData(previous=>({...previous,[key]:value}))} {...props}/>;
  return <View style={{gap:12}}>
    <Text style={{color:c.text,fontSize:22,fontWeight:'800'}}>Your contact details</Text><ContactInputs contact={contact} change={setContact} c={c}/>
    <Text style={{color:c.text,fontSize:22,fontWeight:'800'}}>Project details</Text>
    {field('title','Project title',{maxLength:160})}
    {button(data.category||'Choose a service category',()=>setCategories(!categories))}
    {categories&&serviceCategories.map(category=>button(category,()=>{setData(previous=>({...previous,category}));setCategories(false);} ))}
    {field('description','Detailed project description',{multiline:true,maxLength:5000})}
    {field('requirements','Project requirements',{multiline:true,maxLength:3000})}
    {field('technical','Hardware or software requirements',{multiline:true,maxLength:3000})}
    {field('budget','Expected budget (₹)',{keyboardType:'decimal-pad'})}
    {field('expectedDate','Expected completion date',{placeholder:'YYYY-MM-DD',maxLength:10})}
    {button('Project type · '+data.team,()=>setData(previous=>({...previous,team:previous.team==='Individual'?'Group':'Individual'})))}
    {data.team==='Group'&&field('teamSize','Number of team members',{keyboardType:'number-pad'})}
    {platform.mode==='firebase'&&platform.assetsEnabled&&button(file?.name??'Choose reference file',()=>{
      void DocumentPicker.getDocumentAsync({type:['application/pdf','image/png','image/jpeg','image/webp'],copyToCacheDirectory:true}).then(result=>{
        if(result.canceled)return;
        const selected=result.assets[0];
        if(selected.size&&selected.size>5*1024*1024){setNotice('Choose a file under 5 MB.');return;}
        setFile(selected);setNotice('');
      }).catch(error=>setNotice(validationMessage(error)));
    })}
    {field('instructions','Additional instructions or a shareable reference link',{multiline:true,maxLength:3000})}
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:consent}} onPress={()=>setConsent(!consent)} style={{paddingVertical:10}}><Text style={{color:c.text}}>{consent?'☑':'☐'} I agree that NXTRONICS may use my contact details to respond to this project request.</Text></Pressable>
    {button(busy?'Submitting…':'Submit Your Project',()=>void submit(),true)}
    {notice&&<Text accessibilityLiveRegion="polite" style={{color:c.accent}}>{notice}</Text>}
  </View>;
}
