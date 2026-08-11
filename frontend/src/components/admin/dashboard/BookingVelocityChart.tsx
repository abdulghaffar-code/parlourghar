"use client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

interface DataPoint { day: string; bookings: number }

export function BookingVelocityChart({ data }: { data: DataPoint[] }) {
  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
      <h3 className="font-display text-sm font-bold text-gray-900 mb-5">Weekly Booking Velocity</h3>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="bookingGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#B8536B" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#B8536B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#F6D6DB" />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#A99699" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#A99699" }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: "12px", border: "1px solid #F6D6DB", fontSize: 12 }}
            labelStyle={{ fontWeight: 600, color: "#2B1E20" }}
          />
          <Area type="monotone" dataKey="bookings" stroke="#B8536B" strokeWidth={2.5} fill="url(#bookingGrad)" dot={{ r: 4, fill: "#B8536B" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
