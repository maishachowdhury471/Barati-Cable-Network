/**
 * Exit confirmation bottom sheet. Shown only when the owner presses
 * back on the home tab. The confirm action must run synchronously
 * inside the tap — phones ignore a delayed jump to the home screen.
 */
export function ExitSheet({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 bg-black/50 fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="বের হওয়ার নিশ্চিতকরণ"
      onClick={onCancel}
    >
      <div
        className="sheet-up absolute bottom-0 left-0 right-0 bg-[var(--surface)] rounded-t-3xl px-5 pt-3 pb-6 max-w-3xl mx-auto shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 rounded-full bg-[var(--border)] mx-auto" />
        <p className="text-xl font-bold text-center mt-5">আপনি কি নিশ্চিত আপনি ফিরে যেতে চান?</p>
        <p className="text-base text-[var(--dim)] text-center mt-3">অ্যাপ্লিকেশনটি বন্ধ হয়ে যাবে</p>
        <div className="flex items-center justify-between gap-3 mt-7">
          <button
            onClick={onCancel}
            aria-label="বাতিল করুন"
            className="px-4 py-3 text-lg font-semibold text-[var(--dim)]"
          >
            বাতিল করুন
          </button>
          <button
            onClick={onConfirm}
            aria-label="নিশ্চিত"
            className="rounded-full bg-[#dc2626] text-white font-bold px-10 py-3 text-lg shadow-card active:scale-[0.98] transition"
          >
            নিশ্চিত
          </button>
        </div>
      </div>
    </div>
  );
}
