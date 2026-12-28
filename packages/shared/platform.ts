import { initializeApp, getApps, getApp, type FirebaseOptions } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, collection, onSnapshot, query, where, doc, writeBatch, runTransaction, serverTimestamp, Timestamp, getDoc, type Query, type DocumentData } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, getBytes, ref, uploadBytes } from 'firebase/storage';
import { type Auth, connectAuthEmulator, getIdTokenResult } from 'firebase/auth';
import { type Collection, type Entry, seed, validModel } from './model';
import { projectAdminSchema, projectSchema, type ProjectAdmin } from './launch';

export interface LocalStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}
export interface Identity { uid: string; email: string; admin: boolean }
export type Mode = 'demo' | 'firebase';
export type Data = Partial<Record<Collection, Entry[]>>;
export const demoIdentity = (admin = false): Identity =>
  ({ uid: admin ? 'demo-admin' : 'demo-customer', email: admin ? 'admin@nxtronics.demo' : 'customer@nxtronics.demo', admin });

export function makePlatform(mode: Mode, storage: LocalStore, config: FirebaseOptions, authFactory: (app: ReturnType<typeof initializeApp>) => Auth, storageEnabled = false, emulated = false) {
  const keys = ['apiKey','authDomain','projectId','storageBucket','appId'] as const;
  const ready = mode === 'demo' || keys.every(key => Boolean(config[key]));
  const app = mode === 'firebase' && ready ? (getApps().length ? getApp() : initializeApp(config)) : undefined;
  const auth = app ? authFactory(app) : undefined;
  const db = app ? getFirestore(app) : undefined;
  if (emulated && app && auth && db) {
    connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
    connectFirestoreEmulator(db,'127.0.0.1',8080);
    if(storageEnabled)connectStorageEmulator(getStorage(app),'127.0.0.1',9199);
  }
  const listeners = new Set<() => void>();
  let pending = Promise.resolve();
  const key = 'nxtronics-data-v1';
  async function readDemo(): Promise<Data> {
    const saved = await storage.get(key);
    return saved ? { ...seed, ...JSON.parse(saved) } : seed;
  }
  function select(name: Collection, user?: Identity): Query<DocumentData> {
    const target = collection(db!, name);
    if (user?.admin || !user) return target;
    const owner = where('ownerId','==',user.uid);
    return name === 'quotations' ? query(target,owner,where('status','==','Approved')) : query(target,owner);
  }
  return {
    mode, ready, auth, app, assetsEnabled:mode==='demo'||storageEnabled,
    watch(name: Collection, listener: (rows: Entry[]) => void, fail: (error: Error) => void, user?: Identity) {
      if (mode === 'demo') {
        const update = () => { void readDemo().then(data => {
          const rows = data[name] ?? [];
          listener(user && !user.admin ? rows.filter(row => row.ownerId === user.uid && (name!=='quotations' || row.status==='Approved')) : rows);
        }).catch(fail); };
        listeners.add(update);
        update();
        return () => { listeners.delete(update); };
      }
      if (!db) { fail(Error('Firebase configuration is incomplete.')); return () => {}; }
      return onSnapshot(select(name,user), snap => listener(snap.docs.map(row => {
        const data=row.data();
        return {...data,id:row.id,createdAt:data.submittedAt instanceof Timestamp?data.submittedAt.toDate().toISOString():data.createdAt} as Entry;
      })),fail);
    },
    async ensureProfile(user: Identity) {
      if (!db || !user.email) return;
      const target=doc(db,'users',user.uid);
      await runTransaction(db,async transaction=>{
        const profile=await transaction.get(target);
        if (!profile.exists()) transaction.set(target,{
          id:user.uid,title:user.email,ownerId:user.uid,createdAt:new Date().toISOString(),submittedAt:serverTimestamp(),
        });
      });
    },
    async submitProject(input:unknown,user:Identity,attachment?:{name:string;bytes:ArrayBuffer}) {
      if (!db || !app) throw Error('Firebase is required to submit a project.');
      const data=projectSchema.parse(input);
      const target=doc(collection(db,'projectRequests'));
      let reference={};
      if(attachment){
        if(!storageEnabled)throw Error('Project attachments are unavailable. Describe the reference in your request.');
        const extension=attachment.name.split('.').pop()?.toLowerCase();
        const types:Record<string,string>={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
        if(!extension||!types[extension]||attachment.bytes.byteLength<1||attachment.bytes.byteLength>5*1024*1024)throw Error('Select a PDF, PNG, JPEG or WebP under 5 MB.');
        const fileRef=ref(getStorage(app),'projectReferences/'+user.uid+'/'+target.id+'.'+extension);
        await uploadBytes(fileRef,attachment.bytes,{contentType:types[extension]});
        reference={referencePath:fileRef.fullPath,referenceName:attachment.name};
      }
      const batch=writeBatch(db);
      batch.set(target,{...data,...reference,id:target.id,ownerId:user.uid,status:'Request submitted',submittedAt:serverTimestamp()});
      await batch.commit();
      return target.id;
    },
    async updateProject(row:Entry,input:ProjectAdmin,user:Identity) {
      if(!db||!user.admin)throw Error('Verified administrator access required.');
      const {advance,remainingPayment,notes,communication,...project}=projectAdminSchema.parse(input);
      const batch=writeBatch(db);
      batch.update(doc(db,'projectRequests',row.id),{...project,updatedAt:serverTimestamp()});
      batch.set(doc(db,'projectPrivate',row.id),{id:row.id,title:row.title,notes,communication,updatedAt:serverTimestamp()});
      batch.set(doc(db,'payments',row.id),{id:row.id,title:row.title,ownerId:row.ownerId,advance,remainingPayment,updatedAt:serverTimestamp()});
      batch.set(doc(collection(db,'auditLogs')),{title:'Updated project request',reference:row.id,ownerId:user.uid,submittedAt:serverTimestamp()});
      await batch.commit();
    },
    async save(name: Collection, entry: Partial<Entry> & { title: string }, user: Identity) {
      if (!ready) throw Error('Firebase configuration is incomplete.');
      const id = entry.id || (db ? doc(collection(db,name)).id : newId());
      const row = JSON.parse(JSON.stringify({ createdAt: new Date().toISOString(), ...entry, id })) as Entry;
      const audit = { id:newId(), title:'Updated '+name, reference:id, ownerId:user.uid, createdAt:new Date().toISOString() };
      if (db) {
        const batch = writeBatch(db);
        const writes=(!entry.id)?{...row,submittedAt:serverTimestamp()}:row;
        batch.set(doc(db,name,id),writes,{merge:true});
        if (name==='products' && typeof row.stock==='number') batch.set(doc(db,'inventory',id),{id,title:row.title,stock:row.stock},{merge:true});
        if (user.admin) batch.set(doc(db,'auditLogs',audit.id),{...audit,submittedAt:serverTimestamp()});
        if (name==='certificates' && row.reference) {
          const verification = doc(db,'certificateVerification',row.reference);
          if (row.status==='Issued') batch.set(verification,{title:row.title,status:'Issued',createdAt:row.createdAt});
          else batch.delete(verification);
        }
        await batch.commit();
      } else {
        const op = pending.then(async () => {
          const data = await readDemo();
          const old = data[name]?.find(item => item.id === id);
          data[name] = [{ ...old,...row },...(data[name] ?? []).filter(item => item.id !== id)];
          if (name==='products' && typeof row.stock==='number') data.inventory=[{id,title:row.title,stock:row.stock},...(data.inventory??[]).filter(item=>item.id!==id)];
          if (user.admin) data.auditLogs = [audit,...(data.auditLogs ?? [])];
          await storage.set(key,JSON.stringify(data));
          listeners.forEach(notify => notify());
        });
        pending = op.catch(() => {});
        await op;
      }
      return row;
    },
    async remove(name: Collection, id: string, user: Identity) {
      if (!user.admin || !ready) throw Error('Administrator access required.');
      const audit = {id:newId(),title:'Deleted '+name,reference:id,ownerId:user.uid,createdAt:new Date().toISOString()};
      if (db) {
        const certificate = name==='certificates' ? await getDoc(doc(db,name,id)) : undefined;
        const reference = certificate?.data()?.reference;
        const batch = writeBatch(db);
        batch.delete(doc(db,name,id));
        if (name==='products') batch.delete(doc(db,'inventory',id));
        if (reference) batch.delete(doc(db,'certificateVerification',reference));
        batch.set(doc(db,'auditLogs',audit.id),{...audit,submittedAt:serverTimestamp()});
        await batch.commit();
      } else {
        const op = pending.then(async () => {
          const data = await readDemo();
          data[name] = (data[name] ?? []).filter(row => row.id !== id);
          if (name==='products') data.inventory=(data.inventory??[]).filter(row=>row.id!==id);
          data.auditLogs = [audit,...(data.auditLogs ?? [])];
          await storage.set(key, JSON.stringify(data));
          listeners.forEach(notify => notify());
        });
        pending = op.catch(() => {});
        await op;
      }
    },
    async model(file: {name:string; bytes:ArrayBuffer}, user: Identity) {
      if (!validModel(file.name,file.bytes.byteLength)) throw Error('Select an STL, OBJ or 3MF file under 20 MB.');
      const extension = file.name.split('.').pop()!.toLowerCase();
      const path = 'models/'+user.uid+'/'+newId()+'.'+extension;
      if (app&&!storageEnabled) throw Error('Secure file uploads are unavailable. Add your model details to the request.');
      if (app) await uploadBytes(ref(getStorage(app),path),file.bytes,{ contentType:'application/octet-stream' });
      return app ? {filePath:path,fileName:file.name} : {fileName:file.name};
    },
    async productImage(file: {name:string; bytes:ArrayBuffer; type:string}, user: Identity) {
      if (!user.admin) throw Error('Administrator access required.');
      const extension = ({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[file.type];
      if (!extension || !file.bytes.byteLength || file.bytes.byteLength > 5*1024*1024) throw Error('Select a PNG, JPEG or WebP under 5 MB.');
      if (!app) {
        const bytes = new Uint8Array(file.bytes);
        if (bytes.length > 500000) throw Error('Demo image uploads are limited to 500 KB.');
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        return 'data:'+file.type+';base64,'+btoa(binary);
      }
      if(!storageEnabled)throw Error('Image uploads are unavailable. Enter a public HTTPS image URL.');
      const image = ref(getStorage(app),'products/'+newId()+'.'+extension);
      await uploadBytes(image,file.bytes,{contentType:file.type});
      const { getDownloadURL } = await import('firebase/storage');
      return getDownloadURL(image);
    },
    async modelBytes(path:string) {
      if (!app) throw Error('Model downloads require Firebase Storage.');
      return getBytes(ref(getStorage(app),path),20*1024*1024);
    },
    async verify(code:string) {
      const id = code.trim();
      if (!/^[a-zA-Z0-9_-]{4,100}$/.test(id)) return undefined;
      if (!db) return mode === 'demo' ? (await readDemo()).certificates?.find(row=>row.reference===id && row.status==='Issued') : undefined;
      const snap = await getDoc(doc(db,'certificateVerification',id));
      return snap.exists() ? snap.data() as Entry : undefined;
    },
  };
}
export function newId() {
  return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
}
export async function identity(user: NonNullable<Auth['currentUser']>): Promise<Identity> {
  return { uid:user.uid, email:user.email ?? '', admin:user.emailVerified && user.email?.toLowerCase()==='nxtronicssolutions@gmail.com' && (await getIdTokenResult(user)).claims.admin === true };
}
