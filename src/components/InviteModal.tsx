import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface InviteModalProps {
  worldName: string;
  inviteCode: string;
  hasPartnerJoined: boolean;
  onClose: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({
  worldName,
  inviteCode,
  hasPartnerJoined,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const inviteUrl = `${window.location.origin}/?join=${inviteCode}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">Undang Pemain ke Dunia</h3>
            <p className="text-xs text-slate-400 mt-0.5">{worldName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 p-4 rounded-lg bg-slate-950 border border-slate-800">
          <div className="p-2.5 bg-white rounded-lg">
            <QRCodeSVG value={inviteUrl} size={150} />
          </div>
          <div className="text-center">
            <div className="text-[11px] text-slate-400">Kode Undangan</div>
            <div className="font-mono-num text-xl font-bold tracking-widest text-amber-400">
              {inviteCode}
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            Status: {hasPartnerJoined ? 'Partner sudah terhubung online!' : 'Menunggu partner memindai QR / buka link'}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full py-2.5 px-4 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Link Tersalin!' : 'Salin Link Undangan'}</span>
        </button>
      </div>
    </div>
  );
};
