import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ApiClient from "../api/ApiClient";
import Navbar from "../component/Navbar";
import Loading from "../component/Loading";
import ShowAlert from "../component/ShowAlert";

interface Organizer {
  id: number;
  name: string;
  timezone: string;
  meeting_duration: number;
  buffer_before: number;
  buffer_after: number;
  min_notice_minutes: number;
  working_hours: Record<string, string>;
  blackouts: string[];
}

export default function Admin() {
  const { data, loading, alert, fetchData } = ApiClient();
  const [showAlert, setShowAlert] = useState(false);
  const organizers = (Array.isArray(data) ? data : []) as Organizer[];

  useEffect(() => {
    fetchData<Organizer>();
  }, [fetchData]);

  useEffect(() => {
    if (alert) setShowAlert(true);
  }, [alert]);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />
      {showAlert && <ShowAlert alert={alert} setShowAlert={setShowAlert} />}
      {loading && <Loading />}

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-300">Admin</p>
            <h1 className="mt-1 text-3xl font-semibold">Organizers</h1>
            <p className="mt-2 text-gray-400">
              Choose an organizer to view bookings and settings.
            </p>
          </div>
          <Link to="/" className="text-sm text-indigo-300 hover:text-white">
            Back to public site
          </Link>
        </div>

        {organizers.length === 0 && !loading ? (
          <p className="mt-10 rounded-2xl border border-gray-800 bg-gray-900 px-6 py-10 text-center text-gray-400">
            No organizers found.
          </p>
        ) : (
          <div className="mt-8 grid gap-4">
            {organizers.map((organizer) => {
              const openDays = Object.values(organizer.working_hours || {}).filter(Boolean).length;
              return (
                <article
                  key={organizer.id}
                  className="flex flex-col gap-4 rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h2 className="text-xl font-semibold">{organizer.name}</h2>
                    <p className="mt-1 text-sm text-gray-400">{organizer.timezone}</p>
                    <p className="mt-3 text-sm text-gray-300">
                      {organizer.meeting_duration} min meetings · {openDays} open days ·{" "}
                      {(organizer.blackouts || []).length} blackout dates
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/organizer/${organizer.id}/dashboard`}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium hover:bg-indigo-500"
                    >
                      Dashboard
                    </Link>
                    <Link
                      to={`/organizer/${organizer.id}/booking`}
                      className="rounded-lg bg-gray-800 px-4 py-2 text-sm hover:bg-gray-700"
                    >
                      Bookings
                    </Link>
                    <Link
                      to={`/organizer/${organizer.id}/settings`}
                      className="rounded-lg bg-gray-800 px-4 py-2 text-sm hover:bg-gray-700"
                    >
                      Settings
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
