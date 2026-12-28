import type { Metadata } from 'next';
import './style.css';
import { Shell } from './shell';
export const metadata: Metadata = {
  title:{ default:'NXTRONICS | From Ideas to Innovation', template:'%s | NXTRONICS' },
  description:'Electronics, 3D printing, engineering projects and hands-on training.',
};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><Shell>{children}</Shell></body></html>;
}
