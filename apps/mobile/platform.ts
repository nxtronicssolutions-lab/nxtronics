import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from 'firebase/auth';
import {makePlatform} from '@nxtronics/shared';
const nativeAuth = FirebaseAuth as typeof FirebaseAuth & {
  getReactNativePersistence: (store:typeof AsyncStorage)=>FirebaseAuth.Persistence;
};
export const platform=makePlatform(process.env.EXPO_PUBLIC_MODE==='firebase'?'firebase':'demo',{
  get:key=>AsyncStorage.getItem(key),set:(key,value)=>AsyncStorage.setItem(key,value),
},{
  apiKey:process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId:process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
},app=>{
  try{return FirebaseAuth.initializeAuth(app,{persistence:nativeAuth.getReactNativePersistence(AsyncStorage)});}
  catch(error){if((error as {code?:string}).code==='auth/already-initialized')return FirebaseAuth.getAuth(app);throw error;}
});
