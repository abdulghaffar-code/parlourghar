"use client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

interface DataPoint { day: string; bookings: number }

export function BookingVelocityChart({ data }: { data: DataPoint[] }) {
  return (
    <div className="rounded-2xl border bg-white p-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Weekly Booking Velocity</h3>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="bookingGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb", fontSize: 12 }}
            labelStyle={{ fontWeight: 600 }}
          />
          <Area type="monotone" dataKey="bookings" stroke="#7c3aed" strokeWidth={2.5} fill="url(#bookingGrad)" dot={{ r: 4, fill: "#7c3aed" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
