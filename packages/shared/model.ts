import { z } from 'zod';
import type { Contact } from './launch';

export const publicCollections = ['products','categories','inventory','internships','trainingPrograms','projects','settings'] as const;
export const privateCollections = ['orders','hardwareRequests','projectRequests','printRequests','quotations','applications','internshipApplications','enrollments','certificates','notifications','supportTickets'] as const;
export type PrivateCollection = typeof privateCollections[number];
export type Collection = typeof publicCollections[number] | PrivateCollection | 'users' | 'auditLogs' | 'projectPrivate' | 'payments';

export interface Entry {
  id: string;
  title: string;
  description?: string;
  category?: string;
  image?: string;
  price?: number;
  stock?: number;
  status?: string;
  ownerId?: string;
  createdAt?: string;
  reference?: string;
  filePath?: string;
  fileName?: string;
  material?: string;
  color?: string;
  quantity?: number;
  weight?: number;
  duration?: string;
  resource?: string;
  name?: string;
  wishlist?: string[];
  cart?: Record<string, number>;
  contact?: Contact;
  requirements?: string;
  technical?: string;
  budget?: number;
  expectedDate?: string;
  team?: 'Individual'|'Group';
  teamSize?: number;
  instructions?: string;
  consent?: boolean;
  referencePath?: string;
  referenceName?: string;
  preferredDuration?: string;
  skills?: string;
  quotation?: number;
  finalPrice?: number;
  deadline?: string;
  archived?: boolean;
  advance?: number;
  remainingPayment?: number;
  notes?: string;
  communication?: string;
  items?: { id: string; quantity: number }[];
}

export const materials = ['PLA', 'PETG', 'ABS', 'TPU'];
export const colors = ['Black', 'White', 'Electric Blue', 'Natural'];
export const defaultRates: Record<string, number> = { PLA: 5, PETG: 7, ABS: 8, TPU: 10 };
export const fileLimit = 20 * 1024 * 1024;
export const validModel = (name: string, size?: number) =>
  /\.(stl|obj|3mf)$/i.test(name) && (size === undefined || (size > 0 && size <= fileLimit));

export const money = (number: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2,
}).format(number);

export const requestSchema = z.object({
  title: z.string().trim().min(3, 'Enter at least three characters.').max(160),
  description: z.string().trim().min(5, 'Enter at least five characters.').max(5000),
});

export const printSchema = requestSchema.extend({
  material: z.enum(['PLA','PETG','ABS','TPU']),
  color: z.enum(['Black','White','Electric Blue','Natural']),
  weight: z.number().nonnegative().max(50000),
  quantity: z.number().int().min(1).max(1000),
});

export const seed: Partial<Record<Collection, Entry[]>> = {
  products: [
    { id:'esp32', title:'ESP32 DevKit V1', category:'Microcontrollers', price:349, stock:25, image:'/images/esp32.webp', description:'Dual-core microcontroller with Wi-Fi and Bluetooth for connected prototypes.' },
    { id:'pi', title:'Raspberry Pi 4 Model B', category:'Single-board computers', price:4899, stock:8, image:'/images/pi.webp', description:'Linux-capable single-board computer with USB 3.0, Gigabit Ethernet and dual display support.' },
    { id:'robot', title:'4WD Robotics Starter Kit', category:'Robotics', price:1499, stock:12, image:'/images/robot.webp', description:'Four-wheel chassis kit for building a programmable mobile robot.' },
    { id:'uno', title:'Arduino Uno R3', category:'Microcontrollers', price:549, stock:18, description:'ATmega328P development board for hands-on electronics and prototyping.' },
    { id:'esp8266', title:'ESP8266 NodeMCU', category:'Microcontrollers', price:279, stock:15, description:'A compact Wi-Fi development board based on the ESP8266.' },
    { id:'sensor', title:'HC-SR04 Ultrasonic Sensor', category:'Sensors', price:95, stock:30, description:'Ultrasonic distance measurement module for robotics and automation.' },
    { id:'pcb', title:'Double-sided Prototype PCB', category:'PCB components', price:89, stock:40, description:'Solderable prototyping board for through-hole components.' },
    { id:'student', title:'Student Electronics Lab Kit', category:'Student kits', price:899, stock:0, description:'Breadboard, LEDs, passive components and jumper wires for introductory experiments.' },
  ],
  internships: [
    { id:'iot', title:'Embedded Systems & IoT', category:'ECE, EEE, CSE, IT and Diploma', duration:'6 weeks', description:'Build a sensor prototype and connect it to a dashboard.', resource:'https://docs.arduino.cc/learn/' },
    { id:'data', title:'Applied AI & Data Science', category:'AI, ML, Data Science, Science and Commerce', duration:'8 weeks', description:'Explore a dataset, train a model and present your findings.', resource:'https://scikit-learn.org/stable/tutorial/index.html' },
    { id:'design', title:'Design & Digital Fabrication', category:'Mechanical, Civil, Biotechnology and Arts', duration:'4 weeks', description:'Take an idea through CAD, a design review and a print-ready submission.' },
  ],
  trainingPrograms: [
    { id:'maker', title:'Maker Foundations', category:'School, college and diploma students', duration:'4 weeks', description:'Learn safe prototyping, electronics fundamentals and hands-on problem solving.' },
  ],
  projects: ['IoT & embedded systems','Robotics & automation','PCB design','AI & machine learning','Website & app development','Academic project guidance','Custom prototype development'].map((title, index) => ({id:String(index),title,description:'Discuss your requirements and receive a scoped proposal.'})),
  settings: Object.entries(defaultRates).map(([title,price])=>({id:title,title,price})),
};

export const estimate = (weight: number, quantity: number, rate: number) =>
  Math.round(weight * quantity * rate * 100) / 100;

export interface IntegrationSettings {
  razorpayPublicKey?: string;
  whatsappBusinessNumber?: string;
  emailProvider?: string;
  pushProjectId?: string;
  invoicePrefix?: string;
  gstin?: string;
  certificateVerificationOrigin?: string;
}
