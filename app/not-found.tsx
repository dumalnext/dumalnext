import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 border-t-4 border-t-[#002060] rounded-2xl shadow-sm p-8 text-center space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-600 block">
          404 &bull; Page Not Found
        </span>
        <h2 className="text-lg font-extrabold text-[#002060]">
          This page could not be found.
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          The page you requested does not exist or may have been moved. Return to the Dumalneg National High School portal home page.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-block px-5 py-2.5 bg-[#002060] hover:bg-[#001744] text-white text-xs font-bold rounded-xl transition-colors"
          >
            Return to Portal Home
          </Link>
        </div>
      </div>
    </div>
  );
}
