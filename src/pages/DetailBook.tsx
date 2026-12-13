import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import ApiClient from "../api/ApiClient";
import Navbar from "./../component/Navbar";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { DateTime } from "luxon";
import Timepicker from "./../component/Timepicker";
import NewTimepicker from "../component/NewTimepicker.tsx";
import ShowAlert from "../component/ShowAlert";
import Loading from "../component/Loading";

import type {
  MeetingDetail,
  MeetingSimple,
  WorkingHourItem,
  FormDataProps,
  ConvertedBlackoutMeeting,
} from "../types/meeting";


function FormData({
  meeting,
  tzOption,
  timezones,
  handleDayLabel,
  getSelectedTimeRange,
  isTimeOverlap
}: FormDataProps) {
  const [selectedTimezone, setSelectedTimezone] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [timeOption, setTimeOption] = useState<string[]>([]);
  const [organizerId, setOrganizerId] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const [dayLabel, setDayLabel] = useState<string[]>([]);
  const [blackout, setBlackout] = useState<ConvertedBlackoutMeeting[]>([]);
  const [message, setMessage] = useState<string>("");
  const [showAlert, setShowAlert] = useState<boolean>(false);

  const [workingHours, setWorkingHours] = useState<WorkingHourItem[]>([]);

  const { getTimeOption } = Timepicker();
  const { NewConvertBlackoutToUserRange } = NewTimepicker();
  const { loading, alert, setAlert, postData } = ApiClient();

  /* Meeting ID */
  useEffect(() => {
    if (meeting.id) setOrganizerId(String(meeting.id));
  }, [meeting.id]);

  /* Show alert when message muncul */
  useEffect(() => {
    if (message) setShowAlert(true);
  }, [message]);

  /* Alert handling */
  useEffect(() => {
    if (alert) {
      setShowAlert(true);
      setMessage(alert);
    }
  }, [alert]);

  useEffect(() => {
    if (!showAlert) {
      setMessage("");
      setAlert("");
    }
  }, [showAlert]);

  /* Convert blackout → user timezone */
  useEffect(() => {
    if (meeting) {
      const result = NewConvertBlackoutToUserRange(
        meeting.blackouts,
        timezones,          // user timezone
        meeting.timezone    // organizer timezone
      );
      setBlackout(result);
    }
  }, [meeting]);

  /* Saat tanggal dipilih, generate time options */
  useEffect(() => {
    if (selectedDate) {
      const dateString = DateTime.fromJSDate(selectedDate).toFormat("yyyy-MM-dd");
      const dayName = DateTime.fromISO(dateString, { zone: timezones }).toFormat("cccc");
      const selected = DateTime.fromJSDate(selectedDate).setZone(timezones);

      const timeOptions = getTimeOption(
        dayName,
        workingHours,                    // sudah WorkingHourItem[]
        meeting.meeting_duration,
        meeting.buffer_before,
        meeting.buffer_after,
        meeting.min_notice_minutes,
        selected
      );

      setTimeOption(timeOptions);
    }
  }, [selectedDate, workingHours]);

  /* Convert working hours → user timezone (handleDayLabel) */
  useEffect(() => {
    if (!timezones || !meeting.timezone || !meeting.working_hours) return;
    const apiWorkingHours: Record<string, string> = {};
    for (const [day, wh] of Object.entries(meeting.working_hours)) {
      if (!wh?.start || !wh?.end) continue;
      apiWorkingHours[day] = `${wh.start}-${wh.end}`;
    }
    const converted = handleDayLabel(meeting.timezone, timezones, apiWorkingHours);
    setWorkingHours(converted);
    setDayLabel(converted.map((item) => item.dayLabel.toLowerCase()));
  }, [meeting, timezones]);

  /* Default timezone */
  useEffect(() => {
    setSelectedTimezone(timezones);
  }, []);

 

  /* Submit */
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!organizerId) return setMessage("organizer id empty");
    if (!name) return setMessage("Please enter your name");
    if (!email || !email.includes("@"))
      return setMessage("Please enter your email correctly");
    if (!selectedDate) return setMessage("Please select your date");
    if (!selectedTime) return setMessage("Please select your time");
    if (!selectedTimezone) return setMessage("Please select your time zone");

    const range = getSelectedTimeRange(selectedDate, selectedTime, selectedTimezone);
    if (!range) return setMessage("Invalid time selection format");

    const { start: userStart, end: userEnd } = range;

    const isBlocked = blackout.some((b) =>
      isTimeOverlap(userStart, userEnd, b.startUser, b.endUser)
    );
    if (isBlocked) return setMessage("The selected time is unavailable blackout.");

    const startUTC =
      timezones !== "Europe/London" ? userStart.toUTC().toISO() : userStart.toISO();
    const endUTC =
      timezones !== "Europe/London" ? userEnd.toUTC().toISO() : userEnd.toISO();

    const payload = {
      organizer_id: organizerId,
      name,
      email,
      start_time_utc: startUTC,
      end_time_utc: endUTC,
      user_timezone: timezones,
    };

    postData("book", payload);
  }

  if (loading) return <Loading />;

  /* Render */
  return (
    <>
      <form onSubmit={handleSubmit}>
        <div className="space-y-12">
          <div className="border-b border-white/10 pb-12">
            <h2 className="text-base/7 font-semibold text-white">
              Personal Information
            </h2>

            {showAlert && <ShowAlert setShowAlert={setShowAlert} alert={alert || message} />}

            {/* Form */}
            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
              <div className="sm:col-span-4">
                <label className="block text-sm/6 font-medium text-white">Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-base text-white outline-none focus:border-indigo-400"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-sm/6 font-medium text-white">
                  Email
                </label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="block w-full rounded-xl border border-gray-700 bg-gray-950 px-3 py-2 text-base text-white outline-none focus:border-indigo-400"
                />
              </div>

              {/* Timezone */}
              <div className="sm:col-span-4">
                <label className="block text-sm/6 font-medium text-white">
                  Time Zone
                </label>

                <select
                  disabled
                  value={selectedTimezone}
                  onChange={(e) => setSelectedTimezone(e.target.value)}
                  className="w-full rounded-md bg-gray-900 py-2 pl-3 text-sm text-white"
                >
                  {tzOption.map((tz, i) => (
                    <option key={i} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div className="sm:col-span-6 grid gap-6 lg:grid-cols-[auto,1fr]">
                <div>
                  <label className="mb-3 block text-sm font-medium text-white">Date</label>
                  <div className="booking-calendar rounded-2xl border border-gray-700 bg-gray-200 p-2">
                    <DatePicker
                      inline
                      selected={selectedDate}
                      onChange={(date) => {
                        setSelectedDate(date);
                        setSelectedTime("");
                      }}
                      minDate={new Date()}
                      maxDate={new Date(Date.now() + 14 * 86400000)}
                      filterDate={(date) => {
                        const dayName = date
                          .toLocaleDateString("en-US", { weekday: "long" })
                          .toLowerCase();
                        return dayLabel.includes(dayName);
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-400">Gray days are outside working hours.</p>
                </div>

                <div>
                  <label className="mb-3 block text-sm font-medium text-white">Time</label>
                  {!selectedDate ? (
                    <p className="rounded-xl border border-dashed border-gray-700 px-4 py-8 text-sm text-gray-400">
                      Choose an open day on the calendar.
                    </p>
                  ) : timeOption.length === 0 ? (
                    <p className="rounded-xl border border-gray-700 bg-gray-950 px-4 py-8 text-sm text-gray-300">
                      No open times left on this day.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {timeOption.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedTime(slot)}
                          className={`rounded-xl border px-3 py-2 text-sm ${
                            selectedTime === slot
                              ? "border-indigo-400 bg-indigo-600 text-white"
                              : "border-gray-700 bg-gray-950 text-gray-200 hover:border-indigo-400"
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {(message || alert) && (
          <p className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            /success|updated/i.test(message || alert)
              ? "border-emerald-800 bg-emerald-950/70 text-emerald-100"
              : "border-rose-800 bg-rose-950/70 text-rose-100"
          }`}>
            {message || alert}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end">
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Book this time
          </button>
        </div>
      </form>
    </>
  );
}

/* ============================================================
   LOADING COMPONENT
   ============================================================ */


function convertMeeting(meeting: MeetingSimple): MeetingDetail {
  const hours = meeting.working_hours || {};
  const blackouts = Array.isArray(meeting.blackouts) ? meeting.blackouts : [];
  return {
    ...meeting,
    working_hours: Object.fromEntries(
      Object.entries(hours).flatMap(([day, hrs]) => {
        if (typeof hrs !== "string" || !hrs.includes("-")) return [];
        const [start, end] = hrs.split("-");
        if (!start || !end) return [];
        return [[day, { start, end }]];
      })
    ),
    blackouts: blackouts.filter(Boolean).map((date, i) => ({
      id: i + 1,
      start: date,
      end: date
    }))
  };
}

/* ============================================================
   DETAIL BOOK PAGE
   ============================================================ */

function DetailBook() {
  const { id } = useParams();
  const { data, loading, alert, setAlert, fetchData } = ApiClient();
  const [showAlert, setShowAlert] = useState(false);
  const {
    handleTimezone,
    timezones,
    tzOption,
    handleDayLabel,
    getSelectedTimeRange,
    isTimeOverlap
  } = Timepicker();

  useEffect(() => {
    if (alert) setShowAlert(true);
  }, [alert]);

  useEffect(() => {
    if (id && !isNaN(Number(id))) fetchData(`book/${id}`);
    else setAlert("Invalid ID");
  }, [id]);

  if (loading) return <Loading />;

  const meeting = data?.[0] as MeetingSimple;
  let meetingDetailList: MeetingDetail = {} as MeetingDetail;
  if(meeting){
       meetingDetailList = convertMeeting(meeting);
  }
  
  return (
    <>
    {/* <Navbar timezones={timezones} /> */}
    <Navbar timezones={timezones} />
    <div className="min-h-screen bg-gray-900 text-white py-20 px-6">
      {/* Alert */}
      {showAlert && <ShowAlert setShowAlert={setShowAlert} alert={alert}/>}
      
      {/* Header */}
      {meeting ? (
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-indigo-400 text-base font-semibold tracking-wide uppercase">
              Meeting Room Details
            </h2>
            <h1 className="mt-2 text-4xl font-bold text-white">
              {meeting.name}
            </h1>
        <p className="mt-4 text-gray-400">
          {meeting.timezone}
          {timezones ? ` → ${timezones}` : ""}
        </p>
          </div>

          {/* Info Grid */}
          <div className="grid md:grid-cols-2 gap-6 mb-5">
            {/* Working Hours */}
            <div className="bg-gray-800 rounded-xl p-6 shadow-md border border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-300 mb-4">
                Working Hours
              </h3>
              {meeting.working_hours ? (
                <ul className="space-y-2 text-gray-300">
                  {Object.entries(meeting.working_hours)
                    .filter(([, hours]) => hours)
                    .map(([day, hours]: [string, string]) => (
                    <li
                      key={day}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-700 pb-2"
                    >
                      {meeting.timezone && timezones && (
                        <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto">
                          {handleTimezone(meeting.timezone, day, timezones, hours)}
                         </div>
                      )}
                    </li>
                  ))}
                </ul>

              ) : (
                <p className="text-gray-500 italic">No working hours set</p>
              )}
              {/* Blackout */}
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-indigo-300 mb-2">
                    Blackout
                  </h4>
                   {Array.isArray(meeting.blackouts) && meeting.blackouts.length > 0 ? (
                  <ul className="space-y-2 text-gray-300">
                    {meeting.blackouts.map((date, i) => (
  <li key={i}>{date}</li>
))}

                  </ul>
                  ) : (
                    <p className="text-gray-500 italic">No blackout set</p>
                  )}
                </div>
              
            </div>

            {/* Meeting Details */}
            <div className="bg-gray-800 rounded-xl p-6 shadow-md border border-gray-700 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-indigo-300">
                  Duration
                </h3>
                <p className="text-gray-200">
                  {meeting.meeting_duration} minutes
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-indigo-300">
                  Buffer Before
                </h3>
                <p className="text-gray-200">{meeting.buffer_before} minutes</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-indigo-300">
                  Buffer After
                </h3>
                <p className="text-gray-200">{meeting.buffer_after} minutes</p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-indigo-300">
                  Minimum Notice
                </h3>
                <p className="text-gray-200">
                  {meeting.min_notice_minutes} minutes
                </p>
              </div>
            </div>
          </div>
          <div className="grid md:grid-cols-1 gap-6">
            {/* Form */}
            <div className="bg-gray-800 rounded-xl p-6 shadow-md border border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-300 mb-4">
                Form Meeting
              </h3>
            <FormData 
              meeting={meetingDetailList}
              tzOption={tzOption}
              timezones={timezones}
              handleDayLabel={handleDayLabel}
              getSelectedTimeRange={getSelectedTimeRange}
              isTimeOverlap={isTimeOverlap}
            />

            </div>
          </div>
          {/* Footer */}
          <div className="mt-10 text-center">
            <Link
              to="/"
              className="inline-block bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-rose-900 bg-gray-900 p-8 text-center">
          <p className="text-lg font-semibold text-white">This organizer could not be opened</p>
          <p className="mt-2 text-sm text-rose-200">
            {alert || "No meeting details were returned for this page."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
          >
            Back to home
          </Link>
        </div>
      )}
    </div>
    </>
  );
}

export default DetailBook;
