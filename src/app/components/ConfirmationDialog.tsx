import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from './ui/alert-dialog';

interface Props {
  title: string;
  description: string;
  action: string;
  busy?: boolean;
  children?: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmationDialog({ title, description, action, busy, children, onCancel, onConfirm }: Props) {
  const opener = React.useRef(document.activeElement);
  return (
    <AlertDialog open onOpenChange={open => { if (!open && !busy) onCancel(); }}>
      <AlertDialogContent onCloseAutoFocus={event => {
        if (opener.current instanceof HTMLElement && opener.current.isConnected) {
          event.preventDefault();
          opener.current.focus();
        }
      }} className="max-h-[90dvh] overflow-y-auto rounded-2xl border-slate-200 bg-white p-6 sm:p-7">
        <div className="flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-700"><AlertTriangle size={22} /></div>
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="leading-relaxed text-slate-600">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
          <AlertDialogAction disabled={busy} className="bg-red-600 text-white hover:bg-red-700" onClick={event => {
            event.preventDefault();
            onConfirm();
          }}>{busy ? 'Menyimpan…' : action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
