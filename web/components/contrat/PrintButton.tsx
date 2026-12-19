'use client'
import {Printer} from 'lucide-react'
export default function PrintButton(){return <button type="button" className="primary" onClick={()=>window.print()}><Printer size={16}/> Imprimer / PDF</button>}
