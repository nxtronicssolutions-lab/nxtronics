import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = 'nxtronixs';
const email = 'nxtronicssolutions@gmail.com';
const sdk = initializeApp({ projectId, credential: applicationDefault() });
const auth = getAuth(sdk);
const user = await auth.getUserByEmail(email);
if (user.disabled || !user.emailVerified || user.email?.toLowerCase() !== email) {
  throw Error('The intended administrator must have an active Firebase account with a verified email.');
}
await auth.setCustomUserClaims(user.uid, {...user.customClaims,admin:true});
console.log('Administrator claim applied to the verified NXTRONICS account. Sign out and sign in again.');
