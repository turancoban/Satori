import { useEffect, useRef, useState } from 'react';
import { MessageSquarePlus, Star, X } from 'lucide-react';
import { submitFeedbackNote, type TrackedMode } from '../lib/analytics';

interface FeedbackDialogProps {
  open: boolean;
  onClose: () => void;
  mode?: TrackedMode | 'general';
}

export function FeedbackDialog({
  open,
  onClose,
  mode = 'general',
}: FeedbackDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState(5);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setSaved(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    submitFeedbackNote({ mode, rating, note });
    setNote('');
    setSaved(true);
    setTimeout(() => {
      dialogRef.current?.close();
    }, 900);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="feedback-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-[390px] rounded-3xl bg-navy-900 border border-gold-500/30 p-5 text-slate-100 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="w-5 h-5 text-gold-400" aria-hidden="true" />
          <h1 id="feedback-dialog-title" className="text-xl font-bold text-gold-300">
            Geri Bildirim Gönder
          </h1>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Kapat"
          className="inline-flex items-center justify-center rounded-full p-2 text-slate-300 hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {saved ? (
        <div className="py-6 text-center">
          <p className="text-base font-bold text-ice-300">
            Teşekkürler! Notun kaydedildi.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
              Deneyimin nasıldı?
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} yıldız`}
                  className={`p-2 rounded-xl border transition-colors ${
                    star <= rating
                      ? 'bg-gold-500/20 border-gold-400 text-gold-400'
                      : 'bg-navy-950/60 border-navy-700 text-slate-500'
                  }`}
                >
                  <Star
                    className="w-5 h-5"
                    fill={star <= rating ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="feedback-note-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              Görüş veya önerin
            </label>
            <textarea
              id="feedback-note-input"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Sorular, tasarım veya hız hakkında düşüncelerini yaz..."
              required
              autoFocus
              className="w-full rounded-2xl bg-navy-950 border border-navy-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-ice-400"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-300 hover:bg-navy-800 transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-500 to-gold-400 text-navy-950 font-display text-base font-extrabold shadow-lg hover:brightness-105 active:scale-[0.98] transition"
            >
              Kaydet
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
