import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from 'firebase/auth';
import {makePlatform} from '@nxtronics/shared';
const nativeAuth = FirebaseAuth as typeof FirebaseAuth & {
  getReactNativePersistence: (store:typeof AsyncStorage)=>FirebaseAuth.Persistence;
};
const mode=process.env.EXPO_PUBLIC_MODE;
const demoMode=mode==='demo'||(!mode&&__DEV__);
export const platform=makePlatform(demoMode?'demo':'firebase',{
  get:key=>AsyncStorage.getItem(key),set:(key,value)=>AsyncStorage.setItem(key,value),
},{
  apiKey:process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId:process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId:process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
},app=>{
  try{return FirebaseAuth.initializeAuth(app,{persistence:nativeAuth.getReactNativePersistence(AsyncStorage)});}
  catch(error){if((error as {code?:string}).code==='auth/already-initialized')return FirebaseAuth.getAuth(app);throw error;}
},process.env.EXPO_PUBLIC_FIREBASE_STORAGE_ENABLED==='true');
