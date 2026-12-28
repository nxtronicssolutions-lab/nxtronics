import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Image,ImageBackground,Linking,Pressable,ScrollView,Share,StyleSheet,Text,TextInput,View,useColorScheme} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider,SafeAreaView,initialWindowMetrics} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import {getDevicePushTokenAsync,getPermissionsAsync,requestPermissionsAsync,setNotificationChannelAsync,AndroidImportance} from 'expo-notifications';
import {GoogleSignin,isSuccessResponse} from '@react-native-google-signin/google-signin';
import {GoogleAuthProvider,createUserWithEmailAndPassword,onIdTokenChanged,sendPasswordResetEmail,signInWithCredential,signInWithEmailAndPassword,signOut} from 'firebase/auth';
import {colors,contactSchema,profileInput,demoIdentity,defaultRates,estimate,identity,materials,money,printSchema,requestSchema,seed,validModel,type Collection,type Contact,type Entry,type Identity,type PrivateCollection} from '@nxtronics/shared';
import {platform} from './platform';
import {ContactInputs,ProjectRequest} from './ProjectRequest';

const photos:Record<string,number>={'esp32':require('./assets/esp32.jpg'),'pi':require('./assets/pi.jpg'),'robot':require('./assets/robot.jpg')};
const tabs=['Home','Services','Submit Project','My Requests','Profile'] as const;
type Tab=typeof tabs[number]|'Store';
const icons=['home-outline','construct-outline','add-circle-outline','receipt-outline','person-outline'] as const;
const queues:[PrivateCollection,string][]=[['projectRequests','Projects'],['hardwareRequests','Hardware'],['internshipApplications','Internships and training'],['orders','Orders'],['printRequests','3D printing'],['quotations','Quotations'],['applications','Applications'],['enrollments','Training'],['certificates','Certificates'],['notifications','Notifications'],['supportTickets','Support']];
const site=process.env.EXPO_PUBLIC_SITE_URL;
const lightColors={bg:'#edf3fc',panel:'#ffffff',text:'#0c1a2f',muted:'#435676',line:'#c8d8ee',accent:'#075aa9'};
const darkColors={bg:'#080e19',panel:'#131f31',text:'#f4f8ff',muted:'#a9bad6',line:'#27384f',accent:'#62c7ff'};

function useData(name:Collection,user?:Identity,scoped=false){
  const uid=user?.uid??'public';
  const key='nx-cache:'+uid+':'+name;
  const [state,set]=useState<{key:string;rows:Entry[];error?:string}>({key:'',rows:[]});
  useEffect(()=>{
    if(scoped&&!user)return;
    let active=true, fresh=false;
    if(platform.mode==='firebase'&&!scoped)void AsyncStorage.getItem(key).then(value=>{
      if(value&&active&&!fresh)set({key,rows:JSON.parse(value)});
    }).catch(()=>{});
    const unsubscribe=platform.watch(name,rows=>{
      fresh=true;
      if(active)set({key,rows});
      if(platform.mode==='firebase'&&!scoped)void AsyncStorage.setItem(key,JSON.stringify(rows)).catch(()=>{});
    },error=>{if(active)set(previous=>({key,rows:previous.key===key?previous.rows:[],error:error.message}));},user);
    return()=>{active=false;unsubscribe();};
  },[key,name,user,scoped]);
  return {rows:state.key===key?state.rows:platform.mode==='demo'&&!scoped?seed[name]??[]:[],loading:state.key!==key,error:state.key===key?state.error:undefined};
}
function Feedback({message}:{message:string}){return message?<Text accessibilityLiveRegion="polite" style={{color:'#369bed'}}>{message}</Text>:null;}

export default function App(){
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><AppScreen/></SafeAreaProvider>;
}

function AppScreen(){
  const system=useColorScheme();
  const [theme,setTheme]=useState<'dark'|'light'>();
  const scheme=theme??system??'dark';
  const c=scheme==='light'?lightColors:darkColors;
  const s=styles(c);
  const [tab,setTab]=useState<Tab>('Home');
  const [user,setUser]=useState<Identity>();
  const [boot,setBoot]=useState(true);
  const [onboard,setOnboard]=useState<number|null>(null);
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('');
  const [sort,setSort]=useState(0);
  const [stock,setStock]=useState(false);
  const [showWish,setShowWish]=useState(false);
  const [showCart,setShowCart]=useState(false);
  const [product,setProduct]=useState<string>();
  const [service,setService]=useState<'printing'|'internships'|'trainingPrograms'|'projects'>('printing');
  const [queue,setQueue]=useState<PrivateCollection>('projectRequests');
  const [form,setForm]=useState<{collection:PrivateCollection;title:string;reference?:string}>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [authAction,setAuthAction]=useState<'login'|'register'|'reset'>('login');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [delivery,setDelivery]=useState('');
  const [contactDraft,setContactDraft]=useState<Contact>();
  const [code,setCode]=useState('');
  const [verified,setVerified]=useState('');
  const {rows:products,error:productError,loading:productsLoading}=useData('products');
  const {rows:programs,error:programError}=useData(service==='printing'?'projects':service);
  const {rows:settings}=useData('settings');
  const {rows:profiles}=useData('users',user,true);
  const {rows:requests,error:requestError}=useData(queue,user,true);
  const profile=profiles.find(row=>row.id===user?.uid);
  const contact=contactDraft??profileInput(profile?.contact,user?.email);
  const cart=profile?.cart??{};
  const wishlist=profile?.wishlist??[];
  const selected=products.find(row=>row.id===product);
  const webClient=process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  function navigate(next:Tab){setTab(next);setMessage('');setForm(undefined);setProduct(undefined);setShowCart(false);void Haptics.selectionAsync().catch(()=>{});}
  useEffect(()=>{
    void AsyncStorage.getItem('nx-onboarded').then(value=>setOnboard(value?null:0)).catch(()=>{});
    void AsyncStorage.getItem('nx-theme').then(value=>{if(value==='light'||value==='dark')setTheme(value);}).catch(()=>{});
    function deepLink(url:string){
      const path=url.replace(/^nxtronics:\/\//,'').split('?')[0].split('/').filter(Boolean);
      if(path[0]==='store'){navigate('Store');setProduct(path[1]);}
      if(path[0]==='orders')navigate('My Requests');
      if(path[0]==='printing'){navigate('Services');setService('printing');}
      if(path[0]==='profile')navigate('Profile');
      if(path[0]==='submit-project')navigate('Submit Project');
    }
    void Linking.getInitialURL().then(url=>{if(url)deepLink(url);}).catch(()=>{});
    const subscription=Linking.addEventListener('url',event=>deepLink(event.url));
    if(webClient)GoogleSignin.configure({webClientId:webClient});
    const cancel=platform.auth?onIdTokenChanged(platform.auth,async current=>{
      try{setUser(current?await identity(current):undefined);}catch{setUser(undefined);}finally{setBoot(false);}
    }):undefined;
    if(!platform.auth)void AsyncStorage.getItem('nx-session').then(value=>{if(value==='demo'&&platform.mode==='demo')setUser(demoIdentity());}).finally(()=>setBoot(false));
    return()=>{subscription.remove();cancel?.();};
  },[]);
  useEffect(()=>{if(user)void platform.ensureProfile(user).catch(()=>{});},[user]);
  async function run(action:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setMessage('');
    try{await action();}catch(error){setMessage((error as Error).message);}finally{setBusy(false);}
  }
  async function update(entry:Partial<Entry>){
    if(!user)throw Error('Sign in first.');
    await platform.save('users',{id:user.uid,ownerId:user.uid,title:user.email,...entry},user);
  }
  function requireSignIn(){if(user)return true;navigate('Profile');setMessage('Sign in to continue.');return false;}
  const txt=(value:string,extra?:object)=><Text style={[s.text,extra]}>{value}</Text>;
  const hint=(value:string)=><Text style={s.muted}>{value}</Text>;
  const button=(label:string,onPress:()=>void,outline=false,disabled=false)=><Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,outline&&s.outline,(pressed||disabled)&&{opacity:.6}]}><Text style={[s.buttonText,outline&&{color:c.accent}]}>{label}</Text></Pressable>;
  const field=(label:string,value:string,onChangeText:(value:string)=>void,props:React.ComponentProps<typeof TextInput>={})=><View style={s.stack}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholderTextColor={c.muted} style={s.input} {...props}/></View>;
  function productCard(row:Entry,detail=false){
    const image=row.image?.startsWith('https://')?{uri:row.image}:photos[row.id];
    return <View style={s.card} key={row.id}>{image&&<Pressable onPress={()=>{setTab('Store');setProduct(row.id);}}><Image source={image} style={s.productImage}/></Pressable>}
      <View style={s.cardBody}>{hint(row.category??'Hardware')}<Pressable onPress={()=>{setTab('Store');setProduct(row.id);}}>{txt(row.title,s.heading)}</Pressable>{txt(money(row.price??0),s.price)}{hint(row.stock?row.stock+' in stock':'Out of stock')}{detail&&hint(row.description??'')}
      <View style={s.row}>{button('Add to cart',()=>{if(requireSignIn())void run(async()=>{
        const quantity=(cart[row.id]??0)+1;if(quantity>(row.stock??0))throw Error('Available stock is already in your cart.');
        await update({cart:{...cart,[row.id]:quantity}});setMessage('Added to cart.');void Haptics.selectionAsync().catch(()=>{});
      });},false,busy||!row.stock)}{button(wishlist.includes(row.id)?'Saved':'Save',()=>{if(requireSignIn())void run(()=>update({wishlist:wishlist.includes(row.id)?wishlist.filter(id=>id!==row.id):[...wishlist,row.id]}));},true,busy)}
      {detail&&button('Request hardware',()=>{if(requireSignIn())setForm({collection:'hardwareRequests',title:row.title,reference:row.id});},true)}
      {detail&&button('Share',()=>{void Share.share({message:row.title+' '+(site?site+'/store/'+row.id:'nxtronics://store/'+row.id)});},true)}</View></View>
    </View>;
  }
  const current=products.filter(row=>(!category||category===row.category)&&(!stock||Boolean(row.stock))&&(!showWish||wishlist.includes(row.id))&&[row.title,row.category,row.description].join(' ').toLowerCase().includes(search.toLowerCase()));
  if(sort)current.sort((a,b)=>sort*((a.price??0)-(b.price??0)));
  const lines=Object.entries(cart).filter(([,quantity])=>quantity>0);
  const orderedTotal=lines.reduce((sum,[id,quantity])=>sum+(products.find(row=>row.id===id)?.price??0)*quantity,0);
  const content=()=>{
    if(tab==='Home')return <><ImageBackground source={require('./assets/hero.jpg')} style={s.hero} imageStyle={{borderRadius:16}}><View style={s.overlay}><Text style={s.kicker}>NXTRONICS</Text><Text style={s.heroTitle}>From Ideas to Innovation.</Text><Text style={s.heroText}>{settings.find(row=>row.id==='home')?.description??'Hardware, fabrication and practical engineering support.'}</Text>{button('Submit Your Project',()=>navigate('Submit Project'))}</View></ImageBackground>
      <View style={s.row}>{button('Browse hardware',()=>navigate('Store'),true)}{button('3D printing',()=>{navigate('Services');setService('printing');},true)}{button('Internships',()=>{navigate('Services');setService('internships');},true)}</View>{txt('Featured hardware',s.section)}{products.slice(0,3).map(row=>productCard(row))}</>;
    if(tab==='Store')return <>
      {txt(showCart?'Your cart':selected?'Product details':'Marketplace',s.section)}
      {!showCart&&!selected&&button('Request specific hardware',()=>{if(requireSignIn())setForm({collection:'hardwareRequests',title:'Hardware enquiry'});},true)}
      <View style={s.row}>{button(showCart||selected?'Back to store':'Cart ('+lines.reduce((sum,[,n])=>sum+n,0)+')',()=>{if(showCart||selected){setShowCart(false);setProduct(undefined);}else if(requireSignIn())setShowCart(true);},true)}{!showCart&&!selected&&button(showWish?'All products':'Wishlist',()=>setShowWish(!showWish),true)}</View>
      {showCart?<>{lines.map(([id,count])=>{
        const row=products.find(item=>item.id===id);
        return <View key={id} style={[s.card,s.cardBody]}>{txt(row?.title??'Unavailable product',s.heading)}{hint('Quantity '+count)}<View style={s.row}>{button('Remove one',()=>void run(()=>update({cart:{...cart,[id]:count-1}})),true,busy)}{button('Add one',()=>void run(()=>update({cart:{...cart,[id]:count+1}})),true,busy||count>=(row?.stock??0))}</View></View>;
      })}{lines.length?<>{txt('Estimated total '+money(orderedTotal),s.price)}{field('Delivery address and contact details',delivery,setDelivery,{multiline:true,maxLength:5000})}{button('Request order',()=>void run(async()=>{
        if(lines.some(([id,quantity])=>quantity>(products.find(row=>row.id===id)?.stock??0)))throw Error('Adjust quantities based on current stock.');
        const data=requestSchema.parse({title:'Hardware order request',description:delivery});
        await platform.save('orders',{...data,status:'Submitted',ownerId:user!.uid,items:lines.map(([id,quantity])=>({id,quantity}))},user!);
        setDelivery('');navigate('My Requests');setQueue('orders');setMessage('Order request submitted.');
        try{await update({cart:{}});}catch{setMessage('Order request submitted. Your cart could not be cleared.');}
      }),false,busy)}</>:hint('Your cart is empty.')}</>:selected?productCard(selected,true):<>
        {field('Search products',search,setSearch)}<ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={s.row}>{['',...new Set(products.map(row=>row.category??'').filter(Boolean))].map(value=><View key={value}>{button(value||'All categories',()=>setCategory(value),category!==value)}</View>)}</View></ScrollView>
        <View style={s.row}>{button(sort===1?'Price low to high':sort===-1?'Price high to low':'Sort by price',()=>setSort(sort===0?1:sort===1?-1:0),true)}{button(stock?'In stock only':'Any availability',()=>setStock(!stock),true)}</View>
        {productsLoading?<ActivityIndicator color={c.accent}/>:current.length?current.map(row=>productCard(row)):hint('No products match your filters.')}<Feedback message={productError??''}/>
      </>}</>;
    if(tab==='Services')return <>{txt('Engineering services',s.section)}<View style={s.row}>{([['printing','3D printing'],['internships','Internships'],['trainingPrograms','Training'],['projects','Projects']] as const).map(([id,label])=><View key={id}>{button(label,()=>{setService(id);setForm(undefined);},service!==id)}</View>)}</View>
      {service==='printing'?<><Image source={require('./assets/printing.jpg')} style={s.serviceImage}/>{hint('Upload a model or request a custom design. Choose the material and finish for your quote.')}{button('Request a quote',()=>{if(requireSignIn())setForm({collection:'printRequests',title:'3D printing request'});})}</>:programs.map(row=><View style={[s.card,s.cardBody]} key={row.id}>{txt(row.title,s.heading)}{hint([row.category,row.duration].filter(Boolean).join(' · '))}{hint(row.description??'')}{row.resource?.startsWith('https://')&&button('Learning resources',()=>{void Linking.openURL(row.resource!).catch(()=>setMessage('Could not open the resource.'));},true)}{button(service==='projects'?'Discuss project':service==='internships'?'Apply':'Enrol',()=>{if(requireSignIn())setForm({collection:service==='projects'?'supportTickets':'internshipApplications',title:row.title,reference:row.id});})}</View>)}
      <Feedback message={programError??''}/></>;
    if(tab==='Submit Project')return <>{txt('Submit Your Project',s.section)}{user?<ProjectRequest key={profile?.contact?.email??user.uid} c={c} user={user} contact={profile?.contact} onSaved={id=>{navigate('My Requests');setQueue('projectRequests');setMessage('Project request submitted. ID '+id);}}/>:<>{hint('Sign in to save and track your project request.')}{button('Sign in',()=>navigate('Profile'))}</>}</>;
    if(tab==='My Requests')return <>{txt('Track requests',s.section)}{!user?<>{hint('Sign in to see your requests.')}{button('Sign in',()=>navigate('Profile'))}</>:<>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={s.row}>{queues.map(([id,label])=><View key={id}>{button(label,()=>{setQueue(id);setForm(undefined);},queue!==id)}</View>)}</View></ScrollView>
      {requests.length?requests.map(row=><View key={row.id} style={[s.card,s.cardBody]}>{txt(row.title,s.heading)}{hint(row.status??'Received')}{hint(row.description??'')}{row.price!==undefined&&txt(money(row.price),s.price)}{queue==='projectRequests'&&<>{hint('Request ID '+row.id)}{!!row.quotation&&hint('Quotation '+money(row.quotation))}{!!row.finalPrice&&hint('Final price '+money(row.finalPrice))}{row.deadline&&hint('Agreed deadline '+row.deadline)}</>}
        {queue==='certificates'&&row.status==='Issued'&&row.reference&&<>{hint('Verification code '+row.reference)}{site&&button('Open certificate',()=>{void Linking.openURL(site+'/certificate/'+encodeURIComponent(row.reference!));},true)}{button('Share verification code',()=>{void Share.share({message:site?site+'/verify?code='+row.reference:row.reference!});},true)}</>}</View>):hint('No records yet.')}
      {queue==='supportTickets'&&button('New support ticket',()=>setForm({collection:queue,title:'Support request'}))}<Feedback message={requestError??''}/></>}</>;
    return <>{txt('Your profile',s.section)}
      {user?<View style={[s.card,s.cardBody]}>{hint(user.email)}<ContactInputs contact={contact} change={setContactDraft} c={c}/>{button('Save profile',()=>void run(async()=>{const data=contactSchema.parse(contact);await update({name:data.name,contact:data});setContactDraft(undefined);setMessage('Profile saved.');}),false,busy)}
        {platform.mode==='firebase'&&process.env.EXPO_PUBLIC_PUSH_ENABLED==='true'&&button('Enable notifications',()=>void run(async()=>{await setNotificationChannelAsync('business',{name:'NXTRONICS updates',importance:AndroidImportance.DEFAULT});const existing=await getPermissionsAsync();const permission=existing.granted?existing:await requestPermissionsAsync();if(!permission.granted)throw Error('Notification permission was declined.');const token=await getDevicePushTokenAsync();await update({resource:token.data});setMessage('Device registered for notifications.');}),true,busy)}
        {button('Sign out',()=>void run(async()=>{if(platform.auth)await signOut(platform.auth);else await AsyncStorage.removeItem('nx-session');setUser(undefined);setContactDraft(undefined);setEmail('');setPassword('');}),true,busy)}</View>:<View style={[s.card,s.cardBody]}>
        {platform.mode==='demo'?<>{hint('Demo mode uses sample data saved on this device.')}{button('Continue as demo customer',()=>void run(async()=>{await AsyncStorage.setItem('nx-session','demo');setUser(demoIdentity());}),false,busy)}</>:platform.auth?<>
          {field('Email',email,setEmail,{autoCapitalize:'none',keyboardType:'email-address'})}{authAction!=='reset'&&field('Password',password,setPassword,{secureTextEntry:true,autoCapitalize:'none'})}
          {button(authAction==='login'?'Sign in':authAction==='register'?'Create account':'Send reset email',()=>void run(async()=>{
            const auth=platform.auth!;
            if(authAction==='reset'){await sendPasswordResetEmail(auth,email.trim());setMessage('If an account exists, a reset email will arrive shortly.');}
            else if(authAction==='register')await createUserWithEmailAndPassword(auth,email.trim(),password);
            else await signInWithEmailAndPassword(auth,email.trim(),password);
          }),false,busy)}
          {authAction==='login'?<View style={s.row}>{button('Register',()=>setAuthAction('register'),true)}{button('Forgot password?',()=>setAuthAction('reset'),true)}</View>:button('Back to sign in',()=>setAuthAction('login'),true)}
          {webClient&&authAction==='login'&&button('Continue with Google',()=>void run(async()=>{await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog:true});const response=await GoogleSignin.signIn();if(isSuccessResponse(response)&&response.data.idToken)await signInWithCredential(platform.auth!,GoogleAuthProvider.credential(response.data.idToken));}),true,busy)}
        </>:hint('Firebase configuration is incomplete.')}</View>}
      <View style={[s.card,s.cardBody]}>{txt('Verify a certificate',s.heading)}{field('Verification code',code,setCode,{autoCapitalize:'none'})}{button('Verify',()=>void run(async()=>{const result=await platform.verify(code);setVerified(result?'Verified: '+result.title:'No issued certificate found.');}),true,busy)}<Feedback message={verified}/></View>{button(scheme==='light'?'Use dark mode':'Use light mode',()=>{const next=scheme==='light'?'dark':'light';setTheme(next);void AsyncStorage.setItem('nx-theme',next);},true)}</>;
  };
  if(boot)return <SafeAreaView style={s.root}><ActivityIndicator color={c.accent}/></SafeAreaView>;
  const slides=[['Build your next idea','Browse microcontrollers, sensors and robotics kits.'],['Fabricate a prototype','Send a 3D model and get a reviewed quotation.'],['Track your progress','Follow orders, training and support from your profile.']];
  if(onboard!==null)return <SafeAreaView style={s.root}><View style={s.onboard}><StatusBar style={scheme==='light'?'dark':'light'}/><Image source={require('./assets/icon.png')} style={s.logo}/>{txt(slides[onboard][0],s.section)}{hint(slides[onboard][1])}{button(onboard<2?'Next':'Get started',()=>{if(onboard<2)setOnboard(onboard+1);else{void AsyncStorage.setItem('nx-onboarded','yes');setOnboard(null);}})}{button('Skip',()=>{void AsyncStorage.setItem('nx-onboarded','yes');setOnboard(null);},true)}</View></SafeAreaView>;
  return <SafeAreaView style={s.root}><StatusBar style={scheme==='light'?'dark':'light'}/><View style={s.top}><Image source={require('./assets/icon.png')} style={s.brandImage}/>{txt('NXTRONICS',s.brand)}{platform.mode==='demo'&&hint('Demo')}</View>
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={s.scroll}>
      <Feedback message={message}/>{form&&user?<MobileRequest key={form.collection+form.title} form={form} settings={settings} user={user} contact={profile?.contact} c={c} onClose={sent=>{setForm(undefined);if(sent){setTab('My Requests');setQueue(form.collection);setMessage('Request submitted.');}}}/>:content()}
    </ScrollView><View style={s.nav}>{tabs.map((item,index)=><Pressable accessibilityRole="tab" accessibilityLabel={item} accessibilityState={{selected:tab===item}} key={item} onPress={()=>navigate(item)} style={s.navItem}><Ionicons name={icons[index]} size={21} color={tab===item?c.accent:c.muted}/><Text style={{color:tab===item?c.accent:c.muted,fontSize:11,fontWeight:'700'}}>{item}</Text></Pressable>)}</View>
  </SafeAreaView>;
}

function MobileRequest({form,settings,user,contact:knownContact,c,onClose}:{form:{collection:PrivateCollection;title:string;reference?:string};settings:Entry[];user:Identity;contact?:Contact;c:typeof darkColors;onClose:(sent:boolean)=>void}){
  const s=styles(c);
  const print=form.collection==='printRequests';
  const hardware=form.collection==='hardwareRequests';
  const student=form.collection==='internshipApplications';
  const [contact,setContact]=useState(()=>profileInput(knownContact,user.email));
  const [duration,setDuration]=useState('');
  const [skills,setSkills]=useState('');
  const [title,setTitle]=useState('');
  const [description,setDescription]=useState('');
  const [file,setFile]=useState<DocumentPicker.DocumentPickerAsset>();
  const [custom,setCustom]=useState(false);
  const [material,setMaterial]=useState('PLA');
  const [color,setColor]=useState('Black');
  const [weight,setWeight]=useState('');
  const [quantity,setQuantity]=useState('1');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const rate=settings.find(row=>row.id===material)?.price??defaultRates[material];
  async function pick(){
    try{
      const result=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true});
      if(result.canceled)return;
      const selected=result.assets[0];
      if(!validModel(selected.name,selected.size))throw Error('Choose an STL, OBJ or 3MF under 20 MB.');
      setFile(selected);setNotice('');
    }catch(error){setNotice((error as Error).message);}
  }
  async function submit(){
    setBusy(true);setNotice('');
    try{
      const basic=requestSchema.parse({title:form.reference?form.title:title,description});
      let row:Partial<Entry>&{title:string}={...basic,ownerId:user.uid,status:'Submitted',reference:form.reference};
      if(print||hardware||student)row.contact=contactSchema.parse(contact);
      if(hardware){
        const count=Number(quantity);
        if(!Number.isInteger(count)||count<1||count>10000)throw Error('Enter a quantity from 1 to 10,000.');
        row.quantity=count;
      }
      if(student){
        if(!contact.institution.trim()||!contact.department.trim()||!contact.year.trim()||!duration.trim()||!skills.trim())throw Error('Complete your student details, preferred duration and relevant skills.');
        row.preferredDuration=duration.trim();
        row.skills=skills.trim();
      }
      if(print){
        if(platform.assetsEnabled&&!custom&&!file)throw Error('Choose a model file or request custom modelling.');
        const details=printSchema.parse({...basic,material,color,weight:Number(weight),quantity:Number(quantity)});
        const files=file?await platform.model({name:file.name,bytes:await (await fetch(file.uri)).arrayBuffer()},user):{};
        row={...row,...details,...files};
      }
      await platform.save(form.collection,row,user);onClose(true);
    }catch(error){setNotice((error as Error).message);}finally{setBusy(false);}
  }
  const input=(label:string,value:string,onChangeText:(value:string)=>void,numeric=false)=><View style={s.stack}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} style={s.input} keyboardType={numeric?'decimal-pad':'default'} multiline={label==='Details'}/></View>;
  const control=(label:string,action:()=>void,active=false)=><Pressable key={label} accessibilityRole="button" disabled={busy} style={[s.button,!active&&s.outline]} onPress={action}><Text style={[s.buttonText,!active&&{color:c.accent}]}>{label}</Text></Pressable>;
  return <View style={[s.card,s.cardBody]}><Text style={s.section}>{form.title}</Text>
    {!form.reference&&input('Request name',title,setTitle)}
    {(print||hardware||student)&&<ContactInputs contact={contact} change={setContact} c={c}/>}
    {hardware&&input('Quantity',quantity,setQuantity,true)}
    {student&&<>{input('Preferred duration',duration,setDuration)}{input('Relevant skills',skills,setSkills)}</>}
    {print&&<>{control(custom?'Custom modelling selected':'Request custom modelling',()=>{setCustom(!custom);setFile(undefined);},custom)}{platform.assetsEnabled&&!custom&&control(file?.name??'Choose STL, OBJ or 3MF',()=>void pick())}{!platform.assetsEnabled&&<Text style={s.muted}>Share model dimensions and a reference link in Details. We?ll contact you to arrange file transfer.</Text>}
    <Text style={s.label}>Material</Text><View style={s.row}>{materials.map(value=>control(value,()=>setMaterial(value),value===material))}</View>
    <Text style={s.label}>Colour</Text><View style={s.row}>{colors.map(value=>control(value,()=>setColor(value),value===color))}</View>
    {input('Estimated weight per unit (g)',weight,setWeight,true)}{input('Quantity',quantity,setQuantity,true)}
    <Text style={s.muted}>Estimated material cost {money(estimate(Number(weight)||0,Number(quantity)||0,rate))}. Final pricing follows a model review.</Text></>}
    {input('Details',description,setDescription)}<Feedback message={notice}/><View style={s.row}>{control(busy?'Submitting…':'Submit request',()=>void submit(),true)}{control('Cancel',()=>onClose(false))}</View>
  </View>;
}
const styles=(c:typeof darkColors)=>StyleSheet.create({
  root:{flex:1,backgroundColor:c.bg},top:{paddingHorizontal:18,paddingVertical:12,borderBottomWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:10},
  brand:{fontWeight:'900',letterSpacing:1.2,flex:1},brandImage:{width:32,height:32,borderRadius:8},scroll:{padding:16,gap:14,paddingBottom:28},
  onboard:{flex:1,justifyContent:'center',padding:28,gap:15},logo:{width:88,height:88,borderRadius:19},text:{color:c.text,fontSize:15},muted:{color:c.muted,fontSize:14},
  section:{fontSize:24,fontWeight:'800',color:c.text},heading:{fontSize:19,fontWeight:'700'},price:{fontSize:18,fontWeight:'800',color:c.accent},label:{color:c.text,fontSize:14,fontWeight:'600'},
  card:{backgroundColor:c.panel,borderRadius:14,borderWidth:1,borderColor:c.line,overflow:'hidden'},cardBody:{padding:14,gap:10},productImage:{height:145,width:'100%'},serviceImage:{height:165,width:'100%',borderRadius:13},
  hero:{minHeight:255,overflow:'hidden',borderRadius:16},overlay:{padding:19,backgroundColor:'#071224b9',flex:1,justifyContent:'center',gap:10},kicker:{color:'#66cfff',fontSize:12,fontWeight:'900',letterSpacing:2},heroTitle:{color:'#fff',fontSize:39,fontWeight:'900',lineHeight:42},heroText:{color:'#d0e2fd',fontSize:15},
  button:{backgroundColor:'#2058db',minHeight:44,borderRadius:9,justifyContent:'center',alignItems:'center',alignSelf:'flex-start',paddingHorizontal:14,paddingVertical:8},outline:{backgroundColor:c.panel,borderWidth:1,borderColor:c.line},buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'},row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},stack:{gap:5},
  input:{color:c.text,backgroundColor:c.bg,borderColor:c.line,borderWidth:1,borderRadius:8,minHeight:44,paddingHorizontal:11,paddingVertical:9},nav:{flexDirection:'row',borderTopWidth:1,borderColor:c.line,backgroundColor:c.panel,justifyContent:'space-around',paddingTop:10,paddingBottom:14},navItem:{minWidth:55,minHeight:42,alignItems:'center',justifyContent:'center',gap:3},
});
