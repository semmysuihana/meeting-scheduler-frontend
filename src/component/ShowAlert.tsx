export default function ShowAlert({
  setShowAlert,
  alert,
}: {
  setShowAlert: (value: boolean) => void;
  alert: string;
}) {
  const success = /success|updated/i.test(alert || "");

  return (
    <div
      className={`fixed right-4 top-4 z-50 flex w-full max-w-sm items-start justify-between rounded-xl border p-4 text-sm shadow-lg ${
        success
          ? "border-emerald-700 bg-emerald-950 text-emerald-50"
          : "border-rose-700 bg-rose-950 text-rose-50"
      }`}
      role="alert"
    >
      <span>{alert}</span>
      <button
        onClick={() => setShowAlert(false)}
        className="ml-4 text-lg leading-none text-white/80 hover:text-white"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
