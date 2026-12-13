import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ApiClient from "../api/ApiClient";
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

interface BookingItem {
  id: number;
  name: string;
  email: string;
  status: string;
  slot_start_utc: string;
  slot_end_utc: string;
  organizer_timezone: string;
}

function formatWhen(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function Dashboard() {
  const { id } = useParams();
  const { fetchData, loading, alert, setAlert } = ApiClient();
  const [showAlert, setShowAlert] = useState(false);
  const [organizer, setOrganizer] = useState<Organizer | null>(null);
  const [bookings, setBookings] = useState<BookingItem[]>([]);

  useEffect(() => {
    if (!id || Number.isNaN(Number(id))) {
      setAlert("Invalid ID");
      return;
    }

    let ignore = false;
    (async () => {
      const organizers = await fetchData<Organizer>(`book/${id}`);
      const rows = await fetchData<BookingItem>(`book/${id}/booking`);
      if (ignore) return;
      setOrganizer(organizers?.[0] ?? null);
      setBookings(rows ?? []);
    })();

    return () => {
      ignore = true;
    };
  }, [id, fetchData, setAlert]);

  useEffect(() => {
    if (alert) setShowAlert(true);
  }, [alert]);

  const counts = {
    booked: bookings.filter((item) => item.status === "booked").length,
    rescheduled: bookings.filter((item) => item.status === "rescheduled").length,
    cancelled: bookings.filter((item) => item.status === "cancelled").length,
  };
  const timezone = organizer?.timezone || "UTC";

  return (
    <>
      {showAlert && <ShowAlert alert={alert} setShowAlert={setShowAlert} />}
      {loading && <Loading />}

      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-medium text-indigo-300">Admin</p>
        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold">{organizer?.name || "Dashboard"}</h1>
            <p className="mt-1 text-sm text-gray-400">
              {organizer ? `${organizer.timezone} · ${organizer.meeting_duration} min meetings` : "Loading organizer"}
            </p>
          </div>
          <div className="flex gap-2">
            <Link to={`/organizer/${id}/booking`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm hover:bg-indigo-500">
              Bookings
            </Link>
            <Link to={`/organizer/${id}/settings`} className="rounded-lg bg-gray-800 px-4 py-2 text-sm hover:bg-gray-700">
              Settings
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ["Booked", counts.booked],
            ["Rescheduled", counts.rescheduled],
            ["Cancelled", counts.cancelled],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
              <p className="text-sm text-gray-400">{label}</p>
              <p className="mt-2 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </div>

        <section className="mt-6 rounded-2xl border border-gray-800 bg-gray-900 p-5">
          <h2 className="text-lg font-semibold">Upcoming bookings</h2>
          {bookings.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No upcoming bookings.</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-800">
              {bookings.map((booking) => (
                <li key={booking.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{booking.name}</p>
                    <p className="text-sm text-gray-400">{booking.email}</p>
                  </div>
                  <div className="text-sm text-gray-300">
                    <span className="mr-3 capitalize">{booking.status}</span>
                    {formatWhen(booking.slot_start_utc, booking.organizer_timezone || timezone)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
